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
 * - the hero block is not live: section[data-world-hero] has no framed block, nothing in it takes focus, or two worlds
 *   open on the same block,
 * - the first screen does not hold exactly one accent fill (R6; the Install button; none on Device, whose Install is
 *   the ink key, or on Plain, whose Install is
 *   link-blue words), or a second sits less than one
 *   screen below it. Flat counts both the general ink accent and the blue action fill,
 * - Foundations is not five cards labelled Color, Type, Light, Shape and Motion, or a card's text is not the world's
 *   line in src/gallery/look.ts (read from that file, so the prose lives once),
 * - a world's pages (#<world>, #<world>/about, #<world>/components, #<world>/button) link to no other world at rest,
 *   have a Home link (/, /systems/, or matterui.dev/systems/), draw the gallery sidebar (nav[aria-label="Components"]),
 *   mark the current page with aria-current="page", and wear only their world,
 * - each world opens on Button with Button marked current, while /<world>/about keeps its distinct live hero frame,
 * - the sidebar filter narrows the list and restores it on Esc, prev/next cards follow sidebar order, the On this page
 *   TOC exists at 1440 and not at 390, and an old /<world>#only-here anchor lands on /<world>/about,
 * - a world page scrolls sideways at 390 or at 320,
 * - a world page has no Only here section (section#only-here[data-only-here]), or its abilities are not the world's
 *   abilities from look.ts, in order, or its parts are not exactly the pages whose meta.worlds names this world alone
 *   (read from src/gallery/pages, so no list is written here): a part missing, or a part of another world,
 * - the Systems page (#systems) is not a card per world linking #press, #flat, #device, #plain, #rack and #heat in order, each named by the
 *   system and its line from look.ts, beside its cover scene, inert and hidden, the link the card's one stop, or it
 *   scrolls sideways,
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

const browser = await chromium.launch();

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
  const hero = document.querySelector("section[data-world-hero]");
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
  await pg.locator("section[data-world-hero] :is(button, a[href])").first().waitFor();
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

const FILTER_CLAIM = "the sidebar filter narrows the list and restores it on Esc";
const CURRENT_CLAIM = 'the current sidebar item carries aria-current="page"';
const PREV_NEXT_CLAIM = "prev and next page cards follow sidebar order";
const TOC_CLAIM = "the On this page TOC exists at 1440 and not at 390";
const ANCHOR_CLAIM = "an old /<world>#only-here anchor lands on /<world>/about";
const SIDEBAR_HEADER_CLAIM = "no sidebar link's box is covered by the sticky header at 1440 after load";

async function checkNavReworkClaims(mutateMap = {}, only = null) {
  /* 1. Sidebar filter narrows the list by item name only and restores it on Esc */
  if (!only || only === "filter") {
    const { ctx, pg } = await open("flat/button", { width: 1440, height: 900 });
    const nav = pg.locator('nav[aria-label="Components"]').first();
    await nav.waitFor();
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
    const hidesCalendar = (await nav.locator('a[href="/depth/calendar"]').count()) === 0;
    await input.press("Escape");
    await pg.waitForTimeout(100);
    const afterCount = await nav.locator("a[href]").count();
    const ok = focused && filteredCount > 0 && filteredCount < beforeCount && hasSelect && hidesButton && hidesCalendar && afterCount === beforeCount;
    claim(
      FILTER_CLAIM,
      ok ? null : `focused=${focused}, before=${beforeCount}, filtered=${filteredCount}, hasSelect=${hasSelect}, hidesButton=${hidesButton}, hidesCalendar=${hidesCalendar}, after=${afterCount}`,
    );
    await ctx.close();
  }

  /* 2. aria-current on the current sidebar item */
  if (!only || only === "current") {
    const checks = [
      ["flat/button", "/depth/button"],
      ["flat/about", "/depth/about"],
      ["device", "/device/button"],
      ["matte/table", "/matte/table"],
    ];
    for (const [route, wantHref] of checks) {
      const { ctx, pg } = await open(route, { width: 1440, height: 900 });
      const nav = pg.locator('nav[aria-label="Components"]').first();
      await nav.waitFor();
      if (mutateMap.current) await pg.evaluate(mutateMap.current);
      const current = await nav.locator('a[aria-current="page"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      claim(CURRENT_CLAIM, current.length === 1 && current[0] === wantHref ? null : `${route}: aria-current=${JSON.stringify(current)} (want ["${wantHref}"])`);
      await ctx.close();
    }
  }

  /* 3. Prev/next cards follow sidebar order */
  if (!only || only === "prevNext") {
    for (const route of ["flat/checkbox", "device/button"]) {
      const { ctx, pg } = await open(route, { width: 1440, height: 900 });
      await pg.locator('nav[aria-label="Components"] a[aria-current="page"]').first().waitFor();
      if (mutateMap.prevNext) await pg.evaluate(mutateMap.prevNext);
      const r = await pg.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Components"]');
        const links = nav ? [...nav.querySelectorAll("a[href]")] : [];
        const idx = links.findIndex((a) => a.getAttribute("aria-current") === "page");
        const wantPrev = idx > 0 ? links[idx - 1].getAttribute("href") : null;
        const wantNext = idx >= 0 && idx < links.length - 1 ? links[idx + 1].getAttribute("href") : null;
        const gotPrev = document.querySelector("[data-prev-page]")?.getAttribute("href") ?? null;
        const gotNext = document.querySelector("[data-next-page]")?.getAttribute("href") ?? null;
        return { idx, wantPrev, wantNext, gotPrev, gotNext };
      });
      const ok = r.idx >= 0 && r.gotPrev === r.wantPrev && r.gotNext === r.wantNext;
      claim(PREV_NEXT_CLAIM, ok ? null : `${route}: ${JSON.stringify(r)}`);
      await ctx.close();
    }
  }

  /* 4. On this page TOC exists at 1440 and not at 390 */
  if (!only || only === "toc") {
    for (const route of ["flat/button", "device/about"]) {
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

  /* 6. No sidebar link's box is covered by the sticky header (or filter) at 1440 after load */
  if (!only || only === "sidebarHeader") {
    for (const route of ["flat/details", "flat/button"]) {
      const { ctx, pg } = await open(route, { width: 1440, height: 900 });
      await pg.locator('nav[aria-label="Components"] a[aria-current="page"]').first().waitFor();
      await pg.waitForTimeout(150);
      if (mutateMap.sidebarHeader) await pg.evaluate(mutateMap.sidebarHeader);
      const r = await pg.evaluate(() => {
        const header = document.querySelector("header");
        const nav = document.querySelector('nav[aria-label="Components"]');
        const scroller = nav?.querySelector(".library-sidebar-scroll");
        const filter = nav?.querySelector("input[data-sidebar-filter]")?.closest("div");
        if (!header || !nav || !scroller) return { ok: false, reason: "missing header, nav, or scroller" };
        const hdr = header.getBoundingClientRect();
        const sc = scroller.getBoundingClientRect();
        const filt = filter?.getBoundingClientRect() ?? null;
        const scStyle = getComputedStyle(scroller);
        const clipped = scStyle.overflowY === "auto" || scStyle.overflowY === "scroll" || scStyle.overflowY === "hidden";
        if (window.scrollY !== 0) return { ok: false, reason: `window scrolled on load (scrollY=${window.scrollY})` };
        if (sc.top < hdr.bottom - 0.5) return { ok: false, reason: `scroller top (${Math.round(sc.top)}) sits above header bottom (${Math.round(hdr.bottom)})` };
        if (filt && sc.top < filt.bottom - 0.5) return { ok: false, reason: `scroller top (${Math.round(sc.top)}) overlaps filter bottom (${Math.round(filt.bottom)})` };
        const covered = [];
        for (const a of nav.querySelectorAll("a[href]")) {
          const box = a.getBoundingClientRect();
          if (box.width <= 0 || box.height <= 0) continue;
          const clipTop = clipped ? Math.max(0, sc.top) : 0;
          const clipBot = clipped ? Math.min(window.innerHeight, sc.bottom) : window.innerHeight;
          const visTop = Math.max(box.top, clipTop);
          const visBot = Math.min(box.bottom, clipBot);
          if (visBot - visTop < 2) continue;
          const cx = box.left + box.width / 2;
          const cy = (visTop + visBot) / 2;
          const hit = document.elementFromPoint(cx, cy);
          if (hit && header.contains(hit)) {
            covered.push(`${a.getAttribute("href")} (box ${Math.round(box.top)}..${Math.round(box.bottom)} behind header ${Math.round(hdr.top)}..${Math.round(hdr.bottom)})`);
          } else if (filt && hit && filter.contains(hit)) {
            covered.push(`${a.getAttribute("href")} (behind filter)`);
          }
        }
        const active = nav.querySelector('a[aria-current="page"]')?.getBoundingClientRect();
        const activeVisible = active ? active.top >= sc.top - 1 && active.bottom <= sc.bottom + 1 : false;
        if (!activeVisible) return { ok: false, reason: `active link outside scroller (${active ? `${Math.round(active.top)}..${Math.round(active.bottom)}` : "none"} vs ${Math.round(sc.top)}..${Math.round(sc.bottom)})` };
        return covered.length ? { ok: false, reason: covered.slice(0, 3).join("; ") } : { ok: true };
      });
      claim(SIDEBAR_HEADER_CLAIM, r.ok ? null : `${route}: ${r.reason}`);
      await ctx.close();
    }
  }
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
    ["the hero block is framed and live: a labelled frame, and a named button or link in it takes focus", () => document.querySelectorAll("section[data-world-hero] :is(button, a[href])").forEach((el) => el.remove())],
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
    [FILTER_CLAIM, "filter", { filter: () => { const el = document.querySelector("input[data-sidebar-filter]"); if (el) el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); } }, true); } }],
    [CURRENT_CLAIM, "current", { current: () => document.querySelectorAll('nav[aria-label="Components"] a[aria-current="page"]').forEach((el) => el.removeAttribute("aria-current")) }],
    [PREV_NEXT_CLAIM, "prevNext", { prevNext: () => { const p = document.querySelector("[data-prev-page]"); if (p) p.setAttribute("href", "/wrong"); } }],
    [TOC_CLAIM, "toc", { tocPhone: () => { const n = document.createElement("nav"); n.setAttribute("aria-label", "On this page"); document.body.append(n); } }],
    [TOC_CLAIM, "toc", { tocDesktop: () => document.querySelectorAll('nav[aria-label="On this page"]').forEach((el) => el.remove()) }],
    [ANCHOR_CLAIM, "anchor", { anchor: () => document.querySelector("section#only-here")?.remove() }],
    [SIDEBAR_HEADER_CLAIM, "sidebarHeader", { sidebarHeader: () => { const sc = document.querySelector('nav[aria-label="Components"] .library-sidebar-scroll'); if (sc) sc.style.marginTop = "-80px"; } }],
  ];
  for (const [name, only, mutateMap] of navBreaks) {
    claims.clear();
    await checkNavReworkClaims(mutateMap, only);
    const caught = (claims.get(name) ?? []).length > 0;
    if (!caught) missed++;
    console.log(`${caught ? "✓" : "✗"} self-test: "${name.slice(0, 60)}…" ${caught ? "is caught" : "is MISSED"}`);
  }

  await browser.close();
  server.close();
  if (missed) { console.error(`\nworlds --self-test: ${missed} injected break${missed === 1 ? "" : "s"} went unseen.`); process.exit(1); }
  console.log(`\nworlds --self-test: all ${breaks.length + navBreaks.length} injected breaks are caught.`);
  process.exit(0);
}

