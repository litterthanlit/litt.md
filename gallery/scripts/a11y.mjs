#!/usr/bin/env node
/**
 * Accessibility check: axe-core on every gallery page, from a build, in light and dark, desktop and phone.
 *
 *   npm run build && npm run test:a11y               # every page in dist/
 *   node scripts/a11y.mjs --dist dist --pages button,menu
 *   node scripts/a11y.mjs --shard 2/4                a quarter of the pages by weight (CI runs several shards at once)
 *   node scripts/a11y.mjs --shard 2/4 --list         print the shard's pages and stop
 *   node scripts/a11y.mjs --record-costs             write each page's seconds to page-costs.json (run every page)
 *   node scripts/a11y.mjs --concurrency 2            tabs open at once (default 6)
 *
 * Runs the WCAG 2.0, 2.1 and 2.2 A and AA rules, and the outline rules (one main, one h1, headings in order, text inside
 * a landmark, landmark names that differ), and exits 1 on any violation, printing each one with
 * its page, theme, viewport and the selectors it hit. Pages come from src/gallery/pages (the file is
 * <NN>-<id>.tsx, and the id is the route). It renders each page as loaded: overlays that open on a
 * click are not covered here.
 *
 * Needs Playwright and axe-core, which are not dependencies of the gallery (Vercel never installs
 * them). It looks for them in A11Y_TOOLS (a folder with its own node_modules, as CI sets up), then
 * here, then in the global Playwright of Claude's cloud container.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { openVariants, routes, pageMetas } from "./routes.mjs";
import { watchTabs } from "./watch-tabs.mjs";
import { costsOf, parseShard, recordCosts, reportShard, shardOf } from "./shard.mjs";

const depthPages = new Set(pageMetas().filter(p => p.group && !["Worlds", "Blocks"].includes(p.group) &&
  !p.world && (!p.worlds || p.worlds.includes("flat"))).map(p => "flat/" + p.id));

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
const only = (get("pages", "") || "").split(",").filter(Boolean);
const { shard, shards } = parseShard(get("shard", "1/1"));
/* Six tabs: each run spends much of its time waiting (network idle, the settle), so four left a quarter of a 4-core
   runner idle; six took a shard from 334s to 254s on 2026-11-18. axe reads the page at rest, so a busier CPU only
   slows it. reduced-motion.mjs stays at four, since it times frames. */
const CONCURRENCY = Number(get("concurrency", "6"));

/* Dealt by weight (shard.mjs), longest first, so no shard stacks up the heavy pages. */
const pages = shardOf(routes({ only }), { shard, shards, costs: costsOf("a11y") });
if (!pages.length) { console.error("No pages matched."); process.exit(1); }
if (args.includes("--list")) { console.log(pages.join("\n")); process.exit(0); }

/* Resolve a tool from A11Y_TOOLS, then this package, then a global folder. */
const roots = [process.env.A11Y_TOOLS, path.join(here, ".."), "/opt/node22/lib"].filter(Boolean);
function resolveTool(id) {
  for (const root of roots) {
    try { return createRequire(path.join(root, "noop.js")).resolve(id); } catch { /* next root */ }
  }
  throw new Error(`${id} not found. Install it next to the gallery (npm i --no-save ${id}) or point A11Y_TOOLS at a folder that has it.`);
}
const { chromium } = createRequire(import.meta.url)(resolveTool("playwright"));
const axeSource = fs.readFileSync(resolveTool("axe-core/axe.min.js"), "utf8");

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error(`No build at ${path.relative(process.cwd(), dist) || "."}. Run npm run build first.`);
  process.exit(1);
}


const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(dist) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/* A page's outline: one main, one h1, headings that step down one level, every word inside a landmark and no two
   landmarks with the same name. These are best-practice rules, which the tags above leave out. A demo window of an app
   (a region with a tabindex and a name: AppFrame, the app shell's Frame) holds a whole screen of its own, and an example
   or the try-it panel shows a component the page also shows elsewhere, so their landmarks stay out of the uniqueness rule;
   a demo window's main and h1 do not, since a Framed screen must not add either to the page. */
const OUTLINE = ["heading-order", "page-has-heading-one", "landmark-one-main", "landmark-no-duplicate-main", "landmark-main-is-top-level", "region"];
const DEMO_WINDOW = '[role="region"][tabindex="0"][aria-label], main [data-stage-panel], #try-it, [id*="-slot-"], figure, [data-depth-part]';
/*
 * Then wait for data to land: nothing marked aria-busy, and no rows added and no role or tabindex changed for `still`
 * ms, or `most` ms at the outside (a page that shows a loading state on purpose stays busy). A page still loading can
 * be caught between two states: the Table's pretend server takes most of a second, and when its rows land the region
 * scrolls a frame before the Table makes it focusable.
 */
const QUIET = { still: 300, most: 2000 };
const quiet = ({ still, most }) =>
  new Promise((done) => {
    let timer;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => (document.querySelector("[aria-busy=true]") ? wait() : end()), still);
    };
    const observer = new MutationObserver(wait);
    const cap = setTimeout(end, most);
    function end() {
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(cap);
      done();
    }
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "tabindex", "aria-busy", "hidden"] });
    wait();
  });
const browser = watchTabs(await chromium.launch());
const found = [];
let runs = 0;
const seconds = {}; // page -> seconds in a tab, summed over its four runs
const started = performance.now();
/* One page in a tab of its own, loaded once: a fresh tab carries nothing over from the last page (a hash change alone
   would keep its state), so no reload is needed, and several tabs check pages at once. */
