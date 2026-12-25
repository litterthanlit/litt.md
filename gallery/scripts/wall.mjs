#!/usr/bin/env node
/**
 * Each world's gallery view (/<world>/components), checked from a build in the world's own look: every tile mounted, on
 * the desktop and a phone, in light and dark. (The home page's wall is home.mjs's.)
 *
 *   npm run build && npm run test:wall
 *   node scripts/wall.mjs --dist dist
 *   node scripts/wall.mjs --shard 1/2    every other run (CI runs two shards at once)
 *   node scripts/wall.mjs --self-test    empties a tile and unframes another, in Press and in Matte, and requires the check to report each
 *
 * It waits for every tile to fill, however long a loaded machine takes, and reports one that never does. Flat's own
 * accent is the ink that checkboxes and switches fill with too, so its view runs in Blue 4, written on <body> after the
 * page loads, so only a colored accent can tell an accent fill apart.
 *
 * It fails when:
 * - the view does not open with one lead scene, or its other tiles are not exactly the component pages in the world
 *   (meta.worlds; the pages' ids, groups and meta.worlds are read from src/gallery/pages, so the list is never written
 *   down here),
 * - the wall is not three across on the desktop and one on a phone, its tiles are not all one height, or a tile's name
 *   is not inside its box at the bottom left,
 * - the wall has a filter, a search, a caption, a heart or an expand button of its own (all it holds beside its parts is
 *   each name's link),
 * - a part taller than its box can still be reached by the keyboard, or one that can stands outside its box,
 * - the page's material is not the one set (data-material on <html> is the material's attribute, none for Press),
 * - the view shows more than one accent fill (R6), or two accent fills within one screen of each other,
 * - the page or a tile scrolls sideways,
 * - a tile draws nothing,
 * - a tile has no frame you can see: its ground is the page's own colour, with no edge or lift,
 * - the view shows more than one ink card (Flat's call 4, `.matter-ink`: at most one per view),
 * - the page has more than one main or h1, two landmarks share a name, or a tile is not named by an h2 of its own,
 * - the page throws.
 *
 * Needs Playwright, which is not a dependency of the gallery: it looks in A11Y_TOOLS (as CI sets up), then here, then
 * in the global Playwright of Claude's cloud container, as a11y.mjs does.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { watchTabs } from "./watch-tabs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
const [shard, shards] = get("shard", "1/1").split("/").map(Number);
const selfTest = args.includes("--self-test");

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

/** Every page's id, group, world and meta.worlds, read from its `export const meta` as vite.config.ts's page-meta plugin does. */
const PAGES_DIR = path.join(here, "..", "src", "gallery", "pages");
const PAGES = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith(".tsx")).map((f) => {
  const src = fs.readFileSync(path.join(PAGES_DIR, f), "utf8");
  const meta = /export\s+const\s+meta\b[\s\S]*?\n\};?/.exec(src)?.[0] ?? "";
  const str = (k) => new RegExp(`\\b${k}:\\s*"([^"]+)"`).exec(meta)?.[1];
  const worlds = /\bworlds:\s*\[([^\]]*)\]/.exec(meta)?.[1];
  return { id: str("id"), group: str("group"), world: str("world"), worlds: worlds ? [...worlds.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : undefined };
});
/* The showpieces catalog.ts moves to Instruments leave the Components wall (isCoreComponent), so they need no tile. */
const CATALOG = fs.readFileSync(path.join(here, "..", "src", "gallery", "catalog.ts"), "utf8");
const INSTRUMENTS = new Set([.../MOVED_TO_INSTRUMENTS[^=]*=\s*new Set\(\[([^\]]*)\]/.exec(CATALOG)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]));
const WALL_PAGES = PAGES.filter((p) => p.group && p.group !== "Blocks" && p.group !== "Worlds" && !p.world && !INSTRUMENTS.has(p.id));
const onWall = (p, material) => !p.worlds || p.worlds.includes(material);

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  const file = p.startsWith(dist) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : !path.extname(p) ? path.join(dist, "index.html") : null;
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const port = server.address().port;

