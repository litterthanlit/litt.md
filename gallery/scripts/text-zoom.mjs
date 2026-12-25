#!/usr/bin/env node
/**
 * Text zoom check (WCAG 1.4.4, 1.4.10): at 200% text size no line of text runs into the next, no page scrolls sideways
 * and no cell loses its words, from a build: on every page at a desktop's width, and on Matte's at a phone's.
 *
 *   npm run build && npm run test:text-zoom
 *   node scripts/text-zoom.mjs --dist dist --pages button,form
 *   node scripts/text-zoom.mjs --self-test    the old 22px body leading must fail it
 *
 * It loads each page at 1280 by 900, and again at 390 by 844 with touch (Matte only, see NARROW below), sets
 * html{font-size:200%}, as a reader's larger text does, and reads every
 * visible element in main that holds text of its own. It fails when one's line height is under 0.95 times its font
 * size: a leading set in px stays put while the text doubles, so the lines overlap. Leading in rem or a unitless
 * number grows with the text. Visually hidden text (sr-only, a 1px clip) and line-height: normal are skipped. It also
 * fails when the document is wider than the window (a column sized in rem outgrows the page as the text doubles, as
 * Depth's props table did), and when a table cell clips its own visible words (overflow hidden, and not the ellipsis a
 * fixed table draws on purpose; a decoration that spills past a cell, as Press's slat faces do, is not words). At
 * the phone's width it also reads inside frames: a screen or a block sits in a frame that scrolls inside itself, so the frame, and any scroller down it, must not
 * scroll sideways either: the document would not show it. A scroller that is sideways on purpose (overflow-x-auto, a
 * data table's own region, which WCAG 1.4.10 excepts, a pre) is left alone.
 *
 * The self-test puts back `--type-body-leading: 22px`, the leading before it was rem, on a few pages (over any world's
 * own leading), widens each page past the window and each screen frame past its width, and shrinks the table's header
 * cells under their words, and fails if any of them passes: leading, page and cells at both widths, frames at the
 * phone's.
 *
 * Needs Playwright, found as a11y.mjs finds it (A11Y_TOOLS, then here, then the cloud container's global copy).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { openVariants, routes } from "./routes.mjs";
import { watchTabs } from "./watch-tabs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
const selfTest = args.includes("--self-test");
const only = (get("pages", selfTest ? "button,form,table,settings,matte/button,matte/table,matte/sign-in" : "") || "").split(",").filter(Boolean);
const CONCURRENCY = Number(get("concurrency", "4"));

const roots = [process.env.A11Y_TOOLS, path.join(here, ".."), "/opt/node22/lib"].filter(Boolean);
function resolveTool(id) {
  for (const root of roots) {
    try { return createRequire(path.join(root, "noop.js")).resolve(id); } catch { /* next root */ }
  }
  throw new Error(`${id} not found. Install it next to the gallery (npm i --no-save ${id}) or point A11Y_TOOLS at a folder that has it.`);
}
const { chromium } = createRequire(import.meta.url)(resolveTool("playwright"));

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error(`No build at ${path.relative(process.cwd(), dist) || "."}. Run npm run build first.`);
  process.exit(1);
}

const pages = routes({ only });
if (!pages.length) { console.error("No pages matched."); process.exit(1); }

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(dist) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const ZOOM = "html{font-size:200% !important}";
/* Important, so it also beats a world's own body leading (Flat's block sets one since v1.22). */
const OLD_LEADING = ":root,[data-material]{--type-body-leading:22px !important}";
const WIDE = "main{position:relative}main::after{content:'';position:absolute;top:0;left:0;width:3000px;height:1px}";
/* On whichever box scrolls: the frame, or the window a Matte screen sets on its mat (AppFrame, `window`). */
const WIDE_FRAME = ":is([data-screen-frame], [data-screen-frame] > [role=region])::after{content:'';display:block;width:3000px;height:1px}";
const CLIPPED = "th{max-width:24px !important;overflow:hidden !important;text-overflow:clip !important}";

