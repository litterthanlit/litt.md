#!/usr/bin/env node
/**
 * Focus and layout shift check (WCAG 2.4.3, 3.2.1): focus never falls to the page when something you pressed goes
 * away, and pages do not jump while they load. From a build.
 *
 *   npm run build && npm run test:focus
 *   node scripts/focus.mjs --dist dist --only tile,cls-button
 *   node scripts/focus.mjs --self-test        each scenario, broken on purpose, must fail
 *
 * At 1440 by 900:
 * - tile: Enter on the overview's Button tile goes to #button, and focus lands on that page's h1, not the body.
 * - sign-in: Enter on #sign-in's submit with the fields filled; 150ms later, while it is busy, the submit still has
 *   focus (a disabled button drops it; the busy button is aria-disabled).
 * - type-to-confirm: on #press/settings (Depth draws the settings studio instead), "Or type to confirm", the studio's name typed, Enter; focus is not on the body.
 * - confirm: Enter on #confirm's thumb; focus is not on the body (the confirmed thumb is aria-disabled).
 * - grid-clip-launcher, grid-step-sequencer: Rack's two grids are one tab stop each (principle 5; plans/audits/rack.md,
 *   finding 5). From the control just before the lead's grid, one Tab lands in the grid, → moves focus to another cell
 *   in it, and one more Tab leaves it.
 * And on a 412 by 823 phone with the CPU slowed 4x:
 * - cls-button, cls-table: the layout shift score of #button and #table over their first 5s, shifts after input
 *   left out, is at most 0.1, Google's good.
 *
 * The self-test breaks each one in the page, as it used to be or as a regression would: a blur after the route
 * focuses its h1, a submit that disables its button, a blur after Enter, a 300px block put on top of main
 * 800ms in, and every cell of a grid put back in the tab order. It fails if any scenario still passes.
 *
 * Needs Playwright, found as a11y.mjs finds it (A11Y_TOOLS, then here, then the cloud container's global copy).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const dist = path.resolve(get("dist", "dist"));
const only = (get("only", "") || "").split(",").filter(Boolean);
const buttonsRoute = get("buttons", "");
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

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  const file = p.startsWith(dist) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : !path.extname(p) ? path.join(dist, "index.html") : null;
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/index.html`;

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true };
const CLS_LIMIT = 0.1;
const scores = [];

const active = (pg) => pg.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return "the body";
  return `<${a.tagName.toLowerCase()}${a.id ? "#" + a.id : ""}> "${(a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 32)}"`;
});
const confirmed = (pg) => pg.locator('main button[aria-label^="Slide to"][aria-disabled="true"]').count();
async function open(pg, id) {
  await pg.goto(`${base}#${id}`, { waitUntil: "networkidle" });
  await pg.waitForSelector("main h1", { timeout: 15_000 });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(300);
}
const blurAfterEnter = () => document.addEventListener("keydown", (e) => {
  if (e.key === "Enter") setTimeout(() => document.activeElement?.blur(), 100);
}, true);
const cls = (route) => ({
  context: PHONE,
  cpu: 4,
  async run(pg) {
    await pg.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    });
    await pg.goto(`${base}#${route}`, { waitUntil: "load" });
    await pg.waitForTimeout(5000);
    const score = await pg.evaluate(() => window.__cls);
    scores.push(`#${route} ${score.toFixed(3)}`);
    return score > CLS_LIMIT ? `#${route} shifts ${score.toFixed(3)} on a slow phone, over ${CLS_LIMIT}` : "";
  },
  broken: () => {
    const wait = setInterval(() => {
      if (!document.querySelector("main h1")) return;
      clearInterval(wait);
      setTimeout(() => {
        const block = document.createElement("div");
        block.style.height = "300px";
        document.querySelector("main").prepend(block);
      }, 800);
    }, 50);
  },
});

/* A grid is one tab stop: Tab from the control before it lands inside, → moves within, and one more Tab leaves. */
const grid = (route) => ({
  context: DESKTOP,
  async run(pg) {
    await open(pg, route);
    const before = await pg.evaluate(() => {
      const g = document.querySelector("main [role=grid]");
      if (!g) return "no grid";
      const tabbable = [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")].filter(
        (el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length && !el.closest("[inert]"),
      );
      const prev = tabbable.filter((el) => !g.contains(el) && el.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      if (!prev) return "nothing before the grid to tab from";
      prev.setAttribute("data-focus-before", "");
      return "";
    });
    if (before) return `#${route}: ${before}`;
    await pg.locator("[data-focus-before]").focus();
    const inGrid = () => pg.evaluate(() => {
      const a = document.activeElement;
      return a && a.closest("[role=grid]") === document.querySelector("main [role=grid]") ? (a.getAttribute("aria-label") || a.textContent || "").trim() : null;
    });
    await pg.keyboard.press("Tab");
    const first = await inGrid();
    if (first === null) return `#${route}: Tab from the control before the grid went to ${await active(pg)}, not into the grid`;
    await pg.keyboard.press("ArrowRight");
    const next = await inGrid();
    if (next === null || next === first) return `#${route}: → from "${first}" left focus on ${next === null ? await active(pg) : `"${next}"`}, not the next cell`;
    await pg.keyboard.press("Tab");
    const out = await inGrid();
    return out === null ? "" : `#${route}: one Tab from "${next}" stayed in the grid, on "${out}"`;
  },
  broken: () => setInterval(() => document.querySelectorAll('[role=grid] [tabindex="-1"]').forEach((el) => { el.tabIndex = 0; }), 100),
});

/* Each scenario returns what went wrong, or "" when focus and layout held. broken runs in the page in the self-test. */
const SCENARIOS = {
  tile: {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "flat/components");
      await pg.locator('main a[href$="/button"]').first().focus();
      await pg.keyboard.press("Enter");
      await pg.waitForSelector("main h1#page-button", { timeout: 10_000 });
      await pg.waitForTimeout(500);
      const ok = await pg.evaluate(() => document.activeElement === document.querySelector("main h1"));
      return ok ? "" : `after Enter on the Button tile, focus is on ${await active(pg)}, not the new page's h1`;
    },
    broken: () => {
      const drop = () => document.addEventListener("focusin", (e) => {
        if (e.target.tagName === "H1") e.target.blur();
      });
      addEventListener("hashchange", drop);
      addEventListener("matter:navigate", drop);
    },
  },
  "sign-in": {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "sign-in");
      await pg.locator("main input[type=email]").first().fill("nick@matterui.dev");
      await pg.locator("main input[type=password]").first().fill("correct horse battery");
      const submit = pg.locator("main button[type=submit]").first();
      await submit.focus();
      await pg.keyboard.press("Enter");
      await pg.waitForTimeout(150);
      const ok = await pg.evaluate(() => document.activeElement === document.querySelector("main button[type=submit]"));
      return ok ? "" : `150ms after Enter on Sign in, focus is on ${await active(pg)}, not the busy submit`;
    },
    broken: () => document.addEventListener("submit", (e) => {
      const button = e.target.querySelector("button[type=submit]");
      setTimeout(() => { button.disabled = true; }, 30);
    }, true),
  },
  "deploy-status": {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "press/deploy-status");
      const on = () => pg.evaluate(() => (document.activeElement === document.body ? "" : document.activeElement.textContent.trim()));
      const say = (t) => (t ? `"${t}"` : "the body");
      /* Step to the last stage with the keys. There Next disables itself, and focus must be on Rebuild. */
      const next = pg.locator("main button").filter({ hasText: /^(Next stage|Promote)$/ }).first();
      if (await next.isDisabled()) return "the lead Deploy status opens on its last stage, so the walk to it cannot be checked";
      await next.focus();
      for (let i = 0; i < 8 && /^(Next stage|Promote)$/.test(await on()); i++) {
        await pg.keyboard.press("Enter");
        await pg.waitForTimeout(150);
      }
      const end = await on();
      if (end !== "Rebuild") return `after the last stage, focus is on ${say(end)}, not Rebuild`;
      /* Now Rebuild: it disables itself, and the key to take focus was disabled until the render that follows. */
      await pg.keyboard.press("Enter");
      await pg.waitForTimeout(200);
      const after = await on();
      return /^(Next stage|Promote)$/.test(after) ? "" : `after Rebuild at the last stage, focus is on ${say(after)}, not the Next stage key`;
    },
    broken: () => document.addEventListener("click", (e) => {
      if (e.target.closest?.("button")?.textContent.trim() === "Rebuild") setTimeout(() => document.activeElement?.blur(), 50);
    }, true),
  },
  "type-to-confirm": {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "press/settings");
      await pg.getByRole("button", { name: "Or type to confirm" }).first().focus();
      await pg.keyboard.press("Enter");
      const field = pg.getByLabel(/^Type ".+" to confirm$/).first();
      await field.waitFor({ timeout: 5000 });
      const name = /^Type "(.+)" to confirm$/.exec(await field.evaluate((el) => el.labels?.[0]?.textContent?.trim() || el.getAttribute("aria-label") || ""))?.[1];
      if (!name) return "could not read the words to type from the field's label";
      await field.focus();
      await pg.keyboard.type(name);
      await pg.keyboard.press("Enter");
      await pg.waitForTimeout(600);
      if (!(await confirmed(pg))) return "typing the studio's name and Enter did not confirm";
      const where = await active(pg);
      return where === "the body" ? "after typing the studio's name and Enter, focus fell to the body" : "";
    },
    broken: blurAfterEnter,
  },
  "confirm": {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "confirm");
      await pg.locator('main button[aria-label^="Slide to"]').first().focus();
      await pg.keyboard.press("Enter");
      await pg.waitForTimeout(600);
      if (!(await confirmed(pg))) return "Enter on the thumb did not confirm";
      const where = await active(pg);
      return where === "the body" ? "after Enter on the thumb, focus fell to the body" : "";
    },
    broken: blurAfterEnter,
  },
  "grid-clip-launcher": grid("rack/clip-launcher"),
  "grid-step-sequencer": grid("rack/step-sequencer"),
  "cls-button": cls("button"),
  "cls-table": cls("table"),
};

