#!/usr/bin/env node
/**
 * The world pages (#<world>/about for Press, Flat, Device, Plain, Rack and Heat: MATERIALS in look.ts), checked from a build: desktop 1440x900 and phone 390x844, light and dark.
 *
 *   npm run build && npm run test:worlds
 *   node scripts/worlds.mjs --dist dist
 *   node scripts/worlds.mjs --self-test       breaks a claim on purpose and fails if the check misses it
 *
 * A world is a material and the page you arrive on for it (proposals/worlds.md). It fails when:
 * - a world page does not load with one main and one h1, or the page throws,
 * - a world's page (#<world>/about) does not wear the world: data-material on <html> is not the world's (none for
 *   Press), whatever was once saved (plans/019: each world is closed),
 * - the hero block is not live: [data-world-hero] has no framed block, nothing in it takes focus, or two worlds
 *   open on the same block,
 * - the first screen does not hold exactly one accent fill (R6; the Install button; none on Device, whose Install is
 *   the ink key, or on Plain, whose Install is
 *   link-blue words), or a second sits less than one
 *   screen below it. Flat counts both the general ink accent and the blue action fill,
 * - Foundations is not five cards labelled Color, Type, Light, Shape and Motion, or a card's text is not the world's
 *   line in src/gallery/look.ts (read from that file, so the prose lives once),
 * - a world's pages (#<world>, #<world>/about, #<world>/components, #<world>/button) link to no other world at rest
 *   (but for the components wall's row of worlds, in order with its own marked),
 *   have a Home link (/, /systems/, or matterui.dev/systems/), draw no component sidebar, list all parts beside them, mark the current page
 *   with aria-current="page", and wear only their world,
 * - each world opens on Button with Button marked current, while /<world>/about keeps its distinct live hero frame,
 * - the All parts search narrows the names and restores them on Esc, Enter opens the first match, the sheet marks the
 *   part on screen, the list beside the page does the same from 1024px, Previous and Next follow the whole list in its
 *   order (Docs among themselves, a full-screen app stepped over), only that list and On this page stand beside a part's column, the About page's
 *   On this page rail exists at 1440 and not at 390, and an old /<world>#only-here anchor lands on /<world>/about,
 * - another name for a part (dropdown, modal, toggle and the rest) does not find it, best first, with that name said on
 *   the row and the number of matches announced, or ⌘K answers in another order than the list, at rest or typed,
 * - the phone's sheet does not open with the current part in its upper third, or puts focus in the search,
 * - Next, pressed from the first part, does not reach the last,
 * - a title that is the query is not first, punctuation alone matches, or a name people type (NAMES_WANT) misses,
 * - the list or the sheet opens with a row or heading sliced under the search, or, 330px high, the current row covered,
 * - a page shows two search boxes, or none: from 1024px where the list shows only the list's box, with Search
 *   everything in it; otherwise the header's Search,
 * - a Used in or Made with line points at a page that world does not have, names more than four, or none is drawn,
 * - a page with the list beside it, short or long, scrolls past its own content (the names' hidden words once
 *   stretched it), at 1440 and 1024, light and dark,
 * - a world page scrolls sideways at 390 or at 320,
 * - a world page has no Only here section (section#only-here[data-only-here]), or its abilities are not the world's
 *   abilities from look.ts, in order, or its parts are not exactly the pages whose meta.worlds names this world alone
 *   (read from src/gallery/pages, so no list is written here): a part missing, or a part of another world,
 * - the home page does not show every world in its own look, with a slider, a switch and a button and a link to its About
 *   page, or one slider does not move them all, or its world row does not name every world, or it scrolls sideways,
 * - a count of worlds said on the home page, the Compare worlds page or in the README is not the number of worlds,
 * - public/llms.txt lacks a Worlds section with Press, Flat and Device, or lists a world page as a component's docs,
 * - two addresses in routes() share a document.title, or one but systems (the gallery's own front page) is titled
 *   with the gallery's name alone (plans/audits/shared-fixes.md, S1: "Button · Press · Matter UI Gallery").
 * - a world's page (its main, at every size and theme) or its Copy prompt (read back from the clipboard at 1440, where
 *   the rail shows) says a thing that world may not claim (NOT_CLAIMS below: Device is not "orange as its own accent",
 *   not "As Press" in shape, and has no "dark LCD screens for panels and overlays", plans/audits/device.md, finding 2).
 *
 * --self-test also makes every title the bare gallery name again and fails if the title claim misses it.
 *
 * Not here: nothing moving under reduced motion on a world page. reduced-motion.mjs (test:motion) opens every file in
 * src/gallery/pages, every world included, so a second copy of its frame-by-frame watcher would only repeat it.
 *
 * Needs Playwright, found as wall.mjs finds it, and the TypeScript that the gallery already has (to read look.ts).
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { routes } from "./routes.mjs";
import { watchTabs } from "./watch-tabs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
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

/** look.ts imports nothing, so a plain transpile runs it under Node, as gen-llms.mjs does. */
async function loadLook() {
  const src = fs.readFileSync(path.join(here, "..", "src", "gallery", "look.ts"), "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "matter-worlds-")), "look.mjs");
  fs.writeFileSync(tmp, js);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
}
const { MATERIALS: WORLDS, publicRoute } = await loadLook();
/** The pages that belong to one world alone, from each page's `export const meta` (as wall.mjs reads it). */
const PAGES_DIR = path.join(here, "..", "src", "gallery", "pages");
const WORLD_ONLY = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith(".tsx")).flatMap((f) => {
  const meta = /export\s+const\s+meta\b[\s\S]*?\n\};?/.exec(fs.readFileSync(path.join(PAGES_DIR, f), "utf8"))?.[0] ?? "";
  const id = /\bid:\s*"([^"]+)"/.exec(meta)?.[1];
  const worlds = /\bworlds:\s*\[([^\]]*)\]/.exec(meta)?.[1];
  const list = worlds ? [...worlds.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
  return id && list.length === 1 ? [{ id, worlds: list }] : [];
});
const ownParts = (world) => WORLD_ONLY.filter((p) => p.worlds.includes(world.id)).map((p) => p.id);
/**
 * What a world may not say of itself, on its page or in its prompt, matched without regard to case. Each line was once
 * true of an older draft and is false of what is built: add one when an audit finds a world describing another.
 */
const NOT_CLAIMS = {
  device: ["orange as its own accent", "As Press", "dark LCD screens for panels and overlays"],
};
/** The claims a text makes, each matched as whole words, any case and across a line break: "As Press" is not "was
    pressed". */
const claimsIn = (id, text) =>
  (NOT_CLAIMS[id] ?? []).filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")}\\b`, "i").test(text));
if (claimsIn("device", "The key was pressed.").length || !claimsIn("device", "Shaped as press is.").length) {
  console.error("worlds: NOT_CLAIMS matches a word inside another, or misses a whole one.");
  process.exit(1);
}
const FOUNDATIONS = [["color", "Color"], ["type", "Type"], ["light", "Light"], ["shape", "Shape"], ["motion", "Motion"]];

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".txt": "text/plain" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  const file = p.startsWith(dist) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : !path.extname(p) ? path.join(dist, "index.html") : null;
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const port = server.address().port;
const base = `http://localhost:${port}/index.html`;

/** Every claim and what broke it: a claim holds when nothing broke it anywhere. */
const claims = new Map();
const claim = (name, bad) => {
  if (!claims.has(name)) claims.set(name, []);
  if (bad) claims.get(name).push(bad);
};

const browser = watchTabs(await chromium.launch());

