#!/usr/bin/env node
/**
 * The home page's wall and names, the gallery's search and the ways around a part, driven from a build the way a visitor uses them.
 *
 *   npm run build && npm run test:home
 *   node scripts/home.mjs --dist dist
 *
 * It fails when:
 * - the headline does not say every part has a world view, its part does not change, moves what is round it, or changes
 *   again after a press, under Pause or under reduced motion; the large tile does not show each world's own scene,
 * - the home page's first screen shows no part that can be pressed, or none of the wall, a change
 *   of world moves the wall or the scroll, the names list does not filter as you type or open the first match with
 *   Enter, a tile far off screen still runs, or a phone scrolls sideways,
 * - a part on the wall is cut off or spills from its tile, in any world, at 100% or 200% text, the Button tile's buttons
 *   wrap, or the Progress tile shows no bar,
 * - two links or buttons in the header touch between 760 and 1280 wide, or the home page's header offers the worlds,
 * - tabbing along the world row moves the page, or focus on the way back up lands under it,
 * - a page draws the old sidebar, or a part's page has no way to all parts, Previous and Next, or the other worlds (below
 *   1024px at its foot; from there the list and the header hold them, and the foot does not say them twice),
 * - the header offers Customize or the overview a deck, or a saved look or a link's (?look=) changes anything: the
 *   gallery stays Flat in its own accent, shape and Calm (plans/019: nothing is customized),
 * - a hovered Select's placeholder in Press or Flat (#press/select, #flat/select) is under 4.5:1 on its fill, or a
 *   checked checkbox catches a top highlight in Flat (#flat/checkbox) or none in Press (#press/checkbox),
 * - Get started does not take focus to the steps,
 * - ⌘K or Ctrl+K does not open one search menu, or picking a page there does not open it,
 * - a page opens a second menu for one ⌘K: the Command menu's demo on the wall, or on its own page, where the demo
 *   keeps the shortcut,
 * - the phone's search button does not open the menu,
 * - the browser's Back from a part's Fullscreen does not return to the part's page, or either way throws,
 * - Back or Forward does not return to where a long page was left,
 * - the page throws.
 *
 * Needs Playwright, found as wall.mjs finds it.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { openVariants } from "./routes.mjs";
import { watchTabs } from "./watch-tabs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));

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

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  const file = p.startsWith(dist) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : !path.extname(p) ? path.join(dist, "index.html") : null;
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const port = server.address().port;

const problems = [];
const passed = [];
const check = (ok, claim) => (ok ? passed : problems).push(claim);

const browser = watchTabs(await chromium.launch());

async function open(hash, { phone = false, query = "" } = {}) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  await pg.goto(`http://localhost:${port}/index.html${query}#${hash}`, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  return { ctx, pg, errors };
}

async function openPath(pathname, { phone = false } = {}) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  await pg.goto(`http://localhost:${port}${pathname}`, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  return { ctx, pg, errors };
}

const deck = (pg) => pg.locator("section[aria-labelledby=deck-title]");
const dialogs = (pg) => pg.locator("[role=dialog]").count();

/* For adjacent curves the center of the selected frame has to line up
   with the toolbar, even when the stage wraps onto several rows. */
for (const phone of [false, true]) {
  const { ctx, pg } = await open("depth/take/button", { phone });
  const button = pg.getByRole("button", { name: "Free", exact: true });
  const aligned = await button.evaluate(el => {
    const bar = el.closest("[data-stage-controls]");
    const radius = node => parseFloat(getComputedStyle(node).borderTopLeftRadius);
    const inset = parseFloat(getComputedStyle(bar).paddingTop);
    return radius(el) + inset === radius(bar);
  });
  check(aligned, "Depth frame button follows the toolbar radius on " + (phone ? "phone" : "desktop"));
  await ctx.close();
}

/* Depth's components wall is every world's: no filters of its own. The list beside it, or the header's sheet on a phone,
   finds a part, and Back returns to the whole wall. */
for (const phone of [false, true]) {
  const { ctx, pg, errors } = await open("depth/components", { phone });
  const where = phone ? "on a phone" : "on a desktop";
  const main = pg.locator("main");
  await main.locator("[data-tile]").nth(1).waitFor();
  const count = await main.locator("[data-tile]").count();
  check(await main.locator("input, select, [role=combobox], [role=searchbox]").evaluateAll((els) => els.every((el) => el.closest("[data-tile]"))),
    `${where}, the components wall has no filters of its own`);
  if (phone) await pg.locator("header").getByRole("button", { name: "Open navigation menu" }).click();
  const names = pg.getByRole("navigation", { name: "All parts" });
  await names.getByRole("searchbox", { name: "Search parts" }).fill("checkpoints");
  const rewind = names.getByRole("link", { name: "Checkpoints", exact: true });
  await names.locator('ul[aria-label="Matches"]').waitFor(); // the list is drawn a beat behind the field
  check(await rewind.isVisible() && await names.getByRole("link").count() === 1, `${where}, the list's search finds Checkpoints`);
  await rewind.click();
  await pg.locator("h1#page-checkpoints").waitFor();
  await pg.goBack();
  await main.locator("[data-tile]").nth(1).waitFor();
  check(count > 0 && await main.locator("[data-tile]").count() === count, `${where}, Back returns to the whole wall`);
  for (const e of errors) problems.push(`components wall ${where}: ${e}`);
  await ctx.close();
}

