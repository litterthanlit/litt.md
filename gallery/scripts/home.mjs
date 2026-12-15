#!/usr/bin/env node
/**
 * The overview's hero and the gallery's search, driven from a build the way a visitor uses them.
 *
 *   npm run build && npm run test:home
 *   node scripts/home.mjs --dist dist
 *
 * It fails when:
 * - the header offers Customize or the overview a deck, or a saved look or a link's (?look=) changes anything: the
 *   gallery stays Flat in its own accent, shape and Calm (plans/019: nothing is customized),
 * - a hovered Select's placeholder in Press or Flat (#press/select, #flat/select) is under 4.5:1 on its fill, or a
 *   checked checkbox catches a top highlight in Flat (#flat/checkbox) or none in Press (#press/checkbox),
 * - Get started does not take focus to the steps,
 * - ⌘K or Ctrl+K does not open one search menu, or picking a page there does not open it,
 * - a page opens a second menu for one ⌘K: the Command menu's demo on the wall, or on its own page, where the demo
 *   keeps the shortcut,
 * - the phone's search button does not open the menu,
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

const browser = await chromium.launch();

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

/* The catalog filters the full registry by the original category, including
   featured studies. A trip to the docs and back keeps the same results. */
{
  const { ctx, pg, errors } = await open("depth/components", { phone: true });
  const main = pg.locator("main");
  const search = main.getByRole("searchbox", { name: "Search components" });
  const category = main.getByRole("combobox", { name: "Category" });
  const count = await main.locator("[data-tile]").count();
  await category.selectOption("Agents");
  await search.fill("checkpoint rewind");
  const rewind = main.getByRole("link", { name: "Checkpoint rewind", exact: true });
  check(await rewind.isVisible() && await main.locator("[data-tile]").count() === 1,
    "the Agents filter and search find a featured checkpoint component");
  await main.getByRole("button", { name: "List view" }).click();
  await rewind.click();
  await pg.locator("h1#page-checkpoint-rewind").waitFor();
  await pg.goBack();
  await search.waitFor();
  check(await search.inputValue() === "checkpoint rewind" && await category.inputValue() === "Agents"
    && await main.getByRole("button", { name: "List view" }).getAttribute("aria-pressed") === "true",
    "Back restores the catalog search, category and list layout");
  await search.fill("no-component-matches-this-query");
  await main.getByRole("button", { name: "Clear filters" }).click();
  await main.getByRole("button", { name: "Grid view" }).click();
  check(count > 0 && await main.locator("[data-tile]").count() === count, "clearing an empty result restores the full catalog");
  for (const e of errors) problems.push(`catalog: ${e}`);
  await ctx.close();
}

/* Depth studies share their live state with the preview while inspecting files. */
{
  const { ctx, pg, errors } = await open("depth", { phone: true });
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
  await main.getByRole("button", { name: "Try it", exact: true }).click();
  await main.locator("#try-it").waitFor();
  check(await main.locator("[data-variants]").first().getAttribute("aria-expanded") === "false", "Try it works independently of Variants");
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
  await pg.emulateMedia({ reducedMotion: "reduce" });
  const grid = pg.locator('section[aria-labelledby="systems-grid"]');
  const hero = pg.locator('header:has(#page-systems)');
  check(await hero.isVisible() && await grid.evaluate(el => el.getBoundingClientRect().top >= innerHeight - 1),
    "the rotating hero fills the first screen above the component grid");
  await grid.getByRole("button", { name: "Depth", exact: true }).click();
  check(await grid.locator('li > a[href="/depth/slider"]').isVisible(), "Depth links to the canonical Slider page");
  const tiles = grid.locator("ul > li");
  check(await tiles.count() === 9, "the homepage shows all nine demos");
  for (const [width, columns] of [[1440, 3], [820, 2], [390, 1]]) {
    await pg.setViewportSize({ width, height: 900 });
    const tracks = await tiles.evaluateAll((items) => new Set(items.map((item) => item.offsetLeft)).size);
    check(tracks === columns, `at ${width}px the demos form ${columns} columns`);
  }
  await grid.getByRole("button", { name: "Device" }).click();
  check(await grid.locator('li > a[href="/device/switch"]').isVisible(), "demo links follow the selected world");
  for (const e of errors) problems.push(`strict: ${e}`);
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

/* ---------- Flat has no light: a checked box's highlight ---------- */
for (const [look, want] of [["press", 1], ["flat", 0]]) {
  const { ctx, pg, errors } = await open(`${look}/checkbox`);
  const box = pg.locator("main input[type=checkbox]:checked:not(:disabled)").first();
  /* The light falls on what the box draws: under Press the ink block seated in the cut beside the input (wave one's
     body), so every shown piece of the mark is read, not only the input. */
  const lit = await box.evaluate((input) =>
    [input, ...input.parentElement.querySelectorAll("*")]
      .filter((el) => getComputedStyle(el).opacity !== "0")
      .reduce((n, el) => n + getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).filter((l) => /inset/.test(l) && !/transparent|rgba\([^)]*,\s*0\)|\/\s*0\)/.test(l)).length, 0),
  );
  check(want ? lit >= 1 : lit === 0, `${look}: a checked checkbox ${want ? "catches its top highlight" : "catches no top highlight (Flat)"} (${lit} lit inset${lit === 1 ? "" : "s"})`);
  for (const e of errors) problems.push(`checkbox ${look}: ${e}`);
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
  await pg.waitForFunction(() => location.pathname === "/depth/switch");
  check(true, "typing switch and Enter opens the Switch page, in the gallery's world (/depth/switch)");
  await pg.getByRole("dialog").waitFor({ state: "detached" });
  check((await dialogs(pg)) === 0, "the menu closes when a page is picked");

  /* Switch's page is in Flat's world, which has no gallery search: back to home for the header's. */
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