async function check(ctx, id, theme, label) {
  const t0 = performance.now();
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  try {
    await pg.goto(`http://localhost:${port}/index.html#${id}`, { waitUntil: "networkidle" });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForSelector("h1", { timeout: 10_000 });
    await openVariants(pg);
    await pg.evaluate(() => document.documentElement.setAttribute("data-hold-self-run", "")); // Flat's wall holds still
    await pg.waitForTimeout(400); // let entrances settle, so axe reads the resting colors
    await pg.evaluate(quiet, QUIET);
    /* A page that never goes quiet (Flat's wall, whose tiles run themselves) can be caught mid-fade: finish what is in
       flight, so axe reads every animated element at its resting colours. */
    await pg.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* an endless one */ } }));
    if (depthPages.has(id)) {
      const { inspectDepthControls, flatControls } = await import("./test-depth.mjs");
      if (id === "flat/input") {
        await pg.evaluate(() => {
          const field = document.createElement("input");
          field.id = "depth-flat-probe";
          field.setAttribute("aria-label", "Deliberately flat field");
          field.style.background = "white";
          document.body.append(field);
        });
        const probe = flatControls(await pg.evaluate(inspectDepthControls, "input"));
        await pg.evaluate(() => document.getElementById("depth-flat-probe").remove());
        if (!probe.some(row => row.name === "Deliberately flat field")) throw new Error("Depth missed the flat field probe");
      }
      const rows = await pg.evaluate(inspectDepthControls, id.slice(5));
      const misses = flatControls(rows);
      if (misses.length) found.push({ page: id, theme, viewport: label, id: "depth-surface", impact: "serious",
        help: "Depth controls need glass or frost", nodes: misses.map(r => r.name) });
    }
    await pg.addScriptTag({ content: axeSource });
    const violations = await pg.evaluate(async (tags) => {
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(" ")) }));
    }, TAGS);
    const outline = await pg.evaluate(async ({ rules, windowSelector }) => {
      const pick = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact ?? "moderate", help: v.help, nodes: v.nodes.map((n) => n.target.join(" ")) }));
      const body = pick(await window.axe.run(document, { runOnly: { type: "rule", values: rules }, resultTypes: ["violations"] }));
      const names = pick(await window.axe.run({ include: [document], exclude: [[windowSelector]] }, { runOnly: { type: "rule", values: ["landmark-unique"] }, resultTypes: ["violations"] }));
      const h1 = [...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length && !h.closest("[hidden], [aria-hidden=true]"));
      const many = h1.length > 1 ? [{ id: "one-h1", impact: "moderate", help: `A page has one h1, this one has ${h1.length}`, nodes: h1.map((h) => (h.textContent || "").trim().slice(0, 30)) }] : [];
      return [...body, ...names, ...many];
    }, { rules: OUTLINE, windowSelector: DEMO_WINDOW });
    runs++;
    for (const v of [...violations, ...outline]) found.push({ page: id, theme, viewport: label, ...v });
  } catch (e) {
    found.push({ page: id, theme, viewport: label, id: "check-error", impact: "critical", help: String(e.message || e).split("\n")[0], nodes: [] });
  }
  for (const e of errors) found.push({ page: id, theme, viewport: label, id: "page-error", impact: "critical", help: e, nodes: [] });
  await pg.close();
  seconds[id] = (seconds[id] ?? 0) + (performance.now() - t0) / 1000;
}

/* Every page in every theme and size, one queue across the four contexts, heaviest page first: the tabs stay busy to
   the end instead of waiting at each context's last slow page. */
const RUNS = [[1440, 900, "desktop"], [390, 844, "phone"]].flatMap(([width, height, label]) => ["light", "dark"].map((theme) => ({ width, height, label, theme })));
const contexts = await Promise.all(RUNS.map(({ width, height, label, theme }) =>
  browser.newContext({ viewport: { width, height }, colorScheme: theme, hasTouch: label === "phone", isMobile: label === "phone" })));
const queue = pages.flatMap((id) => RUNS.map((run, i) => ({ id, run, ctx: contexts[i] })));
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
  while (queue.length) { const { id, run, ctx } = queue.shift(); await check(ctx, id, run.theme, run.label); }
}));
await Promise.all(contexts.map((c) => c.close()));
await browser.close();
server.close();
if (args.includes("--record-costs")) recordCosts("a11y", seconds);
console.log(`a11y: ${Math.round((performance.now() - started) / 1000)}s for ${pages.length} pages; slowest ${Object.entries(seconds).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([p, s]) => `${p} ${s.toFixed(1)}s`).join(", ")}.`);

if (!found.length && args.includes("--shard")) reportShard("a11y", shard, seconds);
if (!found.length) {
  console.log(`a11y${shards > 1 ? ` (shard ${shard}/${shards})` : ""}: ${pages.length} pages, ${runs} runs (light and dark, desktop and phone), no violations.`);
  process.exit(0);
}
for (const v of found) {
  console.log(`✗ ${v.page} · ${v.theme} · ${v.viewport} · ${v.id} (${v.impact}): ${v.help}`);
  for (const n of v.nodes.slice(0, 5)) console.log(`    ${n}`);
  if (v.nodes.length > 5) console.log(`    …and ${v.nodes.length - 5} more`);
}
console.log(`\na11y: ${found.length} violations across ${new Set(found.map((v) => v.page)).size} of ${pages.length} pages.`);
process.exit(1);