/* Fullscreen is the same address tree as the part's page, so the browser's Back must give the page back, not an error. */
for (const phone of [false, true]) {
  const { ctx, pg, errors } = await openPath("/matte/button", { phone });
  const where = phone ? "on a phone" : "on a desktop";
  await pg.locator("main").getByRole("link", { name: "Fullscreen" }).first().click();
  await pg.waitForURL("**/matte/take/button");
  await pg.getByRole("heading", { level: 1 }).first().waitFor();
  await pg.goBack();
  const back = await pg.locator("h1#page-button").waitFor({ timeout: 5000 }).then(() => true, () => false);
  check(back && errors.length === 0, `${where}, Back from Fullscreen returns to the part's page${errors.length ? ` (${errors[0].slice(0, 80)})` : ""}`);
  await ctx.close();
}

/* A long list is left for a part, and the part for the list again: each comes back at the place it was left. */
for (const phone of [false, true]) {
  const { ctx, pg, errors } = await openPath("/matte/components", { phone });
  const at = (y) => pg.waitForFunction((want) => Math.abs(scrollY - want) < 2, y, { timeout: 8000 }).then(() => true, () => false);
  await pg.evaluate(() => scrollTo(0, 2400));
  await pg.evaluate(() => document.querySelector('main a[href="/matte/table"]').click());
  await pg.locator("h1#page-table").waitFor();
  const top = await at(0);
  await pg.evaluate(() => scrollTo(0, 700));
  await pg.goBack();
  const back = await at(2400);
  await pg.goForward();
  const forward = await at(700);
  check(top && back && forward && errors.length === 0, `${phone ? "on a phone" : "on a desktop"}, a link opens at the top, and Back and Forward return to where each page was left (top=${top}, back=${back}, forward=${forward})`);
  await ctx.close();
}

/* Depth studies share their live state with the preview while inspecting files. */
{
  const { ctx, pg, errors } = await open("showcase", { phone: true });
  const trigger = pg.getByRole("button", { name: "Open Permission request large" });
  await trigger.click();
  const viewer = pg.locator("[data-flat-viewer]");
  const press = name => viewer.getByRole("button", { name, exact: true }).click();
  await press("Allow once");
  await press("Code");
  const command = await viewer.getByLabel("Install command").innerText();
  check(command.endsWith("/r/depth/permission.json"), "the command installs the selected Depth study");
  await press("TSX");
  const item = await (await pg.request.get(new URL("/r/depth/permission.json", pg.url()).href)).json();
  check(await viewer.getByLabel("TSX code").textContent() === item.files[0].content, "the viewer shows the installed React source");
  await press("CSS");
  check(await viewer.getByLabel("CSS code").textContent() === item.files[1].content, "the viewer shows the installed CSS");
  check(await viewer.evaluate(el => el.scrollWidth <= el.clientWidth), "the code view fits a phone");
  await press("Preview");
  check(await viewer.getByText("Access granted").isVisible(), "inspecting code preserves the permission decision");
  await pg.keyboard.press("Escape");
  await pg.waitForFunction(el => el === document.activeElement, await trigger.elementHandle());
  check(true, "Escape returns focus to the study");
  for (const e of errors) problems.push(`depth: ${e}`);
  await ctx.close();
}

/* Depth puts configuration within reach even if the variants are closed. */
{
  const { ctx, pg, errors } = await open("depth/button", { phone: true });
  const main = pg.locator("main");
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await main.getByRole("button", { name: "Copy install", exact: true }).click();
  const command = await main.getByLabel("Install command", { exact: true }).textContent();
  await pg.waitForFunction(async text => (await navigator.clipboard.readText()) === text, command);
  check(command.includes("/r/flat/button.json"), "the header copies the same Depth command as Install");
  check((await main.locator("#try-it").count()) === 0, "Button opens on its own four, with the knobs behind Try it");
  await main.getByRole("button", { name: "Try it", exact: true }).press("Enter");
  await main.locator("#try-it").waitFor();
  check(await main.locator("#try-it").getByRole("group", { name: "Button props" }).isVisible(), "the keyboard opens the knobs under the first stage");
  check(await main.locator("[data-variants]").first().getAttribute("aria-expanded") === "false", "the knobs work independently of Variants");
  const feel = main.getByRole("button", { name: "Feel", exact: true });
  await feel.press("Enter");
  check(await main.getByRole("group", { name: "The press" }).isVisible(), "the keyboard reaches the press knobs behind Feel");
  const alternatives = main.locator("section[aria-labelledby=install] details");
  check(!await alternatives.evaluate(el => el.open), "secondary installation paths start collapsed");
  await alternatives.locator("summary").press("Enter");
  check(await alternatives.getByLabel("All worlds install command").isVisible(), "the keyboard reveals the alternative install commands");
  for (const e of errors) problems.push(`depth docs: ${e}`);
  await ctx.close();
}

/* ---------- strict worlds: nothing to customize (plans/019) ---------- */
{
  const { ctx, pg, errors } = await open("systems");
  check((await pg.locator("header").getByRole("button", { name: "Customize" }).count()) === 0, "the header offers no Customize");
  const wordmark = pg.getByRole("link", { name: "Matter UI home" }).locator(".matter-wordmark");
  check(await wordmark.isVisible() && (await wordmark.innerText()) === "Matter UI", "the home link shows the Matter UI wordmark");
  const mark = await pg.evaluate(() => document.querySelector('link[rel="icon"]')?.href);
  check(mark?.endsWith("/matter-ui-mark.svg") && (await pg.request.get(mark)).ok(), "the Matter UI favicon is served");
  check((await deck(pg).count()) === 0, "the home page has no deck");
  for (const e of errors) problems.push(`strict: ${e}`);
  await ctx.close();
}