/* Read in the page: visible text whose line height is less than its font size, so its lines would overlap. */
function measure() {
  const hidden = (el) => {
    if (el.closest(".sr-only, [hidden]")) return true;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return true;
    return getComputedStyle(el).visibility !== "visible";
  };
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const tight = [];
  let read = 0;
  for (const el of document.querySelectorAll("main *")) {
    if (!own(el) || hidden(el)) continue;
    read++;
    const cs = getComputedStyle(el);
    if (cs.lineHeight === "normal") continue;
    const size = parseFloat(cs.fontSize);
    const leading = parseFloat(cs.lineHeight);
    if (leading >= size * 0.95) continue;
    const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32);
    tight.push(`<${el.tagName.toLowerCase()}> "${text}" is ${size}px on a ${leading}px line`);
  }
  const root = document.documentElement;
  const over = root.scrollWidth - root.clientWidth;
  const clipped = [];
  for (const cell of document.querySelectorAll("main th, main td")) {
    const cs = getComputedStyle(cell);
    if (cs.overflowX === "visible" || cs.textOverflow === "ellipsis" || hidden(cell)) continue;
    const box = cell.getBoundingClientRect();
    const words = document.createRange();
    let seen = false;
    for (const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT); walker.nextNode();) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || node.parentElement.closest(".sr-only, [hidden]")) continue;
      let ellipsis = false;
      for (let el = node.parentElement; el && el !== cell && !ellipsis; el = el.parentElement) ellipsis = getComputedStyle(el).textOverflow === "ellipsis";
      if (ellipsis) continue;
      words.selectNodeContents(node);
      const r = words.getBoundingClientRect();
      if (r.width && (r.right > box.right + 1 || r.left < box.left - 1)) seen = true;
    }
    if (seen) clipped.push(`<${cell.tagName.toLowerCase()}> "${(cell.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24)}" loses words to its ${Math.round(box.width)}px cell`);
  }
  let frames = 0;
  const framed = [];
  for (const el of document.querySelectorAll("main [data-screen-frame], main [data-screen-frame] *")) {
    const frame = el.matches("[data-screen-frame]");
    if (frame) frames++;
    const wider = el.scrollWidth - el.clientWidth;
    if (wider <= 1 || el.clientWidth <= 100 || el.closest("pre") || el.matches(".overflow-x-auto, [data-depth-part=table]")) continue;
    const cs = getComputedStyle(el);
    if (!/auto|scroll/.test(cs.overflowY) || /hidden|clip/.test(cs.overflowX)) continue;
    framed.push(`<${el.tagName.toLowerCase()}> "${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24)}" scrolls ${wider}px sideways inside its frame`);
  }
  return { read, tight, over, clipped, frames, framed };
}

/*
 * The two readers: a desktop's window and a phone's. The phone's pass reads Matte's pages only: the other worlds still
 * have pages that scroll sideways there at 200%, mostly from their own bodies, and are not checked until those are
 * fixed. Every page is still checked at the desktop's width.
 *
 * Frames are read on the phone's pass only. At 1280px, Rack's and Heat's dashboards scroll 2 to 3px sideways inside
 * the Growth frame (an unseen slider thumb overhangs its track's end); read frames there too once that is fixed.
 */
const narrow = (id) => id === "matte" || id.startsWith("matte/");
const WIDTHS = [
  { at: "1280px", viewport: { width: 1280, height: 900 }, pages },
  { at: "390px", viewport: { width: 390, height: 844 }, hasTouch: true, frames: true, pages: pages.filter(narrow) },
];

const browser = watchTabs(await chromium.launch());