/* Read in the page: the accent fills (as wall.mjs reads them), how wide the page is, and the hero's way in. */
function inspect() {
  const probe = document.createElement("div");
  probe.style.background = "var(--accent)";
  document.body.append(probe);
  const accents = new Set([getComputedStyle(probe).backgroundColor]);
  /* Where the accent is the ink (Matte), an ink fill is no pop: there is no accent fill to count. */
  probe.style.background = "var(--fg)";
  if (accents.has(getComputedStyle(probe).backgroundColor)) accents.clear();
  probe.style.background = "var(--accent)";
  if (document.documentElement.dataset.material === "flat") {
    probe.style.background = "var(--flat-action, var(--accent))";
    accents.add(getComputedStyle(probe).backgroundColor);
  }
  probe.remove();
  const marks = [];
  for (const el of document.querySelectorAll("main *")) {
    if (el.closest("[aria-hidden=true], .sr-only") || !accents.has(getComputedStyle(el).backgroundColor)) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 24 || box.height < 16) continue;
    marks.push({ what: `"${(el.textContent || "").trim().slice(0, 24)}"`, y: box.top + scrollY });
  }
  marks.sort((a, b) => a.y - b.y);
  const first = marks.filter((m) => m.y < innerHeight);
  const rest = marks.filter((m) => m.y >= innerHeight);
  const close = marks.slice(1).filter((m, i) => m.y - marks[i].y < innerHeight).map((m) => m.what);

  const shown = (el) => !el.closest("[aria-hidden=true],[inert]") && el.getClientRects().length > 0;
  const hero = document.querySelector("[data-world-hero]");
  const frames = hero ? [...hero.querySelectorAll("[role=region][aria-label], [role=group][aria-label]")].filter(shown).map((f) => f.getAttribute("aria-label")) : [];
  const name = (el) => el.getAttribute("aria-label") || (el.textContent || "").trim() || el.getAttribute("title") || "";
  const reach = hero ? [...hero.querySelectorAll("button, a[href]")].filter((el) => shown(el) && name(el)) : [];
  const target = reach[0];
  target?.focus({ preventScroll: true });
  const cards = [...document.querySelectorAll("section#foundations li")].map((li) => ({ label: li.querySelector("h3")?.textContent?.trim() ?? "", text: li.querySelector("p")?.textContent?.trim() ?? "" }));
  const only = document.querySelector("section#only-here[data-only-here]");
  const onlyHere = only
    ? { abilities: [...only.querySelectorAll("[data-only-here-abilities] li")].map((li) => li.textContent.trim()), parts: [...only.querySelectorAll("[data-only-here-parts] a")].map((a) => a.getAttribute("href")) }
    : null;
  return {
    onlyHere,
    first: first.map((m) => m.what),
    rest: rest.length,
    close,
    frames,
    reachable: reach.length,
    focusable: !!target && document.activeElement === target,
    cards,
    mains: [...document.querySelectorAll("main, [role=main]")].filter(shown).length,
    h1s: [...document.querySelectorAll("h1")].filter(shown).length,
    pageWide: document.documentElement.scrollWidth > innerWidth,
    material: document.documentElement.dataset.material,
  };
}

async function open(hash, { width, height, scheme = "light", query = "", phone = width < 640 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, hasTouch: phone, isMobile: phone && width >= 390 });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: `http://localhost:${port}` });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  await pg.goto(`${base}${query}#${hash}`, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  return { ctx, pg, errors };
}

/** One world page at one size and theme. `mutate` runs in the page before it is read, for --self-test. */
async function audit(world, size, scheme, mutate) {
  const where = `${world.id} · ${scheme} · ${size.label}`;
  const { ctx, pg, errors } = await open(`${world.id}/about`, { ...size, scheme });
  await pg.locator("[data-world-hero] :is(button, a[href])").first().waitFor();
  await pg.waitForLoadState("networkidle");
  const attr = world.attribute ?? undefined;
  if (mutate) await pg.evaluate(mutate);
  const r = await pg.evaluate(inspect);
  /* What the world says of itself: the page's words, and the prompt an agent is handed (the rail shows from 1280 up). */
  const said = [{ what: "its page", text: await pg.locator("main").innerText() }];
  const copy = pg.getByRole("button", { name: "Copy prompt" });
  if (size.width >= 1280 && (await copy.isVisible())) {
    await copy.click();
    /* The write is a promise the click starts: read the clipboard until it holds the prompt, up to 3s. */
    const prompt = await pg
      .waitForFunction(() => navigator.clipboard.readText().then((t) => t || null), null, { timeout: 3000, polling: 100 })
      .then((h) => h.jsonValue())
      .catch(() => "");
    said.push({ what: "its Copy prompt", text: prompt });
  }
  for (const { what, text } of said) {
    const hits = claimsIn(world.id, text);
    claim("a world's page and its Copy prompt claim nothing that world may not (NOT_CLAIMS)", hits.length ? `${where}: ${what} says ${hits.map((h) => `"${h}"`).join(", ")}` : null);
  }
  if (size.width >= 1280) claim("a world's Copy prompt can be read back from the clipboard", said.length === 2 && said[1].text ? null : `${where}: ${said.length === 2 ? "the clipboard stayed empty after Copy prompt" : "no Copy prompt in the rail"}`);

  claim("a world page has one main and one h1", r.mains === 1 && r.h1s === 1 ? null : `${where}: ${r.mains} mains, ${r.h1s} h1s`);
  claim("a world's page wears the world: its data-material on <html> (none for Press)", r.material === attr ? null : `${where}: data-material is ${r.material ?? "absent"} (want ${attr ?? "absent"})`);
  claim("the hero block is framed and live: a labelled frame, and a named button or link in it takes focus", r.frames.length > 0 && r.reachable > 0 && r.focusable ? null : `${where}: ${r.frames.length} frames, ${r.reachable} named controls, focus ${r.focusable ? "took" : "did not take"}`);
  /* Plain's Install is link-blue words, and Device's the ink key (its color rule, plans/024: orange is a hand on it, never
     a key's fill). Matte presses ink too, and keep their blue for focus and links. None has an accent fill to
     spend. */
  const fills = ["plain", "device", "matte"].includes(world.id) ? 0 : 1;
  claim("the first screen holds exactly one accent fill (the Install button)", r.first.length === fills ? null : `${where}: ${r.first.length} accent fills on the first screen: ${r.first.join(", ") || "none"} (want ${fills})`);
  claim("a second accent fill on the page sits at least a screen below the first", r.close.length === 0 ? null : `${where}: accent fills within one screen of another: ${r.close.join(", ")}`);
  const want = FOUNDATIONS.map(([key, label]) => ({ label, text: world.foundations[key] }));
  const same = r.cards.length === 5 && want.every((w, i) => r.cards[i].label === w.label && r.cards[i].text === w.text);
  claim("Foundations is five cards, Color, Type, Light, Shape, Motion, each with the world's line from look.ts", same ? null : `${where}: cards ${JSON.stringify(r.cards.map((c) => c.label))} (want ${want.map((w) => w.label).join(", ")}), text ${r.cards.every((c, i) => c.text === want[i]?.text) ? "matches" : "differs from look.ts"}`);
  const parts = ownParts(world).map((id) => `/${publicRoute(`${world.id}/${id}`)}`);
  const got = r.onlyHere;
  const sameSet = got && got.parts.length === parts.length && parts.every((h) => got.parts.includes(h));
  claim("a world page has an Only here section listing the world's abilities from look.ts and exactly its own parts", got && got.abilities.join("|") === world.abilities.join("|") && sameSet ? null : `${where}: ${got ? `abilities ${got.abilities.length} (want ${world.abilities.length}, ${got.abilities.join("|") === world.abilities.join("|") ? "same text" : "text differs from look.ts"}), parts ${JSON.stringify(got.parts)} (want ${JSON.stringify(parts)})` : "no section#only-here[data-only-here]"}`);
  claim("a world page does not scroll sideways at 1440 or 390", r.pageWide ? `${where}: the page scrolls sideways` : null);
  for (const e of errors) claim("a world page throws nothing", `${where}: ${e}`);
  await ctx.close();
  return r;
}

const SIZES = [{ width: 1440, height: 900, label: "1440" }, { width: 390, height: 844, label: "390" }];

/* Every address names itself (plans/audits/shared-fixes.md, S1): the part or page, then the world, then the gallery.
   One tab walks every address in routes() by its hash and reads document.title; systems, the gallery's own
   front page, is the one address titled with the gallery's name alone. `broken` makes every title the bare name. */
const TITLE_CLAIM = "no two addresses share a title, and none in a world is the bare gallery name";
async function titles(list, broken = false) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  if (broken) await ctx.addInitScript(() => Object.defineProperty(Document.prototype, "title", { get: () => "Matter UI Gallery", set() {}, configurable: true }));
  const pg = await ctx.newPage();
  await pg.goto(`${base}#${list[0]}`, { waitUntil: "networkidle" });
  const seen = new Map();
  let last = null;
  for (const route of list) {
    await pg.evaluate((r) => (location.hash = r), route);
    await pg.waitForFunction((prev) => document.title !== prev, last, { timeout: 2500 }).catch(() => {});
    await pg.waitForTimeout(30);
    const title = await pg.evaluate(() => document.title);
    last = title;
    if (title === "Matter UI Gallery" && route !== "systems") claim(TITLE_CLAIM, `#${route} is titled "${title}"`);
    seen.set(title, [...(seen.get(title) ?? []), route]);
  }
  for (const [title, at] of seen) if (at.length > 1) claim(TITLE_CLAIM, `"${title}" on ${at.length} addresses: ${at.slice(0, 4).map((r) => `#${r}`).join(", ")}`);
  claim(TITLE_CLAIM, null);
  await ctx.close();
}

async function openPath(pathname, { width = 1440, height = 900, scheme = "light", phone = width < 640 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, hasTouch: phone, isMobile: phone && width >= 390 });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  await pg.goto(`http://localhost:${port}${pathname}`, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  return { ctx, pg, errors };
}

