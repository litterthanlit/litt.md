#!/usr/bin/env node
/**
 * Matter UI: check
 *
 * Run after any change to tokens or docs:
 *   node skills/matter-ui/scripts/check.mjs
 *
 * 1. Links:     every path the skill's docs reference exists.
 * 2. Drift:     every hex value in the rule and spec Markdown exists in tokens.css.
 *               (journal.md and inspirations.md record outside values and are exempt.)
 * 3. Parity:    the two dark blocks in tokens.css are identical.
 * 4. Coverage:  every themed token is defined in both light and dark (R2).
 * 5. Contrast:  text, control lines, focus, accent, status and data-hue pairs meet WCAG
 *               (each data hue's -text tone is also checked on its own tint, and the accent's text
 *               on its tint), the text inks reach APCA Lc 60 on every surface, which WCAG 2
 *               overrates for grey on dark, and both accents (Blue 4 and pink) stand apart from the data hues (R6):
 *               its fill at least 0.12 from each hue's mark and its text from each hue's text, in OKLab. The inks keep
 *               4.5:1 on a hovered block (--block-hover), under Press and under Flat.
 * 6. Weight:    weight by role (R8): --weight 400 (text), --weight-title 500 (titles),
 *               --weight-label 600 (figures, typed digits). Nothing at 700 or more or below 400, no
 *               font-medium, -semibold or -bold (font-title and font-label are the role
 *               utilities), no 600 at the caption size, Google Fonts loads only
 *               400, 500 and 600 (the mono too, for Device's full mono). One exception: Matte's one big figure is
 *               var(--matte-w-figure), 380, set on --type-figure-weight in Matte's own block and nowhere else.
 * 7. Radius:    corners are 0, --radius-control (4), --radius-surface (control + 4) or pill, and a block set
 *               2px into a control takes the control radius less 2px. R9's one exception for parts: Device's em
 *               radii (--radius-plate 1.25em, --radius-well 1.05em, --radius-key 0.7em, --radius-chip 0.4em) are
 *               declared in Device's block alone, at exactly those values; elsewhere only as an alias of Matter UI's
 *               scale (var(--radius-control) or var(--radius-surface), every other world's default) and in tailwind.css's map.
 * 8. Shadows:   the depth ladder (R3). Flat and floating things have no offset: an outer shadow is a zero-offset
 *               glow or ring, and an inset is the top highlight or a hairline. The press tokens (material.md, 6)
 *               are the sunken and raised steps, bounded: nothing moves sideways, a raised cast goes at most 3px
 *               down and blurs at most 6px, and an inset shade moves at most 1px and blurs at most 2px. The light
 *               comes from the top (R2): a cut thing never lights its top edge, a raised thing never its lower one.
 * 9. Motion:    three tiers (instant tween at most 240ms; springs with visual time at most
 *               350ms, expressive bounce at most the world's cap (BOUNCE_CAP: Flat and Quiet 0.28, every
 *               other world 0.12) and 0 on responsive everywhere; settle at most 600ms; exits
 *               at visual time x --exit with --ease-out). A world block that sets a spring sets
 *               its settle and linear() with it, and is named in the reduced-motion block, which
 *               zeroes every --dur-*, --stagger and --travel; transitions use the tier tokens and
 *               animate only transform, opacity and color fades; no layout properties and no `all`. One
 *               exception: font-stretch on .matter-climb, Heat's figure, whose room is kept.
 * 10. Frontmatter: SKILL.md name and description follow the skill rules.
 * 11. Flat:    data-material="flat" (proposals/flat.md). Every --flat-* neutral is locked to its value in FLAT_GREYS
 *               and has chroma 0, in both themes; the flat block maps every neutral onto its mirror and comes
 *               after monochrome; only panels and buttons cast, on the approved shadow layers, and nothing sinks or is "none"; it restates the focus ring and the
 *               data tints. Check 5 runs every pair again under Flat. The ink card (.matter-ink, v1.17) casts nothing, and
 *               its words reach 4.5:1 and its first data hue's mark and dot 3:1 on its face, in both themes. Flat's ramp
 *               (--flat-data-seq-1 to 4, v1.18; a sunset since v1.20) steps away from the ground, and steps two to four reach 3:1 on it and
 *               on paper. Check 5 runs slots six to eight (sky, bubblegum, sun) in every theme, as Flat's own hues
 *               or as the teal, rose and amber they alias elsewhere.
 * 12. Device:  data-material="device" (proposals/device.md). Every --device-* value is defined in both themes; the
 *               device block maps every neutral and press token onto its --device-* twin, comes after Flat, sinks 2px
 *               and restates the focus ring and the data tints; pink and monochrome are restated on Device after it; reduced
 *               motion stills the key; fields set the mono, their ink reaches 7:1 and its placeholder 4.5:1, and the
 *               field's edge 3:1 on the body. The recorder's dial ink reaches 4.5:1 on its dial and its signal red 3:1 on
 *               the body and a plate, and its corners stay at most 32px. Check 5 runs every pair again under Device, and
 *               check 8 holds its shadows (the object's cast straight down, the one cast past 3px).
 *               Its color rule (plans/024): a link is the ink, a chart.s hues and the statuses are greys, and its
 *               materials (plate, chip, lamps, quiet legend, the selection blue) are mapped, the blue
 *               carrying its words at 4.5:1, the quiet legend 4.5:1 and a lit lamp 3:1 on the body.
 * 14. Plain:   data-material="plain" (proposals/plain.md). Every --plain-* value is defined in both themes; the plain
 *               block maps every neutral and its accent onto its --plain-* twin, comes after Device, is square, casts,
 *               blurs and lights nothing (a 1px ring at most), sinks and shrinks nothing, restates the focus ring and the
 *               data tints, and sets the system face; Blue 4, pink and monochrome are restated after it; it zeroes every
 *               tier. Check 5 runs every pair again under Plain.
 * 13. Worlds:  each world's own accent and face (proposals/worlds.md, decision 14). With no attribute Press is Blue 4 in
 *               Helvetica Neue, Flat the ink in Geist and Device orange in Geist Mono: Press's face is on every theme
 *               root, the flat block restates monochrome's, and each face reads --font-choice first, so a chosen face
 *               wins, and nothing in matter declares it. data-accent="blue" asks for Blue 4 anywhere: its block, and
 *               Blue 4 and pink restated after Flat as after Device, match their own blocks. An element that sets a
 *               theme or a material sets the family again (tailwind.css). Check 5 runs every Flat pair with the ink as
 *               the accent, and every Blue 4 pair in every world. Device's fill is one orange (v1.13): the light body's
 *               fill, hover and words are the screens', and that fill's 3:1 against the light page is not asked.
 *               Rack is yellow in Inter, Heat amber in Saira.
 * 15. Rack:    data-material="rack" (proposals/rack.md). Every --rack-* value is defined in both themes; the rack block
 *               maps every neutral, hue and press token onto its --rack-* twin, comes after Device, sinks nothing, casts
 *               nothing (every raised or sunken step is a zero-offset 1px outline or empty), restates the focus ring and
 *               maps each data tint onto its own --rack-data-*-tint (a clip's fill, which check 5 holds its -text tone
 *               to 4.5:1 on, and its mark to 3:1, the clip's waveform); Blue 4, pink and monochrome are restated after it. Its yellow is only a fill: its
 *               links and focus ring are the ink, and a lit key's outline (--block-lift over the body) reaches 3:1 on the
 *               body and the panels, which carries the light fill there. Status words reach 4.5:1 on a Rack key, and
 *               under the hand. Check 5 runs every pair again under Rack.
 * 16. Heat:    data-material="heat" (proposals/heat.md). Every --heat-* value is defined in both themes; the heat block
 *               maps every neutral, hue and press token onto its --heat-* twin, comes after Rack, is square, sinks
 *               nothing, casts and glows nothing (every raised or sunken step is a zero-offset 1px outline or empty) and
 *               lets no light fall, restates the focus ring and the data tints; Blue 4, pink and monochrome are restated
 *               after it. Its amber is a fill by day: there its links and focus ring are the ink, and a lit key's
 *               outline reaches 3:1 on the paper and the panels, which carries the fill. At night the amber is its own
 *               words and ring, as the selected row's.
 *               Check 5 runs every pair again under Heat.
 * 20. Matte: data-material="matte", the eighth world and the gallery's default. Every --matte-* value is defined in both
 *               themes; the calm block comes after Quiet's Flat-like base it shares, maps every neutral onto its --matte-* twin
 *               behind the shadcn variable it falls back to (--background, --foreground, --card, --muted-foreground, --border,
 *               --primary, --primary-foreground, --ring, --radius), in the calm block alone; the ink is the primary and
 *               --matte-accent, which data-accent="blue" or "pink" restates, is the only thing the swap touches; corners 14 and
 *               22, a press of 0.98, the instant tier at 160ms, 1px where the ring is 0.5px on a low-resolution screen. WCAG
 *               contrast, in both themes: text and muted at 4.5:1 on paper, ground and well; the icon at 3:1 on paper; ok, bad,
 *               warn and link at 4.5:1 on paper; each key's words at 4.5:1 on its face; each agent hue's text at 4.5:1 on its
 *               22% tint and on every surface, and its mark at 3:1.
 * 17. Sound:   Device's voice (plans/021). The --sound-<voice>-pitch, -length and -level tokens live in Device's block
 *               alone (nothing outside Device sounds), every voice has all three, its pitch is in Hz within hearing
 *               (20 to 20000), its length in ms above 0 and at most 120ms, and its level a plain number of dBFS at
 *               most -12 (quiet: the components repo's key peaks near -18). gallery/src/motion/sound.ts clamps to the
 *               same bounds (SOUND_LIMITS): change both together.
 *
 * Exits 1 if anything fails.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(skillDir, p), "utf8");
// Comments may name forbidden values ("so font-semibold doesn't exist"), so checks skip them.
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "");
// Split a CSS value on top-level commas, ignoring commas inside parentheses.
const splitLayers = (v) => {
  const out = []; let depth = 0, cur = "";
  for (const ch of v) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
const failures = [];
const warnings = [];
const ok = (msg) => console.log(`  ✓ ${msg}`);
const fail = (msg) => { failures.push(msg); console.log(`  ✗ ${msg}`); };
const warn = (msg) => { warnings.push(msg); console.log(`  ! ${msg}`); };

const listDocs = (dir) => {
  const full = path.join(skillDir, dir);
  return fs.existsSync(full) ? fs.readdirSync(full).filter((f) => f.endsWith(".md")).map((f) => `${dir}/${f}`) : [];
};
const ruleDocs = [
  ...["SKILL.md", "taste/profile.md", "taste/matter-principles.md"].filter((f) => fs.existsSync(path.join(skillDir, f))),
  ...listDocs("workflows"),
  ...listDocs("system"),
];

// 1. Links ---------------------------------------------------------------
console.log("Links");
const linkRe = /`((?:workflows|system|taste|assets|scripts)\/[\w.-]+\.(?:md|css|html|mjs))`/g;
let linkCount = 0;
for (const doc of ruleDocs) {
  for (const [, p] of read(doc).matchAll(linkRe)) {
    linkCount++;
    if (!fs.existsSync(path.join(skillDir, p))) fail(`${doc} references missing file ${p}`);
  }
}
if (!failures.length) ok(`${linkCount} file references resolve`);

// Parse tokens.css ----------------------------------------------------------
const css = read("assets/tokens.css");
const block = (re) => {
  const m = css.match(re);
  if (!m) return null;
  let i = m.index + m[0].length, depth = 1, start = i;
  while (depth && i < css.length) { if (css[i] === "{") depth++; if (css[i] === "}") depth--; i++; }
  return css.slice(start, i - 1);
};
const decls = (body) => {
  const map = new Map();
  for (const [, k, v] of strip(body || "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    map.set(k, v.trim().replace(/\s+/g, " "));
  }
  return map;
};
const rawLight = decls(block(/:root,\s*\[data-theme="light"\]\s*\{/));
const rawDark = decls(block(/\n\[data-theme="dark"\]\s*\{/));
const darkMedia = decls(block(/:root:not\(\[data-theme="light"\]\)(?:,\s*:root:where\(\[data-finish="silver"\]\):not\(\[data-theme\]\))?\s*\{/));
/* A theme token may name another in the same block (--accent is var(--accent-blue), Press's own): the checks read the value. */
const resolve = (map) => {
  const out = new Map(map);
  for (const [k, v] of out) {
    let x = v;
    for (let i = 0; i < 4 && /^var\((--[\w-]+)\)$/.test(x) && out.has(/^var\((--[\w-]+)\)$/.exec(x)[1]); i++) x = out.get(/^var\((--[\w-]+)\)$/.exec(x)[1]);
    out.set(k, x);
  }
  return out;
};
const light = resolve(rawLight), dark = resolve(rawDark);
const rgb = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lum = (h) => { const [r, g, b] = rgb(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const toLab = (h) => {
  const [r, g, b] = rgb(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromLab = ([L, a, bb]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * bb) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * bb) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * bb) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return "#" + lin.map((c) => Math.min(1, Math.max(0, c))).map((c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
};
/* Monochrome's tones (the ink as the accent), mixed in OKLab as tokens.css's color-mix does. Flat's own accent. */
const mixHex = (a, b, t) => { const [A, B] = [toLab(a), toLab(b)]; return fromLab(A.map((v, i) => v * (1 - t) + B[i] * t)); };
const inkAccent = (out) => {
  const fg = out.get("--fg"), canvas = out.get("--canvas");
  out.set("--accent", fg);
  out.set("--accent-hover", mixHex(fg, canvas, 0.18));
  out.set("--accent-fg", canvas);
  out.set("--accent-text", fg);
  out.set("--accent-tint", mixHex(canvas, fg, 0.07));
  out.set("--focus", fg);
  return out;
};

/* Depth maps the canvas, wells and paper independently to neutral mirrors.
   In light mode fields sit in wells. Dark fields retain their paper fill. */
const FLAT_NEUTRALS = ["--canvas", "--well", "--surface-1", "--surface-2", "--surface-3", "--line", "--line-strong", "--line-control", "--fg", "--fg-muted", "--fg-subtle", "--fg-disabled"];
/* Depth's greys, value for value. To change one on purpose, change it here and in tokens.css in the same commit. */
const FLAT_GREYS = {
  light: { "--canvas": "#ffffff", "--well": "#fbfbfb", "--surface-1": "#ffffff", "--surface-2": "#f5f5f5", "--surface-3": "#ededed", "--line": "#e5e5e5",
    "--line-strong": "#d2d2d2", "--line-control": "#868686", "--fg": "#0f0f0f", "--fg-muted": "#676767", "--fg-subtle": "#676767", "--fg-disabled": "#9e9e9e" },
  dark: { "--canvas": "#090909", "--well": "#101010", "--surface-1": "#101010", "--surface-2": "#171717", "--surface-3": "#1e1e1e", "--line": "#252525",
    "--line-strong": "#343434", "--line-control": "#686868", "--fg": "#f8f8f8", "--fg-muted": "#c6c6c6", "--fg-subtle": "#c6c6c6", "--fg-disabled": "#656565" },
};
const FLAT_ROLES = { "--canvas": "--flat-ground", "--well": "--flat-well-ground", "--surface-1": "--flat-paper" };
const flatName = (n) => `--flat-${n.slice(2)}`;
const flatOf = (theme, map) => {
  const out = new Map(map);
  for (const n of FLAT_NEUTRALS) {
    const name = FLAT_ROLES[n] ?? flatName(n);
    if (map.has(name)) out.set(n, map.get(name));
    else fail(`${theme}: ${name} is missing`);
  }
  for (const [k, v] of map) if (k.startsWith("--flat-data-")) out.set(`--data-${k.slice(12)}`, v); // a step deeper in light (v1.17)
  out.set("--block", out.get("--surface-1"));
  out.set("--cut", out.get(theme === "light" ? "--well" : "--surface-1"));
  out.set("--tray", out.get("--canvas"));
  return inkAccent(out); // Flat's own accent is the ink (decision 14); Blue 4 and pink run as --accent-blue and --accent-pink
};
// Device maps each token onto its --device-* twin (proposals/device.md), the hues included.
const deviceOf = (map) => {
  const out = new Map(map);
  for (const [k, v] of map) if (k.startsWith("--device-")) out.set(`--${k.slice(9)}`, v);
  return out;
};
// Rack maps each token onto its --rack-* twin (proposals/rack.md), the hues included.
const rackOf = (map) => {
  const out = new Map(map);
  for (const [k, v] of map) if (k.startsWith("--rack-")) out.set(`--${k.slice(7)}`, v);
  return out;
};
// Heat maps each token onto its --heat-* twin (proposals/heat.md), the hues included.
const heatOf = (map) => {
  const out = new Map(map);
  for (const [k, v] of map) if (k.startsWith("--heat-")) out.set(`--${k.slice(7)}`, v);
  return out;
};
/* Matte is Flat-like: Flat's map, then each neutral and job the calm block maps (var(--background, var(--matte-ground)),
   var(--matte-ok)) onto its --matte-* value, the ink as the accent fill and blue only as light. */
const MATTE_RE = /:root\[data-material="matte"\]\[data-material="matte"\],\s*\[data-material="matte"\]\[data-material="matte"\]\s*\{(?=\s*--canvas)/;
const matteOf = (theme, map) => {
  const out = flatOf(theme, map);
  const body = decls(block(MATTE_RE));
  const pick = (v) => {
    for (let m, i = 0; i < 4 && (m = /^var\((--[\w-]+)(?:,\s*(.+))?\)$/.exec(v || "")); i++) {
      if (m[1].startsWith("--matte-")) return map.get(m[1]);
      if (out.has(m[1]) && !m[2]) return out.get(m[1]);
      if (!m[2]) return undefined;
      v = m[2].trim();
    }
    return /^#[0-9a-f]{6}$/i.test(v || "") || /^\d+%$/.test(v || "") ? v : undefined;
  };
  const apply = (names) => { for (const [k, v] of body) if (!names || names.includes(k)) { const x = pick(v); if (x !== undefined) out.set(k, x); } };
  apply(["--canvas", "--well", "--surface-1", "--surface-2", "--surface-3", "--line", "--line-strong", "--line-control", "--fg", "--fg-muted", "--fg-subtle", "--fg-disabled", "--success", "--warning", "--danger", "--tint-strength"]);
  inkAccent(out); // the ink is the accent fill, as Flat's own is
  apply(["--accent-text", "--accent-tint", "--accent-blue-text", "--accent-pink-text", "--focus", "--data-blue", "--data-blue-text", "--data-teal", "--data-teal-text", "--data-rose", "--data-rose-text", "--data-sky", "--data-sky-text", "--data-violet", "--data-violet-text", "--data-bubblegum", "--data-bubblegum-text", "--data-amber", "--data-amber-text"]);
  out.set("--data-sun", out.get("--data-amber"));
  out.set("--data-sun-text", out.get("--data-amber-text"));
  out.set("--block", out.get("--surface-1"));
  out.set("--cut", out.get("--surface-1"));
  out.set("--tray", out.get("--canvas"));
  return out;
};
// Plain maps each neutral and its accent onto its --plain-* twin (proposals/plain.md); a block, a cut and a tray are
// the page.
const plainOf = (map) => {
  const out = new Map(map);
  for (const [k, v] of map) if (k.startsWith("--plain-")) out.set(`--${k.slice(8)}`, v);
  out.set("--block", out.get("--canvas"));
  out.set("--cut", out.get("--canvas"));
  out.set("--tray", out.get("--canvas"));
  return out;
};

// 2. Drift ---------------------------------------------------------------
console.log("Hex drift");
const tokenHexes = new Set([...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase()));
let driftFails = 0;
for (const doc of ruleDocs) {
  for (const m of read(doc).matchAll(/(?<![\w&])#[0-9a-fA-F]{6}\b|(?<![\w&])#[0-9a-fA-F]{3}\b(?![\w-])/g)) {
    if (!tokenHexes.has(m[0].toLowerCase())) { driftFails++; fail(`${doc} mentions ${m[0]}, which is not in tokens.css`); }
  }
}
if (!driftFails) ok("no hex values outside tokens.css");

// 3. Parity ---------------------------------------------------------------
console.log("Dark-block parity");
const diff = [];
for (const k of new Set([...rawDark.keys(), ...darkMedia.keys()])) {
  if (rawDark.get(k) !== darkMedia.get(k)) diff.push(`${k}: [data-theme=dark]=${dark.get(k)} vs media=${darkMedia.get(k)}`);
}
diff.length ? diff.forEach((d) => fail(`dark blocks differ: ${d}`)) : ok(`${rawDark.size} dark declarations match in both blocks`);

// 4. Coverage -------------------------------------------------------------
console.log("Theme coverage (R2)");
const missing = [...light.keys()].filter((k) => !dark.has(k)).concat([...dark.keys()].filter((k) => !light.has(k)));
missing.length ? missing.forEach((k) => fail(`${k} is defined in only one theme`)) : ok(`${light.size} tokens defined in both themes`);

// 5. Contrast -------------------------------------------------------------
console.log("Contrast");
// Every pair runs in each theme, then again under Flat and under Device (checks 11 and 12 hold the mirrors themselves).
/* Slots six to eight (v1.18) are Flat's own hues; every other world names them as its teal, rose and amber, so where a
   theme has no value of its own they are checked as those. */
const EXTRA_HUES = { sky: "teal", bubblegum: "rose", sun: "amber" };
const HUES = ["blue", "amber", "teal", "violet", "rose", ...Object.keys(EXTRA_HUES)];
const withSlots = (map) => {
  for (const [h, from] of Object.entries(EXTRA_HUES))
    for (const tone of ["", "-text", "-tint"])
      if (!/^#[0-9a-f]{6}$/i.test(map.get(`--data-${h}${tone}`) || "") && map.has(`--data-${from}${tone}`)) map.set(`--data-${h}${tone}`, map.get(`--data-${from}${tone}`));
  return map;
};
const THEMES = [["light", light], ["dark", dark], ["flat light", flatOf("light", light)], ["flat dark", flatOf("dark", dark)], ["device light", deviceOf(light)], ["device dark", deviceOf(dark)], ["plain light", plainOf(light)], ["plain dark", plainOf(dark)], ["rack light", rackOf(light)], ["rack dark", rackOf(dark)], ["heat light", heatOf(light)], ["heat dark", heatOf(dark)], ["matte light", matteOf("light", light)], ["matte dark", matteOf("dark", dark)]].map(([t, m]) => [t, t.startsWith("flat") || t.startsWith("matte") ? m : withSlots(new Map(m))]);
const pairs = [
  // [foreground, backgrounds, minimum, note]
  ["--fg", ["--canvas", "--well", "--surface-1", "--surface-2", "--surface-3", "--block"], 4.5, "text"],
  ["--fg-muted", ["--canvas", "--well", "--surface-1", "--surface-2", "--surface-3", "--block"], 4.5, "body text"],
  ["--fg-subtle", ["--canvas", "--well", "--surface-1", "--surface-2", "--surface-3", "--block"], 4.5, "supporting text"],
  ["--fg-subtle", ["--tray"], 4.5, "a card picker's labels and lines on its tray"],
  ["--line-control", ["--canvas", "--well", "--surface-1", "--surface-2", "--cut"], 3, "control outline"],
  ["--focus", ["--canvas", "--well", "--surface-1", "--surface-2"], 3, "focus ring"],
  ["--accent-fg", ["--accent", "--accent-hover"], 4.5, "text on accent"],
  ["--danger-fg", ["--danger"], 4.5, "text on the danger fill"],
  ["--accent-text", ["--canvas", "--surface-1", "--surface-2", "--surface-3", "--accent-tint"], 4.5, "accent as link text, on every surface (a raised block carries --fg)"],
  ["--accent", ["--canvas", "--surface-1"], 3, "the accent fill against the page"],
  ["--focus-pink", ["--canvas", "--surface-1", "--surface-2"], 3, "focus ring, pink"],
  ["--accent-pink-fg", ["--accent-pink", "--accent-pink-hover"], 4.5, "text on the pink accent"],
  ["--accent-pink-text", ["--canvas", "--surface-1", "--surface-2", "--surface-3", "--accent-pink-tint"], 4.5, "the pink accent as link text, on every surface"],
  ["--accent-pink", ["--canvas", "--surface-1"], 3, "the pink fill against the page"],
  ["--focus-blue", ["--canvas", "--surface-1", "--surface-2"], 3, "focus ring, Blue 4 asked for (data-accent=blue)"],
  ["--accent-blue-fg", ["--accent-blue", "--accent-blue-hover"], 4.5, "text on Blue 4"],
  ["--accent-blue-text", ["--canvas", "--surface-1", "--surface-2", "--surface-3", "--accent-blue-tint"], 4.5, "Blue 4 as link text, on every surface"],
  ["--accent-blue", ["--canvas", "--surface-1"], 3, "the Blue 4 fill against the page"],
  ["--success", ["--canvas", "--surface-1", "--surface-2"], 4.5, "status text and tags"],
  ["--warning", ["--canvas", "--surface-1", "--surface-2"], 4.5, "status text and tags"],
  ["--danger", ["--canvas", "--surface-1", "--surface-2"], 4.5, "status text and tags"],
  ...HUES.flatMap((h) => [
    [`--data-${h}`, ["--canvas", "--surface-1", "--surface-2"], 3, "a data mark (R7)"],
    [`--data-${h}-text`, ["--canvas", "--surface-1", "--surface-2"], 4.5, "a data hue as text (R7)"],
  ]),
];
let contrastChecks = 0;
/* Press's ring also sits against its own keys, far lighter than the night ground, and its chart marks on the plot floor. */
for (const [theme, map] of [["light", light], ["dark", dark]]) {
  for (const [fg, bg, note] of [["--focus", "--block", "focus ring on a Press key"], ...["blue", "amber", "teal", "violet", "rose"].map((h) => [`--data-${h}`, "--plot", "chart mark on the plot floor"])]) {
    const r = ratio(map.get(fg), map.get(bg));
    contrastChecks++;
    if (!(r >= 3)) fail(`${theme}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs 3:1 (${note})`);
  }
}
for (const [theme, map] of THEMES) {
  for (const [fgName, bgs, min, note] of pairs) {
    for (const bgName of bgs) {
      /* Device's orange is strictly a hardware hold/wait lamp beside its word (never a filled button on light), so its 3:1 fill against light grounds is not asked. */
      if (theme === "device light" && fgName === "--accent" && min === 3) continue;
      /* Rack's yellow is the light of a key that is on, always inside the key's 1px outline; check 15 holds that
         outline to 3:1 on the light body and panels, so the fill's own 3:1 there is not asked. */
      if (theme === "rack light" && fgName === "--accent" && min === 3) continue;
      /* Heat's amber by day is the same: a lit key inside its outline, which check 16 holds to 3:1 on the paper. */
      if (theme === "heat light" && fgName === "--accent" && min === 3) continue;
      const f = map.get(fgName), b = map.get(bgName);
      if (!/^#[0-9a-f]{3,6}$/i.test(f || "") || !/^#[0-9a-f]{3,6}$/i.test(b || "")) { warn(`${theme}: cannot check ${fgName} on ${bgName} (not a plain hex)`); continue; }
      contrastChecks++;
      const r = ratio(f, b);
      if (r < min) fail(`${theme}: ${fgName} on ${bgName} is ${r.toFixed(2)}:1, needs ${min}:1 (${note})`);
    }
  }
}
// A hue's -text tone on its own tint. The tint is color-mix(in oklab, hue N%, surface-1), so mix it here the same way.
for (const [theme, map] of THEMES) {
  const t = parseFloat(map.get("--tint-strength")) / 100;
  if (!(t > 0)) { fail(`${theme}: --tint-strength is missing or not a percentage`); continue; }
  for (const h of HUES) {
    const hue = map.get(`--data-${h}`), text = map.get(`--data-${h}-text`), s1 = map.get("--surface-1");
    if (![hue, text, s1].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { fail(`${theme}: --data-${h}, its -text or --surface-1 is not a six-digit hex`); continue; }
    const [A, B] = [toLab(hue), toLab(s1)];
    /* A world may set its tint as its own value (Rack's clips); otherwise it is the mix. */
    const own = map.get(`--data-${h}-tint`);
    const tint = /^#[0-9a-f]{6}$/i.test(own || "") ? own : fromLab(A.map((v, i) => v * t + B[i] * (1 - t)));
    contrastChecks++;
    const r = ratio(text, tint);
    if (r < 4.5) fail(`${theme}: --data-${h}-text on its tint is ${r.toFixed(2)}:1, needs 4.5:1 (a tag or an avatar, R7)`);
  }
}
// The accent stands apart from the data hues (R6), so a button never reads as a bar and a link never as a series.
const apart = (a, b) => { const [A, B] = [toLab(a), toLab(b)]; return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
let apartChecks = 0, apartFails = 0;
for (const [theme, map] of THEMES) {
  for (const h of HUES) {
    for (const [ours, theirs] of [["--accent", `--data-${h}`], ["--accent-text", `--data-${h}-text`], ["--accent-pink", `--data-${h}`], ["--accent-pink-text", `--data-${h}-text`], ["--accent-blue", `--data-${h}`], ["--accent-blue-text", `--data-${h}-text`]]) {
      const a = map.get(ours), b = map.get(theirs);
      if (![a, b].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { fail(`${theme}: ${ours} or ${theirs} is not a six-digit hex`); continue; }
      apartChecks++;
      const d = apart(a, b);
      if (d < 0.12) { apartFails++; fail(`${theme}: ${ours} is ${d.toFixed(3)} from ${theirs} in OKLab, needs 0.12 (R6)`); }
    }
  }
}
/* A hovered block (R3): --block-hover mixes the ink into the block, by its own share under Press and under Flat. The
   inks on it are words a pointer is resting on (a Select's placeholder, a folded Run card), so they keep 4.5:1. */
const hoverShare = (body) => {
  const m = /color-mix\(in oklab, var\(--block\), var\(--fg\) ([\d.]+)%\)/.exec(decls(body).get("--block-hover") || "");
  return m ? parseFloat(m[1]) / 100 : null;
};
const pressHover = hoverShare(block(/:root,\s*\[data-theme\]\s*\{/));
const flatHover = hoverShare(block(/:root\[data-material="flat"\],\s*\[data-material="flat"\]\s*\{/));
const deviceHover = hoverShare(block(/:root\[data-material="device"\],\s*\[data-material="device"\]\s*\{(?=\s*--canvas)/));
const plainHover = hoverShare(block(/:root\[data-material="plain"\],\s*\[data-material="plain"\]\s*\{(?=\s*--canvas)/));
const rackHover = hoverShare(block(/:root\[data-material="rack"\],\s*\[data-material="rack"\]\s*\{(?=\s*--canvas)/));
const heatHover = hoverShare(block(/:root\[data-material="heat"\],\s*\[data-material="heat"\]\s*\{(?=\s*--canvas)/));
if (pressHover === null) fail("tokens.css: --block-hover is not color-mix(in oklab, var(--block), var(--fg) N%) on :root, [data-theme]");
if (flatHover === null) fail('tokens.css: the flat block does not restate --block-hover as color-mix(in oklab, var(--block), var(--fg) N%)');
let hoverChecks = 0, hoverFails = 0;
for (const [theme, map] of THEMES) {
  const share = theme.startsWith("flat") ? flatHover : theme.startsWith("device") ? deviceHover ?? pressHover : theme.startsWith("plain") ? plainHover : theme.startsWith("rack") ? rackHover ?? pressHover : theme.startsWith("heat") ? heatHover ?? pressHover : pressHover;
  const b = map.get("--block"), f = map.get("--fg");
  if (share === null || ![b, f].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) continue;
  const [B, F] = [toLab(b), toLab(f)];
  const hover = fromLab(B.map((v, i) => v * (1 - share) + F[i] * share));
  for (const ink of ["--fg", "--fg-muted", "--fg-subtle"]) {
    hoverChecks++;
    const r = ratio(map.get(ink), hover);
    if (r < 4.5) { hoverFails++; fail(`${theme}: ${ink} on a hovered block (${hover}) is ${r.toFixed(2)}:1, needs 4.5:1`); }
  }
}
if (!hoverFails && hoverChecks) ok(`${hoverChecks} ink pairs on a hovered block pass (Press ${pressHover * 100}%, Flat ${flatHover * 100}%, Device ${deviceHover * 100}%, Rack ${rackHover * 100}%, Heat ${heatHover * 100}% ink)`);
if (!apartFails) ok(`the accent stands at least 0.12 from every data hue (${apartChecks} pairs, both themes, Flat, Device, Rack and Heat)`);
if (!failures.some((f) => f.includes(":1"))) ok(`${contrastChecks} contrast pairs pass in both themes, under Flat, Device and Rack`);

/* APCA 0.0.98G lightness contrast. WCAG 2 passed the dark theme's grey at 5.5:1 while it read too dark (Lc 41), so
   the text inks must also reach Lc 60, the floor for reading text, on every surface. */
const screenY = (h) => { const [r, g, b] = rgb(h).map((c) => c ** 2.4); return 0.2126729 * r + 0.7151522 * g + 0.072175 * b; };
const apca = (text, bg) => {
  const soft = (y) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const t = soft(screenY(text)), b = soft(screenY(bg));
  const s = b > t ? (b ** 0.56 - t ** 0.57) * 1.14 : (t ** 0.62 - b ** 0.65) * 1.14;
  return s < 0.1 ? 0 : (s - 0.027) * 100;
};
let apcaChecks = 0, apcaFails = 0;
for (const [theme, map] of THEMES) {
  for (const fgName of ["--fg", "--fg-muted", "--fg-subtle"]) {
    for (const bgName of ["--canvas", "--surface-1", "--surface-2", "--surface-3"]) {
      const f = map.get(fgName), b = map.get(bgName);
      if (!/^#[0-9a-f]{6}$/i.test(f || "") || !/^#[0-9a-f]{6}$/i.test(b || "")) continue;
      apcaChecks++;
      const lc = apca(f, b);
      if (lc < 60) { apcaFails++; fail(`${theme}: ${fgName} on ${bgName} is APCA Lc ${lc.toFixed(0)}, needs Lc 60 (text you read)`); }
    }
  }
}
if (!apcaFails) ok(`${apcaChecks} text pairs reach APCA Lc 60 in both themes, under Flat, Device and Rack`);

// 6. Weight by role (R8) -------------------------------------------------
console.log("Weight by role (R8)");
const weightFails = [];
const assetFiles = fs.readdirSync(path.join(skillDir, "assets")).filter((f) => /\.(css|html)$/.test(f)).map((f) => `assets/${f}`);
// Three weights, one per role: text and small words 400, titles 500, figures and typed digits 600. Nothing else exists.
const ROLE_WEIGHTS = { "--weight": 400, "--weight-title": 500, "--weight-label": 600 };
const roleVar = (v) => /^var\((--weight(?:-title|-label)?)\)$/.exec(v)?.[1];
/* The big steps' own weight tokens (v1.22): the title weight everywhere, the label weight in Flat's block alone. */
const BIG_STEPS = ["display", "h1", "figure"];
const bigVar = (v) => /^var\(--type-(display|h1|figure)-weight\)$/.exec(v)?.[1];
const okWeight = (v) => ["400", "500", "600", "normal", "inherit", "initial", "unset"].includes(v) || !!roleVar(v) || !!bigVar(v);
const weightOf = (v) => (roleVar(v) ? ROLE_WEIGHTS[roleVar(v)] : /^\d+$/.test(v) ? Number(v) : v === "normal" ? 400 : NaN);
const tokenDecls = strip(css);
/* R8's one value under 400: Matte's big figure (380, checked in 20), on this one token, once, in Matte's own block. */
const MATTE_FIGURE = "var(--matte-w-figure)";
const matteFigure = decls(block(MATTE_RE) ?? "").get("--type-figure-weight") === MATTE_FIGURE;
for (const [n, want] of Object.entries(ROLE_WEIGHTS)) {
  const v = (tokenDecls.match(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`)) || [])[1]?.trim();
  if (Number(v) !== want) weightFails.push(`tokens.css: ${n} is ${v ?? "missing"}, must be ${want}`);
}
const TITLE_STEPS = ["display", "h1", "h2", "h3", "h4", "figure", "figure-lg"];
/* Each big step's weight is the title weight in :root and every world but Flat, whose block may lift it to the label
   weight (R8's exception, v1.22, the Flat studies). */
{
  /* Flat's block and Matte's Flat-like base: the Flat-like worlds. */
  const flatBlock = ["flat", "matte"].map((w) => (tokenDecls.match(new RegExp(`:root\\[data-material="${w}"\\],\\s*\\[data-material="${w}"\\]\\s*\\{(?=\\s*\\/\\*|\\s*--canvas)[^}]*\\}`)) || [])[0] || "").join("\n");
  for (const step of BIG_STEPS) {
    const n = `--type-${step}-weight`;
    const all = [...tokenDecls.matchAll(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());
    if (all[0] !== "var(--weight-title)") weightFails.push(`tokens.css: ${n} is ${all[0] ?? "missing"} in :root, must be var(--weight-title)`);
    const inFlatLike = [...flatBlock.matchAll(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());
    for (const v of inFlatLike) if (v !== "var(--weight-label)" && v !== "var(--weight-title)") weightFails.push(`tokens.css: a Flat-like ${n} is ${v}, must be var(--weight-label)`);
    const elsewhere = all.slice(1).filter((v) => v !== "var(--weight-title)").length - inFlatLike.filter((v) => v !== "var(--weight-title)").length;
    if (elsewhere > (step === "figure" && matteFigure ? 1 : 0)) weightFails.push(`tokens.css: ${n} is lifted outside Flat's block (only Flat may set it to the label weight${step === "figure" ? `, and only Matte's own block to ${MATTE_FIGURE}` : ""})`);
  }
}
const captionSize = (v) => /^var\(--type-caption-size\)$/.test(v) || /^(?:0?\.8125rem|0?\.75rem|1[23]px|1[01]px|[0-9]px)$/.test(v);
for (const f of assetFiles) {
  const text = strip(read(f));
  for (const m of text.matchAll(/(?<![\w-])font-weight\s*:\s*([^;}"]+)/g)) {
    const v = m[1].replace(/!important/, "").trim();
    if (!okWeight(v)) weightFails.push(`${f}: font-weight ${v} (only 400, 500, 600 or var(--weight), var(--weight-title), var(--weight-label))`);
  }
  for (const m of text.matchAll(/(?<![\w-])font\s*:\s*([^;}"]+)/g))
    if (/(?:^|\s)(?:bold|bolder|lighter|[1-37-9]00)(?:\s|$)/.test(m[1])) weightFails.push(`${f}: font: ${m[1].trim()} (only 400, 500 or 600)`);
  for (const m of text.matchAll(/(--[\w-]*weight[\w-]*)\s*:\s*([^;]+);/g)) {
    const [name, v] = [m[1], m[2].trim()];
    if (/^--weight(?:-|$)/.test(name) && !(name in ROLE_WEIGHTS)) weightFails.push(`${f}: defines ${name} (only --weight, --weight-title and --weight-label exist)`);
    else if (!okWeight(v) && !(f === "assets/tokens.css" && name === "--type-figure-weight" && v === MATTE_FIGURE)) weightFails.push(`${f}: ${name} is ${v} (only 400, 500, 600 or a role token)`);
    // A type step's weight follows its role: titles for display to h4, text for the rest: the small words step back.
    const step = /^--text-([\w-]+?)--font-weight$/.exec(name)?.[1];
    if (step) {
      const want = BIG_STEPS.includes(step) ? `--type-${step}-weight` : step === "figure-lg" ? "--type-figure-weight" : TITLE_STEPS.includes(step) ? "--weight-title" : "--weight";
      if ((roleVar(v) ?? (bigVar(v) && `--type-${bigVar(v)}-weight`)) !== want) weightFails.push(`${f}: ${name} is ${v}, must be var(${want})`);
    }
  }
  // The small words step back: 600 is for a figure, typed digits and Depth's headings, never at the caption size.
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const w = (/(?<![\w-])font-weight\s*:\s*([^;}]+)/.exec(m[2]) || [])[1]?.replace(/!important/, "").trim();
    const size = (/(?<![\w-])font-size\s*:\s*([^;}]+)/.exec(m[2]) || [])[1]?.trim();
    if (w && size && weightOf(w) === 600 && captionSize(size)) weightFails.push(`${f}: ${m[1].trim()} sets ${w} at font-size ${size} (the small words are never the heavy ones)`);
  }
  // Google Fonts: each face loads only the weights the roles use, and the mono only 400. Ranges load everything between.
  for (const m of text.matchAll(/[?&]family=([^&"'\s]+)/g)) {
    const [fam, spec] = decodeURIComponent(m[1]).split(":");
    if (!spec) continue;
    const [axes, tuples = ""] = spec.split("@");
    const i = axes.split(",").indexOf("wght");
    if (i < 0) continue;
    const allowed = ["400", "500", "600"]; // the mono too, since Device sets every word in it (v1.6)
    for (const t of tuples.split(";")) {
      const w = t.split(",")[i];
      if (!allowed.includes(w)) weightFails.push(`${f}: Google Fonts loads ${fam.replace(/\+/g, " ")} at wght ${w} (only ${allowed.join(", ")}, no ranges)`);
    }
  }
  for (const m of text.matchAll(/\bfont-(thin|extralight|light|medium|semibold|bold|extrabold|black)\b/g)) weightFails.push(`${f}: uses ${m[0]} (use font-normal, font-title or font-label)`);
}
weightFails.length ? weightFails.forEach(fail) : ok(`weights by role in ${assetFiles.length} asset files: 400 text and small words, 500 titles, 600 figures, Matte's one figure at 380, nothing else`);

// 7. Radius ---------------------------------------------------------------
console.log("Radius (control 4, surface 8, pill)");
const radiusFails = [];
const allowedRadius = new Set(["0", "0px", "inherit", "999px", "50%",
  "var(--radius-control)", "var(--radius-surface)", "var(--radius-pill)"]);
const radiusTokens = new Set(["--radius-control", "--radius-surface", "--radius-pill"]);
/* Radius roles: a panel is the world's surface, a well is the panel less 8px (2px at least), 0 in a square world, 2px in Rack.
   Device keeps its own em well in its block. */
const ROLE_RADII = { "--radius-panel": ["var(--radius-surface)", "var(--radius-plate)", "0px"], "--radius-well": ["calc(var(--radius-surface) - 8px)", "max(calc(var(--radius-surface) - 8px), 2px)", "0px", "2px"] };
/* R9's exception (Nick, 2026-11-17: "all yes"): Device nests the components repo's em radii, in its own block only. */
const DEVICE_RADII_EM = { "--radius-plate": 1.25, "--radius-well": 1.05, "--radius-key": 0.7, "--radius-chip": 0.4 };
const deviceBlockRe = /:root\[data-material="device"\],\s*\[data-material="device"\]\s*\{(?=\s*--canvas)/;
const tokenPx = (n) => Number((strip(css).match(new RegExp(`(?<![\\w-])${n}\\s*:\\s*(\\d+)px\\s*;`)) || [])[1]);
const [rc, rs, rp] = [tokenPx("--radius-control"), tokenPx("--radius-surface"), tokenPx("--radius-pill")];
if (tokenPx("--flat-panel-radius") !== 16) radiusFails.push("tokens.css: the Flat decision panel radius must be 16px, the panel role");
if (rc !== 4) radiusFails.push(`tokens.css: --radius-control is ${rc || "missing"}, must be 4px`);
if (rs !== rc + 4) radiusFails.push(`tokens.css: --radius-surface is ${rs || "missing"}, must be control + the 4px inset (8px)`);
if (rp !== 999) radiusFails.push(`tokens.css: --radius-pill is ${rp || "missing"}, must be 999px`);
// rounded-*, with an optional side (rounded-t-surface) and any variant prefix (md:, hover:).
const okRounded = /^!?rounded(?:-(?:t|r|b|l|s|e|tl|tr|bl|br|ss|se|es|ee))?-(?:control|surface|panel|well|pill|none)$/;
for (const f of assetFiles) {
  const text = strip(read(f));
  for (const m of text.matchAll(/border(?:-[a-z]+)*-radius\s*:\s*([^;}"]+)/g)) {
    // The decision panel follows smaller custom shapes and stays inside the control radius.
    if (m[1].trim() === "min(var(--flat-panel-radius), var(--radius-control))" &&
        /\[data-material="flat"\] \[data-decision-panel\]\s*\{\s*$/.test(text.slice(0, m.index))) continue;
    /* A block set 2px into a control takes the control radius less that inset (the Shape decision). */
    if (m[1].replace(/!important/, "").trim() === "calc(var(--radius-control) - 2px)") continue;
    const bad = m[1].replace(/!important/, "").trim().split(/\s+/).filter((v) => !allowedRadius.has(v));
    if (bad.length) radiusFails.push(`${f}: border-radius ${m[1].trim()}`);
  }
  for (const m of text.matchAll(/(--radius-[\w-]+)\s*:\s*([^;]*);/g)) {
    if (radiusTokens.has(m[1])) continue;
    if (m[1] in ROLE_RADII) {
      if (f.endsWith("tailwind.css") && m[2].trim() === `var(${m[1]})`) continue;
      if (f.endsWith("tokens.css") && ROLE_RADII[m[1]].includes(m[2].trim())) continue;
      if (f.endsWith("tokens.css") && m[1] === "--radius-well" && m[2].trim().endsWith("em")) { /* Device's block, checked below */ }
      else { radiusFails.push(`${f}: ${m[1]} is ${m[2].trim()}, must be one of ${ROLE_RADII[m[1]].join(" | ")}`); continue; }
    }
    if (m[1] in DEVICE_RADII_EM) {
      if (f.endsWith("tailwind.css") && m[2].trim() === `var(${m[1]})`) continue;
      if (f.endsWith("tokens.css")) {
        const at = text.search(deviceBlockRe);
        const end = at < 0 ? -1 : text.indexOf("\n}", at);
        const inside = at >= 0 && m.index > at && m.index < end;
        /* Outside Device's block, only as an alias of Matter UI's own scale (the default every other world gets). */
        if (!inside) { if (!/^var\(--radius-(?:control|surface)\)$/.test(m[2].trim())) radiusFails.push(`${f}: defines ${m[1]} as ${m[2].trim()} outside Device's block (R9's em radii are Device's alone; elsewhere it is var(--radius-control) or var(--radius-surface))`); continue; }
        if (m[2].trim() !== `${DEVICE_RADII_EM[m[1]]}em`) radiusFails.push(`${f}: ${m[1]} is ${m[2].trim()}, R9 gives Device ${DEVICE_RADII_EM[m[1]]}em`);
        continue;
      }
    }
    radiusFails.push(`${f}: defines ${m[1]} (only control, surface and pill exist, and Device's em radii in its block)`);
  }
  if (f.endsWith("tokens.css")) for (const [k, em] of Object.entries(DEVICE_RADII_EM))
    if (!new RegExp(`${k}\\s*:\\s*${em}em\\s*;`).test(text)) radiusFails.push(`${f}: Device's block lacks ${k}: ${em}em (R9's exception)`);
  for (const [, cls] of text.matchAll(/\bclass(?:Name)?="([^"]*)"/g))
    for (const raw of cls.split(/\s+/)) {
      const c = raw.slice(raw.lastIndexOf(":") + 1);
      if (/^!?rounded(?:-|$)/.test(c) && !okRounded.test(c)) radiusFails.push(`${f}: uses ${raw}`);
    }
}
radiusFails.length ? radiusFails.forEach(fail) : ok(`corners are 0, ${rc}px, ${rs}px or pill, and Device's em radii (${Object.values(DEVICE_RADII_EM).join(", ")}) in its block alone`);

// 8. Shadows: the depth ladder (R3) -----------------------------------------
console.log("Shadows (the depth ladder)");
const shadowFails = [];
const cut = /^--(?:device-|rack-|heat-)?(?:tray-shade|cut-shade|field-shade|slot-shade|slot-fill-shade|dial-recess)$/;
const raised = /^--(?:device-|rack-|heat-)?(?:block-(?:lift|press)|key-lift|cap-(?:lift|press)|plate-lift|dial-(?:lift|press))$/;
/* The object's cast (plans/018; Nick, 2026-11-16): the one shadow allowed past R3's 3px, for a world's object alone. It
   still falls straight down from the light: never sideways, never inset. */
const objectCast = /^--(?:device-)?object-cast$/;
/* Two things stand taller than R3's 3px, as approved: a block of work on the board, in the hand only (--load-held), and a
   motor fader's cap (--device-fader-*). Each is held to exactly these casts, [y, blur, spread], straight down. */
const TALL = {
  "--load-top": [], "--load-lift": [[1, 2, 0], [2, 4, 0]], "--load-held": [[10, 14, -4], [26, 34, -14]],
  "--device-fader-lift": [[0, 0, 1], [3, 0, 0], [8, 12, -4]], "--device-fader-held": [[0, 0, 1], [1, 0, 0], [3, 5, -2]],
};
const lit = (layer) => /rgba?\(\s*255\s*,\s*255\s*,\s*255\b/.test(layer) || /\bwhite\b/i.test(layer);
for (const f of assetFiles) {
  const text = strip(read(f));
  for (const m of text.matchAll(/(box-shadow|--shadow-[\w-]+|--glow|--(?:device-|rack-|heat-)?(?:highlight|tray-shade|cut-shade|field-shade|slot(?:-fill)?-shade|block-(?:lift|press)|key-lift|cap-(?:lift|press)|plate-lift|dial-(?:lift|press|recess))|--(?:device-)?object-cast|--load-(?:top|lift|held)|--device-fader-(?:lift|held))\s*:\s*([^;}]+)/g)) {
    const isCut = cut.test(m[1]), isRaised = raised.test(m[1]), isPress = isCut || isRaised, isObject = objectCast.test(m[1]);
    const tall = TALL[m[1]] && [...TALL[m[1]]];
    for (const layer of splitLayers(m[2])) {
      if (/^var\(/.test(layer) || layer === "none") continue;
      // Strip colors so only lengths remain, then read the first two lengths as x/y offsets.
      const lengths = layer.replace(/(rgba?|hsla?|oklch|oklab|color-mix)\([^()]*(\([^()]*\)[^()]*)*\)/g, "").replace(/var\([^)]*\)/g, "")
        .replace(/\b(white|black|transparent|currentcolor)\b/gi, "").trim().split(/\s+/).filter(Boolean);
      const inset = lengths[0] === "inset";
      const nums = (inset ? lengths.slice(1) : lengths).map((n) => parseFloat(n));
      const [x = 0, y = 0, blur = 0, spread = 0] = nums;
      if (tall && !inset) {
        const want = tall.shift();
        if (!want || x !== 0 || y !== want[0] || blur !== want[1] || spread !== want[2]) shadowFails.push(`${f}: "${layer}" in ${m[1]} is not its approved cast`);
      } else if (isObject) {
        if (inset || x !== 0 || y < 0) shadowFails.push(`${f}: the object's cast "${layer}" in ${m[1]} (straight down only: never sideways, up or inset)`);
      } else if (isPress) {
        const bounded = x === 0 && (inset ? Math.abs(y) <= 1 && blur <= 2 : y >= 0 && y <= 3 && blur <= 6);
        if (!bounded) shadowFails.push(`${f}: ${isCut ? "sunken" : "raised"} layer "${layer}" in ${m[1]} (never sideways; a cast at most 3px down and 6px soft; an inset at most 1px and 2px soft)`);
        if (inset && lit(layer) && (isCut ? y > 0 : y < 0)) shadowFails.push(`${f}: "${layer}" in ${m[1]} lights the ${isCut ? "top edge of something cut" : "lower edge of something raised"} (R2)`);
      } else if (inset) {
        const highlight = x === 0 && y === 1 && blur === 0;
        const hairline = x === 0 && y === 0 && blur === 0;
        if (!highlight && !hairline) shadowFails.push(`${f}: inset layer "${layer}" (only the top highlight or a hairline)`);
      } else if (x !== 0 || y !== 0) {
        shadowFails.push(`${f}: offset shadow "${layer}" in ${m[1]}`);
      }
    }
  }
}
shadowFails.length ? shadowFails.forEach(fail) : ok("every shadow is a step of the depth ladder, lit from the top");

// 9. Motion ---------------------------------------------------------------
console.log("Motion (three tiers)");
const motionFails = [];
const ms = (v) => (/ms$/.test(v) ? parseFloat(v) : /s$/.test(v) ? parseFloat(v) * 1000 : NaN);
const tokenCss = strip(css);
const reducedBlock = (tokenCss.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/) || [])[1] || "";
/* Plain's block zeroes the tiers like reduced motion (check 14 holds it), so the locked tiers are read without it. */
const stillBlock = (tokenCss.match(/:root\[data-material="plain"\],\s*\[data-material="plain"\]\s*\{(?=\s*--canvas)[^}]*\}/) || [])[0] || "";
const rootCss = tokenCss.replace(reducedBlock, "").replace(stillBlock, "");
const tok = (n) => (rootCss.match(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`)) || [])[1]?.trim();
const isZero = (n) => new RegExp(`(?<![\\w-])${n}\\s*:\\s*0(?:ms|px|s)?\\s*;`).test(reducedBlock);

// 9a. required tokens, tier bounds, springs and easings
for (const n of ["--dur-instant", "--dur-responsive", "--dur-expressive", "--dur-exit-responsive", "--dur-exit-expressive",
  "--spring-responsive", "--spring-expressive", "--ease-out", "--ease-responsive", "--ease-expressive", "--stagger", "--travel", "--exit"])
  if (!tok(n)) motionFails.push(`tokens.css: ${n} is missing`);
const durTokens = new Map();
for (const m of rootCss.matchAll(/(?<![\w-])(--dur-[\w-]+)\s*:\s*([^;]+);/g)) {
  if (durTokens.has(m[1])) continue; // the :root value; a world's own (Flat's settle) is read with its spring below
  const v = ms(m[2].trim());
  if (Number.isNaN(v)) motionFails.push(`tokens.css: ${m[1]} must be a plain duration, not "${m[2].trim()}"`);
  else durTokens.set(m[1], v);
}
const exit = Number(tok("--exit"));
if (!(exit > 0 && exit < 1)) motionFails.push("tokens.css: --exit must be between 0 and 1 (exits are quicker than enters)");
/* R4: the expressive bounce cap is per world. Flat bounces more (plans/023, Nick 2026-11-16: "0.28 at 350ms"); every
   other world stays at 0.12. Responsive is bounce 0 in every world. gallery/src/motion/rules.ts mirrors this table
   (EXPRESSIVE_BOUNCE): change both together. EASE_CEIL is how far each cap's linear() may peak (0.28 peaks at 1.0326). */
const BOUNCE_CAP = { flat: 0.28, matte: 0.28 }, BOUNCE_DEFAULT = 0.12;
const EASE_CEIL = { flat: 1.04, matte: 1.04 }, EASE_DEFAULT = 1.02;
const springTime = {};
/* One tier in one scope: :root (every world without its own) or a world's block. `get` reads a token in that scope. */
const checkSpring = (tier, where, get, world) => {
  const m = /^([\d.]+)ms\s+([\d.]+)$/.exec(get(`--spring-${tier}`) || "");
  if (!m) { motionFails.push(`tokens.css: ${where}--spring-${tier} must read "<time>ms <bounce>"`); return; }
  const [time, bounce] = [+m[1], +m[2]];
  const cap = BOUNCE_CAP[world] ?? BOUNCE_DEFAULT;
  if (time > 350) motionFails.push(`tokens.css: ${where}--spring-${tier} visual time ${time}ms is over 350ms`);
  if (tier === "expressive" && bounce > cap) motionFails.push(`tokens.css: ${where}--spring-${tier} bounce ${bounce} is over ${cap}${world ? ` (${world}'s cap)` : ""}`);
  if (tier === "responsive" && bounce !== 0) motionFails.push(`tokens.css: ${where}--spring-responsive must have bounce 0`);
  const settle = ms(get(`--dur-${tier}`) || "");
  if (!(settle <= 600)) motionFails.push(`tokens.css: ${where}--dur-${tier} is ${get(`--dur-${tier}`)}, over its 600ms bound`);
  if (!(time <= settle)) motionFails.push(`tokens.css: ${where}--dur-${tier} (settle) is shorter than the spring's visual time`);
  const pts = ((get(`--ease-${tier}`) || "").match(/^linear\((.*)\)$/s) || [])[1]?.split(",").map(Number);
  if (!pts || pts.some(Number.isNaN)) motionFails.push(`tokens.css: ${where}--ease-${tier} must be a linear() list of plain numbers`);
  else {
    if (pts[0] !== 0 || pts.at(-1) !== 1) motionFails.push(`tokens.css: ${where}--ease-${tier} must start at 0 and end at 1`);
    const ceil = tier === "responsive" ? 1 : (EASE_CEIL[world] ?? EASE_DEFAULT);
    if (Math.max(...pts) > ceil) motionFails.push(`tokens.css: ${where}--ease-${tier} overshoots to ${Math.max(...pts)}`);
  }
  return time;
};
for (const tier of ["responsive", "expressive"]) springTime[tier] = checkSpring(tier, "", tok);
/* Each world's own block (:root[data-material="x"], [data-material="x"] { … }). A world that sets a tier's spring,
   settle or linear() sets all three, keeps the :root visual time (so the exits stay right), and is named in the
   reduced-motion block, or its settle would beat the zeros on <html>. */
const worldSprings = [];
for (const w of rootCss.matchAll(/:root\[data-material="(\w+)"\],\s*\[data-material="\1"\]\s*\{([^}]*)\}/g)) {
  const [, world, body] = w;
  const own = (n) => (body.match(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`)) || [])[1]?.trim();
  for (const tier of ["responsive", "expressive"]) {
    const set = [`--spring-${tier}`, `--dur-${tier}`, `--ease-${tier}`].filter((n) => own(n) !== undefined);
    if (!set.length) continue;
    const where = `${world}'s `;
    if (set.length < 3) { motionFails.push(`tokens.css: ${where}block sets ${set.join(", ")} but not all of --spring-${tier}, --dur-${tier} and --ease-${tier}`); continue; }
    const time = checkSpring(tier, where, own, world);
    if (time !== undefined && time !== springTime[tier]) motionFails.push(`tokens.css: ${where}--spring-${tier} visual time ${time}ms is not :root's ${springTime[tier]}ms, so --dur-exit-${tier} would be wrong`);
    const named = new RegExp(`(?:^|,)\\s*\\[data-material="${world}"\\]\\s*(?:,|\\{)`, "m").test(reducedBlock) && reducedBlock.includes(`:root[data-material="${world}"]`);
    if (!named) motionFails.push(`tokens.css: ${where}block sets --dur-${tier}, but the reduced-motion block does not name :root[data-material="${world}"], [data-material="${world}"]`);
    worldSprings.push(`${world} ${own(`--spring-${tier}`)}`);
  }
}
/* The press is a pair of its own: --dur-down lands it at once, --dur-back brings it home. */
const BOUND = { "--dur-instant": 240, "--dur-responsive": 600, "--dur-expressive": 600, "--dur-down": 100, "--dur-back": 600 };
for (const [n, v] of durTokens) {
  const ex = /^--dur-exit-(responsive|expressive)$/.exec(n);
  if (ex) {
    const want = Math.round((springTime[ex[1]] ?? NaN) * exit);
    if (!(Math.abs(v - want) <= 1)) motionFails.push(`tokens.css: ${n} is ${v}ms, must be ${want}ms (visual time x --exit)`);
  } else if (!(n in BOUND)) motionFails.push(`tokens.css: ${n} is not a tier (instant, responsive, expressive, exit-responsive, exit-expressive) or the press pair (down, back)`);
  else if (!(v <= BOUND[n])) motionFails.push(`tokens.css: ${n} is ${v}ms, over its ${BOUND[n]}ms bound`);
}

// 9b. reduced motion
for (const n of new Set([...durTokens.keys(), "--dur-instant", "--dur-responsive", "--dur-expressive", "--dur-exit-responsive", "--dur-exit-expressive", "--stagger", "--travel"]))
  if (!isZero(n)) motionFails.push(`tokens.css: ${n} is not zeroed under prefers-reduced-motion`);
if (!/(?<![\w-])--press-scale\s*:\s*1\s*;/.test(reducedBlock)) motionFails.push("tokens.css: --press-scale is not 1 under prefers-reduced-motion");
for (const n of ["--press-depth", "--press-sink"]) if (!isZero(n)) motionFails.push(`tokens.css: ${n} is not 0 under prefers-reduced-motion`);
/* Every world that restates the press restates the whole pair, down within 100ms and back within 600ms, never quicker
   back than down. */
for (const w of tokenCss.replace(reducedBlock, "").matchAll(/:root\[data-material="(\w+)"\],\s*\[data-material="\1"\]\s*\{([^}]*)\}/g)) {
  const own = (n) => (w[2].match(new RegExp(`(?<![\\w-])${n}\\s*:\\s*([^;]+);`)) || [])[1]?.trim();
  if (own("--dur-down") === undefined && own("--press-scale") === undefined) continue;
  const missing = ["--dur-down", "--ease-down", "--dur-back", "--ease-back", "--press-scale", "--press-sink"].filter((n) => own(n) === undefined);
  if (missing.length) { motionFails.push(`tokens.css: ${w[1]} sets part of the press but not ${missing.join(", ")}`); continue; }
  const [down, back] = [ms(own("--dur-down")), ms(own("--dur-back"))];
  if (!(down <= BOUND["--dur-down"] && back <= BOUND["--dur-back"] && down <= back)) motionFails.push(`tokens.css: ${w[1]}'s press is ${down}ms down and ${back}ms back; down is at most 100ms, back at most 600ms and never the quicker`);
}

// 9c. transitions and animations in the assets
const layoutProps = /\b(width|height|min-width|max-width|min-height|max-height|top|right|bottom|left|inset|margin(-[a-z]+)?|padding(-[a-z]+)?)\b/;
const movement = new Set(["transform", "opacity", "translate", "scale", "rotate", "background-size"]); // background-size: Heat's slab, which paints and never lays out
const fades = new Set(["color", "background-color", "border-color", "fill", "box-shadow"]); // Q17; box-shadow is the focus ring, never --glow (R2)
const passthru = new Set(["none", "inherit", "initial", "unset"]);
const easeWords = new Set(["ease", "ease-in", "ease-out", "ease-in-out", "linear", "step-start", "step-end", "allow-discrete", "normal"]);
const tierEase = { "--dur-instant": "--ease-out", "--dur-responsive": "--ease-responsive", "--dur-expressive": "--ease-expressive",
  "--dur-exit-responsive": "--ease-out", "--dur-exit-expressive": "--ease-out", "--dur-down": "--ease-down", "--dur-back": "--ease-back" };
const knownEase = new Set(["--ease-out", "--ease-responsive", "--ease-expressive", "--ease-down", "--ease-back"]);
// The property names in one transition layer (or a transition-property list).
const propsIn = (layer) => layer.replace(/var\([^)]*\)|(?:cubic-bezier|steps|linear)\([^)]*\)/g, " ").split(/\s+/)
  .filter((t) => /^[a-z][a-z-]*$/.test(t) && !easeWords.has(t));
for (const f of assetFiles) {
  const text = strip(read(f));
  for (const m of text.matchAll(/(?<![\w-])(transition|transition-property|transition-duration|transition-timing-function|transition-delay|animation|animation-duration|animation-timing-function|animation-delay)\s*:\s*([^;}"]+)/g)) {
    const [, prop, value] = m;
    const layers = splitLayers(value);
    if (/^transition(-property)?$/.test(prop)) for (const layer of layers) for (const p of propsIn(layer)) {
      if (passthru.has(p)) continue;
      if (p === "all" || layoutProps.test(p)) motionFails.push(`${f}: ${prop} animates "${p}" (layout property or all)`);
      // Heat's figure is as wide as its value; its widest width is laid out unseen beside it, so easing it moves nothing else.
      else if (p === "font-stretch" && text.slice(0, m.index).split("}").pop().includes(".matter-climb")) continue;
      else if (!movement.has(p) && !fades.has(p)) motionFails.push(`${f}: ${prop} animates "${p}" (only transform, opacity and color fades)`);
      else if (fades.has(p) && prop === "transition" && !/var\(--dur-instant\)/.test(layer) && !(p === "box-shadow" && /var\(--dur-back\)/.test(layer))) motionFails.push(`${f}: "${p}" fades only at var(--dur-instant)${p === "box-shadow" ? " or, under a press, var(--dur-back)" : ""}`);
    }
    for (const v of value.matchAll(/var\((--(?:dur|ease)-[\w-]+)\)/g))
      if (!(v[1] in tierEase) && !knownEase.has(v[1])) motionFails.push(`${f}: ${prop} uses unknown motion token ${v[1]}`);
    if (prop === "transition" || prop === "animation") for (const layer of layers) {
      const durs = [...layer.matchAll(/var\((--dur-[\w-]+)\)/g)].map((x) => x[1]);
      const eases = [...layer.matchAll(/var\((--ease-[\w-]+)\)/g)].map((x) => x[1]);
      if (durs.length && tierEase[durs[0]] && (!eases.length || eases.some((e) => e !== tierEase[durs[0]] && !(durs[0] === "--dur-back" && e === "--ease-out"))))
        motionFails.push(`${f}: ${durs[0]} pairs with ${tierEase[durs[0]]}: ${prop}: ${layer}`);
    }
    const bare = value.replace(/var\([^)]*\)/g, " ");
    for (const t of bare.match(/\b\d*\.?\d+m?s\b/g) || []) if (ms(t) !== 0) motionFails.push(`${f}: ${prop} uses a literal ${t}; use a tier token`);
    if (/cubic-bezier|steps\(|linear\(|\b(ease|ease-in|ease-in-out|linear)\b/.test(bare)) motionFails.push(`${f}: ${prop} uses a literal easing; use --ease-out, --ease-responsive or --ease-expressive`);
  }
  // 9d. @keyframes bodies animate the same properties
  for (const k of text.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let i = k.index + k[0].length, depth = 1; const start = i;
    while (depth && i < text.length) { if (text[i] === "{") depth++; if (text[i] === "}") depth--; i++; }
    for (const d of text.slice(start, i - 1).matchAll(/(?<![\w-])([a-z-]+)\s*:/g))
      if (!movement.has(d[1]) && !fades.has(d[1])) motionFails.push(`${f}: @keyframes ${k[1]} animates "${d[1]}"`);
  }
}
motionFails.length ? motionFails.forEach(fail) : ok(`instant ${durTokens.get("--dur-instant")}ms, springs ${tok("--spring-responsive")} and ${tok("--spring-expressive")}${worldSprings.length ? ` (expressive ${worldSprings.join(", ")})` : ""}, exits ${durTokens.get("--dur-exit-responsive")}/${durTokens.get("--dur-exit-expressive")}ms; reduced motion zeroes durations, stagger and travel; transitions use tier tokens and only transform, opacity and color fades`);

// 10. Frontmatter ---------------------------------------------------------
console.log("SKILL.md frontmatter");
const skillsRoot = path.resolve(skillDir, "..");
const skillFiles = fs.existsSync(skillsRoot)
  ? fs.readdirSync(skillsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && fs.existsSync(path.join(skillsRoot, d.name, "SKILL.md")))
      .map((d) => ({ rel: `${d.name}/SKILL.md`, abs: path.join(skillsRoot, d.name, "SKILL.md") }))
  : [];
if (!skillFiles.length) {
  ok("skipped (no SKILL.md present)");
} else {
  const allowed = ["name", "description", "license", "allowed-tools", "metadata", "compatibility"];
  const fmOk = [];
  for (const s of skillFiles) {
    const raw = fs.readFileSync(s.abs, "utf8");
    const fm = raw.match(/^---\n([\s\S]*?)\n---/);
    if (!fm) { fail(`${s.rel} has no frontmatter`); continue; }
    const name = (fm[1].match(/^name:\s*(.+)$/m) || [])[1]?.trim();
    const desc = (fm[1].match(/^description:\s*(.+)$/m) || [])[1]?.trim() || "";
    const keys = [...fm[1].matchAll(/^([\w-]+):/gm)].map((m) => m[1]);
    let bad = false;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name || "") || name.length > 64) { fail(`${s.rel} name "${name}" must be kebab-case, at most 64 characters`); bad = true; }
    if (desc.length > 1024) { fail(`${s.rel} description is ${desc.length} characters (max 1024)`); bad = true; }
    if (/[<>]/.test(desc)) { fail(`${s.rel} description contains angle brackets`); bad = true; }
    const extra = keys.filter((k) => !allowed.includes(k));
    if (extra.length) { fail(`${s.rel} frontmatter keys not allowed on claude.ai: ${extra.join(", ")}`); bad = true; }
    if (!bad) fmOk.push(`name "${name}" (${desc.length}/1024)`);
  }
  if (fmOk.length === skillFiles.length) ok(fmOk.join("; "));
}

// 11. Flat ----------------------------------------------------------------
console.log('Flat (data-material="flat")');
const flatFails = [];
for (const [theme, map] of [["light", light], ["dark", dark]]) {
  for (const n of FLAT_NEUTRALS) {
    const f = map.get(flatName(n)), s = map.get(n);
    if (![f, s].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { flatFails.push(`${theme}: ${flatName(n)} or ${n} is not a six-digit hex`); continue; }
    const [, af, bf] = toLab(f);
    if (Math.hypot(af, bf) > 0.004) flatFails.push(`${theme}: ${flatName(n)} has chroma ${Math.hypot(af, bf).toFixed(4)}; Flat's greys are chroma 0`);
    if (f.toLowerCase() !== FLAT_GREYS[theme][n]) flatFails.push(`${theme}: ${flatName(n)} is ${f}, locked to ${FLAT_GREYS[theme][n]}`);
  }
}
const flatRe = /:root\[data-material="flat"\],\s*\[data-material="flat"\]\s*\{/;
const flatAt = css.search(flatRe);
if (flatAt < 0) flatFails.push('tokens.css has no :root[data-material="flat"], [data-material="flat"] block');
else {
  const flat = decls(block(flatRe));
  if (flatAt < css.search(/:root\[data-accent="mono"\],\s*\[data-accent="mono"\]\s*\{/)) flatFails.push("the flat block comes before monochrome; it goes last, so it wins on order");
  for (const n of FLAT_NEUTRALS) {
    const name = FLAT_ROLES[n] ?? flatName(n);
    if (flat.get(n) !== `var(${name})`) flatFails.push(`the flat block maps ${n} to ${flat.get(n) ?? "nothing"}, not var(${name})`);
  }
  // Keep the white page independent of grey wells. The media block must match rawDark (check 1).
  for (const [theme, raw, ground] of [["light", rawLight, "var(--flat-surface-1)"], ["dark", rawDark, "var(--flat-surface-2)"]]) {
    if (raw.get("--flat-ground") !== ground) flatFails.push(`${theme}: Depth canvas must use ${ground}`);
    if (raw.get("--flat-well-ground") !== "var(--flat-surface-2)") flatFails.push(`${theme}: Depth wells must use surface-2`);
  }
  // All three roles must reference neutral mirrors.
  const mirrors = new Set(FLAT_NEUTRALS.map(flatName));
  for (const [theme, raw] of [["light", rawLight], ["dark", rawDark]])
    for (const role of new Set(Object.values(FLAT_ROLES))) {
      const m = /^var\((--[\w-]+)\)$/.exec(raw.get(role) || "");
      if (!m || !mirrors.has(m[1])) flatFails.push(`${theme}: ${role} is ${raw.get(role) ?? "unset"}, not one of Flat's neutrals (var(--flat-…))`);
    }
  /* Paper has no edge (v1.17): the raised surface's ring is transparent under Flat. */
  if (flat.get("--raised-line") !== "transparent") flatFails.push(`flat: --raised-line is ${flat.get("--raised-line") ?? "unset"}, must be transparent (paper has no ring)`);
  // Only these roles can cast. Pin the geometry so a third elevation or a glow fails.
  const allowedDepth = new Map([
    ["--flat-panel-lift", ["0 0 0 1px", "0 2px 4px -2px", "0 12px 24px -14px", "inset 0 1px"]],
  ]);
  for (const [role, geometry] of allowedDepth) {
    const layers = splitLayers(flat.get(role) || "");
    if (layers.length !== geometry.length || layers.some((layer, i) =>
      !layer.trim().startsWith(geometry[i] + " ") || !/^(?:rgb|var)\(/.test(layer.trim().slice(geometry[i].length + 1))))
      flatFails.push(`flat: ${role} must keep the approved shadow layers`);
  }
  for (const [k, v] of flat) {
    if (k !== "--light" && /(^|[\s,(])none($|[\s,)])/.test(v)) flatFails.push(`flat: ${k} is "${v}" (an empty shadow is 0 0 0 0 transparent; none voids a comma list)`);
    if (!/^--(?:highlight|[\w-]+-(?:shade|lift|press))$/.test(k)) continue;
    if (allowedDepth.has(k)) continue;
    for (const layer of splitLayers(v)) {
      const nums = layer.replace(/var\([^)]*\)|(?:rgba?|color-mix)\([^()]*(\([^()]*\)[^()]*)*\)|\b(?:inset|transparent)\b/g, "").trim().split(/\s+/).filter(Boolean).map(parseFloat);
      const [x = 0, y = 0, blur = 0] = nums;
      if (x || y || blur) flatFails.push(`flat: ${k} layer "${layer}" casts or blurs (only an empty shadow or a ring)`);
    }
  }
  if (flat.get("--press-depth") !== "0px") flatFails.push(`flat: --press-depth is ${flat.get("--press-depth") ?? "unset"}, must be 0px (nothing sinks)`);
  const ring = flat.get("--focus-ring") || "";
  if (!/var\(--focus\)/.test(ring) || /#|rgb/.test(ring)) flatFails.push(`flat: --focus-ring must restate the ring with var(--focus), never a literal (is "${ring}")`);
  for (const h of ["blue", "amber", "teal", "violet", "rose"])
    if (!/var\(--surface-1\)/.test(flat.get(`--data-${h}-tint`) || "")) flatFails.push(`flat: --data-${h}-tint is not restated over var(--surface-1)`);
  /* Flat's ramp (v1.18; four steps of the ink since v1.22, the sunset kept for a theme): four steps, light to deep in light
     and dim to bright in dark, so each step stands further from the ground than the last; steps two to four hold most
     of a gauge's arc, so they reach 3:1 on the ground and on paper. The first is a heatmap's faintest step, beside its
     legend, as the 30% mix it replaces, and the start of a gauge's arc, which blends up out of it. */
  for (const [theme, base] of [["flat light", flatOf("light", light)], ["flat dark", flatOf("dark", dark)]]) {
    const steps = [1, 2, 3, 4].map((i) => base.get(`--data-seq-${i}`));
    if (!steps.every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { flatFails.push(`${theme}: --flat-data-seq-1 to 4 are not all six-digit hexes`); continue; }
    const ground = base.get("--canvas");
    for (let i = 1; i < 4; i++)
      if (ratio(steps[i], ground) <= ratio(steps[i - 1], ground)) flatFails.push(`${theme}: --flat-data-seq-${i + 1} does not stand further from the ground than step ${i}`);
    for (const i of [2, 3, 4])
      for (const bg of ["--canvas", "--surface-1", "--surface-2"]) {
        contrastChecks++;
        const r = ratio(steps[i - 1], base.get(bg));
        if (r < 3) flatFails.push(`${theme}: --flat-data-seq-${i} on ${bg} is ${r.toFixed(2)}:1, needs 3:1 (a gauge's lit tick)`);
      }
  }
  /* The ink card (v1.17, call 4): .matter-ink under Flat maps its face, words and data onto Flat's own tokens, casts
     nothing, and in each theme its words reach 4.5:1 and its data hue's mark and dot 3:1 on its face. */
  const inkRule = /\[data-material="flat"\] \.matter-ink,\s*\.matter-ink\[data-material="flat"\]\s*\{([^}]*)\}/.exec(css);
  if (!inkRule) flatFails.push('tokens.css has no [data-material="flat"] .matter-ink rule (the ink card)');
  else {
    const ink = decls(inkRule[1]);
    const inkShadow = (/(?<![\w-])box-shadow\s*:\s*([^;]+);/.exec(inkRule[1]) || [])[1]?.trim();
    if (inkShadow !== "inset 0 0 0 0 transparent") flatFails.push(`the ink card's box-shadow is ${inkShadow ?? "unset"}, not empty (no ring, no shadow)`);
    for (const [theme, base] of [["flat light", flatOf("light", light)], ["flat dark", flatOf("dark", dark)]]) {
      const at = (n) => { const v = ink.get(n); const m = /^var\((--[\w-]+)\)$/.exec(v || ""); return m ? base.get(m[1]) : base.get(n); };
      const face = at("--surface-1");
      for (const [fg, min, note] of [["--fg", 4.5, "words"], ["--fg-muted", 4.5, "words"], ["--fg-subtle", 4.5, "quiet words"], ["--data-blue", 3, "its data's mark"], ["--data-blue-text", 3, "its line's dot"]]) {
        const f = at(fg);
        if (!/^#[0-9a-f]{6}$/i.test(f || "") || !/^#[0-9a-f]{6}$/i.test(face || "")) { flatFails.push(`${theme}: the ink card's ${fg} or face is not a six-digit hex`); continue; }
        contrastChecks++;
        const r = ratio(f, face);
        if (r < min) flatFails.push(`${theme}: the ink card's ${fg} on its face is ${r.toFixed(2)}:1, needs ${min}:1 (${note})`);
      }
    }
  }
}
flatFails.length ? flatFails.forEach(fail) : ok(`flat: ${FLAT_NEUTRALS.length} neutrals locked at chroma 0 in both themes, mapped last, only panels and buttons have depth; the ink card's words and data hue pass on its face`);

// 12. Device --------------------------------------------------------------
console.log('Device (data-material="device")');
const devFails = [];
const DEVICE_MAPPED = [...FLAT_NEUTRALS, "--highlight", "--tray", "--tray-shade", "--cut", "--cut-shade", "--block", "--block-lift", "--block-press",
  "--key-lift", "--slot", "--slot-shade", "--slot-fill", "--slot-fill-shade", "--plate-lift", "--cap", "--cap-held", "--cap-lift", "--cap-press",
  "--cap-grip", "--field", "--field-ink", "--field-ink-subtle", "--field-line", "--field-shade"];
const DEVICE_HUES = ["--accent", "--accent-hover", "--accent-text", "--accent-pink", "--accent-pink-text", "--accent-blue", "--accent-blue-hover", "--accent-blue-text", "--focus", "--focus-pink", "--focus-blue", "--success", "--warning", "--danger",
  ...["blue", "amber", "teal", "violet", "rose"].flatMap((h) => [`--data-${h}`, `--data-${h}-text`])];
const devName = (n) => `--device-${n.slice(2)}`;
for (const n of DEVICE_MAPPED) for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(devName(n))) devFails.push(`${theme}: ${devName(n)} is missing`);
const devRe = /:root\[data-material="device"\],\s*\[data-material="device"\]\s*\{(?=\s*--canvas)/;
const devAt = css.search(devRe);
if (devAt < 0) devFails.push('tokens.css has no device block (:root[data-material="device"], [data-material="device"] { --canvas: ... })');
else {
  const dev = decls(block(devRe));
  if (devAt < flatAt) devFails.push("the device block comes before Flat; it goes last");
  for (const n of DEVICE_MAPPED) if (dev.get(n) !== `var(${devName(n)})`) devFails.push(`the device block maps ${n} to ${dev.get(n) ?? "nothing"}, not var(${devName(n)})`);
  for (const n of DEVICE_HUES) if (dev.get(n) !== `var(${devName(n)})` && !(n === "--focus-pink" && dev.get(n) === "var(--device-accent-pink)")) devFails.push(`the device block maps ${n} to ${dev.get(n) ?? "nothing"}`);
  for (const [k, v] of dev) if (/(^|[\s,(])none($|[\s,)])/.test(v)) devFails.push(`device: ${k} is "${v}" (an empty shadow is 0 0 0 0 transparent)`);
  if (dev.get("--press-depth") !== "2px") devFails.push(`device: --press-depth is ${dev.get("--press-depth") ?? "unset"}, must be 2px (a key's travel)`);
  if (dev.get("--field-font") !== "var(--font-sans)") devFails.push("device: --field-font must be var(--font-sans), all Geist across UI and readouts");
  const ring = dev.get("--focus-ring") || "";
  if (!/var\(--focus\)/.test(ring) || /#|rgb/.test(ring)) devFails.push(`device: --focus-ring must restate the ring with var(--focus) (is "${ring}")`);
  for (const h of ["blue", "amber", "teal", "violet", "rose"])
    if (!/var\(--surface-1\)/.test(dev.get(`--data-${h}-tint`) || "")) devFails.push(`device: --data-${h}-tint is not restated over var(--surface-1)`);
}
for (const accent of ["blue", "pink", "mono"]) {
  const re = new RegExp(`:root\\[data-material="device"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="device"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
  const at = css.search(re);
  if (at < 0 || at < devAt) devFails.push(`${accent} is not restated on Device after the device block, so Device's hues would beat it on <html>`);
  else {
    const restated = decls(block(re)), own = decls(block(new RegExp(`:root\\[data-accent="${accent}"\\],\\s*\\[data-accent="${accent}"\\]\\s*\\{`)));
    for (const [k, v] of own) if (restated.get(k) !== v) devFails.push(`device ${accent}: ${k} is ${restated.get(k) ?? "missing"}, not ${v} as ${accent}'s own block`);
  }
}
if (!/@media \(prefers-reduced-motion: reduce\)\s*\{[^{]*:root\[data-material="device"\],\s*\[data-material="device"\]\s*[,{]/.test(css))
  devFails.push('reduced motion must restate --press-depth on :root[data-material="device"], [data-material="device"], or a key still sinks');
for (const [theme, map] of [["light", light], ["dark", dark]]) {
  const g = (n) => map.get(devName(n));
  for (const [f, b, min, note] of [["--field-ink", "--field", 7, "the glass's ink"], ["--field-ink-subtle", "--field", 4.5, "a placeholder on the glass"],
    ["--field-line", "--canvas", 3, "a field's edge on the page"], ["--field-line", "--surface-1", 3, "a field's edge on a plate"], ["--field-line", "--field", 3, "a field's edge against its well"], ["--slot-fill", "--slot", 3, "a filled track against its well"], ["--select-ink", "--select", 4.5, "words on a lit row"]]) {
    if (![g(f), g(b)].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { devFails.push(`${theme}: ${devName(f)} or ${devName(b)} is not a six-digit hex`); continue; }
    const r = ratio(g(f), g(b));
    if (r < min) devFails.push(`${theme}: ${devName(f)} on ${devName(b)} is ${r.toFixed(2)}:1, needs ${min}:1 (${note})`);
  }
}
/* Only the body is metal (Nick, 2026-12): the page stays near white or near black, and what stands on a plate or on the
   page reads on both, to the darkest and lightest tone of the body's gradient. */
const silver = new Map([...light, ...decls(block(/:root:where\(\[data-finish="silver"\]\):not\(\[data-theme="dark"\]\)\s*\{/))]);
for (const [theme, map] of [["light", light], ["dark", dark], ["silver", silver]]) {
  const g = (n) => map.get(`--device-${n}`) || "";
  if (g("canvas") !== (theme === "dark" ? "#0a0a0a" : "#fafafa")) devFails.push(`${theme}: --device-canvas is ${g("canvas")}; the page is never metal`);
  const body = [...(g("plate-face").match(/#[0-9a-f]{6}/gi) ?? [])];
  if (/^[1-9]/.test(g("plate-grain")) && !g("plate-painted")) devFails.push(`${theme}: a grained body needs --device-plate-painted, the darkest tone it paints`);
  if (body.length < 2) devFails.push(`${theme}: --device-plate-face has no gradient stops to measure`);
  const grounds = [...body.map((v) => [v, "the body's gradient"]),
    ...(g("plate-painted") ? [[g("plate-painted"), "the darkest the grain paints"]] : []), ...["body-canvas", "body-surface-1", "body-surface-2", "body-surface-3"].map((n) => [g(n), `--device-${n}`])];
  for (const [names, min] of [[["fg", "fg-muted", "fg-subtle", "accent-text", "accent-pink-text", "accent-blue-text", "danger", "success", "warning"], 4.5], [["line-control", "field-line", "focus", "focus-blue", "focus-pink"], 3]])
    for (const n of names) for (const [ground, where] of grounds) {
      if (!/^#[0-9a-f]{6}$/i.test(g(n)) || !/^#[0-9a-f]{6}$/i.test(ground)) continue;
      const r = ratio(g(n), ground);
      if (r < min) devFails.push(`${theme}: --device-${n} on ${ground} (${where}) is ${r.toFixed(2)}:1, needs ${min}:1`);
    }
}
/* One body (Nick, 2026-12): a panel or an overlay on a Device draws the body, never a second set of inks. */
{
  if (/--device-screen-|\[data-material="device"\] :is\(\.matter-raised, \.matter-glass\)/.test(css)) devFails.push("tokens.css draws a Device screen again: panels and overlays are the body, with one set of inks");
  for (const part of ["\\.matter-raised", "\\.matter-glass::before"])
    if (!new RegExp(`\\[data-material="device"\\] ${part} \\{[^}]*background: var\\(--plate-face\\)`).test(css)) devFails.push(`a Device ${part.replace(/\\/g, "")} does not paint the body (--plate-face)`);
  if ((decls(block(devRe)).get("--font-sans") || "") !== 'var(--font-choice, "Geist", "Geist Sans", "Helvetica Neue", Helvetica, Arial, sans-serif)') devFails.push('device: --font-sans must be var(--font-choice, "Geist", "Geist Sans", "Helvetica Neue", Helvetica, Arial, sans-serif), all Geist across UI');
}
/* The recorder (plans/018; Nick, 2026-11-16): its dial in the opposite finish reads, its signal red is seen on the body
   and on a plate, the device block maps every one, and the object's corners stay soft, not round: at most 32px. */
{
  const RECORDER = ["--dial", "--dial-ink", "--dial-lift", "--dial-press", "--dial-recess", "--signal", "--object-cast", "--object-radius", "--object-grain"];
  const dev = devAt < 0 ? new Map() : decls(block(devRe));
  for (const n of RECORDER) {
    for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(devName(n))) devFails.push(`${theme}: ${devName(n)} is missing`);
    if (dev.get(n) !== `var(${devName(n)})`) devFails.push(`the device block maps ${n} to ${dev.get(n) ?? "nothing"}, not var(${devName(n)})`);
  }
  for (const [theme, map] of [["light", light], ["dark", dark]]) {
    const g = (n) => map.get(devName(n));
    for (const [f, b, min, note] of [["--dial-ink", "--dial", 4.5, "a legend on the dial"], ["--signal", "--canvas", 3, "the signal light on the body"], ["--signal", "--surface-1", 3, "the signal light on a plate"]]) {
      if (![g(f), g(b)].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { devFails.push(`${theme}: ${devName(f)} or ${devName(b)} is not a six-digit hex`); continue; }
      const r = ratio(g(f), g(b));
      if (r < min) devFails.push(`${theme}: ${devName(f)} on ${devName(b)} is ${r.toFixed(2)}:1, needs ${min}:1 (${note})`);
    }
    const radius = parseFloat(g("--object-radius") || "");
    if (!(radius > 0 && radius <= 32)) devFails.push(`${theme}: --device-object-radius is ${g("--object-radius")}, must be a px length up to 32`);
  }
}
/* Device's color rule (plans/024, phase 2; Nick, 2026-11-17: "all yes"): a link is the ink, and a chart's hues and the
   statuses are greys (the ink at its levels) on the body; orange and red keep their own tokens. */
for (const [theme, map] of [["light", light], ["dark", dark]]) {
  if (map.get("--device-accent-text") !== map.get("--device-fg")) devFails.push(`${theme}: --device-accent-text must be the ink (--device-fg); a link under Device is the ink, underlined`);
  for (const pre of ["--device-"])
    for (const n of ["success", "warning", ...["blue", "amber", "teal", "violet", "rose"].flatMap((h) => [`data-${h}`, `data-${h}-text`])]) {
      const v = map.get(pre + n);
      if (!/^#[0-9a-f]{6}$/i.test(v || "")) { devFails.push(`${theme}: ${pre}${n} is not a six-digit hex`); continue; }
      const [, a, b] = toLab(v);
      if (Math.hypot(a, b) > 0.02) devFails.push(`${theme}: ${pre}${n} is ${v}, a color; under Device a chart and a status are the ink's greys`);
    }
}
for (const n of ["--plate-face", "--plate-edge", "--plate-grain", "--chip", "--chip-ink", "--lamp-on", "--lamp-off", "--lamp-recess", "--legend-quiet", "--select", "--select-ink"]) {
  for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(devName(n))) devFails.push(`${theme}: ${devName(n)} is missing (Device's materials)`);
  if (devAt >= 0 && decls(block(devRe)).get(n) !== `var(${devName(n)})`) devFails.push(`the device block maps ${n} to ${decls(block(devRe)).get(n) ?? "nothing"}, not var(${devName(n)})`);
}
for (const [theme, map] of [["light", light], ["dark", dark]]) {
  const sel = map.get("--device-select"), ink = map.get("--device-select-ink");
  if (/^#[0-9a-f]{6}$/i.test(sel || "") && /^#[0-9a-f]{6}$/i.test(ink || "") && ratio(ink, sel) < 4.5) devFails.push(`${theme}: --device-select-ink on --device-select is ${ratio(ink, sel).toFixed(2)}:1, needs 4.5:1 (a chosen row's words)`);
  const quiet = map.get("--device-legend-quiet");
  for (const bg of ["--device-canvas", "--device-surface-1", "--device-surface-2"])
    if (/^#[0-9a-f]{6}$/i.test(quiet || "") && ratio(quiet, map.get(bg)) < 4.5) devFails.push(`${theme}: --device-legend-quiet on ${bg} is ${ratio(quiet, map.get(bg)).toFixed(2)}:1, needs 4.5:1`);
  const on = map.get("--device-lamp-on");
  for (const bg of ["--device-canvas", "--device-surface-1"])
    if (/^#[0-9a-f]{6}$/i.test(on || "") && ratio(on, map.get(bg)) < 3) devFails.push(`${theme}: --device-lamp-on on ${bg} is ${ratio(on, map.get(bg)).toFixed(2)}:1, needs 3:1 (a lamp)`);
}
devFails.length ? devFails.forEach(fail) : ok(`device: ${DEVICE_MAPPED.length} tokens mapped in both themes, after Flat, Blue 4, pink and mono restated, a 2px key, glass at 7:1 in the mono`);

// 14. Plain ---------------------------------------------------------------
console.log('Plain (data-material="plain")');
{
  const plainFails = [];
  const PLAIN_MAPPED = [...FLAT_NEUTRALS, "--accent", "--accent-hover", "--accent-fg", "--accent-tint", "--accent-text", "--focus"];
  const plainName = (n) => `--plain-${n.slice(2)}`;
  for (const n of PLAIN_MAPPED) for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(plainName(n))) plainFails.push(`${theme}: ${plainName(n)} is missing`);
  const plainRe = /:root\[data-material="plain"\],\s*\[data-material="plain"\]\s*\{(?=\s*--canvas)/;
  const plainAt = css.search(plainRe);
  if (plainAt < 0) plainFails.push('tokens.css has no plain block (:root[data-material="plain"], [data-material="plain"] { --canvas: ... })');
  else {
    const pl = decls(block(plainRe));
    if (plainAt < css.search(devRe)) plainFails.push("the plain block comes before Device; it goes last");
    for (const n of PLAIN_MAPPED) if (pl.get(n) !== `var(${plainName(n)})`) plainFails.push(`the plain block maps ${n} to ${pl.get(n) ?? "nothing"}, not var(${plainName(n)})`);
    for (const [k, v] of pl) {
      if (k !== "--light" && /(^|[\s,(])none($|[\s,)])/.test(v)) plainFails.push(`plain: ${k} is "${v}" (an empty shadow is 0 0 0 0 transparent)`);
      if (!/shade|lift|-press$|highlight|shadow|glow/.test(k)) continue;
      for (const layer of splitLayers(v)) {
        const nums = layer.replace(/var\([^)]*\)|(?:rgba?|color-mix)\([^()]*(\([^()]*\)[^()]*)*\)|\b(?:inset|transparent)\b/g, "").trim().split(/\s+/).filter(Boolean).map(parseFloat);
        const [x = 0, y = 0, blur = 0, spread = 0] = nums;
        if (x || y || blur || spread > 1) plainFails.push(`plain: ${k} layer "${layer}" casts, blurs or is more than a 1px line`);
      }
    }
    for (const [k, want] of [["--light", "none"], ["--press-depth", "0px"], ["--press-scale", "1"], ["--radius-control", "0px"], ["--radius-surface", "0px"], ["--glass-blur", "0px"], ["--grain-opacity", "0"], ["--block-wall", "0px"], ["--block", "var(--canvas)"]])
      if (pl.get(k) !== want) plainFails.push(`plain: ${k} is ${pl.get(k) ?? "unset"}, must be ${want}`);
    const ring = pl.get("--focus-ring") || "";
    if (!/var\(--focus\)/.test(ring) || /#|rgb/.test(ring)) plainFails.push(`plain: --focus-ring must restate the ring with var(--focus) (is "${ring}")`);
    for (const h of ["blue", "amber", "teal", "violet", "rose"])
      if (!/var\(--surface-1\)/.test(pl.get(`--data-${h}-tint`) || "")) plainFails.push(`plain: --data-${h}-tint is not restated over var(--surface-1)`);
  }
  const still = decls(stillBlock.replace(/^[^{]*\{/, "{"));
  for (const n of ["--dur-instant", "--dur-responsive", "--dur-expressive", "--dur-exit-responsive", "--dur-exit-expressive", "--stagger", "--travel"])
    if (!/^0(ms|px)$/.test(still.get(n) || "")) plainFails.push(`the plain block sets ${n} to ${still.get(n) ?? "nothing"}, not 0`);
  for (const accent of ["blue", "pink", "mono"]) {
    const re = new RegExp(`:root\\[data-material="plain"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="plain"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
    const at = css.search(re);
    if (at < 0 || at < plainAt) { plainFails.push(`${accent} is not restated on Plain after the plain block, so link blue would beat it on <html>`); continue; }
    const restated = decls(block(re)), own = decls(block(new RegExp(`:root\\[data-accent="${accent}"\\],\\s*\\[data-accent="${accent}"\\]\\s*\\{`)));
    for (const [k, v] of own) if (!["--light", "--glow"].includes(k) && restated.get(k) !== v) plainFails.push(`plain ${accent}: ${k} is ${restated.get(k) ?? "missing"}, not ${v} as ${accent}'s own block`);
  }
  plainFails.length ? plainFails.forEach(fail) : ok(`plain: ${PLAIN_MAPPED.length} tokens mapped in both themes, after Device, square, lines only, still, Blue 4, pink and mono restated`);
}

// 13. Worlds ----------------------------------------------------------------
console.log("Worlds (each world's own accent and face)");
{
  const worldFails = [];
  const blockOf = (sel) => decls(block(new RegExp(sel.replace(/[[\]()".]/g, (c) => "\\" + c).replace(/, /g, ",\\s*") + "\\s*\\{")));
  const FACES = [
    ["Press", ":root, [data-theme]", 'var(--font-choice, "Helvetica Neue", Helvetica, Arial, sans-serif)'],
    ["Flat", ':root[data-material="flat"], [data-material="flat"]', 'var(--font-choice, "Geist", "Geist Sans", "Helvetica Neue", Helvetica, Arial, sans-serif)'],
    ["Plain", ':root[data-material="plain"], [data-material="plain"]', 'var(--font-choice, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif)'],
    ["Rack", ':root[data-material="rack"], [data-material="rack"]', 'var(--font-choice, "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif)'],
    ["Heat", ':root[data-material="heat"], [data-material="heat"]', 'var(--font-choice, "Saira", "Helvetica Neue", Helvetica, Arial, sans-serif)'],
  ];
  for (const [world, sel, want] of FACES) {
    const got = blockOf(sel).get("--font-sans");
    if (got !== want) worldFails.push(`${world}: --font-sans is ${got ?? "unset"}, must be ${want}`);
  }
  const fontSans = [...strip(css).matchAll(/--font-sans\s*:/g)].length;
  if (fontSans !== 7) worldFails.push(`tokens.css declares --font-sans ${fontSans} times; only Press's theme roots, Flat, Quiet's base, Device, Plain, Rack and Heat set a face`);
  if (/--font-choice\s*:/.test(strip(css))) worldFails.push("tokens.css declares --font-choice; it is the project's or the reader's, so matter never sets it");
  const mono = blockOf(':root[data-accent="mono"], [data-accent="mono"]'), flat = blockOf(':root[data-material="flat"], [data-material="flat"]');
  for (const [k, v] of mono) if (!k.startsWith("--focus") && flat.get(k) !== v) worldFails.push(`flat: ${k} is ${flat.get(k) ?? "unset"}, not ${v} as monochrome's block (Flat's own accent is the ink)`);
  const flatAt = css.search(/:root\[data-material="flat"\],\s*\[data-material="flat"\]\s*\{/);
  for (const accent of ["blue", "pink"]) {
    const own = blockOf(`:root[data-accent="${accent}"], [data-accent="${accent}"]`);
    if (!own.size) { worldFails.push(`tokens.css has no :root[data-accent="${accent}"], [data-accent="${accent}"] block`); continue; }
    const re = new RegExp(`:root\\[data-material="flat"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="flat"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
    const at = css.search(re);
    if (at < 0 || at < flatAt) { worldFails.push(`${accent} is not restated on Flat after the flat block, so Flat's ink would beat it on <html>`); continue; }
    const restated = decls(block(re));
    for (const [k, v] of own) if (restated.get(k) !== v) worldFails.push(`flat ${accent}: ${k} is ${restated.get(k) ?? "missing"}, not ${v} as ${accent}'s own block`);
  }
  for (const [theme, map] of [["light", rawLight], ["dark", rawDark]])
    for (const n of ["--accent", "--accent-hover", "--accent-fg", "--accent-text", "--accent-tint"]) {
      const want = `var(${n.replace("--accent", "--accent-blue")})`;
      if (map.get(n) !== want) worldFails.push(`${theme}: ${n} is ${map.get(n)}, must be ${want} (Press's own accent is Blue 4)`);
    }
  for (const [theme, map] of [["light", rawLight], ["dark", rawDark]]) if (map.get("--focus") !== "var(--focus-blue)") worldFails.push(`${theme}: --focus must be var(--focus-blue)`);
  if (!/\[data-theme\],\s*\[data-material\]\s*\{\s*font-family:\s*var\(--font-sans\);/.test(strip(read("assets/tailwind.css"))))
    worldFails.push("tailwind.css: [data-theme], [data-material] must set font-family: var(--font-sans), so a nested world takes its face");
  worldFails.length ? worldFails.forEach(fail) : ok("Press is Blue 4 in Helvetica Neue, Flat the ink in Geist, Device orange in Geist + Geist Mono glass, Rack yellow in Inter, Heat amber in Saira; Blue 4 and pink restated after Flat, a chosen face wins");
}

// 15. Rack ----------------------------------------------------------------
console.log('Rack (data-material="rack")');
{
  const rackFails = [];
  const RACK_MAPPED = [...FLAT_NEUTRALS, "--highlight", "--tray", "--tray-shade", "--cut", "--cut-shade", "--block", "--block-lift", "--block-press",
    "--key-lift", "--slot", "--slot-shade", "--slot-fill", "--slot-fill-shade", "--plate-lift", "--cap", "--cap-held", "--cap-lift", "--cap-press",
    "--cap-grip", "--glass-bg", "--glass-bg-solid", "--glass-border", ...DEVICE_HUES.filter((n) => n !== "--focus-pink"), "--accent-fg", "--accent-tint"];
  const rackName = (n) => `--rack-${n.slice(2)}`;
  for (const n of RACK_MAPPED) for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(rackName(n))) rackFails.push(`${theme}: ${rackName(n)} is missing`);
  const rackRe = /:root\[data-material="rack"\],\s*\[data-material="rack"\]\s*\{(?=\s*--canvas)/;
  const rackAt = css.search(rackRe);
  if (rackAt < 0) rackFails.push('tokens.css has no rack block (:root[data-material="rack"], [data-material="rack"] { --canvas: ... })');
  else {
    const rack = decls(block(rackRe));
    if (rackAt < devAt) rackFails.push("the rack block comes before Device; it goes last");
    for (const n of RACK_MAPPED) if (rack.get(n) !== `var(${rackName(n)})`) rackFails.push(`the rack block maps ${n} to ${rack.get(n) ?? "nothing"}, not var(${rackName(n)})`);
    if (rack.get("--focus-pink") !== "var(--rack-accent-pink)") rackFails.push("the rack block must map --focus-pink to var(--rack-accent-pink)");
    for (const [k, v] of rack) if (/(^|[\s,(])none($|[\s,)])/.test(v) && k !== "--light") rackFails.push(`rack: ${k} is "${v}" (an empty shadow is 0 0 0 0 transparent)`);
    if (rack.get("--press-depth") !== "0px") rackFails.push(`rack: --press-depth is ${rack.get("--press-depth") ?? "unset"}, must be 0px (nothing moves; a pressed key turns to ink)`);
    if (rack.get("--light") !== "none") rackFails.push("rack: --light must be none (no light falls on a rack)");
    const ring = rack.get("--focus-ring") || "";
    if (!/var\(--focus\)/.test(ring) || /#|rgb/.test(ring)) rackFails.push(`rack: --focus-ring must restate the ring with var(--focus) (is "${ring}")`);
    for (const h of ["blue", "amber", "teal", "violet", "rose"])
      if (rack.get(`--data-${h}-tint`) !== `var(--rack-data-${h}-tint)`) rackFails.push(`rack: --data-${h}-tint must be var(--rack-data-${h}-tint), the clip's own fill`);
    if (rack.get("--radius-control") !== "2px" || rack.get("--radius-surface") !== "6px") rackFails.push("rack: opens square, --radius-control 2px in --radius-surface 6px (control + 4)");
  }
  for (const accent of ["blue", "pink", "mono"]) {
    const re = new RegExp(`:root\\[data-material="rack"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="rack"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
    const at = css.search(re);
    if (at < 0 || at < rackAt) rackFails.push(`${accent} is not restated on Rack after the rack block, so Rack's yellow would beat it on <html>`);
    else {
      const restated = decls(block(re)), own = decls(block(new RegExp(`:root\\[data-accent="${accent}"\\],\\s*\\[data-accent="${accent}"\\]\\s*\\{`)));
      for (const [k, v] of own) if (restated.get(k) !== v) rackFails.push(`rack ${accent}: ${k} is ${restated.get(k) ?? "missing"}, not ${v} as ${accent}'s own block`);
    }
  }
  /* Nothing casts: every raised or sunken step is a zero-offset 1px outline, or empty. */
  const shadowNames = ["highlight", "tray-shade", "cut-shade", "block-lift", "block-press", "key-lift", "slot-shade", "slot-fill-shade", "plate-lift", "cap-lift", "cap-press"];
  for (const [theme, map] of [["light", rawLight], ["dark", rawDark]])
    for (const n of shadowNames) {
      const v = map.get(`--rack-${n}`) || "";
      for (const layer of splitLayers(v))
        if (!/^(inset )?0 0 0 (0|1px) (transparent|rgba\([^)]*\))$/.test(layer)) rackFails.push(`${theme}: --rack-${n} layer "${layer}" is not a zero-offset 1px outline (nothing casts on a rack)`);
    }
  /* The yellow is only a fill: words and the ring are the ink, and a lit key's outline carries it on the light body. */
  for (const [theme, map] of [["light", light], ["dark", dark]]) {
    if (map.get("--rack-accent-text") !== map.get("--rack-fg")) rackFails.push(`${theme}: --rack-accent-text must be the ink (--rack-fg); the yellow is only a fill`);
    if (map.get("--rack-focus") !== map.get("--rack-fg")) rackFails.push(`${theme}: --rack-focus must be the ink (--rack-fg)`);
    const m = /^0 0 0 1px rgba\(0, 0, 0, ([\d.]+)\)$/.exec(map.get("--rack-block-lift") || "");
    if (!m) { rackFails.push(`${theme}: --rack-block-lift must be one black 1px outline, 0 0 0 1px rgba(0, 0, 0, a)`); continue; }
    for (const bg of ["--rack-canvas", "--rack-surface-1"]) {
      const edge = mixHex(map.get(bg), "#000000", +m[1]);
      const r = ratio(edge, map.get(bg));
      if (theme === "light" && r < 3) rackFails.push(`light: a key's outline on ${bg} is ${r.toFixed(2)}:1, needs 3:1 (it carries the yellow fill)`);
    }
  }
  /* A status tone is also words on a Rack key (a danger button, a status tag, a delta): it reaches 4.5:1 on the key and on
     the key under the hand. */
  for (const [theme, map] of [["light", light], ["dark", dark]]) {
    const b = map.get("--rack-block"), f = map.get("--rack-fg");
    const share = rackHover ?? 0;
    const hovered = mixHex(b, f, share);
    for (const n of ["success", "warning", "danger"])
      for (const [bg, name] of [[b, "a key"], [hovered, "a key under the hand"]]) {
        const r = ratio(map.get(`--rack-${n}`), bg);
        if (r < 4.5) rackFails.push(`${theme}: --rack-${n} on ${name} is ${r.toFixed(2)}:1, needs 4.5:1 (status words on a Rack key)`);
      }
  }
  /* A clip's waveform is the hue's mark on its own tint (Sparkline's Rack body), so the mark reaches 3:1 on it. */
  for (const [theme, map] of [["light", light], ["dark", dark]])
    for (const h of ["blue", "amber", "teal", "violet", "rose"]) {
      const m = map.get(`--rack-data-${h}`), t = map.get(`--rack-data-${h}-tint`);
      if (![m, t].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { rackFails.push(`${theme}: --rack-data-${h} or its tint is not a six-digit hex`); continue; }
      const r = ratio(m, t);
      if (r < 3) rackFails.push(`${theme}: --rack-data-${h} on its clip is ${r.toFixed(2)}:1, needs 3:1 (a waveform in a clip)`);
    }
  rackFails.length ? rackFails.forEach(fail) : ok(`rack: ${RACK_MAPPED.length} tokens mapped in both themes, after Device, Blue 4, pink and mono restated, 1px outlines and nothing cast, yellow only a fill`);
}

// 16. Heat ----------------------------------------------------------------
console.log('Heat (data-material="heat")');
{
  const heatFails = [];
  const HEAT_MAPPED = [...FLAT_NEUTRALS, "--highlight", "--tray", "--tray-shade", "--cut", "--cut-shade", "--block", "--block-lift", "--block-press",
    "--key-lift", "--slot", "--slot-shade", "--slot-fill", "--slot-fill-shade", "--plate-lift", "--cap", "--cap-held", "--cap-lift", "--cap-press",
    "--cap-grip", "--glass-bg", "--glass-bg-solid", "--glass-border", ...DEVICE_HUES.filter((n) => n !== "--focus-pink"), "--accent-fg", "--accent-tint"];
  const heatName = (n) => `--heat-${n.slice(2)}`;
  for (const n of HEAT_MAPPED) for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(heatName(n))) heatFails.push(`${theme}: ${heatName(n)} is missing`);
  const heatRe = /:root\[data-material="heat"\],\s*\[data-material="heat"\]\s*\{(?=\s*--canvas)/;
  const heatAt = css.search(heatRe);
  const rackAt = css.search(/:root\[data-material="rack"\],\s*\[data-material="rack"\]\s*\{(?=\s*--canvas)/);
  if (heatAt < 0) heatFails.push('tokens.css has no heat block (:root[data-material="heat"], [data-material="heat"] { --canvas: ... })');
  else {
    const heat = decls(block(heatRe));
    if (heatAt < rackAt) heatFails.push("the heat block comes before Rack; it goes last");
    for (const n of HEAT_MAPPED) if (heat.get(n) !== `var(${heatName(n)})`) heatFails.push(`the heat block maps ${n} to ${heat.get(n) ?? "nothing"}, not var(${heatName(n)})`);
    if (heat.get("--focus-pink") !== "var(--heat-accent-pink)") heatFails.push("the heat block must map --focus-pink to var(--heat-accent-pink)");
    for (const [k, v] of heat) if (/(^|[\s,(])none($|[\s,)])/.test(v) && k !== "--light") heatFails.push(`heat: ${k} is "${v}" (an empty shadow is 0 0 0 0 transparent)`);
    if (heat.get("--press-depth") !== "0px") heatFails.push(`heat: --press-depth is ${heat.get("--press-depth") ?? "unset"}, must be 0px (nothing sinks)`);
    if (heat.get("--light") !== "none") heatFails.push("heat: --light must be none (what is selected is lit by its amber alone)");
    if (heat.get("--glow") !== "var(--block-lift)") heatFails.push("heat: --glow must be var(--block-lift) (nothing glows)");
    const ring = heat.get("--focus-ring") || "";
    if (!/var\(--focus\)/.test(ring) || /#|rgb/.test(ring)) heatFails.push(`heat: --focus-ring must restate the ring with var(--focus) (is "${ring}")`);
    for (const h of ["blue", "amber", "teal", "violet", "rose"])
      if (!new RegExp(`^color-mix\\(in oklab, var\\(--data-${h}\\) var\\(--tint-strength\\), var\\(--surface-1\\)\\)$`).test(heat.get(`--data-${h}-tint`) || "")) heatFails.push(`heat: --data-${h}-tint must be restated as the mix on Heat's own surface`);
    if (heat.get("--radius-control") !== "0px" || heat.get("--radius-surface") !== "0px") heatFails.push("heat: is square, --radius-control and --radius-surface 0px");
  }
  for (const accent of ["blue", "pink", "mono"]) {
    const re = new RegExp(`:root\\[data-material="heat"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="heat"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
    const at = css.search(re);
    if (at < 0 || at < heatAt) heatFails.push(`${accent} is not restated on Heat after the heat block, so Heat's lime would beat it on <html>`);
    else {
      const restated = decls(block(re)), own = decls(block(new RegExp(`:root\\[data-accent="${accent}"\\],\\s*\\[data-accent="${accent}"\\]\\s*\\{`)));
      for (const [k, v] of own) if (restated.get(k) !== v) heatFails.push(`heat ${accent}: ${k} is ${restated.get(k) ?? "missing"}, not ${v} as ${accent}'s own block`);
    }
  }
  /* Nothing casts: every raised or sunken step is a zero-offset 1px outline, or empty. */
  for (const [theme, map] of [["light", rawLight], ["dark", rawDark]])
    for (const n of ["highlight", "tray-shade", "cut-shade", "block-lift", "block-press", "key-lift", "slot-shade", "slot-fill-shade", "plate-lift", "cap-lift", "cap-press"])
      for (const layer of splitLayers(map.get(`--heat-${n}`) || ""))
        if (!/^(inset )?0 0 0 (0|1px) (transparent|rgba\([^)]*\))$/.test(layer)) heatFails.push(`${theme}: --heat-${n} layer "${layer}" is not a zero-offset 1px outline (nothing casts in Heat)`);
  /* By day the lime is only a fill: words and the ring are the ink, and a lit key's outline carries it on the concrete.
     At night it reads on its own, so it is its own link. The ring is the ink by day and the cream by night, so it is never
     taken for the amber of the chosen row. */
  if (light.get("--heat-accent-text") !== light.get("--heat-fg")) heatFails.push("light: --heat-accent-text must be the ink (--heat-fg); by day the amber is only a fill");
  if (light.get("--heat-focus") !== light.get("--heat-fg")) heatFails.push("light: --heat-focus must be the ink (--heat-fg)");
  if (dark.get("--heat-accent-text") !== dark.get("--heat-accent") || dark.get("--heat-focus") !== dark.get("--heat-fg")) heatFails.push("dark: --heat-accent-text must be the amber itself, as the selected row's words, and --heat-focus the cream (--heat-fg)");
  {
    const m = /^0 0 0 1px rgba\(0, 0, 0, ([\d.]+)\)/.exec(light.get("--heat-block-lift") || "");
    if (!m) heatFails.push("light: --heat-block-lift must open with one black 1px outline, 0 0 0 1px rgba(0, 0, 0, a)");
    else for (const bg of ["--heat-canvas", "--heat-surface-1"]) {
      const r = ratio(mixHex(light.get(bg), "#000000", +m[1]), light.get(bg));
      if (r < 3) heatFails.push(`light: a key's outline on ${bg} is ${r.toFixed(2)}:1, needs 3:1 (it carries the amber fill)`);
    }
  }
  heatFails.length ? heatFails.forEach(fail) : ok(`heat: ${HEAT_MAPPED.length} tokens mapped in both themes, after Rack, square, flat outlines, nothing sinks or glows, Blue 4, pink and mono restated, amber a fill by day`);
}

// 17. Sound ---------------------------------------------------------------
console.log("Sound (Device's voice)");
{
  const soundFails = [];
  /* gallery/src/motion/sound.ts mirrors these (SOUND_LIMITS): change both together. */
  const SOUND_LEVEL_MAX = -12, SOUND_LENGTH_MAX = 120;
  const devBody = block(/:root\[data-material="device"\],\s*\[data-material="device"\]\s*\{(?=\s*--canvas)/) || "";
  const voices = new Map();
  for (const [, voice, part, value] of strip(devBody).matchAll(/(?<![\w-])--sound-([\w-]+)-(pitch|length|level)\s*:\s*([^;]+);/g))
    voices.set(voice, { ...voices.get(voice), [part]: value.trim() });
  const everywhere = [...strip(css).matchAll(/(?<![\w-])--sound-[\w-]+\s*:/g)].length;
  const inDevice = [...strip(devBody).matchAll(/(?<![\w-])--sound-[\w-]+\s*:/g)].length;
  if (everywhere !== inDevice) soundFails.push(`${everywhere - inDevice} --sound-* token(s) are declared outside Device's block; only Device sounds`);
  if (!voices.size) soundFails.push("Device's block declares no --sound-* voice");
  for (const [voice, v] of voices) {
    for (const part of ["pitch", "length", "level"]) if (v[part] === undefined) soundFails.push(`--sound-${voice}-${part} is missing`);
    if (v.pitch !== undefined) {
      const m = /^([\d.]+)Hz$/.exec(v.pitch);
      if (!m || +m[1] < 20 || +m[1] > 20000) soundFails.push(`--sound-${voice}-pitch is "${v.pitch}", not a pitch in Hz from 20 to 20000`);
    }
    if (v.length !== undefined) {
      const m = /^([\d.]+)ms$/.exec(v.length);
      if (!m || !(+m[1] > 0)) soundFails.push(`--sound-${voice}-length is "${v.length}", not a length in ms`);
      else if (+m[1] > SOUND_LENGTH_MAX) soundFails.push(`--sound-${voice}-length is ${m[1]}ms, over its ${SOUND_LENGTH_MAX}ms bound`);
    }
    if (v.level !== undefined) {
      const m = /^(-?[\d.]+)$/.exec(v.level);
      if (!m) soundFails.push(`--sound-${voice}-level is "${v.level}", not a plain number of dBFS`);
      else if (+m[1] > SOUND_LEVEL_MAX) soundFails.push(`--sound-${voice}-level is ${m[1]} dBFS, over its ${SOUND_LEVEL_MAX} dBFS bound`);
    }
  }
  soundFails.length ? soundFails.forEach(fail) : ok(`sound: ${voices.size} voices in Device's block, each a pitch in Hz, a length at most ${SOUND_LENGTH_MAX}ms and a level at most ${SOUND_LEVEL_MAX} dBFS`);
}

// 20. Matte ---------------------------------------------------
console.log('Matte (data-material="matte")');
{
  const matteFails = [];
  const NAMES = ["ground", "paper", "well", "hairline", "line-strong", "line-control", "ink", "on-ink", "text", "muted", "disabled", "icon", "ok", "warn", "bad", "focus", "link",
    "sky", "sky-text", "violet", "violet-text", "gum", "gum-text", "pink-text", "amber", "amber-text", "tint-strength", "ring", "key-ring", "ink-ring", "key-white-a", "key-white-b", "key-hi", "key-lo",
    "glow", "ink-glow", "drop-1", "drop-2", "drop-key", "pop", "backdrop"];
  for (const n of NAMES) for (const [theme, map] of [["light", light], ["dark", dark]]) if (!map.has(`--matte-${n}`)) matteFails.push(`${theme}: --matte-${n} is missing`);
  const matteAt = css.search(MATTE_RE), baseAt = css.search(/:root\[data-material="matte"\],\s*\[data-material="matte"\]\s*\{/);
  let matteDecls = new Map();
  if (matteAt < 0) matteFails.push('tokens.css has no calm block (:root[data-material="matte"][data-material="matte"], [data-material="matte"][data-material="matte"] { --canvas: ... })');
  else {
    matteDecls = decls(block(MATTE_RE));
    const q = matteDecls;
    if (baseAt < 0 || matteAt < baseAt) matteFails.push("the calm block must come after the Flat-like base it shares (the block that opens :root[data-material=matte])");
    /* The shadcn bridge: each Matter token falls back to a standard shadcn variable, then to the calm value, in the calm block alone. */
    const BRIDGE = { "--canvas": ["background", "ground"], "--well": ["background", "ground"], "--surface-1": ["card", "paper"], "--line": ["border", "hairline"], "--fg": ["foreground", "ink"],
      "--fg-muted": ["muted-foreground", "muted"], "--fg-subtle": ["muted-foreground", "muted"], "--focus": ["ring", "focus"], "--matte-accent": ["primary", "ink"], "--matte-on-accent": ["primary-foreground", "on-ink"] };
    for (const [k, [shad, own]] of Object.entries(BRIDGE)) if (q.get(k) !== `var(--${shad}, var(--matte-${own}))`) matteFails.push(`the calm block maps ${k} to ${q.get(k) ?? "nothing"}, not var(--${shad}, var(--matte-${own}))`);
    if (q.get("--radius-control") !== "var(--radius, 10px)" || q.get("--radius-surface") !== "calc(var(--radius, 10px) + 12px)") matteFails.push("matte: --radius-control must be var(--radius, 10px) and --radius-surface calc(var(--radius, 10px) + 12px) (10px and 22px, a 12px gap)");
    for (const n of ["surface-2", "surface-3", "line-strong", "line-control", "fg-disabled", "success", "warning", "danger"]) {
      const want = { "surface-2": "well", "surface-3": "well", "line-strong": "line-strong", "line-control": "line-control", "fg-disabled": "disabled", success: "ok", warning: "warn", danger: "bad" }[n];
      if (q.get(`--${n}`) !== `var(--matte-${want})`) matteFails.push(`the calm block maps --${n} to ${q.get(`--${n}`) ?? "nothing"}, not var(--matte-${want})`);
    }
    /* Ink is the primary, blue only light: the accent fill is the ink and the link is blue. */
    if (q.get("--accent") !== "var(--fg)") matteFails.push(`matte: --accent is ${q.get("--accent") ?? "unset"}, not var(--fg): ink is the primary`);
    if (q.get("--accent-text") !== "var(--matte-link)") matteFails.push("matte: --accent-text (links) must be var(--matte-link)");
    if (q.get("--press-scale") !== "0.98") matteFails.push("matte: --press-scale must be 0.98 (a lit key does not shrink, its shadow closes)");
    if (q.get("--dur-instant") !== "var(--matte-dur-press)") matteFails.push("matte: --dur-instant must be var(--matte-dur-press)");
    for (const [n, want, max] of [["--matte-dur-press", 160, 240], ["--matte-dur-menu", 180, 240], ["--matte-dur-panel", 300, 600]]) {
      const v = ms(q.get(n) || "");
      if (v !== want) matteFails.push(`matte: ${n} is ${q.get(n) ?? "unset"}, must be ${want}ms`);
      else if (v > max) matteFails.push(`matte: ${n} ${v}ms is over its tier's ${max}ms`);
    }
    for (const n of ["spring-expressive", "dur-expressive", "ease-expressive"]) if (q.get(`--${n}`) ?.replace(/\s+/g, "") !== tok(`--${n}`)?.replace(/\s+/g, "")) matteFails.push(`matte: --${n} is ${q.get(`--${n}`) ?? "unset"}, not :root's (calm lands without Flat's extra bounce)`);
    if (tok("--ease-out")?.replace(/\s+/g, "") !== "cubic-bezier(0.23,1,0.32,1)") matteFails.push("tokens.css: --ease-out is not cubic-bezier(.23, 1, .32, 1), the calm ease");
    for (const [n, want] of [["--matte-w-body", "380"], ["--matte-w-title", "450"], ["--matte-w-figure", "380"]]) if (q.get(n) !== want) matteFails.push(`matte: ${n} is ${q.get(n) ?? "unset"}, must be ${want}`);
    if (q.get("--type-figure-weight") !== "var(--matte-w-figure)") matteFails.push(`matte: --type-figure-weight is ${q.get("--type-figure-weight") ?? "unset"}, must be var(--matte-w-figure), so an install draws the figure the gallery shows`);
    if (!/#[0-9a-f]{3,8}\b/i.test(strip(block(MATTE_RE) ?? "")) === false) matteFails.push("the calm block holds a hex value; hexes live in the --matte-* tokens above it");
    /* The bridge lives in the calm block alone. */
    const bridgeRe = /var\(--(?:background|foreground|card|muted-foreground|border|primary|primary-foreground|ring|radius)(?![\w-])/g;
    const outside = strip(css).replace(strip(block(MATTE_RE) ?? ""), "").replace(/--matte-(?:on-)?accent:\s*var\(--primary(?:-foreground)?, var\(--matte-[\w-]+\)\)/g, "").match(bridgeRe) || [];
    if (outside.length) matteFails.push(`the shadcn variables are read outside the calm block (${outside.join(", ")}); they fall back there alone`);
  }
  /* The accent swap: one token, restated after the calm block, that touches the primary key and nothing else. */
  for (const accent of ["blue", "pink", "mono"]) {
    const re = new RegExp(`:root\\[data-material="matte"\\]\\[data-accent="${accent}"\\],\\s*\\[data-material="matte"\\]\\[data-accent="${accent}"\\]\\s*\\{`);
    const at = css.search(re);
    if (at < 0 || at < matteAt) { matteFails.push(`data-accent="${accent}" is not restated on calm after the calm block`); continue; }
    const set = [...decls(block(re)).keys()];
    if (set.join(",") !== "--matte-accent,--matte-on-accent") matteFails.push(`data-accent="${accent}" on calm sets ${set.join(", ")}; it sets --matte-accent and --matte-on-accent only (the primary key, and nothing else)`);
  }
  if (matteDecls.get("--matte-accent") !== "var(--primary, var(--matte-ink))") matteFails.push("--matte-accent must default to the ink (var(--primary, var(--matte-ink)))");
  /* A low-resolution screen: the 0.5px ring is 1px at the same alpha (the rule sets the width and nothing else). */
  if (matteDecls.get("--matte-ring-w") !== "0.5px") matteFails.push("matte: --matte-ring-w must be 0.5px");
  const lowRes = /@media \(max-resolution: 1dppx\)\s*\{\s*:root\[data-material="matte"\]\[data-material="matte"\],\s*\[data-material="matte"\]\[data-material="matte"\]\s*\{([^}]*)\}/.exec(strip(css));
  if (!lowRes) matteFails.push("tokens.css has no @media (max-resolution: 1dppx) block that makes calm's ring 1px");
  else if ([...decls(lowRes[1]).entries()].map(([k, v]) => `${k}:${v}`).join() !== "--matte-ring-w:1px") matteFails.push("the low-resolution block must set --matte-ring-w: 1px and nothing else, so the ring keeps its alpha");
  /* Reduced motion zeroes what calm sets. */
  const reduce = (tokenCss.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/) || [])[1] || "";
  if (!/:root\[data-material="matte"\]\[data-material="matte"\],\s*\[data-material="matte"\]\[data-material="matte"\]/.test(reduce)) matteFails.push("the reduced-motion block does not name the calm block at its own specificity, so calm's 160ms press would beat its zeros");
  if (!/(\[data-material="matte"\]\[data-material="matte"\])/.test((css.match(/@media \(prefers-contrast: more\)\s*\{[\s\S]*?\n\}/) || [""])[0])) matteFails.push("the more-contrast block does not name the calm block at its own specificity");

  /* WCAG 2 contrast on calm's own tokens, per theme. Printed as a table; a failing value is nudged in tokens.css, never the pair here. */
  const PAIRS = [
    ["text", ["paper", "ground", "well"], 4.5, "body words"], ["muted", ["paper", "ground", "well"], 4.5, "secondary words"], ["icon", ["paper"], 3, "an icon"],
    ["ok", ["paper"], 4.5, "a good result's word"], ["bad", ["paper"], 4.5, "an error's word"], ["warn", ["paper"], 4.5, "a needs-you word"], ["link", ["paper"], 4.5, "a link"],
    ["ink", ["paper", "ground", "well"], 4.5, "titles and figures"], ["focus", ["paper", "ground", "well"], 3, "the focus ring"], ["line-control", ["paper", "ground", "well"], 3, "an off control's edge"],
    ["on-ink", ["ink"], 4.5, "words on the primary key"],
  ];
  let worst = 99, count = 0;
  const table = [];
  for (const [theme, map] of [["light", light], ["dark", dark]]) {
    for (const [fg, bgs, min, note] of PAIRS) for (const bg of bgs) {
      const f = map.get(`--matte-${fg}`), b = map.get(`--matte-${bg}`);
      if (!/^#[0-9a-f]{6}$/i.test(f || "") || !/^#[0-9a-f]{6}$/i.test(b || "")) { matteFails.push(`${theme}: --matte-${fg} or --matte-${bg} is not a six-digit hex`); continue; }
      const r = ratio(f, b);
      count++;
      if (min === 4.5 || fg === "icon") worst = Math.min(worst, r);
      table.push(`${theme.padEnd(5)} ${fg.padEnd(12)} on ${bg.padEnd(7)} ${r.toFixed(2).padStart(5)}:1  needs ${min}:1  ${r >= min ? "pass" : "FAIL"}  (${note})`);
      if (r < min) matteFails.push(`calm ${theme}: --matte-${fg} on --matte-${bg} is ${r.toFixed(2)}:1, needs ${min}:1 (${note})`);
    }
    /* The primary key and the white key: the words on each face, at both ends of the gradient (and the pink and Blue 4 ones). */
    for (const [word, faces, note] of [["--matte-ink", ["--matte-key-white-a", "--matte-key-white-b"], "the white key's words"], ["--matte-on-ink", [mixHex(map.get("--matte-ink"), "#ffffff", parseFloat(map.get("--matte-key-hi")) / 100), mixHex(map.get("--matte-ink"), "#000000", parseFloat(map.get("--matte-key-lo")) / 100)], "the primary key's words, top and foot"]])
      for (const face of faces) {
        const f = map.get(word), b = map.get(face) ?? face;
        count++;
        const r = ratio(f, b);
        worst = Math.min(worst, r);
        table.push(`${theme.padEnd(5)} ${word.slice(7).padEnd(12)} on ${(map.has(face) ? face.slice(7) : face).padEnd(7)} ${r.toFixed(2).padStart(5)}:1  needs 4.5:1  ${r >= 4.5 ? "pass" : "FAIL"}  (${note})`);
        if (r < 4.5) matteFails.push(`calm ${theme}: ${word} on ${face} is ${r.toFixed(2)}:1, needs 4.5:1 (${note})`);
      }
    /* Each agent hue: its text on its 22% tint (the tag or the avatar) and on every surface, its mark at 3:1. */
    const t = parseFloat(map.get("--matte-tint-strength")) / 100;
    for (const h of ["sky", "violet", "gum", "amber"]) {
      const mark = map.get(`--matte-${h}`), text = map.get(`--matte-${h}-text`);
      if (![mark, text].every((v) => /^#[0-9a-f]{6}$/i.test(v || ""))) { matteFails.push(`${theme}: --matte-${h} or its -text is not a six-digit hex`); continue; }
      const tint = mixHex(map.get("--matte-paper"), mark, t);
      for (const [bg, label] of [[tint, "its 22% tint"], [map.get("--matte-paper"), "paper"], [map.get("--matte-ground"), "ground"], [map.get("--matte-well"), "well"]]) {
        count++;
        const r = ratio(text, bg);
        worst = Math.min(worst, r);
        if (r < 4.5) matteFails.push(`calm ${theme}: --matte-${h}-text on ${label} is ${r.toFixed(2)}:1, needs 4.5:1`);
      }
      for (const bg of ["ground", "paper", "well"]) { count++; const r = ratio(mark, map.get(`--matte-${bg}`)); if (r < 3) matteFails.push(`calm ${theme}: --matte-${h} on --matte-${bg} is ${r.toFixed(2)}:1, needs 3:1 (a 6px dot)`); }
    }
  }
  if (process.argv.includes("--table") || matteFails.length) for (const l of table) console.log(`    ${l}`);
  matteFails.length ? matteFails.forEach(fail) : ok(`matte: ${NAMES.length} tokens in both themes, after the base it shares, 10px controls in 22px paper, ink as the primary with --matte-accent the one swap, shadcn fallbacks in the calm block alone, a 1px ring on a low-resolution screen; ${count} WCAG pairs pass (text, muted, ink, the keys' words and the agent hues at 4.5:1, worst ${worst.toFixed(2)}:1; icon, focus and an off control's edge at 3:1)`);
}

// 18. Retired P# rule IDs -------------------------------------------------
console.log("Retired rule IDs (R# only)");
{
  const repoRoot = path.resolve(skillDir, "../..");
  const docsToScan = [
    ...ruleDocs.map((d) => ({ label: d, abs: path.join(skillDir, d) })),
    ...["README.md", ".claude/CLAUDE.md"]
      .filter((f) => fs.existsSync(path.join(repoRoot, f)))
      .map((f) => ({ label: f, abs: path.join(repoRoot, f) })),
    ...skillFiles
      .filter((s) => path.resolve(s.abs) !== path.resolve(path.join(skillDir, "SKILL.md")))
      .map((s) => ({ label: `skills/${s.rel}`, abs: s.abs })),
  ];
  const retiredFails = [];
  for (const { label, abs } of docsToScan) {
    let text = fs.readFileSync(abs, "utf8");
    if (label === "taste/profile.md") text = text.split(/\n## Changelog\b/)[0];
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/\bP(?:#|\d+\b)/g);
      if (m) retiredFails.push(`${label}:${i + 1} uses retired rule ID ${m.join(", ")} (use R#)`);
    }
  }
  retiredFails.length ? retiredFails.forEach(fail) : ok(`no retired P# rule IDs in ${docsToScan.length} active doc(s)`);
}

console.log(failures.length ? `\n${failures.length} check(s) failed.` : `\nAll checks passed${warnings.length ? ` (${warnings.length} warning(s))` : ""}.`);
process.exit(failures.length ? 1 : 0);
