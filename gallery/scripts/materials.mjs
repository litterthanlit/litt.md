#!/usr/bin/env node
/**
 * World material checks (plans/024, Device, phase 2; Flat leftovers; Heat & Rack invariants), after the components
 * repo's check:anatomy. From a build, on the player (#device) and every #device/* page (scripts/routes.mjs), plus
 * Flat (#flat, #flat/components), Heat (#heat, #heat/components), and Rack (#rack, #rack/components), light and dark,
 * at 1440 by 900, with Variants open.
 *
 *   npm run build && npm run test:materials
 *   node scripts/materials.mjs --pages device/button,device/tag
 *   node scripts/materials.mjs --self-test     injects 25 material breaks across Device, Flat, Heat, Rack and Press, fails if missed
 *
 * It fails when, anywhere on a Device page:
 * - an element carries a data-part kind that is not one of Device's (KINDS, after matter-principles.md, Device's materials,
 *   and plans/024's table),
 * - the accent (orange) shows as a fill, a text colour, an SVG fill or stroke, or a border, except in a lamp (an element
 *   in data-part="light"); a hand on it and the focus ring are never at rest, and the ring is an outline or a shadow,
 *   which this does not read,
 * - a dark panel stands in the body: an opaque fill at least 80 by 32px that is near black (in light, OKLab lightness
 *   under 0.45; in dark, under 0.15, below the cut wells), outside keys, caps, buttons and lamps. Device is one body
 *   and draws no inner screen,
 *   The page's own --canvas, off any plate, is not a panel: at night the page is near black,
 * - a box outlined all the way round and filled with a body tone stands on a plate: a screen or a card sits straight on it,
 * - a pane stands on a plate: an opaque fill that size which is lighter than every tone of the body or darker than the
 *   well's, outside keys, caps, buttons, lamps, tape, fields, the current item
 *   and Progress's tape window. A part that needs a ground takes one well,
 * - any other colour shows: a data hue, green or amber. The body's greys and the ink are fine; so are red (REC, the
 *   playhead, a fault) and the one blue on the screen (selection on glass, --select), within 0.03 in OKLab.
 *   One more, by Nick's decision, kept in tokens.css beside the tokens: 'The four state marks are the only colour a state
 *   gets (Nick, "all yes"): yellow waits on you, blue works, green is done, red failed. Yellow cannot hold 3:1 on the body
 *   by itself, so it carries a darker edge.' So a status mark may show exactly those tokens (STATE_TOKENS): an element
 *   in [data-status-mark], at most 24px each way, that holds no words. A word, a fill, a larger mark, a mark in any
 *   other blue, green or yellow, and one of these colours on anything that is not a status mark still fail.
 *   Two marks Nick picked by name are let through by their own hook (PICKED_MARKS): the presence dot on a face, green
 *   online and yellow away, and the green check an agent's mark turns into when it is done, up to 48px,
 * - a stage's ground is not the plate: every component stage (section[data-arrive=stage] > its box), every study stage
 *   below them (Anatomy, States and Replay, [data-stage=study], plans/audits/device.md, finding 4) and every wall tile
 *   (data-tile) in #device/components is data-part="plate" and paints --plate-face.
 * A colour is read in OKLCH from the computed background (its colour and any colour in a gradient), the text colour of
 * an element with its own words, an SVG's fill and stroke, and a drawn border. Under 0.035 chroma it is a grey. Images,
 * video and canvas are content, not material (a cover keeps its palette), and so is code, whose highlighting is the
 * reader's; so is a colour the data paints inline (a product's swatch, the colour picker's colour), or anything
 * inside [data-artwork].
 *
 * On Flat's pages it fails when an element carries a data-part kind that is not one of Flat's (FLAT_KINDS, after
 * matter-principles.md, Flat's materials, and plans/024's phase 1 list), or when a part of Flat's player body (a pill, Play,
 * the screen) is in no data-part. Flat's colour rule is not read here: test:wall and test:playground hold its one ink
 * fill, and its data hues are the data's.
 *
 * On Heat's pages (#heat, #heat/components) it fails when data-material is not "heat", when the player omits
 * [data-play-object="heat"], when any Heat body or player-body surface casts a drop shadow (non-zero offset or blur;
 * zero-offset 1px outlines pass), or when a Heat slab/control rounds its corners (radio circles and tiny <=16px marks exempt).
 *
 * On Rack's pages (#rack, #rack/components) it fails when data-material is not "rack", when the player omits
 * [data-play-object="rack"], or when any Rack body or player-body surface casts a drop shadow (zero-offset 1px outlines pass).
 *
 * KNOWN holds breaks that are not fixed yet: each prints, none fails the run, and one that no longer happens fails it,
 * so the entry goes when the fix lands. The player (#device) is read too, on Home, as it opens.
 *
 * Needs Playwright, found as the other page checks find it (A11Y_TOOLS, then here, then the cloud container's copy).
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

/** Device's data-part kinds (plans/024, Device, phase 1; taste/matter-principles.md, Device's materials). */
export const KINDS = ["plate", "well", "slot", "collar", "key", "cap", "chip", "window", "light",
  "lettering", "matrix", "reel", "tape", "face"];