const RAIL_CLAIM = "from 1024px the list beside the page takes / to its search, filters, restores on Esc, opens on Enter and marks the part on screen";
const FILTER_CLAIM = "the All parts search narrows the names, restores them on Esc and opens the first match on Enter";
const CURRENT_CLAIM = 'the All parts sheet marks the part on screen with aria-current="page"';
const PREV_NEXT_CLAIM = "Previous and Next follow the whole list in its order, across groups, Docs among themselves";
const WALK_CLAIM = "Next, pressed from the first part, reaches the last part";
const SYNONYM_CLAIM = "another name finds the part, best first, says which name on the row, and the count is announced";
const SAME_ORDER_CLAIM = "⌘K and the list give the same parts in the same order, at rest and typed";
const FIRST_CLAIM = "a title that is the query, or its plural, is first, and punctuation alone finds nothing";
const NAMES_CLAIM = "every other name finds its parts, in every world that has them, and a group's name lists its group";
const WHOLE_CLAIM = "on load nothing under the search is sliced: a row or a heading starts clean at the top of the names";
const SHORT_CLAIM = "at 330px high the sheet's current row is not under its foot";
const SHEET_CLAIM = "the phone's sheet opens with the current part in its upper third, and the search not focused";
const ONE_SEARCH_CLAIM = "each page has one search box: the list's from 1024px where it shows, else the header's Search";
const USED_CLAIM = "a Used in or Made with line names at most four pages, each one that exists in the world";
const TOC_CLAIM = "the About page's On this page rail exists at 1440 and not at 390";
const ANCHOR_CLAIM = "an old /<world>#only-here anchor lands on /<world>/about";
const END_CLAIM = "a page with the list beside it does not scroll past its own content";
const BESIDE_CLAIM = "beside a part's column stand only the list of parts on the left from 1024px and On this page on the right from 1240px";

const FULL_APPS = ["/depth/agent-workspace", "/depth/dashboard", "/press/agent-workspace", "/device/agent-workspace"];
const SYNONYM_WANT = [
  ["dropdown", ["Menu > dropdown", "Select > dropdown", "Combobox > dropdown"]],
  ["modal", ["Dialog > modal"]],
  ["toggle", ["Switch > toggle", "Segmented control > toggle"]],
  ["calender", ["Date picker > calendar"]],
  ["calendar", ["Date picker > calendar"]],
  ["otp", ["Code input > otp"]],
  ["slider", ["Slider", "Carousel > slider"]],
  ["stepper", ["Steps > stepper", "Number field > stepper"]],
  ["tags", ["Tag", "Token input > tags"]],
  ["picker date", ["Date picker"]],
  ["drawer", ["Dialog > drawer"]],
  ["spinner", ["Empty and loading states > spinner", "Progress > spinner"]],
  ["upload", ["File drop > upload", "Composer > upload"]],
  ["sidebar", ["App shell > sidebar"]],
  ["calander", ["Date picker > calendar"]],
];
/** A title that is the query, or its plural, is first: the first row, whatever else follows. */
const FIRST_WANT = [["card", "Card"], ["product", "Product"], ["menus", "Menu"], ["Menu", "Menu"], ["tag", "Tag"], ["?", null], ["-", null]];
/** Names a designer or a developer would type, and the parts each must find in every world that has them. */
const NAMES_WANT = {
  popup: "popover dialog menu", loader: "progress states", money: "price number-field", currency: "price number-field",
  profile: "avatar hover-card", multiselect: "token-input combobox", "date range": "date-picker", "pie chart": "breakdown gauge",
  "bottom sheet": "dialog", calander: "date-picker", "alert dialog": "dialog confirm", "aspect ratio": "media", collapsible: "accordion",
  "navigation menu": "header menu", "app bar": "header", menubar: "menu", kebab: "menu", "navigation drawer": "app-shell",
  hamburger: "app-shell", "input otp": "code-input", "data table": "table", "empty state": "states", fab: "button", picker: "select date-picker color-picker",
  listbox: "select", "popup button": "select", "searchable select": "combobox", "tag input": "token-input", "tab bar": "tabs",
  "page control": "pagination carousel", "action sheet": "dialog menu", "activity indicator": "progress states", meter: "gauge context-meter",
  timeline: "checkpoints", logs: "log-view", snippet: "code-block", eyedropper: "color-picker", emoji: "reaction-bar", panel: "card",
  histogram: "distribution", conversion: "funnel", retention: "cohort-grid", "verification code": "code-input", snackbar: "toast",
  "linear progress": "progress", sheet: "dialog", chips: "token-input tag", navigation: "breadcrumb header steps pagination tree app-shell",
  overlays: "popover dialog tooltip",
};

/** The header's All parts sheet, or the phone's menu, open and waiting. */
async function openParts(pg, phone = false) {
  await pg.locator("header").getByRole("button", { name: phone ? "Open navigation menu" : "All parts" }).click();
  const sheet = pg.getByRole("dialog", { name: "All parts" });
  await sheet.getByRole("navigation", { name: "All parts" }).waitFor();
  return sheet;
}