/* Read in the page: a tile's stage, which holds the part. */
const stageOf = (t) => t.querySelector(":scope > [data-tile-stage]");

/* Read in the page, at each step down it: the tiles on screen whose part is drawn, and those whose part and box disagree.
   A tile far off screen is hidden and measures nothing, so this is read where each one is seen. */
function glance() {
  globalThis.drawn ??= new Set();
  globalThis.spills ??= new Set();
  for (const t of document.querySelectorAll("[data-tile]")) {
    const stage = stageOf(t);
    const at = stage.getBoundingClientRect();
    if (at.bottom < 0 || at.top > innerHeight) continue;
    const part = stage.querySelector("[data-tile-part]");
    const box = part?.getBoundingClientRect();
    if (!box || box.height < 8 || box.width < 8) continue;
    globalThis.drawn.add(t.dataset.tile);
    const style = getComputedStyle(stage);
    const out = box.top < at.top + parseFloat(style.paddingTop) - 2 || box.bottom > at.bottom - parseFloat(style.paddingBottom) + 2;
    if (t.dataset.tile !== "scene" && out !== Boolean(part.closest("[inert]"))) globalThis.spills.add(`${t.dataset.tile} (${out ? "cut but in reach" : "whole but out of reach"})`);
  }
}

/* Read in the page: the names of the tiles that have drawn nothing yet. */
function emptyTiles() {
  const nothing = (el) => el.getBoundingClientRect().height < 8 || (!el.textContent && !el.querySelector("svg,img,canvas,[role=img],input,button"));
  return [...document.querySelectorAll("[data-tile]")].filter((t) => !stageOf(t) || nothing(stageOf(t))).map((t) => t.dataset.tile);
}