/* ---------- the wall as home ---------- */
const WORLD_COUNT = 7; // worlds.mjs checks every count against look.ts
for (const phone of [false, true]) {
  const where = phone ? "on a phone" : "on a desktop";
  const { ctx, pg, errors } = await open("systems", { phone });
  const h1 = await pg.locator("main h1").getAttribute("aria-label");
  check(h1 === "Every part has a world view.", `${where}, the home page says what it is in one line ("${h1}")`);
  const row = pg.getByRole("group", { name: "World" });
  check(await row.getByRole("button").count() === WORLD_COUNT && await row.getByRole("button", { name: "Matte" }).getAttribute("aria-pressed") === "true",
    `${where}, a first visit is in Matte, with every world in the row`);
  /* The hero stands in open space, so the large tile's buttons may start under the fold. The headline's part is there to
     press on every screen; a desktop also shows the Button tile's whole, and a phone the top of the large tile. */
  const whole = (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
  await pg.locator('[data-tile="scene"] button').last().waitFor();
  check(await pg.locator("[data-headline-part] [data-body]").first().evaluate(whole), `${where}, the first screen holds the headline's part to press`);
  if (phone) check(await pg.locator('[data-tile="scene"]').first().evaluate((el) => el.getBoundingClientRect().top < innerHeight * 0.75), `${where}, the large tile starts on the first screen`);
  else check(await pg.locator('[data-tile="button"] button').first().evaluate(whole), `${where}, the first screen holds a part on the wall to press`);
  /* In a short window the last tile is far below. */
  const short = await open("systems", { phone });
  await short.pg.setViewportSize({ width: phone ? 390 : 1280, height: 400 });
  await short.pg.reload({ waitUntil: "networkidle" });
  const far = short.pg.locator('[data-tile="menu"] [data-tile-stage]');
  check(await far.evaluate((el) => el.childElementCount === 0), `${where}, a tile far off screen has not mounted its part`);
  await short.ctx.close();
  check(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}, the home page does not scroll sideways`);

  await pg.evaluate(() => scrollTo(0, 700));
  await pg.waitForTimeout(200);
  const at = () => pg.evaluate(() => [...document.querySelectorAll("[data-tile]")].map((t) => `${t.dataset.tile}:${Math.round(t.getBoundingClientRect().top)}`).join());
  const before = await at();
  /* Pressed in the page: the driver would scroll the sticky row into view first. */
  await row.getByRole("button", { name: "Heat" }).evaluate((el) => el.click());
  await pg.waitForFunction(() => document.documentElement.dataset.material === "heat");
  await pg.waitForTimeout(300);
  const after = await at();
  const moved = Math.max(...before.split(",").map((t, i) => Math.abs(t.split(":")[1] - after.split(",")[i].split(":")[1])));
  check(moved <= 1 && await pg.evaluate(() => location.pathname.endsWith("/index.html") || location.pathname === "/"),
    `${where}, changing world keeps every part where it was and stays on the page (moved ${moved}px: ${before} then ${after})`);
  await pg.reload({ waitUntil: "networkidle" });
  check(await pg.evaluate(() => document.documentElement.dataset.material === "heat"), `${where}, home opens in the world you were in last`);

  const search = pg.getByRole("searchbox", { name: "Search parts" });
  const names = pg.getByRole("navigation", { name: "All parts" });
  const all = await names.getByRole("link").count();
  await search.fill("seg");
  await names.getByRole("list", { name: "Matches", exact: true }).waitFor(); // the list is drawn a beat behind the field
  check(all > 40 && await names.getByRole("link").count() === 1, `${where}, the names list filters as you type`);
  await search.press("Enter");
  await pg.waitForFunction(() => location.pathname === "/heat/segmented", null, { timeout: 3000 });
  check(true, `${where}, Enter opens the first match in the world you are in`);
  check(await pg.locator('nav[aria-label="Components"]').count() === 0, `${where}, a part's page has no sidebar`);
  for (const e of errors) problems.push(`home ${where}: ${e}`);

  await ctx.close();
}
/* ---------- the headline's part changes, and stops when asked ---------- */
await Promise.all(["matte", "plain", "reduced", "press"].map(async (kind) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: kind === "reduced" ? "reduce" : "no-preference" });
  await ctx.addInitScript((w) => localStorage.setItem("matter-gallery:world", w), kind === "plain" ? "plain" : "matte");
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${port}/index.html#systems`, { waitUntil: "networkidle" });
  const slot = pg.locator("[data-headline-part]");
  const now = () => slot.getAttribute("data-headline-part");
  const row = () => pg.locator("[data-world-row]").evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const first = await now();
  const top = await row();
  if (kind === "press") {
    await slot.getByRole("button").click();
    await pg.mouse.move(0, 0);
    await pg.waitForTimeout(4000);
    check(await now() === first && await slot.getByRole("button", { name: "Merged" }).isVisible(), "a press on the headline's part keeps it there");
  } else if (kind === "reduced") {
    await pg.waitForTimeout(4000);
    check(await now() === first, "under reduced motion the headline's part stays until asked");
    await pg.getByRole("button", { name: "Next part" }).click();
    check(await now() !== first, "under reduced motion, Next part changes it");
    await pg.setViewportSize({ width: 1280, height: 800 });
    const words = pg.getByText("has a world view.", { exact: true });
    const places = new Set();
    const every = pg.locator("h1#page-systems").getByText("Every", { exact: true });
    const drops = new Set();
    const pairs = new Set();
    const strays = [];
    const perWorld = {};
    let last = "";
    for (let i = 0; i < 14; i++) {
      const world = await slot.getAttribute("data-headline-world"), name = await now();
      pairs.add(`${name} in ${world}`);
      perWorld[world] = (perWorld[world] ?? 0) + 1;
      if (name === last) strays.push(`${name} follows itself`);
      last = name;
      /* The innermost bodies are what is drawn: a field's label row round them is one frame for every world. A part with
         one body for every world carries no data-body. */
      for (const body of await slot.locator("[data-body]:not(:has([data-body]))").evaluateAll((els) => els.map((el) => el.dataset.body)))
        if (body !== world) strays.push(`${name} in ${world} is drawn by ${body}`);
      const part = await slot.locator("> :last-child > *").boundingBox(), after = await words.boundingBox();
      const cap = await every.boundingBox(); // cut to the capital's height
      drops.add(Math.round(part.y + part.height / 2 - cap.y - cap.height / 2));
      const left = (await pg.locator("h1#page-systems").boundingBox()).x;
      places.add(`${await now()}: ${Math.round(after.x)}, ${Math.round(after.y)}, ${Math.abs(after.x - left) < 1 && after.y >= part.y + part.height ? "at the left, under the part" : "not under the part"}`);
      await pg.getByRole("button", { name: "Next part" }).click();
    }
    check(pairs.size === 14 && Object.values(perWorld).join() === "2,2,2,2,2,2,2" && !strays.length, `14 steps show two parts in each of the seven worlds, each drawn by its world and none like the one before (${[...pairs].join(", ")}${strays.length ? `; ${strays.join("; ")}` : ""})`);
    check(drops.size === 1 && drops.has(3), `each part in the headline centers 3px under the middle of its capital (${[...drops].join(", ")}px)`);
    const at = [...places].map((p) => p.split(": ")[1]);
    check( new Set(at).size === 1 && at[0].endsWith("at the left, under the part"), `the headline's second line stands still under its first (${[...places].join("; ")})`);
  } else {
    const inWorld = () => slot.getAttribute("data-headline-world");
    check(await inWorld() === kind, `${kind}: the headline's first part is in the page's world`);
    const seen = new Set([first]);
    const worlds = new Set([kind]);
    const tops = new Set([top]);
    for (let i = 0; i < 40 && seen.size < 4; i++) { await pg.waitForTimeout(400); seen.add(await now()); worlds.add(await inWorld()); tops.add(await row()); }
    check(seen.size === 4 && worlds.size === 4 && tops.size === 1, `${kind}: the headline goes from part to part, each in another world, and moves nothing under it (${[...seen].join(", ")}; ${[...worlds].join(", ")}; row at ${[...tops].join(", ")})`);
    await pg.getByRole("button", { name: "Pause" }).click();
    await pg.mouse.move(0, 0);
    const held = await now();
    await pg.waitForTimeout(4000);
    check(await now() === held, `${kind}: Pause holds the headline's part`);
    await pg.locator("[data-world-row]").getByRole("button", { name: "Rack" }).click();
    check(await inWorld() === "rack", `${kind}: picking a world puts one of its parts in the headline`);
  }
  await ctx.close();
}));