async function checkNavReworkClaims(mutateMap = {}, only = null) {
  /* 1. The search narrows by name, Esc restores without closing the sheet, Enter opens the first match */
  if (!only || only === "rail") {
    const { ctx, pg } = await open("flat/button", { width: 1440, height: 900 });
    const nav = pg.locator('aside nav[aria-label="All parts"]');
    await nav.waitFor();
    const beforeCount = await nav.locator("a[href]").count();
    if (mutateMap.rail) await pg.evaluate(mutateMap.rail);
    const current = await nav.locator('a[aria-current="page"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    await pg.keyboard.press("/");
    const input = nav.locator("input[data-sidebar-filter]");
    const focused = await input.evaluate((el) => document.activeElement === el);
    await input.fill("sel");
    await pg.waitForTimeout(100);
    const filteredCount = await nav.locator("a[href]").count();
    await input.press("Escape");
    await pg.waitForTimeout(100);
    const afterCount = await nav.locator("a[href]").count();
    await input.fill("select");
    await input.press("Enter");
    const opened = await pg.waitForFunction(() => location.pathname === "/depth/select", null, { timeout: 3000 }).then(() => true, () => false);
    /* A picked result leaves no filter behind. */
    const cleared = await pg.waitForFunction(() => document.querySelector("aside input[data-sidebar-filter]").value === "", null, { timeout: 2000 }).then(() => true, () => false);
    const ok = focused && beforeCount > 40 && filteredCount > 0 && filteredCount < beforeCount && afterCount === beforeCount && opened && cleared && current.join() === "/depth/button";
    claim(RAIL_CLAIM, ok ? null : `focused=${focused}, before=${beforeCount}, filtered=${filteredCount}, after=${afterCount}, opened=${opened}, cleared=${cleared}, current=${JSON.stringify(current)}`);
    await ctx.close();
  }

  if (!only || only === "filter") {
    const { ctx, pg } = await open("flat/button", { width: 900, height: 900 });
    const sheet = await openParts(pg, true);
    const nav = sheet.getByRole("navigation", { name: "All parts" });
    const beforeCount = await nav.locator("a[href]").count();
    if (mutateMap.filter) await pg.evaluate(mutateMap.filter);
    await pg.keyboard.press("/");
    const input = nav.locator("input[data-sidebar-filter]");
    const focused = await input.evaluate((el) => document.activeElement === el);
    await input.fill("sel");
    await pg.waitForTimeout(100);
    const filteredCount = await nav.locator("a[href]").count();
    const hasSelect = (await nav.locator('a[href="/depth/select"]').count()) === 1;
    const hidesButton = (await nav.locator('a[href="/depth/button"]').count()) === 0;
    await input.press("Escape");
    await pg.waitForTimeout(100);
    const stays = await sheet.isVisible();
    const afterCount = await nav.locator("a[href]").count();
    await input.fill("select");
    await input.press("Enter");
    const opened = await pg.waitForFunction(() => location.pathname === "/depth/select", null, { timeout: 3000 }).then(() => true, () => false);
    const ok = focused && filteredCount > 0 && filteredCount < beforeCount && hasSelect && hidesButton && stays && afterCount === beforeCount && opened;
    claim(
      FILTER_CLAIM,
      ok ? null : `focused=${focused}, before=${beforeCount}, filtered=${filteredCount}, hasSelect=${hasSelect}, hidesButton=${hidesButton}, stays=${stays}, after=${afterCount}, opened=${opened}`,
    );
    await ctx.close();
  }

  /* 2. aria-current on the part on screen */
  if (!only || only === "current") {
    const checks = [
      ["flat/button", "/depth/button"],
      ["flat/about", "/depth/about"],
      ["device", "/device/button"],
      ["matte/table", "/matte/table"],
    ];
    for (const [route, wantHref] of checks) {
      const { ctx, pg } = await open(route, { width: 900, height: 900 });
      await pg.locator("main h1").first().waitFor();
      const sheet = await openParts(pg, true);
      if (mutateMap.current) await pg.evaluate(mutateMap.current);
      const current = await sheet.locator('a[aria-current="page"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      claim(CURRENT_CLAIM, current.length === 1 && current[0] === wantHref ? null : `${route}: aria-current=${JSON.stringify(current)} (want ["${wantHref}"])`);
      await ctx.close();
    }
  }

  /* 3. Previous and Next follow the whole list: the last of a group steps into the next group */
  if (!only || only === "prevNext") {
    for (const route of ["flat/checkbox", "flat/kbd", "flat/reaction-bar", "device/button", "press/agent", "flat/about"]) {
      const { ctx, pg } = await open(route, { width: 900, height: 900 });
      await pg.locator("main h1").first().waitFor();
      await openParts(pg, true);
      if (mutateMap.prevNext) await pg.evaluate(mutateMap.prevNext);
      const r = await pg.evaluate((apps) => {
        const at = document.querySelector('[role=dialog] a[aria-current="page"]');
        const all = [...document.querySelectorAll("[role=dialog] [data-part-names] section")];
        const docs = at?.closest("section") === all.at(-1);
        const links = all.filter((s) => (s === all.at(-1)) === docs).flatMap((s) => [...s.querySelectorAll("a[href]")])
          .filter((a) => a === at || !apps.includes(a.getAttribute("href")));
        const idx = links.indexOf(at);
        const wantPrev = links[idx - 1]?.getAttribute("href") ?? null;
        const wantNext = links[idx + 1]?.getAttribute("href") ?? null;
        const gotPrev = document.querySelector("[data-prev-page]")?.getAttribute("href") ?? null;
        const gotNext = document.querySelector("[data-next-page]")?.getAttribute("href") ?? null;
        return { idx, wantPrev, wantNext, gotPrev, gotNext };
      }, FULL_APPS);
      const ok = r.idx >= 0 && r.gotPrev === r.wantPrev && r.gotNext === r.wantNext;
      claim(PREV_NEXT_CLAIM, ok ? null : `${route}: ${JSON.stringify(r)}`);
      await ctx.close();
    }
  }

  /* 3b. Next, pressed over and over, gets from the first part to the last */
  if (!only || only === "walk") {
    for (const world of ["matte", "press", "flat"]) {
      const { ctx, pg } = await open(`${world}/button`, { width: 1440, height: 900 });
      const rail = pg.locator("aside [data-part-names] section");
      await rail.first().waitFor();
      const want = await pg.evaluate((apps) => [...document.querySelectorAll("aside [data-part-names] section")].slice(0, -1)
        .flatMap((s) => [...s.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))).filter((h) => !apps.includes(h)), FULL_APPS);
      /* The address changes before the page does: until its file lands, the foot is still the page it opened on. */
      const opened = new URL(pg.url()).pathname;
      const foot = await pg.locator("[data-next-page]").getAttribute("href");
      await pg.locator(`aside a[href="${want[0]}"]`).click();
      await pg.waitForFunction((h) => location.pathname === h, want[0]);
      if (want[0] !== opened) await pg.waitForFunction((h) => document.querySelector("[data-next-page]")?.getAttribute("href") !== h, foot);
      if (mutateMap.walk) await pg.evaluate(mutateMap.walk);
      const seen = [want[0]];
      while (seen.length <= want.length) {
        const next = pg.locator("[data-next-page]");
        const href = await next.getAttribute("href", { timeout: 1500 }).catch(() => null);
        if (!href) break;
        await next.press("Enter"); // a late stage can move the foot from under a pointer
        await pg.waitForFunction((h) => location.pathname === h, href);
        await pg.waitForFunction((h) => document.querySelector("[data-next-page]")?.getAttribute("href") !== h, href);
        seen.push(href);
      }
      const at = want.findIndex((h, i) => seen[i] !== h);
      claim(WALK_CLAIM, at < 0 && seen.length === want.length ? null : `${world}: ${seen.length} of ${want.length} reached, last ${seen.at(-1)}`);
      await ctx.close();
    }
  }

  /* Another name for a part finds it, and ⌘K answers in the same order */
  if (!only || only === "synonym" || only === "order") {
    for (const world of ["matte", "flat"]) {
      const { ctx, pg } = await open(`${world}/button`, { width: 1440, height: 900 });
      const input = pg.locator("aside input[data-sidebar-filter]");
      await input.waitFor();
      const matches = () => pg.locator('aside ul[aria-label="Matches"] a').evaluateAll((els) => els.map((a) => [...a.children].map((c) => c.textContent).join(" > ")));
      const menuRows = () => pg.locator("dialog[open] [role=option], [role=dialog] [role=option]").evaluateAll((els) => els.map((el) => el.innerText.replace("↵", "").trim().replace(/\s*\n\s*/g, " > ")));
      const openMenu = async () => {
        await pg.keyboard.press("Control+k");
        await pg.getByRole("dialog").locator("[role=option]").first().waitFor();
      };
      const closeMenu = async () => {
        await input.page().keyboard.press("Escape");
        if (await pg.getByRole("dialog").count()) await pg.keyboard.press("Escape");
        await pg.getByRole("dialog").waitFor({ state: "detached" });
      };
      if (!only || only === "synonym") {
        for (const [query, want] of SYNONYM_WANT) {
          await input.fill(query);
          await pg.locator('aside ul[aria-label="Matches"] a').first().waitFor({ timeout: 2000 }).catch(() => {});
          await pg.waitForTimeout(150);
          if (mutateMap.synonym) await pg.evaluate(mutateMap.synonym);
          const got = await matches();
          claim(SYNONYM_CLAIM, got.join(" | ") === want.join(" | ") ? null : `${world} "${query}": ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
        }
        await input.fill("dropdown");
        const said = await pg.waitForFunction(() => [...document.querySelectorAll("aside [role=status]")].some((s) => s.textContent === "Three matches for dropdown"), null, { timeout: 2000 }).then(() => true, () => false);
        claim(SYNONYM_CLAIM, said ? null : `${world}: the number of matches is not announced`);
        await input.fill("");
      }
      if (!only || only === "order") {
        for (const query of ["dropdown", "se", "da", "in", "ta", "calender"]) {
          await input.fill(query);
          await pg.locator('aside ul[aria-label="Matches"] a').first().waitFor();
          await pg.waitForTimeout(150); // the list is drawn a beat behind the field
          if (mutateMap.order) await pg.evaluate(mutateMap.order);
          const list = await matches();
          await openMenu();
          await pg.keyboard.type(query);
          await pg.waitForTimeout(150);
          /* ⌘K also answers with other worlds, pages and themes, after the parts. */
          const menu = (await menuRows()).slice(0, list.length);
          claim(SAME_ORDER_CLAIM, menu.join(" | ") === list.join(" | ") ? null : `${world} "${query}": list ${JSON.stringify(list)}, ⌘K ${JSON.stringify(menu)}`);
          await closeMenu();
          await input.fill("");
        }
        const list = await pg.locator("aside [data-part-names] a").evaluateAll((els) => els.map((a) => a.children[0].textContent));
        await openMenu();
        const menu = await pg.getByRole("dialog").locator("[role=option]").evaluateAll((els) => els.map((el) => el.innerText.replace("↵", "").trim()));
        const start = menu.indexOf(list[0]);
        const got = menu.slice(start, start + list.length);
        claim(SAME_ORDER_CLAIM, start >= 0 && got.join() === list.join() ? null : `${world} at rest: differs at ${list.findIndex((t, i) => got[i] !== t)} (${got.length} of ${list.length})`);
        await closeMenu();
      }
      await ctx.close();
    }
  }

  if (!only || only === "first" || only === "names") {
    for (const world of mutateMap.first || mutateMap.names ? [WORLDS.find((w) => w.id === "matte")] : WORLDS) {
      const { ctx, pg } = await open(`${world.id}/button`, { width: 1440, height: 900 });
      const input = pg.locator("aside input[data-sidebar-filter]");
      await input.waitFor();
      const have = await pg.locator("aside [data-part-names] a").evaluateAll((els) => els.map((a) => a.getAttribute("href").split("/").at(-1)));
      const find = async (query) => {
        await input.fill("");
        await input.fill(query);
        await pg.waitForTimeout(120); // the list is drawn a beat behind the field
      };
      const titles = () => pg.locator('aside ul[aria-label="Matches"] a').evaluateAll((els) => els.map((a) => a.children[0].textContent));
      if (!only || only === "first") {
        for (const [query, want] of FIRST_WANT) {
          await find(query);
          if (mutateMap.first) await pg.evaluate(mutateMap.first);
          const got = await titles();
          claim(FIRST_CLAIM, (want === null ? !got.length : got[0] === want) ? null : `${world.id} "${query}": ${got.length} matches, ${JSON.stringify(got.slice(0, 3))}`);
        }
      }
      if (!only) {
        /* An accent is folded away, not read as nothing. */
        await find("e");
        const plain = (await titles()).join();
        await find("é");
        claim(FIRST_CLAIM, (await titles()).join() === plain ? null : `${world.id}: "é" does not answer as "e"`);
      }
      if (!only || only === "names") {
        for (const [query, ids] of Object.entries(NAMES_WANT)) {
          await find(query);
          if (mutateMap.names) await pg.evaluate(mutateMap.names);
          const got = await pg.locator('aside ul[aria-label="Matches"] a').evaluateAll((els) => els.map((a) => a.getAttribute("href").split("/").at(-1)));
          const missing = ids.split(" ").filter((id) => id && have.includes(id) && !got.includes(id));
          claim(NAMES_CLAIM, !missing.length ? null : `${world.id} "${query}": missing ${missing.join(", ")} of ${got.slice(0, 6).join(", ")}`);
          if (mutateMap.names) break;
        }
      }
      await ctx.close();
    }
  }

  /* The list and the sheet open on a whole row or heading */
  if (!only || only === "whole") {
    const routes = ["matte/menu", "flat/slider", "press/tooltip", "rack/table", "heat/date-picker", "device/toast", "plain/tree", "matte/card", "flat/settings", "press/combobox"];
    for (const route of mutateMap.whole ? routes.slice(0, 1) : routes) {
      for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
        const phone = width < 640;
        const { ctx, pg } = await open(route, { width, height, phone });
        await pg.locator("main h1").first().waitFor();
        const scope = phone ? await openParts(pg, true) : pg.locator("aside");
        await scope.locator('a[aria-current="page"]').waitFor();
        await pg.waitForTimeout(phone ? 700 : 150);
        if (mutateMap.whole) await pg.evaluate(mutateMap.whole);
        const cut = await scope.locator("[data-part-names]").evaluate((view) => {
          const top = view.getBoundingClientRect().top;
          return [...view.querySelectorAll("li, h2:not(.sr-only), h3:not(.sr-only), h4:not(.sr-only)")]
            .filter((el) => el.getBoundingClientRect().top < top - 1 && el.getBoundingClientRect().bottom > top + 1)
            .map((el) => el.textContent);
        });
        claim(WHOLE_CLAIM, cut.length ? `${route} at ${width}: ${cut.join(", ")} cut` : null);
        await ctx.close();
      }
    }
  }

  if (!only || only === "short") {
    for (const route of ["matte/menu", "device/slider"]) {
      const { ctx, pg } = await open(route, { width: 390, height: 330, phone: true });
      await pg.locator("main h1").first().waitFor();
      const sheet = await openParts(pg, true);
      await pg.waitForTimeout(700);
      if (mutateMap.short) await pg.evaluate(mutateMap.short);
      /* What is drawn at the middle of the row is the row. */
      const clear = await sheet.locator('a[aria-current="page"]').evaluate((a) => {
        const r = a.getBoundingClientRect();
        return [r.top + 2, r.bottom - 2].every((y) => a.contains(document.elementFromPoint(r.left + r.width / 2, y)));
      });
      claim(SHORT_CLAIM, clear ? null : `${route}: the current row is covered or out of sight`);
      await ctx.close();
    }
  }

  /* The phone's sheet opens where you are */
  if (!only || only === "sheet") {
    for (const route of ["matte/menu", "flat/slider", "press/tooltip", "rack/table"]) {
      const { ctx, pg } = await open(route, { width: 390, height: 844, phone: true });
      await pg.locator("main h1").first().waitFor();
      const sheet = await openParts(pg, true);
      await pg.waitForTimeout(700);
      if (mutateMap.sheet) await pg.evaluate(mutateMap.sheet);
      const r = await sheet.evaluate((el) => {
        const view = el.querySelector("[data-part-names]");
        const on = view.querySelector('a[aria-current="page"]').getBoundingClientRect();
        const box = view.getBoundingClientRect();
        return { at: ((on.top + on.bottom) / 2 - box.top) / box.height, typing: document.activeElement?.tagName === "INPUT", shown: on.bottom <= innerHeight };
      });
      claim(SHEET_CLAIM, r.at > 0 && r.at <= 0.34 && r.shown && !r.typing ? null : `${route}: ${JSON.stringify(r)}`);
      await ctx.close();
    }
  }

  /* One search box a page */
  if (!only || only === "oneSearch") {
    for (const [route, width, listed] of [
      ["flat/button", 1440, true], ["matte/table", 1024, true], ["heat/blocks", 1440, true], ["device/about", 1440, true],
      ["flat/button", 900, false], ["matte/table", 390, false], ["systems", 1440, false], ["showcase", 1440, false],
    ]) {
      const { ctx, pg } = await open(route, { width, height: 900 });
      await pg.locator("main h1").first().waitFor({ state: "attached" });
      await pg.locator("header").first().waitFor();
      if (mutateMap.oneSearch) await pg.evaluate(mutateMap.oneSearch);
      const seen = (selector) => pg.locator(selector).evaluateAll((els) => els.filter((el) => el.getClientRects().length).length);
      const inHeader = await seen('header [data-header-search] button');
      const inRail = await seen("aside input[data-sidebar-filter]");
      const everything = await seen('aside button[aria-label="Search everything"]');
      const ok = listed ? inHeader === 0 && inRail === 1 && everything === 1 : inHeader === 1 && inRail === 0;
      claim(ONE_SEARCH_CLAIM, ok ? null : `${route} at ${width}: header ${inHeader}, rail ${inRail}, Search everything ${everything}`);
      if (listed && ok) {
        await pg.locator('aside button[aria-label="Search everything"]').click();
        const opened = await pg.getByRole("dialog").waitFor({ timeout: 2000 }).then(() => true, () => false);
        claim(ONE_SEARCH_CLAIM, opened ? null : `${route} at ${width}: Search everything opens nothing`);
      }
      await ctx.close();
    }
  }

  /* Used in and Made with point only at pages that exist */
  if (!only || only === "used") {
    for (const world of mutateMap.used ? [WORLDS.find((w) => w.id === "matte")] : WORLDS) {
      const { ctx, pg } = await open(`${world.id}/button`, { width: 1440, height: 900 });
      await pg.locator("aside [data-part-names] a").first().waitFor();
      const hrefs = await pg.locator("aside [data-part-names] a").evaluateAll((els) => els.map((a) => a.getAttribute("href")));
      /* Docs is the last section, and some of its pages are the gallery's own. */
      const parts = await pg.locator("aside [data-part-names] section").evaluateAll((els) => els.slice(0, -1).flatMap((s) => [...s.querySelectorAll("a")].map((a) => a.getAttribute("href"))));
      let lines = 0;
      for (const href of parts.filter((h) => !FULL_APPS.includes(h))) {
        /* Followed in the list, as a reader would, so the page is not loaded anew each time. */
        await pg.locator(`aside [data-part-names] a[href="${href}"]`).evaluate((a) => a.click());
        await pg.waitForFunction((h) => location.pathname === h && document.querySelector(`aside a[aria-current="page"]`)?.getAttribute("href") === h && document.querySelector("main h1"), href);
        if (mutateMap.used) await pg.evaluate(mutateMap.used);
        const line = await pg.evaluate(() => {
          const nav = document.querySelector("main [data-used-in]");
          return nav && { label: nav.getAttribute("aria-label"), to: [...nav.querySelectorAll("a")].map((a) => a.getAttribute("href")) };
        });
        if (!line) continue;
        lines++;
        const bad = line.to.filter((h) => !hrefs.includes(h));
        const ok = !bad.length && line.to.length >= 1 && line.to.length <= 4 && ["Used in", "Made with"].includes(line.label);
        claim(USED_CLAIM, ok ? null : `${href}: ${JSON.stringify(line)}`);
        if (mutateMap.used) break;
      }
      claim(USED_CLAIM, lines ? null : `${world.id}: no page draws a line`);
      await ctx.close();
    }
  }

  /* 4. The About page's rail exists at 1440 and not at 390 */
  if (!only || only === "toc") {
    for (const route of ["flat/about", "device/about"]) {
      const d = await open(route, { width: 1440, height: 900 });
      await d.pg.locator("main h2").first().waitFor();
      await d.pg.waitForTimeout(150);
      if (mutateMap.tocDesktop) await d.pg.evaluate(mutateMap.tocDesktop);
      const desktopToc = await d.pg.locator('nav[aria-label="On this page"]').count();
      const desktopLinks = await d.pg.locator('nav[aria-label="On this page"] a').count();
      const desktopRight = await d.pg.evaluate(() => {
        const toc = document.querySelector('nav[aria-label="On this page"]');
        const main = document.querySelector("main");
        if (!toc || !main) return false;
        return toc.getBoundingClientRect().left >= main.getBoundingClientRect().right - 4;
      });
      await d.ctx.close();

      const p = await open(route, { width: 390, height: 844 });
      await p.pg.locator("main h1").first().waitFor();
      await p.pg.waitForTimeout(150);
      if (mutateMap.tocPhone) await p.pg.evaluate(mutateMap.tocPhone);
      const phoneToc = await p.pg.locator('nav[aria-label="On this page"]').count();
      await p.ctx.close();

      claim(
        TOC_CLAIM,
        desktopToc === 1 && desktopLinks > 0 && desktopRight && phoneToc === 0
          ? null
          : `${route}: 1440 toc=${desktopToc} (${desktopLinks} links, onRight=${desktopRight}), 390 toc=${phoneToc}`,
      );
    }
  }

  /* 5. Old /<world>#only-here anchor lands on /<world>/about */
  if (!only || only === "anchor") {
    for (const [startPath, wantPath] of [["/depth#only-here", "/depth/about"], ["/press#only-here", "/press/about"]]) {
      const { ctx, pg } = await openPath(startPath, { width: 1440, height: 900 });
      await pg.locator("section#only-here[data-only-here]").waitFor({ timeout: 5000 }).catch(() => {});
      if (mutateMap.anchor) await pg.evaluate(mutateMap.anchor);
      const r = await pg.evaluate(() => ({
        pathname: location.pathname,
        hash: location.hash,
        hasOnlyHere: !!document.querySelector("section#only-here[data-only-here]"),
      }));
      claim(
        ANCHOR_CLAIM,
        r.pathname === wantPath && r.hash === "#only-here" && r.hasOnlyHere
          ? null
          : `${startPath}: landed on ${JSON.stringify(r)} (want ${wantPath}#only-here)`,
      );
      await ctx.close();
    }
  }

  /* Nothing in the list beside the page stretches the document */
  if (!only || only === "end") {
    for (const route of ["press/blocks", "rack/cart", "device/agent-mark", "heat/showcase"]) {
      for (const [width, scheme] of [[1440, "light"], [1440, "dark"], [1024, "light"]]) {
        const { ctx, pg } = await open(route, { width, height: 900, scheme });
        await pg.locator('aside nav[aria-label="All parts"] a[href]').first().waitFor();
        await pg.locator("main h1").first().waitFor();
        await pg.waitForTimeout(150);
        if (mutateMap.end) await pg.evaluate(mutateMap.end);
        /* The body's box ends with what is laid out in it; a stray positioned word does not move it. */
        const past = await pg.evaluate(() => Math.round(document.documentElement.scrollHeight - Math.max(innerHeight, document.body.getBoundingClientRect().bottom + scrollY)));
        claim(END_CLAIM, past <= 1 ? null : `${route} at ${width}, ${scheme}: ${past}px past the last content`);
        await ctx.close();
      }
    }
  }

  /* 6. Beside the column: the list from 1024px, On this page from 1240px, and nothing else */
  if (!only || only === "beside") {
    for (const route of ["flat/details", "device/button"]) {
      for (const [width, want] of [[900, ""], [1100, "left ASIDE Library"], [1440, "left ASIDE Library, right ASIDE Page rail"]]) {
        const { ctx, pg } = await open(route, { width, height: 900 });
        await pg.locator("main h1").first().waitFor();
        if (width >= 1240) await pg.locator('nav[aria-label="On this page"]').waitFor();
        await pg.waitForTimeout(150);
        if (mutateMap.beside) await pg.evaluate(mutateMap.beside);
        const beside = await pg.evaluate(() => {
          const main = document.querySelector("main");
          const column = main.parentElement;
          const at = column.getBoundingClientRect();
          return [...column.parentElement.children]
            .filter((el) => el !== column && el.getClientRects().length)
            .map((el) => {
              const box = el.getBoundingClientRect();
              const side = box.right <= at.left ? "left" : box.left >= at.right ? "right" : "over";
              return `${side} ${el.tagName} ${el.getAttribute("aria-label") ?? ""}`.trim();
            })
            .join(", ");
        });
        claim(BESIDE_CLAIM, beside === want ? null : `${route} at ${width}: "${beside}", want "${want}"`);
        await ctx.close();
      }
    }
  }
}

/* ---------- every count of worlds is the number of worlds ---------- */
const COUNT_CLAIM = "every count of worlds said on the home page, Compare worlds and in the README is the number of worlds";
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** The counts a text gives for the worlds ("seven worlds", "8 worlds", "all eight"), as numbers. */
const countsIn = (text) =>
  [...text.matchAll(new RegExp(`\\b(?:(${NUMBERS.join("|")}|\\d+)\\s+worlds\\b|all\\s+(${NUMBERS.join("|")}|\\d+)(?=\\s*(?:[.,;:]|$)))`, "gi"))].map((m) => {
    const n = (m[1] ?? m[2]).toLowerCase();
    return NUMBERS.includes(n) ? NUMBERS.indexOf(n) : Number(n);
  });
if (countsIn("Eight worlds, all 8.").join() !== "8,8") {
  console.error("worlds: countsIn misses a count.");
  process.exit(1);
}
function countClaim(where, text, needed = true) {
  const got = countsIn(text);
  claim(COUNT_CLAIM, (needed && !got.length) || got.some((n) => n !== WORLDS.length) ? `${where}: says ${JSON.stringify(got)}, there are ${WORLDS.length}` : null);
}
async function counts(mutate) {
  for (const [route, ready] of [["systems", "main h1"], ["compare-worlds", "main h1"]]) {
    const { ctx, pg } = await open(route, { width: 1440, height: 900 });
    await pg.locator(ready).first().waitFor();
    await pg.waitForLoadState("networkidle");
    if (mutate) await pg.evaluate(mutate);
    /* Compare worlds says its count only in some views, so none is a pass there. */
    countClaim(`#${route}`, await pg.evaluate(() => `${document.querySelector("main").innerText}\n${[...document.querySelectorAll("main [aria-label]")].map((e) => e.getAttribute("aria-label")).join("\n")}`), route === "systems");
    await ctx.close();
  }
  countClaim("README.md", fs.readFileSync(path.join(here, "..", "..", "README.md"), "utf8"));
}
const HOME_CLAIM = "the home page shows every world in its own look, each linking to its About page, and one slider moves them all";
/** The home page at one size. `mutate` runs in the page before it is read, for --self-test. */
async function home(size, mutate) {
  const { ctx, pg, errors } = await open("systems", { ...size });
  await pg.locator("main ul[aria-label=Worlds] > li").first().waitFor();
  await pg.waitForLoadState("networkidle");
  if (mutate) await pg.evaluate(mutate);
  const read = () => pg.evaluate(() => ({
    panels: [...document.querySelectorAll("main ul[aria-label=Worlds] > li")].map((li) => {
      const slider = li.querySelector("[role=slider], input[type=range]");
      return {
        name: li.querySelector("h3")?.textContent.trim(),
        href: li.querySelector("h3 a[href]")?.getAttribute("href"),
        look: li.querySelector("[data-compare-world]")?.getAttribute("data-material") ?? null,
        value: slider?.getAttribute("aria-valuenow") ?? slider?.value,
        parts: Boolean(slider && li.querySelector("[role=switch]") && li.querySelector("button:not([role=switch])")),
      };
    }),
    row: [...document.querySelectorAll("main [role=group][aria-label=World] button")].map((b) => b.textContent.trim()),
    wide: document.documentElement.scrollWidth > innerWidth,
  }));
  const r = await read();
  const ok = r.panels.length === WORLDS.length && r.panels.every((p, i) =>
    p.name === WORLDS[i].name && p.href === `/${publicRoute(`${WORLDS[i].id}/about`)}` && (p.look ?? "press") === WORLDS[i].id && p.parts);
  claim(HOME_CLAIM, ok ? null : `${size.label}: ${JSON.stringify(r.panels)}`);
  await pg.locator("main ul[aria-label=Worlds] > li").first().locator("[role=slider], input[type=range]").first().press("ArrowRight");
  const values = (await read()).panels.map((p) => p.value);
  claim(HOME_CLAIM, values[0] !== r.panels[0]?.value && new Set(values).size === 1 ? null : `${size.label}: one step from ${r.panels[0]?.value} left the sliders at ${values.join(", ")}`);
  claim("the home page's world row names every world in order", r.row.join(",") === WORLDS.map((w) => w.name).join(",") ? null : `${size.label}: ${JSON.stringify(r.row)}`);
  claim("the home page does not scroll sideways", r.wide ? `${size.label}: the page scrolls sideways` : null);
  for (const e of errors) claim("the home page throws nothing", `${size.label}: ${e}`);
  await ctx.close();
}
if (selfTest) {
  /* The titles: every one the bare gallery name again, as every world page was before S1. */
  await titles(["press", "press/button", "press/about", "heat/slider"], true);
  const titleCaught = (claims.get(TITLE_CLAIM) ?? []).length > 0;
  console.log(`${titleCaught ? "✓" : "✗"} self-test: "${TITLE_CLAIM.slice(0, 60)}…" ${titleCaught ? "is caught" : "is MISSED"}`);
  if (!titleCaught) { await browser.close(); server.close(); console.error("\nworlds --self-test: every page titled with the bare gallery name went unseen."); process.exit(1); }
  claims.clear();

  /* Each break is a defect one claim must name: a second fill on the first screen, a missing Foundations card, a wrong
     line on a card, a page wider than the screen, an old claim back on Device's page or in its prompt. The world is
     Press at 1440 unless the break names another. */
  const NOT = "a world's page and its Copy prompt claim nothing that world may not (NOT_CLAIMS)";
  const breaks = [
    ["the first screen holds exactly one accent fill (the Install button)", () => { const d = document.createElement("div"); d.style.cssText = "position:absolute;top:80px;left:8px;width:120px;height:40px;background:var(--accent)"; document.querySelector("main").append(d); }],
    ["the first screen holds exactly one accent fill (the Install button)", () => { const d = document.createElement("div"); d.style.cssText = "position:absolute;top:80px;left:8px;width:120px;height:40px;background:var(--flat-action)"; document.querySelector("main").append(d); }, "flat"],
    ["Foundations is five cards, Color, Type, Light, Shape, Motion, each with the world's line from look.ts", () => document.querySelector("section#foundations li").remove()],
    ["Foundations is five cards, Color, Type, Light, Shape, Motion, each with the world's line from look.ts", () => { document.querySelector("section#foundations li p").textContent = "Made up."; }],
    ["a world page has an Only here section listing the world's abilities from look.ts and exactly its own parts", () => document.querySelector("[data-only-here-abilities] li").remove()],
    ["a world page has an Only here section listing the world's abilities from look.ts and exactly its own parts", () => { const a = document.createElement("a"); a.href = "#not-mine"; const li = document.createElement("li"); li.append(a); const ul = document.createElement("ul"); ul.setAttribute("data-only-here-parts", ""); ul.append(li); document.querySelector("section#only-here").append(ul); }],
    ["a world page does not scroll sideways at 1440 or 390", () => { const d = document.createElement("div"); d.style.cssText = "width:3000px;height:4px"; document.querySelector("main").append(d); }],
    ["the hero block is framed and live: a labelled frame, and a named button or link in it takes focus", () => document.querySelectorAll("[data-world-hero] :is(button, a[href])").forEach((el) => el.remove())],
    [NOT, () => { document.querySelector("section#foundations li p").textContent = "A cool aluminium body, orange as its own accent."; }, "device"],
    [NOT, () => { const write = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => write(`${t} Dark LCD screens for panels and overlays.`); }, "device"],
  ];
  let missed = 0;
  for (const [name, mutate, id = "press"] of breaks) {
    claims.clear();
    await audit(WORLDS.find((w) => w.id === id), SIZES[0], "light", mutate);
    const caught = (claims.get(name) ?? []).length > 0;
    if (!caught) missed++;
    console.log(`${caught ? "✓" : "✗"} self-test: "${name.slice(0, 60)}…" ${caught ? "is caught" : "is MISSED"}`);
  }

  /* Self-test the new nav-rework claims with targeted DOM faults. */
  const navBreaks = [
    [FILTER_CLAIM, "filter", { filter: () => window.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); } }, true) }],
    [CURRENT_CLAIM, "current", { current: () => document.querySelectorAll('[role=dialog] a[aria-current="page"]').forEach((el) => el.removeAttribute("aria-current")) }],
    [PREV_NEXT_CLAIM, "prevNext", { prevNext: () => { const p = document.querySelector("[data-prev-page]"); if (p) p.setAttribute("href", "/wrong"); } }],
    [TOC_CLAIM, "toc", { tocPhone: () => { const n = document.createElement("nav"); n.setAttribute("aria-label", "On this page"); document.body.append(n); } }],
    [TOC_CLAIM, "toc", { tocDesktop: () => document.querySelectorAll('nav[aria-label="On this page"]').forEach((el) => el.remove()) }],
    [ANCHOR_CLAIM, "anchor", { anchor: () => document.querySelector("section#only-here")?.remove() }],
    [WALK_CLAIM, "walk", { walk: () => new MutationObserver(() => { if (location.pathname.endsWith("/input")) document.querySelector("[data-next-page]")?.removeAttribute("data-next-page"); }).observe(document.body, { subtree: true, childList: true, attributes: true }) }],
    [SYNONYM_CLAIM, "synonym", { synonym: () => { document.querySelector('aside ul[aria-label="Matches"] a span').textContent = "Nope"; } }],
    [SAME_ORDER_CLAIM, "order", { order: () => { const ul = document.querySelector('aside ul[aria-label="Matches"]'); if (ul.children.length > 1) ul.prepend(ul.lastElementChild); } }],
    [SHEET_CLAIM, "sheet", { sheet: () => { document.querySelector("[role=dialog] [data-part-names]").scrollTop = 0; } }],
    [ONE_SEARCH_CLAIM, "oneSearch", { oneSearch: () => document.querySelector("[data-header-search]")?.classList.remove("min-[1024px]:hidden") }],
    [USED_CLAIM, "used", { used: () => document.querySelector("main [data-used-in] a")?.setAttribute("href", "/matte/nope") }],
    [FIRST_CLAIM, "first", { first: () => { const a = document.querySelector('aside ul[aria-label="Matches"] a span'); if (a) a.textContent = "Nope"; } }],
    [NAMES_CLAIM, "names", { names: () => document.querySelectorAll('aside ul[aria-label="Matches"] a').forEach((a) => a.setAttribute("href", "/matte/nope")) }],
    [WHOLE_CLAIM, "whole", { whole: () => { document.querySelector("aside [data-part-names]").scrollTop += 9; } }],
    [SHORT_CLAIM, "short", { short: () => { document.querySelector("[role=dialog] [data-part-names]").scrollTop = 0; } }],
    [END_CLAIM, "end", { end: () => { const names = document.querySelector('aside nav[aria-label="All parts"] .overflow-y-auto'); names.classList.remove("relative"); [...names.querySelectorAll("li")].at(-1).append(Object.assign(document.createElement("span"), { className: "sr-only", textContent: "a hidden word" })); } }],
    [RAIL_CLAIM, "rail", { rail: () => document.querySelectorAll('aside a[aria-current="page"]').forEach((el) => el.removeAttribute("aria-current")) }],
    [BESIDE_CLAIM, "beside", { beside: () => document.querySelector("main").parentElement.after(document.createElement("aside"), Object.assign(document.createElement("aside"), { textContent: "rail" })) }],
  ];
  for (const [name, only, mutateMap] of navBreaks) {
    claims.clear();
    await checkNavReworkClaims(mutateMap, only);
    const caught = (claims.get(name) ?? []).length > 0;
    if (!caught) missed++;
    console.log(`${caught ? "✓" : "✗"} self-test: "${name.slice(0, 60)}…" ${caught ? "is caught" : "is MISSED"}`);
  }

  /* The home page: a panel in another world's look, a panel with no link, and a panel that no longer moves with the rest. */
  const homeBreaks = [
    () => document.querySelector('[data-compare-world="heat"]').setAttribute("data-material", "rack"),
    () => document.querySelector("main ul[aria-label=Worlds] > li:last-child h3 a").removeAttribute("href"),
    () => { const li = document.querySelector("main ul[aria-label=Worlds] > li:last-child"); li.firstElementChild.style.display = "none"; li.prepend(li.firstElementChild.cloneNode(true)); },
  ];
  for (const mutate of homeBreaks) {
    claims.clear();
    await home(SIZES[0], mutate);
    const caught = (claims.get(HOME_CLAIM) ?? []).length > 0;
    if (!caught) missed++;
    console.log(`${caught ? "✓" : "✗"} self-test: "${HOME_CLAIM.slice(0, 60)}…" ${caught ? "is caught" : "is MISSED"}`);
  }

  claims.clear();
  await counts(() => { document.querySelector("main h1").textContent = "Eight worlds, one set of parts"; });
  const countCaught = (claims.get(COUNT_CLAIM) ?? []).length > 0;
  if (!countCaught) missed++;
  console.log(`${countCaught ? "✓" : "✗"} self-test: "${COUNT_CLAIM.slice(0, 60)}…" ${countCaught ? "is caught" : "is MISSED"}`);

  await browser.close();
  server.close();
  if (missed) { console.error(`\nworlds --self-test: ${missed} injected break${missed === 1 ? "" : "s"} went unseen.`); process.exit(1); }
  console.log(`\nworlds --self-test: all ${breaks.length + navBreaks.length + homeBreaks.length + 1} injected breaks are caught.`);
  process.exit(0);
}