/** Flat's data-part kinds (plans/024, Flat, phase 1; taste/matter-principles.md, Flat's materials). */
export const FLAT_KINDS = ["ground", "paper", "pill", "circle", "bubble", "ink", "ink-card", "outline", "float", "mark", "figure", "lettering"];

/** Press's data-part kinds (plans/024, Press, phase 1). */
export const PRESS_KINDS = ["surface", "tray", "cut", "block", "plate", "slot", "fill", "cap", "notch", "mark", "glass", "lettering"];

/** The state colours Nick approved for Device's small status marks (tokens.css, "The four state marks"). Red needs no entry: the rule has always let it be. */
export const STATE_TOKENS = ["--status-info-mark", "--status-success-mark", "--status-warning-mark", "--status-warning-edge"];

/** The two coloured marks Nick picked for Device by name (25 December 2026). Each is one hook, one colour and its largest size in px. */
export const PICKED_MARKS = [
  { hook: '[data-avatar-dot="online"]', token: "--status-success-mark", most: 12 },
  { hook: '[data-avatar-dot="away"]', token: "--status-warning-mark", most: 12 },
  { hook: '[data-body="device"][data-agent][data-state="done"]', token: "--status-success-mark", most: 48 },
];

/** Breaks not fixed yet, as "page · theme · rule · what": printed, never failing, and failing once gone. */
const KNOWN = [];

const only = (get("pages", selfTest ? "device/button,flat/about,heat,rack,press" : "") || "").split(",").filter(Boolean);
/* #device is the player: the recorder and what its screen shows, read since plan 024's phase 4 drew it in Device's materials.
   Flat, Heat, Rack, and Press are read on their players and their gallery views, which between them draw every world body. */
const PAGES = only.length
  ? only
  : [
      ...routes({ only: ["device"] }).filter((r) => r === "device" || r.startsWith("device/")),
      "flat",
      "flat/components",
      "heat",
      "heat/components",
      "rack",
      "rack/components",
      "press",
      "press/components",
    ];