function buttonsScenario(route) {
  return {
    context: DESKTOP,
    async run(pg) {
      await open(pg, route);
      const stage = pg.locator('main [data-stage], main section [role="tabpanel"], main section');
      const root = (await stage.count()) ? stage.first() : pg.locator("main");
      const buttons = root.locator('button:not([role="tab"])');
      const count = Math.min(8, await buttons.count());
      if (!count) return `#${route}: no buttons found`;
      let tested = 0;
      for (let i = 0; i < count; i++) {
        if (i >= (await buttons.count())) break;
        const btn = buttons.nth(i);
        const ready = await btn.evaluate((el) => !el.disabled && el.getClientRects().length > 0 && !el.closest("[hidden],[inert]"));
        if (!ready) continue;
        const label = await btn.evaluate((el) => (el.textContent || el.getAttribute("aria-label") || "button").trim().slice(0, 32));
        tested++;
        await btn.focus();
        await pg.keyboard.press("Enter");
        await pg.waitForTimeout(150);
        const dropped = await pg.evaluate(() => !document.activeElement || document.activeElement === document.body);
        if (dropped) return `#${route}: Enter on "${label}" dropped focus to the body`;
      }
      return tested ? "" : `#${route}: no visible enabled buttons found`;
    },
    broken: () => {
      document.addEventListener("click", (e) => {
        const btn = e.target.closest?.("main button");
        if (btn) setTimeout(() => { btn.disabled = true; }, 20);
      }, true);
    },
  };
}