/* ---------- every world, every size, both themes (/<world>/about) ---------- */
const seen = new Map();
for (const world of WORLDS) for (const size of SIZES) for (const scheme of ["light", "dark"]) {
  const r = await audit(world, size, scheme);
  if (size.label === "1440" && scheme === "light") seen.set(world.id, r.frames.join("|"));
}
claim("each world's /about opens on its own block (a different hero frame each)", new Set(seen.values()).size === WORLDS.length ? null : `hero frames per world: ${JSON.stringify([...seen])}`);

/* ---------- every world opens on Button ---------- */
for (const world of WORLDS) {
  const { ctx, pg, errors } = await open(world.id, { width: 1440, height: 900 });
  await pg.locator("main h1").first().waitFor();
  await pg.waitForLoadState("networkidle");
  const r = await pg.evaluate(() => ({
    h1: document.querySelector("main h1")?.textContent?.trim() ?? "",
    current: document.querySelector('nav[aria-label="Page path"] [aria-current="page"]')?.textContent?.trim() ?? "",
  }));
  claim(
    "each world opens on Button, named as the current page",
    r.h1 === "Button" && r.current === "Button" ? null : `/${publicRoute(world.id)}: h1="${r.h1}", current="${r.current}"`,
  );
  for (const e of errors) claim("a world page throws nothing", `/${world.id}: ${e}`);
  await ctx.close();
}

