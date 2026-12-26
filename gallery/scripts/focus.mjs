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
 * - confirm: Enter on #confirm's thumb; focus is not on the body (the confirmed thumb is aria-disabled).
 * - confirm-keys: → on #confirm's thumb confirms, and so does End on a fresh one (WCAG 2.1.1).
 * - confirm-hold: pressing the thumb and holding it without moving for the hold's 1.2s confirms, and letting go
 *   early does not (WCAG 2.5.7: a single pointer, no drag). This run is under reduced motion, which waits then confirms.
 * - grid-clip-launcher, grid-step-sequencer: Rack's two grids are one tab stop each (principle 5; plans/audits/rack.md,
 *   finding 5). From the control just before the lead's grid, one Tab lands in the grid, → moves focus to another cell
 *   in it, and one more Tab leaves it.
 * - dialog-mouse: in every world, a mouse click on an open dialog's Cancel lands on Cancel, not on the scrim behind it,
 *   and the click closes the dialog (the page behind takes no clicks, so a panel that loses its own takes none either).
 * - delete-said: in Depth and Press, typing the name and pressing Enter deletes the studio, and the words for it are
 *   written into a live region that is not hidden behind the closing dialog (WCAG 4.1.3).
 * - inspector-undo: in Press, Depth and Plain, deleting a saved version moves focus to the version list, and the
 *   toast's Undo puts it back in its place, still chosen.
 * - form-late: Settings saves over 1.2s. Someone who goes on typing in Name while it saves keeps the field and every
 *   letter, and the answer is said in a status. Someone who waits has focus moved to the answer.
 * - slider-hand: in every world, one thumb and two, a drag by mouse or by finger leaves focus on the thumb and draws
 *   no focus ring, during or after; the first arrow key then draws it (WCAG 2.4.7).
 * - field-hand: in every world, a click into a text field, a select, a combobox, a tag field and the composer firms its
 *   edge or its line and draws no focus ring; Tab away and back then draws it (WCAG 2.4.7). Plain's ring is its 2px line,
 *   which a click firms too.
 * And on a 412 by 823 phone with the CPU slowed 4x:
 * - cls-button, cls-table: the layout shift score of #button and #table over their first 5s, shifts after input
 *   left out, is at most 0.1, Google's good.
 *
 * The self-test breaks each one in the page, as it used to be or as a regression would: a blur after the route
 * focuses its h1, a submit that disables its button, a blur after Enter, a 300px block put on top of main
 * 800ms in, every cell of a grid put back in the tab order, a dialog that takes no clicks, and an answer
 * that always takes focus, a slider that forgets a hand is on it, and a page that takes every hand for the keyboard. It fails if any scenario still passes.
 *
 * Needs Playwright, found as a11y.mjs finds it (A11Y_TOOLS, then here, then the cloud container's global copy).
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

/* What a slider's field draws to say a key has it: any outline, and Heat's corner brackets once nothing holds it. */
const sliderRings = (pg) => pg.evaluate(() => {
  const root = document.querySelector("[data-slider-under-test]");
  const field = root.parentElement.parentElement;
  const rings = [field, ...field.querySelectorAll("*")].filter((el) => {
    const c = getComputedStyle(el);
    return c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 && !/, 0\)$|transparent/.test(c.outlineColor);
  }).length;
  const brackets = root.hasAttribute("data-held") ? 0 : [...field.querySelectorAll('[class*="background-size:6px_2px"]')].filter((el) => getComputedStyle(el).opacity !== "0").length;
  return rings + brackets;
});