/* Read in the page: the accent fills, sideways scroll and empty tiles across every tile. `heading` is a tile name's tag. */
function inspect(heading) {
  const probe = document.createElement("div");
  probe.style.background = "var(--accent)";
  document.body.append(probe);
  const accent = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const tiles = [...document.querySelectorAll("[data-tile]")];
  const name = (el) => el.closest("[data-tile]")?.dataset.tile ?? "the page";
  const fills = [];
  const marks = [];
  for (const el of document.querySelectorAll("main *")) {
    /* What is hidden from a screen reader is a picture, so its fills are part of the picture. A skip link is out of sight until it has focus. A switch that is on is a state, not the view's action: Rack lights
       it in its yellow (SKILL.md, Rack yellow), so it does not spend the one accent fill. Nor does a sent message: it is
       what someone said, on ink, and Matte's own accent is that ink. A button inside one still counts. */
    const said = el.closest('[data-from="user"]') && !el.closest("button, a");
    if (said || el.closest("[aria-hidden=true], .sr-only, [role=switch][aria-checked=true]") || getComputedStyle(el).backgroundColor !== accent) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 24 || box.height < 16) continue;
    const what = `${name(el)} ("${(el.textContent || "").trim().slice(0, 32)}")`;
    if (el.closest("[data-tile]")) fills.push(what);
    marks.push({ what, y: box.top + scrollY });
  }
  marks.sort((a, b) => a.y - b.y);
  const close = marks.slice(1).flatMap((m, i) => (m.y - marks[i].y < innerHeight ? [`${marks[i].what} and ${m.what}, ${Math.round(m.y - marks[i].y)}px apart`] : []));
  const sideways = tiles.filter((t) => stageOf(t).scrollWidth > stageOf(t).clientWidth + 1).map((t) => name(t));
  /* What a screen reader lists: one main and one h1, landmarks with names of their own, and each tile's name one
     level under the page title, so a component's own headings sit under its name. */
  const shown = (el) => !el.closest("[aria-hidden=true],[inert]") && el.getClientRects().length > 0;
  const named = (el) => el.getAttribute("aria-label") || (el.getAttribute("aria-labelledby") && document.getElementById(el.getAttribute("aria-labelledby"))?.textContent?.trim()) || "";
  const landmarks = [...document.querySelectorAll("nav, section, form, aside, [role=region], [role=navigation]")].filter(shown).map(named).filter(Boolean);
  const twice = [...new Set(landmarks.filter((n, i) => landmarks.indexOf(n) !== i))];
  const mains = [...document.querySelectorAll("main, [role=main]")].filter(shown).length;
  const h1s = [...document.querySelectorAll("h1")].filter(shown).length;
  const names = tiles.filter((t) => t.querySelector(`:scope > ${heading}`) === null).map((t) => name(t));
  /* A component stands in a frame: a ground that is not the page's colour, or an edge, or a lift. */
  const clear = (c) => c === "transparent" || c === "rgba(0, 0, 0, 0)";
  const groundUnder = (el) => { for (let up = el.parentElement; up; up = up.parentElement) { const c = getComputedStyle(up).backgroundColor; if (!clear(c)) return c; } return ""; };
  const unframed = tiles.filter((t) => {
    const page = groundUnder(t);
    for (let el = stageOf(t); el && t.contains(el); el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.boxShadow !== "none" || s.backgroundImage !== "none" || parseFloat(s.borderTopWidth) > 0 || (!clear(s.backgroundColor) && s.backgroundColor !== page)) return false;
    }
    return true;
  }).map(name);
  /* Flat's ink card (v1.17, call 4) is at most one per view. */
  const inks = [...document.querySelectorAll("main .matter-ink")].filter((el) => !el.closest("[aria-hidden=true]")).map((el) => name(el));
  /* The wall's own shape: the lead first, the rest one height, three across or one, each name in its box's corner. */
  const boxes = tiles.map((t) => t.getBoundingClientRect());
  const rest = boxes.slice(1);
  const across = new Set(rest.map((b) => Math.round(b.left))).size;
  const heights = [...new Set(rest.map((b) => Math.round(b.height)))];
  const misnamed = tiles.filter((t) => {
    const a = t.querySelector(":scope > h2 a, :scope > a");
    if (!a) return true;
    const x = a.getBoundingClientRect(), box = t.getBoundingClientRect(), stage = stageOf(t).getBoundingClientRect();
    return !(x.left >= box.left && x.left - box.left <= 24 && box.bottom - x.bottom >= 0 && box.bottom - x.bottom <= 16 && x.top >= stage.bottom - 1);
  }).map(name);
  const wall = tiles[0]?.closest("ul");
  const extras = [...(wall?.querySelectorAll("button, a, input, select, [role=combobox], figcaption") ?? [])]
    .filter((el) => !el.closest("[data-tile-stage]") && !el.matches("[data-tile] > h2 a, [data-tile] > a"))
    .map((el) => el.getAttribute("aria-label") || el.textContent.trim().slice(0, 32));
  const filters = [...document.querySelectorAll("article input, article select, article [role=combobox], article [role=searchbox]")]
    .filter((el) => !el.closest("[data-tile]")).map((el) => el.getAttribute("aria-label") || el.tagName);
  return { lead: tiles[0]?.dataset.tile, across, heights, misnamed, extras: [...extras, ...filters], material: document.documentElement.dataset.material, tileNames: tiles.map((t) => t.dataset.tile), count: tiles.length, fills, inks, close, sideways, unframed, pageWide: document.documentElement.scrollWidth > innerWidth, twice, mains, h1s, names };
}