/* ---------- every world, every size, both themes (/<world>/about) ---------- */
const seen = new Map();
for (const world of WORLDS) for (const size of SIZES) for (const scheme of ["light", "dark"]) {
  const r = await audit(world, size, scheme);
  if (size.label === "1440" && scheme === "light") seen.set(world.id, r.frames.join("|"));
}
claim("each world's /about opens on its own block (a different hero frame each)", new Set(seen.values()).size === WORLDS.length ? null : `hero frames per world: ${JSON.stringify([...seen])}`);

/* ---------- every world opens on Button with Button marked current ---------- */
for (const world of WORLDS) {
  const { ctx, pg, errors } = await open(world.id, { width: 1440, height: 900 });
  await pg.locator("main h1").first().waitFor();
  await pg.waitForLoadState("networkidle");
  const r = await pg.evaluate(() => ({
    h1: document.querySelector("main h1")?.textContent?.trim() ?? "",
    current: document.querySelector('nav[aria-label="Components"] a[aria-current="page"]')?.textContent?.trim() ?? "",
    currentHref: document.querySelector('nav[aria-label="Components"] a[aria-current="page"]')?.getAttribute("href") ?? "",
  }));
  const wantHref = `/${publicRoute(`${world.id}/button`)}`;
  claim(
    "each world opens on Button with Button marked current",
    r.h1 === "Button" && r.current === "Button" && r.currentHref === wantHref
      ? null
      : `/${publicRoute(world.id)}: h1="${r.h1}", sidebar current="${r.current}" (${r.currentHref})`,
  );
  for (const e of errors) claim("a world page throws nothing", `/${world.id}: ${e}`);
  await ctx.close();
}