/* ---------- 320 wide ---------- */
for (const world of WORLDS) for (const scheme of ["light", "dark"]) {
  const { ctx, pg } = await open(`${world.id}/about`, { width: 320, height: 640, scheme, phone: true });
  await pg.locator("[data-world-hero] :is(button, a[href])").first().waitFor();
  await pg.waitForLoadState("networkidle");
  const wide = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  claim("a world page does not scroll sideways at 1440 or 390", wide > 0 ? `${world.id} · ${scheme} · 320: the page is ${wide}px wider than the screen` : null);
  await ctx.close();
}

let menuReference;
/* ---------- a world is closed at rest, lists all parts, and wears only its world ---------- */
for (const world of WORLDS) {
  for (const sub of ["", "/about", "/components", "/button"]) {
    const { ctx, pg, errors } = await open(`${world.id}${sub}`, { width: 1440, height: 900 });
    await pg.locator("main h1").first().waitFor({ state: "attached" });
    await pg.waitForLoadState("networkidle");
    const r = await pg.evaluate((id) => {
      const others = ["press", "flat", "device", "plain", "rack", "heat", "matte"].filter((w) => w !== id);
      if (id !== "flat") others.push("depth");
      const links = [...document.querySelectorAll("a[href]")];
      /* The components wall's row of worlds is the one way across, so its links are read apart. */
      const row = document.querySelector('main nav[aria-label="World"]');
      const hrefs = links.filter((a) => !row?.contains(a)).map((a) => a.getAttribute("href"));
      const current = document.querySelectorAll('[aria-current="page"]').length;
      return {
        foreign: hrefs.filter((h) => others.some((w) => h === `/${w}` || h.startsWith(`/${w}/`) || h === `#${w}` || h.startsWith(`#${w}/`))),
        row: row ? [...row.querySelectorAll("a")].map((a) => `${a.getAttribute("href")}${a.getAttribute("aria-current") === "page" ? " (here)" : ""}`) : null,
        home: hrefs.includes("/") || hrefs.includes("/systems/") || hrefs.includes("https://matterui.dev/systems/"),
        sidebar: document.querySelector('nav[aria-label="Components"]') !== null,
        allParts: [...document.querySelectorAll('aside nav[aria-label="All parts"]')].filter((n) => n.getClientRects().length && n.querySelectorAll("a[href]").length > 40).length === 1,
        markedCurrent: current > 0,
        material: document.documentElement.dataset.material ?? "press",
      };
    }, world.id);
    const where = `/${world.id}${sub}`;
    const wantRow = sub === "/components" ? WORLDS.map((w) => `/${publicRoute(w.id)}/components${w.id === world.id ? " (here)" : ""}`) : null;
    claim("only the components wall has a row of worlds, naming all of them in order with its own marked", JSON.stringify(r.row) === JSON.stringify(wantRow) ? null : `${where}: ${JSON.stringify(r.row)}`);
    claim("a world's pages link to no other world at rest, and Home is the way out", r.foreign.length === 0 && r.home ? null : `${where}: links to ${JSON.stringify(r.foreign)}, Home ${r.home ? "present" : "missing"}`);
    claim(
      "a world's pages draw no component sidebar, list all parts beside them, mark the current page, and wear only their world",
      !r.sidebar && r.allParts && r.markedCurrent && r.material === world.id
        ? null
        : `${where}: sidebar=${r.sidebar}, allParts=${r.allParts}, markedCurrent=${r.markedCurrent}, material=${r.material}`,
    );
    if (sub === "/button") {
      await pg.emulateMedia({ reducedMotion: "reduce" });
      await pg.locator('header button[aria-label*="switch world"]').first().click();
      const panel = pg.locator('[data-popover-surface][aria-label="Switch world"]');
      await panel.locator('[data-world-option]:not([aria-current])').first().hover();
      const menu = await panel.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const pad = parseFloat(style.paddingLeft);
        const radius = Math.max(0, parseFloat(style.borderTopLeftRadius) - pad);
        const rows = [...el.querySelectorAll("[data-world-option]")].map((row) => {
          const box = row.getBoundingClientRect();
          const [title, description] = row.firstElementChild.children;
          return {
            left: box.left - rect.left, right: rect.right - box.right, height: box.height,
            radius: parseFloat(getComputedStyle(row).borderTopLeftRadius),
            x: title.getBoundingClientRect().x, descriptionX: description.getBoundingClientRect().x,
          };
        });
        return { rows, pad, radius, tick: el.querySelector('[aria-current] svg').getBoundingClientRect().x,
          top: el.querySelector("a").getBoundingClientRect().top - rect.top,
          bottom: rect.bottom - el.querySelector("li:last-child a").getBoundingClientRect().bottom };
      });
      const { rows, pad, radius, tick, top, bottom } = menu;
      menuReference ??= { x: rows[0].x, height: rows[0].height, tick };
      const ref = menuReference;
      const report = where + " " + JSON.stringify(menu);
      claim("world menu highlights have equal insets on all four sides",
        top === pad && bottom === pad && rows.every(r => r.left === pad && r.right === pad) ? null : report);
      claim("world menu row corners follow the panel radius less padding",
        rows.every(r => Math.abs(r.radius - radius) <= 1) ? null : report);
      claim("world menu text, ticks and row heights align across all seven worlds",
        rows.length === WORLDS.length && tick === ref.tick &&
        rows.every(r => r.x === ref.x && r.descriptionX === ref.x && r.height === ref.height) ? null : report);
    }
    for (const e of errors) claim("a world page throws nothing", `${where}: ${e}`);
    await ctx.close();
  }
}