/** The world a route is in, which picks the rules it is read by. */
const worldOf = (route) => route.split("/")[0];

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".txt": "text/plain" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/favicon")) { res.writeHead(204); return res.end(); }
  const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  const file = p.startsWith(dist) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : !path.extname(p) ? path.join(dist, "index.html") : null;
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/index.html`;

/** Runs in the page: every break of the rule, as [rule, what] pairs. */
function read([KINDS, world, route, theme, STATE_TOKENS, PICKED_MARKS]) {
  /* sRGB to OKLab/OKLCH, through a canvas so any CSS colour (oklch, color-mix results, named) parses. */
  const cx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {
    if (cache.has(c)) return cache.get(c);
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "rgba(0,0,0,0)";
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const v = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
    cache.set(c, v);
    return v;
  };
  const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const lab = ([r0, g0, b0]) => {
    const [r, g, b] = [lin(r0), lin(g0), lin(b0)];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const root = getComputedStyle(document.documentElement);
  const tok = (n) => root.getPropertyValue(n).trim();
  const select = tok("--select") ? lab(rgba(tok("--select"))) : null;
  /* Nick's state colours, on a small status mark that holds no words. */
  const states = STATE_TOKENS.map((n) => tok(n)).filter(Boolean).map((c) => rgba(c).join());
  const stateMark = (el, what, c) => {
    if (what === "text") return false;
    const colour = rgba(c).join();
    const holds = (mark, most) => {
      if (!mark || mark.textContent.trim()) return false;
      const r = mark.getBoundingClientRect();
      return r.width <= most && r.height <= most;
    };
    return (states.includes(colour) && holds(el.closest("[data-status-mark]"), 24)) || PICKED_MARKS.some((p) => rgba(tok(p.token)).join() === colour && holds(el.closest(p.hook), p.most));
  };
  const near = (a, b) => b && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.03;
  /** "grey", "red", "orange", "select" or "hue". */
  const kind = (c) => {
    const [r, g, b, a] = rgba(c);
    if (a < 0.15) return "grey";
    const L = lab([r, g, b]);
    const C = Math.hypot(L[1], L[2]);
    if (C < 0.035) return "grey";
    if (near(L, select)) return "select";
    const h = ((Math.atan2(L[2], L[1]) * 180) / Math.PI + 360) % 360;
    if (h >= 5 && h < 36) return "red";
    if (h >= 36 && h < 75) return "orange";
    return "hue";
  };
  const colours = (s) => [...s.matchAll(/(?:rgba?|oklch|oklab|color|hsla?)\([^()]*\)/g)].map((m) => m[0]);
  const name = (el) => {
    const id = el.closest("[id]")?.id;
    const part = el.closest("[data-part]")?.getAttribute("data-part");
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
    return `<${el.tagName.toLowerCase()}${el.getAttribute("data-part") ? ` data-part=${el.getAttribute("data-part")}` : ""}>${t ? ` "${t}"` : ""}${part && !el.getAttribute("data-part") ? ` in ${part}` : ""}${id ? ` #${id}` : ""}`;
  };
  const out = [];
  const seen = new Set();
  const add = (rule, what) => { const k = rule + what; if (!seen.has(k)) { seen.add(k); out.push([rule, what]); } };

  /* Press material invariants (default data-material, mounted PlayObject, PRESS_KINDS, zero button border outline). */
  if (world === "press") {
    const mat = document.documentElement.getAttribute("data-material");
    if (mat !== null) add("material", `expected no data-material attribute on <html> for Press, got "${mat}"`);
    const player = document.querySelector('[data-play-object="press"]');
    void player;
    for (const el of document.querySelectorAll("[data-part]")) {
      const k = el.getAttribute("data-part");
      if (!KINDS.includes(k)) add("kind", `data-part="${k}" is not a Press kind: ${name(el)}`);
    }
    for (const el of document.querySelectorAll('button[data-body="press"], [data-body="press"] button[data-part="block"]')) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const hasBorder = ["Top", "Right", "Bottom", "Left"].some(
        (side) => parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== "none",
      );
      if (hasBorder) add("outline", `a Press button has a border outline (${cs.borderWidth}): ${name(el)}`);
    }
    return out;
  }

  /* Heat and Rack material invariants (zero cast shadows; square corners on Heat). */
  if (world === "heat" || world === "rack") {
    const mat = document.documentElement.getAttribute("data-material");
    if (mat !== world) add("material", `expected data-material="${world}" on <html>, got "${mat}"`);
    const player = document.querySelector(`[data-play-object="${world}"]`);

    /** True when a computed boxShadow string casts a drop shadow (non-zero offset or blur); 0 0 0 Npx outlines pass. */
    const hasCastShadow = (bs) => {
      if (!bs || bs === "none") return false;
      const layers = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < bs.length; i++) {
        if (bs[i] === "(") depth++;
        else if (bs[i] === ")") depth--;
        else if (bs[i] === "," && depth === 0) { layers.push(bs.slice(start, i)); start = i + 1; }
      }
      layers.push(bs.slice(start));
      for (const layer of layers) {
        const stripped = layer.replace(/[a-z-]+\([^()]*\)/gi, "").replace(/\binset\b/gi, "");
        const nums = [...stripped.matchAll(/-?\d+(?:\.\d+)?px/g)].map((m) => parseFloat(m[0]));
        const [x = 0, y = 0, blur = 0] = nums;
        if (Math.abs(x) > 0.01 || Math.abs(y) > 0.01 || blur > 0.01) return true;
      }
      return false;
    };

    const targets = new Set();
    if (player) {
      for (const child of player.querySelectorAll(":scope > :not(:first-child)")) {
        if (child.getAttribute("role") === "status") continue;
        targets.add(child);
        for (const el of child.querySelectorAll("*")) {
          if (el.closest("[data-play-frame=screen]")) continue;
          targets.add(el);
        }
      }
    }
    for (const body of document.querySelectorAll(`[data-body="${world}"]`)) {
      targets.add(body);
      for (const el of body.querySelectorAll("*")) targets.add(el);
    }

    for (const el of targets) {
      if (el instanceof SVGElement) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      if (hasCastShadow(cs.boxShadow)) add("shadow", `a cast shadow (${cs.boxShadow}) on ${name(el)}`);
      if (world === "heat") {
        const isRadio = el.matches('input[type="radio"], [role="radio"]');
        const isTinyDot = r.width <= 16 && r.height <= 16;
        if (!isRadio && !isTinyDot) {
          const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
          if (radii.some((v) => parseFloat(v) > 0.5)) {
            add("radius", `rounded corner (${cs.borderRadius}) on Heat ${name(el)}`);
          }
        }
      }
    }
    return out;
  }

  const World = world[0].toUpperCase() + world.slice(1);
  for (const el of document.querySelectorAll("[data-part]")) {
    const k = el.getAttribute("data-part");
    if (!KINDS.includes(k)) add("kind", `data-part="${k}" is not a ${World} kind: ${name(el)}`);
  }

  /* Flat: its kinds only, and every part of its player body marked (the top row and the screen's take are not the body). */
  if (world === "flat") {
    const body = document.querySelector('[data-play-object="flat"]');
    for (const el of body ? body.querySelectorAll(':scope > :not(:first-child) :is(button, [role=slider] > *, [data-play-frame=screen])') : []) {
      if (el.parentElement.closest("[data-play-frame=screen]")) continue;
      if (!el.closest("[data-part]")) add("unmarked", `a part of Flat's player is in no data-part: ${name(el)}`);
    }
    return out;
  }

  /* The body's lightest tone and the well's tone, as this page paints them. */
  const swatch = (value) => {
    const d = document.createElement("div");
    d.style.background = value;
    document.body.append(d);
    const cs = getComputedStyle(d);
    const all = [cs.backgroundColor, ...colours(cs.backgroundImage)].map(rgba).filter((v) => v[3] > 0.6);
    d.remove();
    return all;
  };
  /* The body's tones are its gradient and the raised steps a plate takes; the steps are read where a plate sets them. */
  const plateProbe = document.createElement("div");
  plateProbe.setAttribute("data-part", "plate");
  document.body.append(plateProbe);
  const steps = [1, 2, 3].map((n) => rgba(getComputedStyle(plateProbe).getPropertyValue(`--surface-${n}`).trim() || "transparent")).filter((v) => v[3] > 0.6);
  plateProbe.remove();
  const body = Math.max(...[...swatch("var(--plate-face)"), ...steps].map((v) => lab(v)[0]));
  const page = swatch("var(--canvas)")[0];
  const well = Math.min(...swatch("var(--tray)").map((v) => lab(v)[0]));
  const field = swatch("var(--field)")[0];
  const CONTROL = "input, textarea, select, [role=combobox], [role=spinbutton]";
  const sameColour = (a, b) => b && a.every((x, i) => Math.abs(x - b[i]) < 0.01);
  const tones = (() => {
    const d = document.createElement("div");
    d.setAttribute("data-part", "plate");
    document.body.append(d);
    const vars = ["--canvas", "--surface-1", "--surface-2", "--surface-3"].map((n) => rgba(getComputedStyle(d).getPropertyValue(n).trim() || "transparent"));
    d.remove();
    return [...swatch("var(--plate-face)"), ...vars].filter((v) => v[3] > 0.6);
  })();
  /** A line all the way round: an outline, or a border on all four sides, that shows. */
  const boxed = (cs) =>
    (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 && rgba(cs.outlineColor)[3] > 0.15) ||
    ["Top", "Right", "Bottom", "Left"].every((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none" && rgba(cs[`border${s}Color`])[3] > 0.15);

  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("img, video, canvas, picture, pre, code, [data-artwork], [aria-hidden=true][data-fun-cue]")) continue;
    /* A colour given by the data, inline (a product's swatch, a colour picker's colour), is content, not material. */
    if (/background/.test(el.getAttribute("style") || "") && !/var\(/.test(el.style.background + el.style.backgroundColor + el.style.backgroundImage)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    let o = 1;
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
    if (o < 0.05) continue;
    const lamp = !!el.closest('[data-part="light"]');
    const svg = el instanceof SVGElement;
    const found = [];
    if (!svg) found.push(["fill", cs.backgroundColor], ...colours(cs.backgroundImage).map((c) => ["fill", c]));
    if (svg) {
      if (cs.fill && cs.fill !== "none" && !cs.fill.startsWith("url")) found.push(["fill", cs.fill]);
      if (cs.stroke && cs.stroke !== "none" && !cs.stroke.startsWith("url") && parseFloat(cs.strokeWidth) > 0) found.push(["stroke", cs.stroke]);
    }
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (ownText) found.push(["text", cs.color]);
    for (const side of ["Top", "Right", "Bottom", "Left"])
      if (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== "none") found.push(["border", cs[`border${side}Color`]]);
    /* A dark panel: a screen set into the body. A key, a cap, a button and a lamp may be ink. */
    if (!svg && r.width >= 80 && r.height >= 32 && !el.closest('button, [role=button], [data-part=key], [data-part=cap], [data-part=light]')) {
      const ceiling = theme === "dark" ? 0.15 : 0.45;
      for (const [what, c] of found) {
        if (what !== "fill") continue;
        const v = rgba(c);
        const isPage = sameColour(v, page) && !el.closest("[data-part=plate], .matter-raised, .matter-glass");
        if (v[3] >= 0.6 && lab(v)[0] < ceiling && !isPage) add("screen", `a dark panel (${c}) in the body: ${name(el)}`);
      }
    }
    /* A pane: a second ground on the body. Only what a hand works, a lamp or a field may be lighter or darker. */
    const plateUnder = el.parentElement?.closest("[data-part=plate], .matter-raised, .matter-glass");
    if (!svg && plateUnder && r.width >= 80 && r.height >= 32 && !el.closest(`button, [role=button], [role=switch], [role=slider], [role=radio], [role=tab], label:has(input[type=radio], input[type=checkbox]), [data-part=key], [data-part=cap], [data-part=light], [data-part=tape], [aria-current], ${CONTROL}`)) {
      const v = rgba(cs.backgroundColor);
      const L = lab(v)[0];
      const isField = sameColour(v, field) && el.querySelector(CONTROL);
      /* Progress's tape window keeps the field's tone until Nick rules on it. */
      const tapeWindow = el.matches("[data-part=window]") && el.closest("[data-body=device]")?.querySelector("[role=progressbar]");
      /* The lift behind the current row is drawn beside the control that says it is current. */
      const currentLift = el.matches("[aria-hidden=true]") && el.parentElement?.querySelector(":scope > [aria-current]");
      if (v[3] >= 0.6 && !isField && !tapeWindow && !currentLift && kind(cs.backgroundColor) !== "select" && (L > body + 0.01 || L < well - 0.01))
        add("pane", `a pane ${L > body ? "lighter than the body" : "darker than the well"} (${cs.backgroundColor}) on a plate: ${name(el)}`);
    }
    /* A box drawn on the body in the body's own tone is a second body. */
    if (!svg && plateUnder && r.width >= 80 && r.height >= 32 && !el.matches("[data-part=plate], .matter-raised, .matter-glass, pre, table") && !el.closest(`button, [role=button], [data-part=key], [data-part=cap], label:has(input[type=radio], input[type=checkbox]), ${CONTROL}`)) {
      const v = rgba(cs.backgroundColor);
      if (v[3] >= 0.6 && boxed(cs) && tones.some((t) => sameColour(v, t))) add("box", `an outlined box in a body tone (${cs.backgroundColor}) on a plate: ${name(el)}`);
    }
    for (const [what, c] of found) {
      const k = kind(c);
      if (k === "orange" && !lamp) add("orange", `the accent as ${what} (${c}) on ${name(el)}`);
      if (k === "hue" && !stateMark(el, what, c)) add("hue", `a colour outside the rule as ${what} (${c}) on ${name(el)}`);
    }
  }

  /* A stage's ground is the plate. */
  const probe = document.createElement("div");
  probe.style.background = "var(--plate-face)";
  document.body.append(probe);
  const plate = getComputedStyle(probe).backgroundImage + " " + getComputedStyle(probe).backgroundColor;
  probe.remove();
  const grounds = [
    /* The stage's box: the section's child, or the child of its tabs root (display: contents) when it has a code view. */
    ...[...document.querySelectorAll("main section[data-arrive=stage]")].flatMap((s) => [...s.querySelectorAll(":scope > [data-demo-box], :scope > .row-start-1.col-span-2, :scope > .contents > .row-start-1.col-span-2")]),
    ...document.querySelectorAll("main [data-tile]"),
    /* The study's stages under the lead (Anatomy, States, Replay): plates too, never a dark slab. */
    ...document.querySelectorAll("main [data-stage=study]"),
    /* The scenes on a world's About page. */
    ...document.querySelectorAll('main [role=group][aria-label*=" in use: "]'),
  ];
  for (const g of grounds) {
    const cs = getComputedStyle(g);
    const paint = cs.backgroundImage + " " + cs.backgroundColor;
    if (g.getAttribute("data-part") !== "plate") add("ground", `a stage's ground is not data-part="plate": ${name(g)}`);
    else if (paint !== plate) add("ground", `a stage's ground does not paint --plate-face (${paint.slice(0, 60)}…): ${name(g)}`);
  }
  return out;
}

const browser = watchTabs(await chromium.launch());
async function check(route, theme, mutate) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  try {
    await pg.goto(`${base}#${route}`, { waitUntil: "networkidle" });
    await pg.evaluate(() => document.fonts.ready);
    await openVariants(pg);
    /* Walk down so every tile in the gallery view mounts (each mounts a screen ahead), as wall.mjs does. */
    let end = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; route.endsWith("/components") && y < end; y += 720) {
      await pg.evaluate((y) => scrollTo(0, y), y);
      await pg.waitForTimeout(120);
      end = await pg.evaluate(() => document.documentElement.scrollHeight);
    }
    await pg.waitForLoadState("networkidle");
    await pg.mouse.move(0, 0);
    await pg.waitForTimeout(150);
    if (mutate) await pg.evaluate(mutate);
    const w = worldOf(route);
    const rules = [w === "flat" ? FLAT_KINDS : w === "press" ? PRESS_KINDS : KINDS, w, route, theme, STATE_TOKENS, PICKED_MARKS];
    const found = (await pg.evaluate(read, rules)).map(([rule, what]) => `${route} · ${theme} · ${rule} · ${what}`);
    /* The player: Home, then every take on its screen, stepped with the tape's keys as a person would. */
    const slider = pg.locator("[data-play-object] [role=slider][aria-label=Take]");
    if ((route === "device" || route === "flat") && !mutate && (await slider.count())) {
      const n = Number(await slider.getAttribute("aria-valuemax"));
      for (let k = 1; k <= n; k++) {
        await slider.focus();
        await pg.keyboard.press("ArrowRight");
        await pg.waitForLoadState("networkidle");
        await pg.waitForTimeout(250);
        await slider.evaluate((el) => el.blur());
        const take = await pg.evaluate(() => document.querySelector("[data-play-take]")?.getAttribute("data-play-take"));
        for (const [rule, what] of await pg.evaluate(read, rules)) found.push(`${route} · ${theme} · ${rule} · ${take}: ${what}`);
      }
    }
    return [...new Set(found), ...errors.map((e) => `${route} · ${theme} · error · ${e}`)];
  } finally {
    await ctx.close();
  }
}