if (buttonsRoute) SCENARIOS[`buttons:${buttonsRoute}`] = buttonsScenario(buttonsRoute);
const names = buttonsRoute ? [`buttons:${buttonsRoute}`] : Object.keys(SCENARIOS).filter((n) => !only.length || only.includes(n));
if (!names.length) { console.error("No scenarios matched."); process.exit(1); }

const browser = await chromium.launch();
const found = [];
const started = Date.now();
for (const name of names) {
  const s = SCENARIOS[name];
  const ctx = await browser.newContext({ ...s.context, reducedMotion: "reduce" });
  if (selfTest) await ctx.addInitScript(s.broken);
  const pg = await ctx.newPage();
  if (s.cpu) await (await ctx.newCDPSession(pg)).send("Emulation.setCPUThrottlingRate", { rate: s.cpu });
  try {
    const what = await s.run(pg);
    if (what) found.push({ name, what });
  } catch (e) {
    found.push({ name, what: `running the check: ${String(e.message || e).split("\n")[0]}`, broke: true });
  }
  await ctx.close();
}
await browser.close();
server.close();
const took = `${Math.round((Date.now() - started) / 1000)}s`;

if (selfTest) {
  const broke = found.filter((f) => f.broke);
  const missed = names.filter((n) => !found.some((f) => f.name === n && !f.broke));
  console.log(`focus self-test: ${names.length - missed.length} of ${names.length} broken scenarios caught${scores.length ? `, layout shift ${scores.join(", ")}` : ""} (${took}).`);
  for (const f of broke) console.log(`✗ ${f.name}: ${f.what}`);
  if (missed.length) console.log(`✗ not caught: ${missed.join(", ")}. The check has gone blind.`);
  process.exit(missed.length || broke.length ? 1 : 0);
}

if (!found.length) {
  console.log(`focus: ${names.join(", ")} hold${scores.length ? `, layout shift ${scores.join(", ")}` : ""} (${took}).`);
  process.exit(0);
}
for (const f of found) console.log(`✗ ${f.name}: ${f.what}`);
console.log(`\nfocus: ${found.length} of ${names.length} scenarios failed.`);
process.exit(1);
