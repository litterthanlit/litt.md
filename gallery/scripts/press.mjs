#!/usr/bin/env node
/**
 * Press check: every control answers a press. Holding the pointer down on a button, tab, switch or radio must change
 * how it looks (transform, scale, translate, box-shadow, filter, colour, border or opacity, on the control, its
 * children or their ::before/::after) within a beat. Hover is not enough, so the pointer rests on the control first and
 * only what :active adds is counted. From a build, in light, with a mouse.
 *
 *   npm run build && npm run test:press
 *   node scripts/press.mjs --dist dist --pages press/button,rack
 *   node scripts/press.mjs --shard 2/3         a third of the pages
 *   node scripts/press.mjs --self-test         with every look frozen, each control must fail it
 *
 * On each page it takes the controls inside the part bodies (main [data-body], not the gallery's chrome), up to
 * PER_PAGE of them with different labels, and skips disabled ones and any covered by something else. Anything that
 * changes by itself while the pointer rests (a spinner, a ticker) is ignored.
 *
 * Needs Playwright, found as a11y.mjs finds it (A11Y_TOOLS, then here, then the cloud container's global copy).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { routes, openVariants } from "./routes.mjs";
import { parseShard, shardOf } from "./shard.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
const selfTest = args.includes("--self-test");
const only = (get("pages", selfTest ? "press/button,flat/button,rack/button,heat/button,device/button,plain/button" : "") || "").split(",").filter(Boolean);
const CONCURRENCY = Number(get("concurrency", "6"));
const PER_PAGE = Number(get("per-page", "10"));
const { shard, shards } = parseShard(get("shard", "1/1"));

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

const pages = shardOf(routes({ only }), { shard, shards, costs: {} });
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

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });

const CONTROL = 'button, [role="tab"], [role="switch"], [role="radio"], [role="menuitemradio"], [role="menuitemcheckbox"]';
const LOOKS = ["transform", "scale", "translate", "filter", "boxShadow", "opacity", "backgroundColor", "backgroundImage", "color", "borderTopColor", "borderBottomColor", "outlineColor", "textDecorationLine"];

/* The looks of a control, its children to three levels and their pseudo-elements, as one flat list. */
const looksOf = (el, looks) => {
  const out = [];
  const walk = (n, d) => {
    for (const ps of [null, "::before", "::after"]) { const c = getComputedStyle(n, ps); out.push(looks.map((k) => c[k]).join("|")); }
    if (d === 0) out.push(`@${n.getAttribute("aria-expanded")}|${n.getAttribute("data-state")}`);
    if (d < 3) for (const k of n.children) walk(k, d + 1);
  };
  walk(el, 0);
  return out;
};