/* ---------- All parts search, aria-current, prev/next, what stands beside a part, the rail and old #only-here anchors ---------- */
await checkNavReworkClaims();

/* ---------- the phone's world switcher sheet ---------- */
{
  /* The home page's picker is its world row, so the sheet is opened from another of the gallery's pages. */
  const { ctx, pg } = await open("changelog", { width: 390, height: 844 });
  await pg.locator("header button[aria-label*='switch world']").first().tap();
  const panel = pg.locator("[role=dialog]");
  await panel.waitFor();
  const menu = await panel.evaluate((el) => {
    const worlds = el.querySelector('ul[aria-label="Worlds"]');
    const spaces = el.querySelector('ul[aria-label="Spaces"]');
    return {
      hrefs: worlds ? [...worlds.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) : [],
      noSpaces: !spaces,
      fits: el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
    };
  });
  claim(
    "the phone switcher sheet lists all seven worlds (/press, /depth, /device, /plain, /rack, /heat, /matte) cleanly with no duplicated Spaces",
    menu.hrefs.join(",") === WORLDS.map((w) => `/${publicRoute(w.id)}`).join(",") && menu.noSpaces && menu.fits ? null : `sheet: ${JSON.stringify(menu)}`,
  );
  await ctx.close();
}

/* ---------- the home page ---------- */
for (const size of SIZES) await home(size);