const browser = watchTabs(await chromium.launch());
const problems = [];
let count = 0;
const ATTRIBUTE = { press: undefined, flat: "flat", device: "device", plain: "plain", rack: "rack", heat: "heat", matte: "matte" };
const SIZES = [[1440, 900, "desktop"], [390, 844, "phone"]];
/* Every world's gallery view (/<world>/components), dealt round-robin across --shard. */
const ALL = Object.keys(ATTRIBUTE).flatMap((world) => SIZES.flatMap(([width, height, label]) => ["light", "dark"].map((theme) => ({ world, width, height, label, theme }))));
/* The self-test empties a tile in a world that puts the stage first and in one that puts the name first. */
const COMBOS = selfTest ? ["press", "matte"].map((w) => ALL.find((c) => c.world === w)) : ALL.filter((_, i) => i % shards === shard - 1);
// Each combination has a private browser context. Run two at a time so one can
// load while the other scrolls, keeping at most two large walls mounted.
// A page whose script never comes back holds an evaluate open for good, since evaluate has no timeout of its own. So a
// view that takes over two minutes (two passes down one take under 60 seconds) ends the run and says what it was doing.
const VIEW_LIMIT = 120_000;
async function checkWall({ world, width, height, label, theme }) {
  let doing = "opening a page";
  const stuck = setTimeout(() => {
    console.error(`✗ #${world}/components · ${theme} · ${label}: stuck for two minutes while ${doing}`);
    process.exit(1);
  }, VIEW_LIMIT);
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, hasTouch: label === "phone", isMobile: label === "phone" });
  try {
    const pg = await ctx.newPage();
    await pg.addInitScript(`globalThis.stageOf = ${stageOf}`);
    const errors = [];
    pg.on("pageerror", (e) => errors.push(String(e)));
    doing = "loading";
    await pg.goto(`http://localhost:${port}/index.html#${world}/components`, { waitUntil: "networkidle" });
    /* Flat's own accent is the ink that checkboxes and switches fill with too, so its view is counted in Blue 4. */
    if (world === "flat") await pg.evaluate(() => (document.body.dataset.accent = "blue"));
    doing = "waiting for its fonts";
    await pg.evaluate(() => document.fonts.ready);
    let end = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < end; y += Math.round(height * 0.5)) {
      doing = `scrolling to ${y}px of ${end}px`;
      await pg.evaluate((y) => scrollTo(0, y), y);
      await pg.waitForTimeout(120);
      end = await pg.evaluate(() => document.documentElement.scrollHeight);
    }
    doing = "settling at the end";
    await pg.waitForLoadState("networkidle");
    await pg.waitForFunction(() => !document.querySelector(".depth-preview-placeholder"), { timeout: 10_000 }).catch(() => {});
    /* The self-test's tile is emptied before the wait, so it is one that really stays empty. */
    if (selfTest) await pg.evaluate(() => {
      const [empty, bare] = document.querySelectorAll("[data-tile]");
      stageOf(empty).replaceChildren();
      for (let el = stageOf(bare); el && bare.contains(el); el = el.parentElement) el.style.cssText += "background:none;box-shadow:none;border:0";
    });
    await pg.waitForFunction(`(${emptyTiles})().length === 0`, null, { timeout: selfTest ? 5_000 : 60_000 }).catch(() => {});
    await pg.waitForTimeout(300);
    /* Every part has loaded by now, so a second pass down sees each one drawn. */
    end = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < end; y += Math.round(height * 0.5)) {
      doing = `looking at ${y}px of ${end}px`;
      await pg.evaluate((y) => scrollTo(0, y), y);
      await pg.waitForTimeout(120);
      await pg.evaluate(glance);
    }
    doing = "counting its tiles";
    const r = await pg.evaluate(inspect, "h2");
    doing = "closing";
    r.empty = await pg.evaluate(emptyTiles);
    const seen = await pg.evaluate(() => ({ drawn: [...(globalThis.drawn ?? [])], spills: [...(globalThis.spills ?? [])] }));
    r.empty = [...new Set([...r.empty, ...r.tileNames.filter((n) => !seen.drawn.includes(n))])];
    const where = `#${world}/components · ${theme} · ${label}`;
    if (r.material !== ATTRIBUTE[world]) problems.push(`${where}: data-material on <html> is ${r.material ?? "absent"}, expected ${ATTRIBUTE[world] ?? "absent"}`);
    if (r.lead !== "scene" || r.tileNames.filter((n) => n === "scene").length !== 1) problems.push(`${where}: the wall does not open with its one lead scene`);
    const across = label === "desktop" ? 3 : 1;
    if (r.across !== across) problems.push(`${where}: the wall is ${r.across} across, not ${across}`);
    if (r.heights.length !== 1) problems.push(`${where}: the tiles are not one height: ${r.heights.join(", ")}px`);
    if (r.misnamed.length) problems.push(`${where}: names not inside their box at the bottom left: ${r.misnamed.join(", ")}`);
    if (r.extras.length) problems.push(`${where}: the wall holds more than parts and names: ${r.extras.join(", ")}`);
    if (seen.spills.length) problems.push(`${where}: parts cut and reachable do not match: ${seen.spills.join(", ")}`);
    const outside = r.tileNames.filter((n) => n !== "scene" && !WALL_PAGES.some((p) => p.id === n && onWall(p, world)));
    if (outside.length) problems.push(`${where}: tiles for pages outside ${world}: ${outside.join(", ")}`);
    const absent = WALL_PAGES.filter((p) => onWall(p, world) && !r.tileNames.includes(p.id)).map((p) => p.id);
    if (absent.length) problems.push(`${where}: pages in ${world} with no tile: ${absent.join(", ")}`);
    if (r.fills.length > 1) problems.push(`${where}: ${r.fills.length} accent fills, a view allows one: ${r.fills.join(", ")}`);
    if (r.inks.length > 1) problems.push(`${where}: ${r.inks.length} ink cards, a view allows one: ${r.inks.join(", ")}`);
    for (const c of r.close) problems.push(`${where}: two accent fills within one screen (R6): ${c}`);
    if (r.pageWide) problems.push(`${where}: the page scrolls sideways`);
    if (r.mains !== 1) problems.push(`${where}: ${r.mains} main landmarks`);
    if (r.h1s !== 1) problems.push(`${where}: ${r.h1s} h1s`);
    if (r.twice.length) problems.push(`${where}: landmarks share a name: ${r.twice.join(", ")}`);
    if (r.names.length) problems.push(`${where}: tiles without their name as an h2: ${r.names.join(", ")}`);
    if (r.sideways.length) problems.push(`${where}: tiles scroll sideways: ${r.sideways.join(", ")}`);
    if (r.unframed.length) problems.push(`${where}: tiles with no frame you can see: ${r.unframed.join(", ")}`);
    if (r.empty.length) problems.push(`${where}: tiles draw nothing: ${r.empty.join(", ")}`);
    for (const e of errors) problems.push(`${where}: ${e}`);
    return r.count;
  } finally {
    await ctx.close();
    clearTimeout(stuck);
  }
}
const counts = new Array(COMBOS.length);
let next = 0;
async function worker() {
  while (next < COMBOS.length) {
    const i = next++;
    counts[i] = await checkWall(COMBOS[i]);
  }
}
await Promise.all(Array.from({ length: Math.min(2, COMBOS.length) }, worker));
count = counts.at(-1) ?? 0;
await browser.close();
server.close();

if (selfTest) {
  const caught = COMBOS.every((c) => ["tiles draw nothing", "no frame you can see"].every((what) => problems.some((p) => p.startsWith(`#${c.world}/`) && p.includes(what))));
  console.log(caught ? "wall --self-test: a tile that stays empty and a tile with no frame are caught." : "wall --self-test: a tile that stays empty or has no frame is MISSED.");
  process.exit(caught ? 0 : 1);
}
if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  console.error(`\nwall: ${problems.length} problem${problems.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`wall${shards > 1 ? ` (shard ${shard}/${shards}, ${COMBOS.length} of ${ALL.length} runs)` : ""}: ${COMBOS.length} runs of the world gallery views (${[...new Set(COMBOS.map((c) => c.world))].join(", ")}, last ${count} tiles), each in its own look, light and dark, desktop and phone: a lead scene, then a tile for every component in the world and none outside it, three across or one, one height, each named in its corner, nothing of the wall's own beside them, a cut part out of reach, at most one accent fill and none within a screen of another, nothing sideways, empty or unframed, one main and one h1.`);