/* ---------- persistent library sidebar & ⌘K on /depth/button ---------- */
{
  const { ctx, pg, errors } = await openPath("/depth/button");
  await pg.locator("main h1").first().waitFor();
  const sidebarAside = pg.locator('aside[aria-label="Library navigation"]').first();
  const sidebar = sidebarAside.locator('nav[aria-label="Library"]').first();
  await sidebar.waitFor();
  const filterInputCount = await sidebarAside.getByLabel("Filter library").count();
  const removedPillCount = await sidebarAside.getByRole("button", { name: /^(All|Saved|Save|Free|Pro)\b/i }).count();
  const hasNoSidebarClutter = filterInputCount === 0 && removedPillCount === 0;
  const docsHeadingVisible = await sidebar.getByText("Docs", { exact: true }).isVisible();
  const docsLinksOk = (
    await Promise.all([
      sidebar.locator('a[href="/depth/about"]').count(),
      sidebar.locator('a[href="/ai"]').count(),
      sidebar.locator('a[href="/changelog"]').count(),
    ])
  ).every((n) => n >= 1);
  const sidebarText = await sidebar.innerText();
  const hasSectionsAndCounts = ["Components", "Blocks", "Screens", "Instruments"].every((label) =>
    new RegExp(`${label}[\\s\\S]{0,24}\\b[1-9]\\d*\\b`).test(sidebarText),
  );
  const sectionLinksOk = (
    await Promise.all([
      sidebar.locator('a[href="/depth/components"]').count(),
      sidebar.locator('a[href="/blocks"]').count(),
      sidebar.locator('a[href="/screens"]').count(),
      sidebar.locator('a[href="/instruments"]').count(),
    ])
  ).every((n) => n >= 1);
  check(
    (await sidebar.isVisible()) &&
      docsHeadingVisible &&
      docsLinksOk &&
      hasSectionsAndCounts &&
      sectionLinksOk &&
      hasNoSidebarClutter,
    "/depth/button renders the persistent library sidebar on desktop (1440px) with Docs, 4 section directory links and counts, and no Filter library input or Saved pills",
  );

  const studiesHeading = sidebar.getByText("Interactive Studies", { exact: true });
  const permStudyLink = sidebar.locator('a[href="/depth/study/permission"]', { hasText: "Permission request" });
  const sevenSegCount = await sidebar.locator('a[href*="seven-segment"]').count();
  const worldBadgeCount = await sidebar.locator("[data-world-source]").count();
  check(
    (await studiesHeading.isVisible()) &&
      (await permStudyLink.isVisible()) &&
      sevenSegCount === 0 &&
      worldBadgeCount === 0,
    '/depth/button desktop sidebar is pure to Depth: lists Interactive Studies ("Permission request") with no Device-exclusive Seven-segment or cross-world badges',
  );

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

/* ---------- unified Depth catalog (> 100 components) & registry index ---------- */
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
    tileCount > 100 && allPresent && errors.length === 0,
    `/depth/components shows ${tileCount} (> 100) components including ${expected.join(", ")}`,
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