await counts();

/* ---------- every address's title ---------- */
await titles(routes());

/* ---------- llms.txt ---------- */
{
  const text = fs.readFileSync(path.join(dist, "llms.txt"), "utf8");
  const worlds = /^## Worlds\n([\s\S]*?)(?=^## )/m.exec(text)?.[1] ?? "";
  const names = [...worlds.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  claim("llms.txt has a Worlds section with every world", names.join(",") === WORLDS.map((w) => w.name).join(",") ? null : `Worlds section headings: ${JSON.stringify(names)}`);
  const full = fs.existsSync(path.join(dist, "llms-full.txt")) ? fs.readFileSync(path.join(dist, "llms-full.txt"), "utf8") : "";
  const listed = [...(text + full).matchAll(new RegExp(`/docs/(${WORLDS.map((w) => w.id).join("|")})\\.md`, "g"))].map((m) => m[0]);
  claim("no world page is listed as a component's docs in llms.txt or llms-full.txt", listed.length === 0 ? null : `listed: ${listed.join(", ")}`);
}

await browser.close();
server.close();

let bad = 0;
for (const [name, fails] of claims) {
  if (!fails.length) { console.log(`✓ ${name}`); continue; }
  bad++;
  console.error(`✗ ${name}`);
  for (const f of [...new Set(fails)].slice(0, 6)) console.error(`    ${f}`);
}
if (bad) {
  console.error(`\nworlds: ${bad} of ${claims.size} claims fail.`);
  process.exit(1);
}
console.log(`\nworlds: ${claims.size} claims hold, on ${WORLDS.length} world pages at 1440, 390 and 320, light and dark.`);