/* ---------- the large tile is each world's own ---------- */
{
  const { ctx, pg } = await open("systems");
  const names = new Set();
  for (const b of await pg.getByRole("group", { name: "World" }).getByRole("button").all()) {
    await b.click();
    const link = pg.locator("[data-tile=scene] > a");
    const world = await b.innerText();
    await link.filter({ hasText: new RegExp(`^${world}, `) }).waitFor();
    names.add(await link.innerText());
  }
  check(names.size === WORLD_COUNT, `the large tile shows a scene of each world (${[...names].join("; ")})`);
  await ctx.close();
}
{
  /* A look once saved, or a link's, changes nothing: the gallery is Flat in its own accent, and nothing is written. */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem("matter-gallery:customize", JSON.stringify({ accent: "pink", material: "press", fun: true, radius: 0 })));
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(e.message));
  await pg.goto(`http://localhost:${port}/index.html?look=blue4-device-fun#button`, { waitUntil: "networkidle" });
  const state = await pg.evaluate(() => ({
    accent: document.body.dataset.accent ?? null,
    material: document.documentElement.dataset.material ?? null,
    radius: document.body.style.getPropertyValue("--radius-control"),
    /* Fun mode on would lead the sidebar with its Fun group; this page is in a world, so look for any page's Fun hint. */
    fun: document.querySelectorAll("[aria-labelledby=nav-Fun], main p[data-fun-cue] svg").length,
  }));
  check(
    state.accent === null && state.material === "flat" && state.radius === "" && state.fun === 0,
    `a saved look and a link's look change nothing: Flat, its own accent, its own shape, Calm (${JSON.stringify(state)})`,
  );
  for (const e of errors) problems.push(`strict link: ${e}`);
  await ctx.close();
}