/* A drag puts focus on the thumb and rings nothing; the arrow key after it rings. */
const sliderHand = {
  context: { ...DESKTOP, hasTouch: true },
  async run(pg) {
    const touch = await pg.context().newCDPSession(pg);
    for (const world of ["press", "flat", "device", "plain", "rack", "heat", "matte"]) {
      for (const thumbs of [1, 2]) {
        for (const hand of ["mouse", "touch"]) {
          const at = `#${world}/slider, ${thumbs === 1 ? "one thumb" : "a range"} by ${hand}`;
          await open(pg, `${world}/slider`);
          /* The ranges are among the page's variants, closed until asked for. */
          if (thumbs === 2) await pg.locator("main button", { hasText: /^Variants/ }).first().click();
          await pg.waitForFunction((n) => [...document.querySelectorAll("main [data-no-drag]")].some((el) => el.querySelectorAll('[role="slider"]').length === n), thumbs, { timeout: 10_000 });
          await pg.waitForTimeout(400);
          const found = await pg.evaluate((n) => {
            const root = [...document.querySelectorAll("main [data-no-drag]")].find((el) => {
              const own = [...el.querySelectorAll('[role="slider"]')];
              return own.length === n && !el.hasAttribute("data-disabled") && el.getClientRects().length && !el.closest("[inert]");
            });
            if (!root) return false;
            root.setAttribute("data-slider-under-test", "");
            root.scrollIntoView({ block: "center" });
            return true;
          }, thumbs);
          if (!found) return `${at}: no slider found`;
          await pg.waitForTimeout(200);
          const thumb = pg.locator('[data-slider-under-test] [role="slider"]').first();
          const box = await thumb.boundingBox();
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          const finger = (type, to) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: to, y }] });
          if (hand === "mouse") {
            await pg.mouse.move(x, y);
            await pg.mouse.down();
            await pg.mouse.move(x + 30, y, { steps: 4 });
          } else {
            await finger("touchStart", x);
            for (let i = 1; i <= 4; i++) await finger("touchMove", x + i * 8);
          }
          await pg.waitForTimeout(150);
          if (await sliderRings(pg)) return `${at}: a focus ring is drawn while dragging`;
          if (hand === "mouse") await pg.mouse.up();
          else await finger("touchEnd");
          await pg.waitForTimeout(250);
          if (await sliderRings(pg)) return `${at}: a focus ring is left after the drag`;
          if (!(await thumb.evaluate((el) => el === document.activeElement))) return `${at}: focus is on ${await active(pg)}, not the thumb`;
          await pg.keyboard.press("ArrowRight");
          await pg.waitForTimeout(250);
          if (!(await sliderRings(pg))) return `${at}: the arrow key after the drag draws no focus ring`;
        }
      }
    }
    return "";
  },
  broken: () => new MutationObserver((list) => {
    for (const { target } of list) if (target.hasAttribute("data-by-hand")) target.removeAttribute("data-by-hand");
  }).observe(document, { subtree: true, attributeFilter: ["data-by-hand"] }),
};

/* How a field and the boxes round it are drawn, and how many rings are on them: a visible outline, or an unblurred
   shadow outside or inside, 2px or wider. */
const fieldLook = (field) => field.evaluate((el) => {
  const clear = (color) => /^transparent$|[,/] 0\)$/.test(color);
  const look = [];
  let rings = 0;
  for (let i = 0; el && i < 6; i++, el = el.parentElement) {
    const c = getComputedStyle(el);
    const outline = c.outlineStyle === "none" || clear(c.outlineColor) ? 0 : parseFloat(c.outlineWidth);
    if (outline >= 2) rings++;
    for (const [, color, spread] of c.boxShadow.matchAll(/((?:rgba?|oklab|oklch|color)\([^)]*\)) 0px 0px 0px ([\d.]+)px/g)) if (parseFloat(spread) >= 2 && !clear(color)) rings++;
    look.push(outline && `${outline} ${c.outlineColor}`, c.boxShadow, c.borderBottom, c.backgroundImage, c.backgroundSize);
  }
  return { look: look.join("|"), rings };
});