if (selfTest) {
  /* Twenty-five breaks: Device's 8 checks on #device/button (the ground twice: a lead stage and an Anatomy stage), its state colours outside a small mark (five) and outside the two picked marks (six), Flat's 2 checks on #flat, Heat's 2 checks (radius & shadow)
     on #heat, Rack's cast-shadow check on #rack, and Press's 2 checks (outline & kind) on #press. */
  const [DEVICE, FLAT, HEAT, RACK, PRESS] = PAGES;
  /** Puts empty square marks on the page, each [px, colour token, attributes], painted by a rule as a component's class paints. */
  const picked = (marks) => `(() => {
    for (const [px, token, attrs] of ${JSON.stringify(marks)}) {
      const style = document.createElement("style");
      const cls = "materials-self-test-" + px + token;
      style.textContent = "." + cls + " { display: block; width: " + px + "px; height: " + px + "px; background: var(" + token + "); }";
      const el = document.createElement("span");
      el.className = cls;
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      document.head.append(style);
      document.querySelector("main").prepend(el);
    }
  })()`;
  const breaks = [
    ["an orange primary key", "orange", () => {
      const b = document.createElement("button");
      b.textContent = "Start a project";
      b.style.cssText = "background: var(--accent); color: var(--accent-fg); padding: 8px 16px";
      document.querySelector("main").prepend(b);
    }],
    ["a teal gauge", "hue", () => {
      /* Painted by a rule, as a component's class paints it, not inline (an inline colour is the data's, and exempt). */
      const css = document.createElement("style");
      css.textContent = ".materials-self-test-teal { width: 120px; height: 8px; background: oklch(0.6 0.11 185); }";
      document.head.append(css);
      const g = document.createElement("div");
      g.setAttribute("role", "meter");
      g.className = "materials-self-test-teal";
      document.querySelector("main").prepend(g);
    }],
    /* The state colours are for small status marks alone (STATE_TOKENS): each of these is one step outside that. */
    ...[
      ["a status mark with a word in the approved blue", "color: var(--status-info-mark)", true, "Running"],
      ["a fill in the approved blue", "width: 120px; height: 40px; background: var(--status-info-mark)", false],
      ["a status mark grown to a fill in the approved blue", "width: 120px; height: 40px; background: var(--status-info-mark)", true],
      ["a status mark in an unapproved blue", "width: 8px; height: 8px; background: #3b82f6", true],
      ["the approved blue on a dot that is no status mark", "width: 8px; height: 8px; background: var(--status-info-mark)", false],
    ].map(([label, css, mark, words = ""]) => [label, "hue", `(() => {
      const style = document.createElement("style");
      style.textContent = ".materials-self-test-state { display: block; ${css} }";
      const el = document.createElement("span");
      el.className = "materials-self-test-state";
      if (${mark}) el.setAttribute("data-status-mark", "");
      el.textContent = "${words}";
      document.head.append(style);
      document.querySelector("main").prepend(el);
    })()`]),
    /* The two picked marks are let through as picked (PICKED_MARKS): each of these is one step outside that. */
    ...[
      ["a presence dot in the approved blue", 8, "--status-info-mark", { "data-avatar-dot": "online" }],
      ["an online dot in the away yellow", 8, "--status-warning-mark", { "data-avatar-dot": "online" }],
      ["a presence dot grown to a badge", 20, "--status-success-mark", { "data-avatar-dot": "online" }],
      ["a green agent's mark that is still at work", 40, "--status-success-mark", { "data-body": "device", "data-agent": "oriel", "data-state": "working" }],
      ["a done agent's mark in the approved blue", 40, "--status-info-mark", { "data-body": "device", "data-agent": "oriel", "data-state": "done" }],
      ["a done agent's mark grown past 48px", 64, "--status-success-mark", { "data-body": "device", "data-agent": "oriel", "data-state": "done" }],
    ].map(([label, px, token, attrs]) => [label, "hue", picked([[px, token, attrs]])]),
    ["a Press plate's kind", "kind", () => {
      const p = document.createElement("div");
      p.setAttribute("data-part", "raised-block");
      p.style.cssText = "width: 40px; height: 40px";
      document.querySelector("main").prepend(p);
    }],
    ["a dark panel inside the body", "screen", () => {
      const d = document.createElement("div");
      d.setAttribute("data-part", "well");
      d.style.cssText = "width: 200px; height: 80px";
      const css = document.createElement("style");
      css.textContent = ".materials-self-test-screen { background: #1b1b1c; }";
      document.head.append(css);
      d.className = "materials-self-test-screen";
      document.querySelector("main").prepend(d);
    }],
    ["a white pane on a plate", "pane", () => {
      const d = document.createElement("div");
      d.style.cssText = "width: 200px; height: 80px";
      d.className = "materials-self-test-pane";
      const css = document.createElement("style");
      css.textContent = ".materials-self-test-pane { background: #ffffff; }";
      document.head.append(css);
      document.querySelector("main [data-part=plate]").append(d);
    }],
    ["an outlined box in the body's tone", "box", () => {
      const d = document.createElement("div");
      d.style.cssText = "width: 200px; height: 80px; background: var(--canvas); outline: 1px solid var(--line)";
      document.querySelector("main [data-part=plate]").append(d);
    }],
    ["a stage on a dark screen", "ground", () => {
      const box = document.querySelector("main section[data-arrive=stage] [data-demo-box]");
      box.removeAttribute("data-part");
      box.classList.add("matter-raised");
    }],
    ["a dark Anatomy stage", "ground", () => {
      const box = document.querySelector("main [data-stage=study]");
      box.removeAttribute("data-part");
      box.classList.add("matter-raised");
    }],
    /* Flat's /about draws its hero study, so the break goes on the study's paper. */
    ["a Device key's kind on Flat's /about study", "kind", () => {
      document.querySelector('main [data-part="paper"]').setAttribute("data-part", "key");
    }, FLAT],
    /* These four break the first body that is drawn: a hidden one (the header's All parts, from 1024px) is rightly not read. */
    ["a rounded slab on Heat", "radius", () => {
      const el = [...document.querySelectorAll('[data-body="heat"]')].find((e) => e.getClientRects().length) ?? Object.assign(document.createElement("div"), { textContent: "Slab" });
      if (!el.isConnected) { el.setAttribute("data-body", "heat"); el.style.cssText = "width: 40px; height: 40px"; document.querySelector("main").prepend(el); }
      el.style.borderRadius = "12px";
    }, HEAT],
    ["a drop shadow on Heat", "shadow", () => {
      const el = [...document.querySelectorAll('[data-body="heat"]')].find((e) => e.getClientRects().length) ?? Object.assign(document.createElement("div"), { textContent: "Slab" });
      if (!el.isConnected) { el.setAttribute("data-body", "heat"); el.style.cssText = "width: 40px; height: 40px"; document.querySelector("main").prepend(el); }
      el.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.35)";
    }, HEAT],
    ["a drop shadow on Rack", "shadow", () => {
      const el = [...document.querySelectorAll('[data-body="rack"]')].find((e) => e.getClientRects().length) ?? Object.assign(document.createElement("div"), { textContent: "Panel" });
      if (!el.isConnected) { el.setAttribute("data-body", "rack"); el.style.cssText = "width: 40px; height: 40px"; document.querySelector("main").prepend(el); }
      el.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.35)";
    }, RACK],
    ["an outlined button on Press", "outline", () => {
      const el = [...document.querySelectorAll('button[data-body="press"]')].find((e) => e.getClientRects().length) ?? Object.assign(document.createElement("button"), { textContent: "Go" });
      if (!el.isConnected) { el.setAttribute("data-body", "press"); el.style.cssText = "width: 40px; height: 32px"; document.querySelector("main").prepend(el); }
      el.style.border = "1px solid var(--line-strong)";
    }, PRESS],
    ["a Device kind on Press", "kind", () => {
      const d = document.createElement("div");
      d.setAttribute("data-part", "lcd");
      document.querySelector("main").append(d);
    }, PRESS],
  ].map(([label, rule, mutate, page = DEVICE]) => [label, rule, mutate, page]);
  for (const page of [DEVICE, FLAT, HEAT, RACK, PRESS]) {
    const clean = await check(page, "light");
    if (clean.length) { console.error(`materials --self-test: ${page} is not clean to start with:\n  ${clean.join("\n  ")}`); process.exit(1); }
  }
  let missed = 0;
  /* And the approved marks themselves are let through: a small dot in each state colour. */
  const allowed = await check(DEVICE, "light", `for (const t of ${JSON.stringify(STATE_TOKENS)}) {
    const el = document.createElement("span");
    el.setAttribute("data-status-mark", "");
    el.style.cssText = "display: block; width: 8px; height: 8px; background: var(" + t + ")";
    document.querySelector("main").prepend(el);
  }`);
  if (allowed.length) missed++;
  console.log(`${allowed.length ? "✗" : "✓"} self-test: a small status mark in Nick's state colours ${allowed.length ? `is stopped: ${allowed[0]}` : "is let through"}`);
  const named = await check(DEVICE, "light", picked([
    [8, "--status-success-mark", { "data-avatar-dot": "online" }],
    [8, "--status-warning-mark", { "data-avatar-dot": "away" }],
    [48, "--status-success-mark", { "data-body": "device", "data-agent": "oriel", "data-state": "done" }],
  ]));
  if (named.length) missed++;
  console.log(`${named.length ? "✗" : "✓"} self-test: the presence dots and the agent's done check Nick picked ${named.length ? `are stopped: ${named[0]}` : "are let through"}`);
  for (const [label, rule, mutate, page] of breaks) {
    const found = await check(page, "light", mutate);
    const caught = found.some((f) => f.split(" · ")[2] === rule);
    if (!caught) missed++;
    console.log(`${caught ? "✓" : "✗"} self-test: ${label} ${caught ? "is caught" : "is MISSED"}${caught ? `: ${found.find((f) => f.split(" · ")[2] === rule).split(" · ").slice(3).join(" · ")}` : ""}`);
  }
  await browser.close();
  server.close();
  if (missed) { console.error(`\nmaterials --self-test: ${missed} injected break${missed === 1 ? "" : "s"} went unseen, or an approved mark was stopped.`); process.exit(1); }
  console.log(`\nmaterials --self-test: all ${breaks.length} injected breaks are caught.`);
  process.exit(0);
}