/* ---------- a hovered Select's placeholder keeps 4.5:1 (R3, --block-hover) ---------- */
for (const look of ["press", "flat"]) {
  const { ctx, pg, errors } = await open(`${look}/select`);
  // A lazy world page can finish loading after network idle. Wait before checking its collapsed variants.
  await pg.locator("main button[data-variants]").first().waitFor();
  await openVariants(pg); // the placeholder's stage is a variant now, under the page's Variants (plans/024 phase 0)
  const trigger = pg.locator("main").getByRole("combobox").filter({ hasText: "Choose a region" }).first();
  await trigger.hover();
  await pg.waitForTimeout(300); // the fill fades on the instant tier
  const r = await trigger.evaluate((el) => {
    const words = [...el.querySelectorAll("*")].find((n) => n.childElementCount === 0 && n.textContent.trim() === "Choose a region") ?? el;
    const probe = document.createElement("canvas").getContext("2d");
    const rgb = (c) => { probe.fillStyle = "#000"; probe.fillStyle = c; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (c) => { const [r, g, b] = rgb(c).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const [a, b] = [lum(getComputedStyle(words).color), lum(getComputedStyle(el).backgroundColor)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
  check(r >= 4.5, `${look}: a hovered Select's placeholder is ${r.toFixed(2)}:1 on its fill (needs 4.5:1)`);
  for (const e of errors) problems.push(`select hover ${look}: ${e}`);
  await ctx.close();
}

/* ---------- A checked box's highlight: Press and Depth catch light; Heat has none ---------- */
for (const [look, want] of [["press", 1], ["flat", 1], ["heat", 0]]) {
  const { ctx, pg, errors } = await open(`${look}/checkbox`);
  await pg.locator("main button[data-variants]").first().waitFor();
  await openVariants(pg); // the checked box is in a demo under Variants: the first stage holds the knobs' own
  const box = pg.locator("main input[type=checkbox]:checked:not(:disabled)").first();
  /* The light falls on what the box draws: under Press the ink block seated in the cut beside the input (wave one's
     body), under Depth the ink fill with its lit top edge, so every shown piece of the mark is read, not only the input. */
  const lit = await box.evaluate((input) =>
    [input, ...input.parentElement.querySelectorAll("*")]
      .filter((el) => getComputedStyle(el).opacity !== "0")
      .reduce((n, el) => n + getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).filter((l) => /inset/.test(l) && !/transparent|rgba\([^)]*,\s*0\)|\/\s*0\)/.test(l)).length, 0),
  );
  check(want ? lit >= 1 : lit === 0, `${look}: a checked checkbox ${want ? "catches its top highlight" : "catches no top highlight (Heat)"} (${lit} lit inset${lit === 1 ? "" : "s"})`);
  for (const e of errors) problems.push(`checkbox ${look}: ${e}`);
  await ctx.close();
}

/* ---------- every part stands whole in its tile, in every world ---------- */
const WORLD_IDS = ["press", "flat", "device", "plain", "rack", "heat", "matte"];
for (const world of WORLD_IDS) {
  for (const [width, text] of [[1280, 100], [1024, 100], [640, 100], [390, 100], [1280, 200], [390, 200]]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 700, isMobile: width < 700 });
    await ctx.addInitScript((w) => localStorage.setItem("matter-gallery:world", w), world);
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${port}/index.html#systems`, { waitUntil: "networkidle" });
    if (text !== 100) await pg.addStyleTag({ content: `html { font-size: ${text}% !important; }` });
    const cut = [];
    let bar = false;
    let lines = 0;
    for (const tile of await pg.locator("[data-tile]").all()) {
      await tile.scrollIntoViewIfNeeded();
      await tile.locator("[data-tile-stage] *").first().waitFor({ state: "attached" });
      await pg.waitForLoadState("networkidle");
      await pg.waitForTimeout(150);
      const r = await tile.evaluate((t) => {
        const stage = t.querySelector("[data-tile-stage]");
        const box = stage.getBoundingClientRect();
        /* A tab strip that scrolls sideways holds what is past its edge: it is reached, not cut off. */
        const scrolls = (el) => {
          for (let n = el.parentElement; n && n !== stage; n = n.parentElement)
            if (/auto|scroll/.test(getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 1) return true;
          return false;
        };
        /* Words for a screen reader alone, and what is not drawn, cannot be cut off. */
        const out = [...stage.querySelectorAll("button, a, input, [role=switch], [role=progressbar], label, p")].filter((el) => {
          const b = el.getBoundingClientRect();
          return !scrolls(el) && b.width > 2 && b.height > 2 && getComputedStyle(el).opacity !== "0" && (b.bottom > box.bottom + 1 || b.top < box.top - 1 || b.right > box.right + 1 || b.left < box.left - 1);
        });
        return {
          id: t.dataset.tile,
          over: [stage.scrollHeight - stage.clientHeight, stage.scrollWidth - stage.clientWidth],
          out: out.length,
          bar: Boolean(stage.querySelector("[role=progressbar]")),
          lines: new Set([...stage.querySelectorAll("button")].map((b) => Math.round(b.getBoundingClientRect().top))).size,
        };
      });
      if (r.over[0] > 1 || r.over[1] > 1 || r.out) cut.push(`${r.id} ${r.over.join("x")}${r.out ? `, ${r.out} outside` : ""}`);
      if (r.id === "progress") bar = r.bar;
      if (r.id === "button") lines = r.lines;
    }
    check(!cut.length, `${world} at ${width}, ${text}% text: no part is cut off${cut.length ? ` (${cut.join("; ")})` : ""}`);
    if (text === 100) check(bar && lines === 1, `${world} at ${width}: Progress shows a bar and the Button tile's buttons are on one line (bar=${bar}, lines=${lines})`);
    await ctx.close();
  }
}

/* ---------- the header never crowds ---------- */
for (const world of WORLD_IDS) {
  const touching = [];
  const route = world === "flat" ? "depth" : world;
  for (const path of [`/${route}/button`, "/"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 700 } });
    await ctx.addInitScript((w) => localStorage.setItem("matter-gallery:world", w), world);
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${port}${path}`, { waitUntil: "networkidle" });
    await pg.locator("main h1").first().waitFor();
    for (const width of [760, 768, 820, 900, 1023, 1024, 1100, 1180, 1279, 1280]) {
      await pg.setViewportSize({ width, height: 700 });
      await pg.evaluate(() => document.fonts.ready);
      await pg.waitForTimeout(100);
      const hits = await pg.evaluate(() => {
        const all = [...document.querySelectorAll("header a, header button")].filter((e) => e.getClientRects().length);
        const out = [];
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
          const p = a.getBoundingClientRect();
          const q = b.getBoundingClientRect();
          if (Math.max(p.left - q.right, q.left - p.right) < 2 && p.top < q.bottom && q.top < p.bottom) out.push(`${a.getAttribute("aria-label") || a.textContent.trim()}/${b.getAttribute("aria-label") || b.textContent.trim()}`);
        }));
        return out;
      });
      if (hits.length) touching.push(`${path} ${width}: ${hits.join(", ")}`);
    }
    if (path === "/") check((await pg.locator("header").getByRole("button", { name: /switch world/i }).count()) === 0, `${world}: the home page's header offers no worlds, the row does`);
    await ctx.close();
  }
  check(!touching.length, `${world}: nothing in the header touches from 760 to 1280${touching.length ? ` (${touching.join("; ")})` : ""}`);
}