/* A click firms the edge and rings nothing; Tab away and back rings. */
const fieldHand = {
  context: DESKTOP,
  async run(pg) {
    for (const world of ["press", "flat", "device", "plain", "rack", "heat", "matte"]) {
      for (const part of ["input", "select", "combobox", "token-input", "composer"]) {
        const at = `#${world}/${part}`;
        await open(pg, `${world}/${part}`);
        const field = pg.locator('main :is(input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"]), textarea, button[role="combobox"]):enabled').first();
        await field.scrollIntoViewIfNeeded();
        const rest = await fieldLook(field);
        await field.click();
        await pg.mouse.move(2, 2);
        await pg.waitForTimeout(200);
        const clicked = await fieldLook(field);
        if (clicked.rings > rest.rings) return `${at}: a click draws a focus ring`;
        /* Matte's composer has no edge to firm: its caret alone says where you are. */
        if (clicked.look === rest.look && at !== "#matte/composer") return `${at}: a click leaves the field as it was at rest`;
        await pg.keyboard.press("Escape");
        await field.focus();
        await pg.keyboard.press("Tab");
        await pg.keyboard.press("Shift+Tab");
        await pg.waitForTimeout(200);
        const keyed = await fieldLook(field);
        if (world === "plain" ? keyed.look === rest.look : keyed.rings <= rest.rings) return `${at}: Tab back to the field draws no focus ring`;
      }
    }
    return "";
  },
  broken: () => new MutationObserver(() => {
    if (document.documentElement.dataset.hand === "pointer") document.documentElement.dataset.hand = "keyboard";
  }).observe(document, { subtree: true, attributeFilter: ["data-hand"] }),
};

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
  "confirm-keys": {
    context: DESKTOP,
    async run(pg) {
      for (const key of ["ArrowRight", "End"]) {
        await open(pg, "confirm");
        await pg.locator('main button[aria-label^="Slide to"]').first().focus();
        await pg.keyboard.press(key);
        await pg.waitForTimeout(300);
        if (!(await confirmed(pg))) return `${key} on the thumb did not confirm`;
      }
      return "";
    },
    broken: () => document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "End") e.stopImmediatePropagation();
    }, true),
  },
  "confirm-hold": {
    context: DESKTOP,
    async run(pg) {
      await open(pg, "confirm");
      const thumb = pg.locator('main button[aria-label^="Slide to"]').first();
      const box = await thumb.boundingBox();
      if (!box) return "no thumb to press";
      const at = [box.x + box.width / 2, box.y + box.height / 2];
      await pg.mouse.move(...at);
      await pg.mouse.down();
      await pg.waitForTimeout(600);
      await pg.mouse.up();
      await pg.waitForTimeout(1000);
      if (await confirmed(pg)) return "letting go after 0.6s of holding still confirmed";
      await pg.mouse.move(...at);
      await pg.mouse.down();
      await pg.waitForTimeout(1500);
      const done = await confirmed(pg);
      await pg.mouse.up();
      return done ? "" : "holding the thumb still for 1.5s did not confirm";
    },
    broken: () => document.addEventListener("pointerdown", (e) => {
      if (e.target.closest?.('button[aria-label^="Slide to"]')) e.stopImmediatePropagation();
    }, true),
  },
  "dialog-mouse": {
    context: DESKTOP,
    async run(pg) {
      for (const world of ["press", "flat", "device", "plain", "rack", "heat", "matte"]) {
        await open(pg, `${world}/dialog`);
        await pg.locator("main button", { hasText: "Publish matterui.dev v3" }).first().click();
        const dialog = pg.locator('[role="dialog"]').first();
        const cancel = dialog.locator("button", { hasText: "Cancel" }).first();
        await cancel.waitFor({ timeout: 5_000 });
        await pg.waitForTimeout(400);
        const box = await cancel.boundingBox();
        const at = [box.x + box.width / 2, box.y + box.height / 2];
        const under = await cancel.evaluate((el, [x, y]) => {
          const hit = document.elementFromPoint(x, y);
          return el.contains(hit) ? "" : hit?.getAttribute("data-depth-scrim") ? "the scrim" : (hit?.tagName ?? "nothing").toLowerCase();
        }, at);
        if (under) return `#${world}/dialog: a click on Cancel lands on ${under}`;
        await pg.mouse.click(...at);
        await dialog.waitFor({ state: "hidden", timeout: 3_000 });
      }
      return "";
    },
    broken: () => addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = '[role="dialog"]{pointer-events:none!important}';
      document.head.append(style);
    }),
  },
  "delete-said": {
    context: DESKTOP,
    async run(pg) {
      for (const world of ["flat", "press"]) {
        await open(pg, `${world}/settings`);
        await pg.evaluate(() => {
          window.__said = [];
          new MutationObserver((changes) => {
            for (const { target } of changes) {
              const live = (target instanceof Element ? target : target.parentElement)?.closest('[aria-live], [role="status"]');
              if (live?.textContent.includes("deleted")) window.__said.push(!live.closest('[aria-hidden="true"], [inert]'));
            }
          }).observe(document.body, { subtree: true, childList: true, characterData: true });
        });
        await pg.locator("main button", { hasText: /^Delete( studio)?$/ }).first().click();
        const name = pg.locator('[role="dialog"] input').first();
        await name.fill("Halo Studio");
        await name.press("Enter");
        await pg.waitForTimeout(900);
        const said = await pg.evaluate(() => window.__said);
        if (!said.includes(true)) return `#${world}/settings: the delete is ${said.length ? "said only while hidden" : "not said"}`;
      }
      return "";
    },
    broken: () => new MutationObserver(() => document.querySelectorAll('[aria-live], [role="status"]').forEach((el) => el.setAttribute("aria-hidden", "true")))
      .observe(document, { subtree: true, childList: true }),
  },
  "inspector-undo": {
    context: DESKTOP,
    async run(pg) {
      for (const world of ["press", "flat", "plain"]) {
        await open(pg, `${world}/inspector`);
        await pg.evaluate(() => localStorage.clear());
        await open(pg, `${world}/inspector`);
        await pg.locator("main button", { hasText: /^Variants/ }).first().click();
        const panel = pg.getByRole("region", { name: "Project card" }).first();
        const list = panel.getByRole("combobox", { name: "Version" });
        const save = panel.getByRole("button", { name: "Save", exact: true });
        const versions = async () => {
          await list.click();
          const names = (await pg.getByRole("option").allInnerTexts()).map((t) => t.trim());
          await pg.keyboard.press("Escape");
          await pg.waitForTimeout(300);
          return names.join(", ");
        };
        await save.click();
        await panel.getByRole("button", { name: "Reset" }).click();
        await save.click();
        await list.click();
        await pg.getByRole("option", { name: "Version 1" }).click();
        await pg.waitForTimeout(300);
        await panel.getByRole("button", { name: "Delete Version 1" }).press("Enter");
        await pg.waitForTimeout(400);
        const at = `#${world}/inspector`;
        if (!(await list.evaluate((el) => el === document.activeElement))) return `${at}: after the delete, focus is on ${await active(pg)}`;
        if ((await versions()) !== "Version 2") return `${at}: the delete left "${await versions()}"`;
        const undo = pg.locator("[data-toast-id]", { hasText: "Version 1 deleted" }).getByRole("button", { name: /Undo/ });
        if (!(await undo.count())) return `${at}: no toast with Undo`;
        await undo.click();
        await pg.waitForTimeout(500);
        const back = await versions();
        if (back !== "Version 1, Version 2") return `${at}: Undo left "${back}"`;
        const chosen = (await list.innerText()).trim();
        if (chosen !== "Version 1") return `${at}: after Undo the list says "${chosen}"`;
      }
      return "";
    },
    broken: () => document.addEventListener("click", (e) => {
      if (e.target.closest?.("[data-toast-id] button")) e.stopImmediatePropagation();
    }, true),
  },
  "form-late": {
    context: DESKTOP,
    async run(pg) {
      const answer = pg.locator('main form [role="group"]', { hasText: "Settings saved." }).first();
      await open(pg, "press/settings");
      const field = pg.locator("main form input").first();
      await field.fill("Ana");
      await field.press("Enter");
      for (const letter of " Lindqvist") { await pg.keyboard.type(letter); await pg.waitForTimeout(190); }
      await answer.waitFor({ timeout: 5_000 });
      const value = await field.inputValue();
      if (value !== "Ana Lindqvist") return `typing on while it saves leaves "${value}"`;
      if (!(await pg.locator('main form > [role="status"]').innerText()).includes("Settings saved.")) return "the late answer is not said";
      await field.press("Enter");
      await answer.waitFor({ state: "hidden", timeout: 3_000 });
      await answer.waitFor({ timeout: 5_000 });
      await pg.waitForTimeout(100);
      return (await answer.evaluate((el) => el === document.activeElement)) ? "" : "someone who waited is not taken to the answer";
    },
    broken: () => new MutationObserver(() => {
      const el = [...document.querySelectorAll('main form [role="group"]')].find((x) => x.textContent.includes("Settings saved."));
      if (el && !el.dataset.taken) { el.dataset.taken = "1"; el.focus(); }
    }).observe(document, { subtree: true, childList: true }),
  },
  "grid-clip-launcher": grid("rack/clip-launcher"),
  "grid-step-sequencer": grid("rack/step-sequencer"),
  "slider-hand": sliderHand,
  "field-hand": fieldHand,
  "cls-button": cls("button"),
  "cls-table": cls("table"),
};

function buttonsScenario(route) {
  return {
    context: DESKTOP,
    async run(pg) {
      await open(pg, route);
      const stage = pg.locator('main [data-stage], main [data-stage-panel], main section');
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

const browser = watchTabs(await chromium.launch());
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