/* ---------- 320 wide ---------- */
for (const world of WORLDS) for (const scheme of ["light", "dark"]) {
  const { ctx, pg } = await open(`${world.id}/about`, { width: 320, height: 640, scheme, phone: true });
  await pg.locator("section[data-world-hero] :is(button, a[href])").first().waitFor();
  await pg.waitForLoadState("networkidle");
  const wide = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  claim("a world page does not scroll sideways at 1440 or 390", wide > 0 ? `${world.id} · ${scheme} · 320: the page is ${wide}px wider than the screen` : null);
  await ctx.close();
}

let menuReference;
/* ---------- a world is closed at rest, draws the gallery sidebar, and wears only its world ---------- */
for (const world of WORLDS) {
  for (const sub of ["", "/about", "/components", "/button"]) {
    const { ctx, pg, errors } = await open(`${world.id}${sub}`, { width: 1440, height: 900 });
    await pg.locator("main h1").first().waitFor({ state: "attached" });
    await pg.waitForLoadState("networkidle");
    const r = await pg.evaluate((id) => {
      const others = ["press", "flat", "device", "plain", "rack", "heat", "matte"].filter((w) => w !== id);
      if (id !== "flat") others.push("depth");
      const hrefs = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
      const sidebar = document.querySelector('nav[aria-label="Components"]');
      const sidebarCurrent = sidebar ? sidebar.querySelectorAll('a[aria-current="page"]').length : 0;
      const primaryCurrent = document.querySelectorAll('header nav[aria-label="Primary"] a[aria-current="page"]').length;
      return {
        foreign: hrefs.filter((h) => others.some((w) => h === `/${w}` || h.startsWith(`/${w}/`) || h === `#${w}` || h.startsWith(`#${w}/`))),
        home: hrefs.includes("/") || hrefs.includes("/systems/") || hrefs.includes("https://matterui.dev/systems/"),
        sidebar: Boolean(sidebar && sidebar.getClientRects().length > 0),
        markedCurrent: sidebarCurrent > 0 || primaryCurrent > 0,
        material: document.documentElement.dataset.material ?? "press",
      };
    }, world.id);
    const where = `/${world.id}${sub}`;
    claim("a world's pages link to no other world at rest, and Home is the way out", r.foreign.length === 0 && r.home ? null : `${where}: links to ${JSON.stringify(r.foreign)}, Home ${r.home ? "present" : "missing"}`);
    claim(
      "a world's pages draw the gallery sidebar, mark the current page, and wear only their world",
      r.sidebar && r.markedCurrent && r.material === world.id
        ? null
        : `${where}: sidebar=${r.sidebar}, markedCurrent=${r.markedCurrent}, material=${r.material}`,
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

/* ---------- sidebar filter, aria-current, prev/next order, TOC breakpoint, and old #only-here anchors ---------- */
await checkNavReworkClaims();

/* ---------- the phone's world switcher sheet ---------- */
{
  const { ctx, pg } = await open("systems", { width: 390, height: 844 });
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

/* ---------- the Systems page ---------- */
for (const size of SIZES) {
  const { ctx, pg, errors } = await open("systems", { ...size });
  await pg.locator("main ul[aria-label=Systems] > li").first().waitFor();
  await pg.waitForLoadState("networkidle");
  await pg.waitForFunction((n) => [...document.querySelectorAll("main ul[aria-label=Systems] [inert]")].filter((c) => c.querySelector("button, input, [role]")).length === n, WORLDS.length, { timeout: 5000 }).catch(() => {});
  const r = await pg.evaluate(() => ({
    cards: [...document.querySelectorAll("main ul[aria-label=Systems] > li")].map((li) => ({
      href: li.querySelector(":scope > a")?.getAttribute("href"),
      name: li.querySelector(":scope > a")?.textContent.trim(),
      cover: !!li.querySelector(":scope > [inert][aria-hidden=true] :is(button, input, [role])"),
      focusables: [...li.querySelectorAll("button, input, select, textarea, a[href], [tabindex]")].filter((e) => !e.closest("[inert]")).length,
    })),
    wide: document.documentElement.scrollWidth > innerWidth,
  }));
  const want = WORLDS.map((w) => `/${publicRoute(w.id)}`);
  const ok = r.cards.map((c) => c.href).join(",") === want.join(",") && r.cards.every((c, i) => c.name.startsWith(WORLDS[i].name) && c.name.includes(WORLDS[i].line) && c.cover && c.focusables === 1);
  claim("the Systems page is a card per world, in order, each a link to its page named by the system and its line, over its cover scene out of reach", ok ? null : `${size.label}: ${JSON.stringify(r.cards)}`);
  claim("the Systems page does not scroll sideways", r.wide ? `${size.label}: the page scrolls sideways` : null);
  for (const e of errors) claim("the Systems page throws nothing", `${size.label}: ${e}`);
  await ctx.close();
}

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