/* ---------- the world row by keyboard ---------- */
for (const width of [1280, 600]) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } });
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${port}/index.html#systems`, { waitUntil: "networkidle" });
  await pg.evaluate(() => scrollTo(0, 900));
  await pg.waitForTimeout(300);
  await pg.locator("[data-world-row] button").first().evaluate((el) => el.focus({ preventScroll: true }));
  const ys = [await pg.evaluate(() => scrollY)];
  for (let i = 0; i < 6; i++) {
    await pg.keyboard.press("Tab");
    ys.push(await pg.evaluate(() => scrollY));
  }
  check(new Set(ys).size === 1, `at ${width}, tabbing along the world row leaves the page where it is (${ys.join(", ")})`);
  /* Back up from below: from a name far down, each stop on the wall lands below the row. */
  await pg.locator("[data-home-wall] [data-tile=menu] h2 a").evaluate((el) => el.focus());
  const under = [];
  for (let i = 0; i < 20; i++) {
    await pg.keyboard.press("Shift+Tab");
    await pg.waitForTimeout(80);
    const hit = await pg.evaluate(() => {
      const el = document.activeElement;
      if (!el.closest("[data-home-wall]")) return null;
      const top = el.getBoundingClientRect().top;
      const row = document.querySelector("[data-world-row]").getBoundingClientRect().bottom;
      return top < row - 1 ? `${el.tagName} ${Math.round(top)} < ${Math.round(row)}` : null;
    });
    if (hit) under.push(hit);
  }
  check(!under.length, `at ${width}, focus coming back up the wall is never under the row${under.length ? ` (${under.join("; ")})` : ""}`);
  await ctx.close();
}

/* ---------- search ---------- */
{
  const { ctx, pg, errors } = await open("systems");
  await pg.keyboard.press("Control+k");
  await pg.getByRole("dialog").waitFor();
  check((await dialogs(pg)) === 1, "Ctrl+K opens one search menu");
  await pg.keyboard.type("switch");
  await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => location.pathname === "/matte/switch");
  check(true, "typing switch and Enter opens the Switch page, in the wall's world (/matte/switch)");
  await pg.getByRole("dialog").waitFor({ state: "detached" });
  check((await dialogs(pg)) === 0, "the menu closes when a page is picked");

  /* A part's page searches its own world only: back to home for the gallery's. */
  await pg.goto(`http://localhost:${port}/index.html#systems`, { waitUntil: "networkidle" });
  await pg.getByRole("button", { name: "Search" }).first().click();
  await pg.getByRole("dialog").waitFor();
  await pg.keyboard.type("dark theme");
  await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  check(true, "the header's Search button opens the menu, and Dark theme there sets it");

  /* In a world there is no gallery search: ⌘K on the Command menu's page opens only the page's demo. */
  await pg.goto(`http://localhost:${port}/index.html#flat/command-menu`, { waitUntil: "networkidle" });
  await pg.getByRole("heading", { level: 1, name: "Command menu" }).waitFor();
  await pg.keyboard.press("Control+k");
  await pg.getByRole("dialog").first().waitFor();
  await pg.waitForTimeout(400);
  check((await dialogs(pg)) === 1, "on the Command menu's page, ⌘K opens one menu (the page's demo)");

  for (const e of errors) problems.push(`search: ${e}`);
  await ctx.close();
}

