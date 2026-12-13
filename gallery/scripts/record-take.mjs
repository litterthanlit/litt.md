#!/usr/bin/env node
/**
 * Record any component in Showcase Mode as a square (or phone/free) video ready to share.
 *
 *   npm run build --prefix gallery
 *   npm run record --prefix gallery -- flat/agent-run
 *   npm run record --prefix gallery -- device/agent-shapes --theme dark --finish silver --seconds 10 --frame square
 *
 * Writes a poster PNG and a WebM recording under `--out` (default `.agent-takes`), and automatically transcodes to
 * H.264 MP4 when `ffmpeg` is available on PATH.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d;
};
const positional = args.find((a, i) => !a.startsWith("--") && (i === 0 || !args[i - 1].startsWith("--")));
const target = get("take", positional || "flat/agent-run").replace(/^\/+/, "");
const [world, id] = target.split("/");
if (!world || !id) {
  console.error("Usage: node scripts/record-take.mjs <world>/<component> [--frame square|free|phone|resize] [--theme light|dark] [--finish screen|silver] [--seconds 10] [--size 960]");
  process.exit(1);
}

const dist = path.resolve(get("dist", path.join(here, "..", "dist")));
const out = path.resolve(get("out", path.join(here, "..", ".agent-takes")));
const frame = get("frame", "square");
const theme = get("theme", "light");
const finish = get("finish", "screen");
const seconds = Math.max(2, Number(get("seconds", "8")) || 8);
const size = Math.max(480, Math.min(1440, Number(get("size", "900")) || 900));

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error(`No build at ${path.relative(process.cwd(), dist)}. Run \`npm run build --prefix gallery\` first.`);
  process.exit(1);
}

const roots = [process.env.A11Y_TOOLS, path.join(here, ".."), "/opt/node22/lib"].filter(Boolean);
function resolveTool(mod) {
  for (const root of roots) {
    try {
      return createRequire(path.join(root, "noop.js")).resolve(mod);
    } catch {
      /* next root */
    }
  }
  throw new Error(`${mod} not found. Install playwright or set A11Y_TOOLS.`);
}
const { chromium } = createRequire(import.meta.url)(resolveTool("playwright"));

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

const server = http
  .createServer((req, res) => {
    if (req.url?.startsWith("/favicon")) {
      res.writeHead(204);
      return res.end();
    }
    const clean = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
    let p = path.join(dist, clean || "index.html");
    if (!p.startsWith(dist) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      p = path.join(dist, "index.html");
    }
    res.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  })
  .listen(0);

const port = server.address().port;
fs.mkdirSync(out, { recursive: true });

const viewport = frame === "phone" ? { width: 460, height: 820 } : { width: size, height: size };
const chromeCandidates = [
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];
const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath });

const ctx = await browser.newContext({
  viewport,
  colorScheme: theme === "dark" ? "dark" : "light",
  reducedMotion: "no-preference",
  recordVideo: { dir: out, size: viewport },
});

if (finish === "silver") {
  await ctx.addInitScript(() => {
    document.documentElement.dataset.finish = "silver";
    try {
      localStorage.setItem("matter-gallery:finish", "silver");
    } catch {
      /* ignore */
    }
  });
}
if (theme === "light" || theme === "dark") {
  await ctx.addInitScript((t) => {
    document.documentElement.setAttribute("data-theme", t);
  }, theme);
}

const pg = await ctx.newPage();
const url = `http://localhost:${port}/${world}/take/${id}?frame=${encodeURIComponent(frame)}&chrome=0`;
await pg.goto(url, { waitUntil: "networkidle" });
await pg.evaluate(() => document.fonts.ready);
await pg.waitForFunction(
  () => {
    const cap = document.querySelector("[data-showcase-capture]");
    return Boolean(cap && (cap.textContent?.trim() || cap.querySelector("svg, button, input, canvas")));
  },
  null,
  { timeout: 10000 },
);
await pg.waitForTimeout(300);

const stem = `${world}-${id}-${frame}-${theme}${world === "device" && finish === "silver" ? "-silver" : ""}`;
const poster = path.join(out, `${stem}.png`);
await pg.screenshot({ path: poster });
await pg.waitForTimeout(seconds * 1000);

const video = pg.video();
await ctx.close();
await browser.close();
server.close();

const rawVideo = video ? await video.path() : null;
const webm = path.join(out, `${stem}.webm`);
if (rawVideo && fs.existsSync(rawVideo)) {
  fs.renameSync(rawVideo, webm);
}

let mp4 = null;
if (fs.existsSync(webm)) {
  try {
    execFileSync("ffmpeg", [
      "-y",
      "-i",
      webm,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-crf",
      "18",
      path.join(out, `${stem}.mp4`),
    ], { stdio: "ignore" });
    mp4 = path.join(out, `${stem}.mp4`);
  } catch {
    /* ffmpeg not installed; keep WebM */
  }
}

console.log(
  JSON.stringify(
    {
      url: `/${world}/take/${id}?frame=${frame}&chrome=0`,
      poster: path.relative(process.cwd(), poster),
      webm: fs.existsSync(webm) ? path.relative(process.cwd(), webm) : null,
      mp4: mp4 ? path.relative(process.cwd(), mp4) : null,
    },
    null,
    2,
  ),
);