const jobs = PAGES.flatMap((r) => ["light", "dark"].map((t) => [r, t]));
const found = [];
let next = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < jobs.length) {
    const [r, t] = jobs[next++];
    found.push(...(await check(r, t)));
  }
}));
await browser.close();
server.close();

const known = found.filter((f) => KNOWN.includes(f));
const fails = found.filter((f) => !KNOWN.includes(f)).sort();
const gone = KNOWN.filter((k) => !found.includes(k) && (!only.length || only.some((p) => k.startsWith(p + " "))));
for (const k of known) console.log(`known · ${k}`);
for (const f of fails) console.error(`✗ ${f}`);
for (const g of gone) console.error(`✗ fixed, take it out of KNOWN: ${g}`);
if (fails.length || gone.length) {
  console.error(`\nmaterials: ${fails.length} break${fails.length === 1 ? "" : "s"} across ${PAGES.length} pages${gone.length ? `, ${gone.length} KNOWN entr${gone.length === 1 ? "y" : "ies"} gone` : ""}.`);
  process.exit(1);
}
const flat = PAGES.filter((r) => worldOf(r) === "flat").length;
const heat = PAGES.filter((r) => worldOf(r) === "heat").length;
const rack = PAGES.filter((r) => worldOf(r) === "rack").length;
const press = PAGES.filter((r) => worldOf(r) === "press").length;
const device = PAGES.length - flat - heat - rack - press;
console.log(`materials: ${device} Device, ${flat} Flat, ${heat} Heat, ${rack} Rack, and ${press} Press pages, light and dark, keep their material rules${known.length ? ` (${known.length} known)` : ""}.`);