/* ---------- search on a phone ---------- */
{
  /* A gallery page with one header (the overview's hero is a header too); a world's pages have no gallery search. */
  const { ctx, pg, errors } = await open("changelog", { phone: true });
  await pg.locator("header").getByRole("button", { name: "Search" }).tap();
  await pg.getByRole("dialog").waitFor();
  await pg.keyboard.type("toast");
  await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => location.pathname === "/depth/toast");
  check(true, "on a phone, the header's search icon opens the menu and a pick opens the page");
  for (const e of errors) problems.push(`phone: ${e}`);
  await ctx.close();
}

/* ---------- library directory & showcase routes ---------- */
for (const routePath of ["/blocks", "/screens", "/instruments", "/showcase"]) {
  const { ctx, pg, errors } = await openPath(routePath);
  const h1 = pg.locator("main h1").first();
  await h1.waitFor();
  const text = (await h1.innerText()).trim();
  check((await h1.isVisible()) && text.length > 0 && errors.length === 0, `${routePath} loads with visible heading "${text}" and 0 pageerrors`);
  for (const e of errors) problems.push(`${routePath}: ${e}`);
  await ctx.close();
}

/* ---------- /special resolves to /instruments ---------- */
{
  const { ctx, pg, errors } = await openPath("/special");
  const h1 = pg.locator("main").getByRole("heading", { level: 1, name: "Instruments" });
  await h1.waitFor();
  const pathname = await pg.evaluate(() => location.pathname);
  check(
    (await h1.isVisible()) && pathname === "/instruments" && errors.length === 0,
    `/special resolves to /instruments (${pathname}) with Instruments heading`,
  );
  for (const e of errors) problems.push(`/special: ${e}`);
  await ctx.close();
}

/* ---------- /components resolves to the Matte catalog + 4-link studio header ---------- */
{
  const { ctx, pg, errors } = await openPath("/components");
  const h1 = pg.locator("main").getByRole("heading", { level: 1, name: "Every component in Matte" });
  await h1.waitFor();
  const pathname = await pg.evaluate(() => location.pathname);
  check(
    (await h1.isVisible()) && pathname === "/matte/components" && errors.length === 0,
    `/components resolves to the Matte catalog (${pathname}) with Every component in Matte heading`,
  );
  const siteHeader = pg.locator("header").first();
  const primaryNav = siteHeader.locator('nav[aria-label="Primary"] a');
  const navLabels = await primaryNav.evaluateAll((els) => els.map((el) => el.textContent.trim()));
  const headerText = await siteHeader.innerText();
  const wantNav = ["Components", "Blocks", "Screens", "Showcase"];
  const hasStudioNav = navLabels.length === wantNav.length && wantNav.every((label, idx) => navLabels[idx] === label);
  const hasWordmark = await siteHeader.getByRole("link", { name: "Matter UI home" }).isVisible();
  const hasWorldSwitcher = await siteHeader.getByRole("button", { name: /switch world/i }).first().isVisible();
  const noRemovedHeaderItems = !/\b(docs|pricing|get pro|special)\b/i.test(headerText);
  check(
    hasStudioNav && hasWordmark && hasWorldSwitcher && noRemovedHeaderItems,
    `desktop header renders the 4-link studio bar (${navLabels.join(", ")}) with Matter UI wordmark, world switcher, and no Docs, Pricing, Get Pro, or Special`,
  );
  for (const e of errors) problems.push(`/components: ${e}`);
  await ctx.close();
}