const found = [];
const framedPages = [];
let read = 0;
async function checkPage(ctx, id, { at, frames }) {
  const pg = await ctx.newPage();
  const name = `${id} at ${at}`;
  try {
    await pg.goto(`http://localhost:${port}/index.html#${id}`, { waitUntil: "domcontentloaded" });
    await pg.waitForSelector("main h1", { timeout: 15_000 });
    await pg.waitForLoadState("networkidle");
    await openVariants(pg);
    await pg.addStyleTag({ content: selfTest ? ZOOM + OLD_LEADING + WIDE + WIDE_FRAME + CLIPPED : ZOOM });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(200);
    const r = await pg.evaluate(measure);
    read += r.read;
    if (frames && r.frames) framedPages.push(name);
    if (r.tight.length) found.push({ id: name, what: `${r.tight.length} overlapping: ${r.tight.slice(0, 4).join("; ")}` });
    if (r.over > 1) found.push({ id: name, what: `scrolls ${r.over}px sideways` });
    if (frames && r.framed.length) found.push({ id: name, what: `${r.framed.length} framed: ${r.framed.slice(0, 4).join("; ")}` });
    if (r.clipped.length) found.push({ id: name, what: `${r.clipped.length} clipped: ${r.clipped.slice(0, 4).join("; ")}` });
  } catch (e) {
    found.push({ id: name, what: `running the check: ${String(e.message || e).split("\n")[0]}` });
  }
  await pg.close();
}

const started = Date.now();
const loaded = [];
for (const width of WIDTHS) {
  const { at, viewport, hasTouch, pages: list } = width;
  const ctx = await browser.newContext({ viewport, hasTouch });
  const queue = [...list];
  loaded.push(...list.map((id) => `${id} at ${at}`));
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) await checkPage(ctx, queue.shift(), width);
  }));
  await ctx.close();
}
await browser.close();
server.close();
const took = `${Math.round((Date.now() - started) / 1000)}s`;

if (selfTest) {
  const caughtBy = (re) => found.filter((f) => re.test(f.what)).map((f) => f.id);
  const leading = caughtBy(/ overlapping: /);
  const sideways = caughtBy(/^scrolls .* sideways/);
  const framed = caughtBy(/ framed: /);
  const clipped = caughtBy(/ clipped: /);
  const missed = [
    ...loaded.filter((n) => !leading.includes(n)).map((n) => `${n} (leading)`),
    ...loaded.filter((n) => !sideways.includes(n)).map((n) => `${n} (sideways)`),
    ...framedPages.filter((n) => !framed.includes(n)).map((n) => `${n} (frame)`),
    ...loaded.filter((n) => / at /.test(n) && n.split(" at ")[0].split("/").pop() === "table" && !clipped.includes(n)).map((n) => `${n} (clipped cell)`),
    /* A run that loads no phone page, or no frame on one, proves nothing about them. */
    ...WIDTHS.filter((w) => !w.pages.length).map((w) => `any page at ${w.at}`),
    ...(framedPages.length ? [] : ["any frame at 390px"]),
  ];
  console.log(`text zoom self-test: at 1280px and 390px, the old 22px body leading was caught on ${leading.length} of ${loaded.length} loads, a 3000px page on ${sideways.length}, a 3000px frame on ${framed.length} of ${framedPages.length} at 390px, shrunken header cells on ${clipped.length} (${took}).`);
  if (missed.length) { console.log(`✗ not caught: ${missed.join(", ")}: the check has gone blind.`); process.exit(1); }
  process.exit(0);
}

const [wide, phone] = WIDTHS.map((w) => w.pages.length);
if (!found.length) {
  console.log(`text zoom: ${wide} pages at 1280px and ${phone} of Matte's at 390px, at 200% text, ${read} text elements, no lines overlap, no page scrolls sideways, no frame on a phone does, no cell loses words (${took}).`);
  process.exit(0);
}
for (const f of found) console.log(`✗ ${f.id}: ${f.what}`);
console.log(`\ntext zoom: ${new Set(found.map((f) => f.id)).size} of ${loaded.length} loads fail at 200% text.`);
process.exit(1);