const found = [];
let sampled = 0;
async function checkPage(id) {
  const pg = await ctx.newPage();
  try {
    await pg.goto(`http://localhost:${port}/index.html#${id}`, { waitUntil: "domcontentloaded" });
    await pg.waitForSelector("main", { timeout: 15_000 });
    await pg.waitForLoadState("networkidle").catch(() => {});
    await openVariants(pg).catch(() => {});
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(300);
    /* The controls are found again before each press, since a press can re-render the page. */
    const nth = (i) => pg.evaluateHandle(({ CONTROL, i }) => {
      const seen = new Set();
      let n = 0;
      for (const b of [...document.querySelectorAll("main [data-body]")].filter((x) => !x.querySelector("[data-body]"))) {
        const list = [...b.querySelectorAll(CONTROL)];
        if (b.matches(CONTROL)) list.unshift(b);
        for (const el of list) {
          const r = el.getBoundingClientRect();
          const name = (el.getAttribute("aria-label") || el.textContent || "").trim();
          if (r.width < 16 || r.height < 16 || el.disabled || el.getAttribute("aria-disabled") === "true" || getComputedStyle(el).visibility === "hidden") continue;
          if (el.matches("[data-variants], [data-props], [data-try-toggle]") || (el.getAttribute("role") === "tab" && /^\W*(Preview|Code)\W*$/.test(name))) continue;
          const key = `${el.tagName}|${el.getAttribute("role")}|${name.slice(0, 24)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (n++ === i) return el;
        }
      }
      return null;
    }, { CONTROL, i });
    let done = 0;
    for (let i = 0; i < 40 && done < PER_PAGE; i++) {
      const target = (await nth(i)).asElement();
      if (!target) break;
      await target.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
      const spot = await target.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(el === hit || el.contains(hit))) return null;
        return { x, y, label: `<${el.tagName.toLowerCase()}${el.getAttribute("role") ? ` role=${el.getAttribute("role")}` : ""}> "${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30)}"` };
      }).catch(() => null);
      if (!spot) continue;
      done++;
      sampled++;
      await pg.mouse.move(spot.x, spot.y);
      await pg.waitForTimeout(260);
      const rest = await target.evaluate(looksOf, LOOKS);
      await pg.waitForTimeout(120);
      const rest2 = await target.evaluate(looksOf, LOOKS);
      if (selfTest) {
        /* Freeze every look at its resting value, as a stylesheet with no :active rule would leave it. */
        await target.evaluate((el, looks) => {
          const walk = (e, d) => {
            const c = getComputedStyle(e);
            for (const k of looks) e.style.setProperty(k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), c[k], "important");
            if (d < 3) for (const k of e.children) walk(k, d + 1);
          };
          walk(el, 0);
          el.setAttribute("data-press-frozen", "");
          const style = document.createElement("style");
          style.textContent = `[data-press-frozen]::before,[data-press-frozen]::after,[data-press-frozen] *::before,[data-press-frozen] *::after{transform:none!important;scale:none!important;translate:none!important;box-shadow:none!important;filter:none!important;opacity:1!important;background:none!important;color:inherit!important;border-color:transparent!important}`;
          document.head.append(style);
        }, LOOKS);
      }
      /* A page that scrolled or re-laid out since the pointer arrived leaves it over something else: that control is not judged. */
      if (!(await target.evaluate((el) => el.matches(":hover")))) { done--; sampled--; continue; }
      const frozen = selfTest ? await target.evaluate(looksOf, LOOKS) : rest2;
      await pg.mouse.down();
      await pg.waitForTimeout(260);
      const held = await target.evaluate(looksOf, LOOKS).catch(() => null);
      await pg.mouse.move(0, 0);
      await pg.mouse.up();
      await pg.keyboard.press("Escape");
      await pg.waitForTimeout(60);
      if (!held) continue;
      const base = selfTest ? frozen : rest;
      const steady = (j) => rest[j] === rest2[j];
      /* Opening a menu or switching a tab on the press is an answer too, which the self-test's frozen looks cannot hold back. */
      const changed = held.some((v, j) => steady(j) && v !== base[j] && !(selfTest && v[0] === "@"));
      if (selfTest) found.push({ id, what: spot.label, changed });
      else if (!changed) found.push({ id, what: `${spot.label} shows nothing while pressed` });
    }
  } catch (e) {
    found.push({ id, what: `running the check: ${String(e.stack || e).split("\n")[0]}` });
  } finally {
    await pg.close();
  }
}

const started = Date.now();
const queue = [...pages];
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
  while (queue.length) await checkPage(queue.shift());
}));
await browser.close();
server.close();
const took = `${Math.round((Date.now() - started) / 1000)}s`;
const which = shards > 1 ? ` (shard ${shard}/${shards})` : "";

if (selfTest) {
  for (const f of found.filter((x) => x.changed === undefined)) console.log(`  ${f.id}: ${f.what}`);
  const probed = found.filter((f) => f.changed !== undefined);
  const leaked = probed.filter((f) => f.changed);
  console.log(`press self-test: with every look frozen, ${probed.length - leaked.length} of ${probed.length} controls were reported as unanswered (${took}).`);
  if (!probed.length || leaked.length) { for (const f of leaked) console.log(`✗ ${f.id}: ${f.what} still read as pressed: the check has gone blind.`); if (!probed.length) console.log("✗ no control was probed."); process.exit(1); }
  process.exit(0);
}

if (!found.length) {
  console.log(`press${which}: ${pages.length} pages, ${sampled} controls, every one changes while pressed (${took}).`);
  process.exit(0);
}
for (const f of found) console.log(`✗ ${f.id}: ${f.what}`);
console.log(`\npress${which}: ${new Set(found.map((f) => f.id)).size} of ${pages.length} pages have a control that does not answer a press.`);
process.exit(1);