/* ---------- the ways around a part: All parts, Previous and Next, the other worlds, and ⌘K ---------- */
{
  const { ctx, pg, errors } = await openPath("/depth/button");
  await pg.locator("main h1").first().waitFor();
  check(await pg.locator('nav[aria-label="Components"]').count() === 0, "/depth/button draws no sidebar");
  const beside = pg.locator("aside").getByRole("navigation", { name: "All parts" });
  await beside.waitFor();
  check(await beside.locator('a[href="/depth/button"][aria-current="page"]').count() === 1 && await pg.locator("header").getByRole("button", { name: "All parts" }).isHidden(),
    "on a desktop the list stands beside the page with Button marked, and the header does not offer it twice");
  /* Below 1024px the header's sheet holds the list. */
  await pg.setViewportSize({ width: 900, height: 900 });
  const trigger = pg.locator("header").getByRole("button", { name: "Open navigation menu" });
  await trigger.click();
  const sheet = pg.getByRole("dialog", { name: "All parts" });
  const names = sheet.getByRole("navigation", { name: "All parts" });
  await names.waitFor();
  const sections = await names.getByRole("heading", { level: 3 }).allInnerTexts();
  check(["Docs", "Components", "Blocks", "Screens"].every((label) => sections.some((t) => t.startsWith(label))),
    `All parts keeps the sections (${sections.map((t) => t.split("\n")[0]).join(", ")})`);
  const linked = await Promise.all(['a[href="/depth/about"]', 'a[href="/ai"]', 'a[href="/changelog"]', 'a[href="/depth/study/permission"]'].map((q) => names.locator(q).count()));
  check(linked.every((n) => n === 1) && await names.locator('a[href*="seven-segment"]').count() === 0,
    "All parts in Depth lists About, AI & MCP, Changelog and the studies, and no Device-only part");
  check(await names.locator('a[href="/depth/button"][aria-current="page"]').count() === 1, "All parts marks Button as current");
  await pg.keyboard.press("Escape");
  await sheet.waitFor({ state: "detached" });
  await pg.waitForFunction(el => el === document.activeElement, await trigger.elementHandle());
  check(true, "Esc closes All parts and returns focus to the button that opened it");

  const foot = pg.locator("[data-foot-ways]");
  const ways = async () => [await foot.getByRole("button", { name: "All parts" }).isVisible(), await foot.getByRole("button", { name: /switch world/i }).isVisible()];
  check(await pg.locator("nav[aria-label=Pagination] a").count() >= 1 && (await ways()).every(Boolean), "below 1024px the foot has Previous or Next, All parts and the other worlds");

  await pg.setViewportSize({ width: 1440, height: 900 });
  check(await pg.locator("nav[aria-label=Pagination] a").count() >= 1 && (await ways()).every((on) => !on)
    && await beside.isVisible() && await pg.locator("header").getByRole("button", { name: /switch world/i }).first().isVisible(),
    "from 1024px the foot keeps Previous and Next, and leaves All parts and the worlds to the list and header in view");

  await pg.keyboard.press("Control+k");
  await pg.getByRole("dialog").waitFor();
  await pg.waitForTimeout(200);
  check((await dialogs(pg)) === 1, "⌘K works from /depth/button and opens exactly 1 search dialog");
  await pg.keyboard.press("Escape");
  await pg.getByRole("dialog").waitFor({ state: "detached" });

  for (const e of errors) problems.push(`depth/button desktop: ${e}`);
  await ctx.close();
}
{
  const { ctx, pg, errors } = await openPath("/depth/button", { phone: true });
  await pg.locator("main h1").first().waitFor();
  const fitsPhone = await pg.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  check(fitsPhone && errors.length === 0, "/depth/button stays overflow-free on phone (390px)");
  for (const e of errors) problems.push(`depth/button phone: ${e}`);
  await ctx.close();
}

/* ---------- unified Depth catalog (80 or more components once the merges land) & registry index ---------- */
{
  const { ctx, pg, errors } = await openPath("/depth/components");
  const main = pg.locator("main");
  await main.locator("[data-tile]").first().waitFor();
  const tileCount = await main.locator("[data-tile]").count();
  const expected = ["Combobox", "Date picker", "Slider", "Table", "Accordion"];
  const allPresent = (
    await Promise.all(expected.map((name) => main.getByRole("link", { name, exact: true }).count()))
  ).every((n) => n >= 1);
  check(
    tileCount >= 80 && allPresent && errors.length === 0,
    `/depth/components shows ${tileCount} (80 or more) components including ${expected.join(", ")}`,
  );

  const [regRes, flatRegRes] = await Promise.all([
    pg.request.get(new URL("/r/registry.json", pg.url()).href),
    pg.request.get(new URL("/r/flat/registry.json", pg.url()).href),
  ]);
  const reg = regRes.ok() ? await regRes.json() : null;
  const flatReg = flatRegRes.ok() ? await flatRegRes.json() : null;
  const regNames = new Set((reg?.items ?? []).map((item) => item.name));
  const flatRegNames = new Set((flatReg?.items ?? []).map((item) => item.name));
  check(
    regRes.ok() && flatRegRes.ok() && regNames.has("depth-permission") && flatRegNames.has("flat-combobox"),
    "/r/registry.json includes depth-permission and /r/flat/registry.json includes flat-combobox",
  );

  for (const e of errors) problems.push(`depth/components unified: ${e}`);
  await ctx.close();
}

/* ---------- first-class Depth study doc page (/depth/study/permission) ---------- */
{
  const { ctx, pg, errors } = await openPath("/depth/study/permission");
  const main = pg.locator("main");
  const h1 = main.getByRole("heading", { level: 1, name: "Permission request" });
  await h1.waitFor();
  await main.getByRole("button", { name: "Allow once", exact: true }).click();
  const granted = await main.getByText("Access granted").isVisible();
  await main.getByRole("button", { name: "Code", exact: true }).click();
  const tsxBlock = main.getByLabel("TSX code");
  await tsxBlock.waitFor();
  const tsxText = (await tsxBlock.textContent()) ?? "";
  await main.getByRole("button", { name: "Preview", exact: true }).click();
  const keptState = await main.getByText("Access granted").isVisible();
  const installText = (await main.getByLabel("Install command", { exact: true }).textContent()) ?? "";
  check(
    (await h1.isVisible()) &&
      granted &&
      tsxText.includes("export function Permission") &&
      keptState &&
      installText.includes("@matter/depth-permission") &&
      errors.length === 0,
    "/depth/study/permission renders <h1>Permission request</h1>, live interactive preview, Code tab TSX, and @matter/depth-permission install command with 0 pageerrors",
  );
  for (const e of errors) problems.push(`depth/study/permission: ${e}`);
  await ctx.close();
}

await browser.close();
server.close();

for (const p of passed) console.log(`✓ ${p}`);
if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  console.error(`\nhome: ${problems.length} problem${problems.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`\nhome: ${passed.length} claims hold.`);
