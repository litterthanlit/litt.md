#!/usr/bin/env node
/**
 * Token contract: every world owns the tokens that carry its identity, and nothing borrows them from another world.
 *
 *   npm run test:tokens
 *   node scripts/token-contract.mjs --self-test   break the tokens four ways in memory, fail if any slips through
 *
 * It reads skills/matter-ui/assets/tokens.css and tailwind.css, with no build. Components and world bodies reach a token
 * two ways, `var(--x)` and a Tailwind utility mapped through tailwind.css (`text-warning-mark` -> --status-warning-mark),
 * and it lists both. Then, for each of the seven worlds (and Device's screens, for colour), it fails when a token in
 * CONTRACT is not set in the world's block, or the block points at a --<world>-* value that is missing from the light
 * block, the dark block or the prefers-color-scheme block, or at a token that belongs to Press or to another world.
 * Press is the three theme blocks themselves. It also fails when a component consumes a token that is defined nowhere.
 *
 * A token that a component consumes and only some worlds set (Device's lamp, dial and chip, say) is listed as partial
 * and does not fail. A token on GLOBAL is silenced there: it is deliberately one value in every world.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const galleryRoot = path.resolve(here, "..");
const assets = path.resolve(galleryRoot, "../skills/matter-ui/assets");

/* The worlds, each with the prefix of its raw palette in the theme blocks and the selector of its block. */
const WORLDS = [
  { id: "press", prefix: null },
  { id: "flat", prefix: "--flat-", sel: /^:root\[data-material="flat"\],\s*\[data-material="flat"\]$/ },
  { id: "matte", prefix: "--matte-", sel: /^:root\[data-material="matte"\]\[data-material="matte"\],\s*\[data-material="matte"\]\[data-material="matte"\]$/ },
  { id: "device", prefix: "--device-", sel: /^:root\[data-material="device"\],\s*\[data-material="device"\]$/ },
  { id: "plain", prefix: "--plain-", sel: /^:root\[data-material="plain"\],\s*\[data-material="plain"\]$/ },
  { id: "rack", prefix: "--rack-", sel: /^:root\[data-material="rack"\],\s*\[data-material="rack"\]$/ },
  { id: "heat", prefix: "--heat-", sel: /^:root\[data-material="heat"\],\s*\[data-material="heat"\]$/ },
  { id: "device screen", prefix: "--device-screen-", sel: /^\[data-material="device"\] :is\(\.matter-raised,\s*\.matter-glass\)$/, colourOnly: true },
];

/* What a world must set for itself. Colour tokens are resolved in light, dark and the prefers-color-scheme block. */
const STATUS = ["warning", "success", "danger", "info"];
const HUES = ["blue", "amber", "teal", "violet", "rose"];
const COLOUR = [
  ...STATUS.map((s) => `--${s}`),
  ...STATUS.flatMap((s) => [`--status-${s}-mark`, `--status-${s}-fill`]),
  ...HUES.flatMap((h) => [`--data-${h}`, `--data-${h}-text`]),
];
/* Control and surface are the scale every world reads (Device keeps Press's 4 and 8); the two roles are each world's own. */
const RADIUS = ["--radius-panel", "--radius-well"];
const CONTRACT = [...COLOUR, ...RADIUS];

/* Tokens a component may read in every world and that are one value on purpose. Each entry says why. */
const GLOBAL = {
  "--radius-control": "the scale every world reads; Device keeps Press's 4px, and the roles below are each world's own",
  "--radius-surface": "see --radius-control",
  "--radius-pill": "an avatar or an icon-only button is round in every world",
  "--danger-fg": "words on the one danger fill are white or near-black by the fill's own contrast, not the world's palette",
  "--accent-pink": "the pink accent is a customisation every world restates, not a world's identity",
  "--accent-pink-text": "see --accent-pink",
  "--accent-pink-fg": "see --accent-pink",
  "--accent-pink-hover": "see --accent-pink",
  "--accent-pink-tint": "see --accent-pink",
  "--accent-blue": "Blue 4 is a customisation every world restates",
  "--accent-blue-text": "see --accent-blue",
  "--accent-blue-fg": "see --accent-blue",
  "--accent-blue-hover": "see --accent-blue",
  "--accent-blue-tint": "see --accent-blue",
};

/* ------------------------------------------------------------------------------------------------ CSS reading */

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Split a rule list into { ctx, sel, body } for each rule, one level of @media or @supports deep. */
function rules(css, ctx = "") {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1, j = open + 1, quote = null;
    for (; j < css.length && depth; j++) {
      const ch = css[j];
      if (quote) { if (ch === quote) quote = null; continue; }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
    }
    const head = css.slice(i, open).trim(), body = css.slice(open + 1, j - 1);
    if (head.startsWith("@")) { if (/^@(media|supports)/.test(head)) out.push(...rules(body, head)); }
    else out.push({ ctx, sel: head.replace(/\s+/g, " ").replace(/, /g, ",\n"), body });
    i = j;
  }
  return out;
}

/** The declarations of a rule body: custom properties only, name -> value. */
function decls(body) {
  const map = new Map();
  let depth = 0, quote = null, cur = "";
  const flush = () => {
    const m = /^\s*(--[\w-]+)\s*:\s*([\s\S]*?)\s*$/.exec(cur);
    if (m) map.set(m[1], m[2]);
    cur = "";
  };
  for (const ch of body) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === ";" && depth === 0) flush(); else cur += ch;
  }
  flush();
  return map;
}

/* ------------------------------------------------------------------------------------------------ the contract */

function readTokens(tokensCss) {
  const all = rules(stripComments(tokensCss));
  const find = (pred, what) => { const r = all.find(pred); if (!r) throw new Error(`tokens.css: no ${what}`); return decls(r.body); };
  const light = find((r) => !r.ctx && /^:root,\s*\[data-theme="light"\]$/.test(r.sel), "light block");
  const dark = find((r) => !r.ctx && r.sel === '[data-theme="dark"]' && /color-scheme:\s*dark/.test(r.body), "dark block");
  const media = find((r) => /prefers-color-scheme:\s*dark/.test(r.ctx) && /:root:not\(\[data-theme="light"\]\)/.test(r.sel) && /color-scheme:\s*dark/.test(r.body), "prefers-color-scheme block");
  const base = new Map([...find((r) => !r.ctx && r.sel === ":root", "root block"), ...find((r) => !r.ctx && /^:root,\s*\[data-theme\]$/.test(r.sel), "base block")]);
  const blocks = new Map();
  for (const w of WORLDS) if (w.sel) blocks.set(w.id, decls((all.find((r) => !r.ctx && w.sel.test(r.sel) && /--canvas\s*:/.test(r.body)) ?? { body: "" }).body));
  return { light, dark, media, base, blocks };
}

/* A var() with a fallback reads a host's variable (the shadcn --radius), not a token of the world's. */
const varsIn = (value) => [...value.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)].filter((m) => m[2] === ")").map((m) => m[1]);
const empty = (v) => v === undefined || v === "" || v === "inherit" || v === "initial" || v === "unset";

/** Problems with one token in one world: unset, a missing palette entry, or a borrowed value. */
function problemsFor(tokens, world, token, seen = new Set()) {
  const { light, dark, media, base, blocks } = tokens;
  const where = world.id;
  if (!world.sel) {
    if (RADIUS.includes(token)) return empty(base.get(token)) ? [`${where}: ${token} is not set`] : [];
    const miss = [["light", light], ["dark", dark], ["prefers-color-scheme", media]].filter(([, m]) => empty(m.get(token))).map(([n]) => n);
    return miss.length ? [`${where}: ${token} is not set in the ${miss.join(", ")} block${miss.length > 1 ? "s" : ""}`] : [];
  }
  const block = blocks.get(world.id);
  const value = block.get(token);
  if (empty(value)) return [`${where}: ${token} is not set in the world's block`];
  const found = [];
  for (const ref of varsIn(value)) {
    if (seen.has(ref)) continue;
    seen.add(ref);
    if (ref.startsWith(world.prefix) && !(world.id === "device" && ref.startsWith("--device-screen-"))) {
      const miss = [["light", light], ["dark", dark], ["prefers-color-scheme", media]].filter(([, m]) => empty(m.get(ref))).map(([n]) => n);
      if (miss.length) found.push(`${where}: ${token} reads ${ref}, which is missing from the ${miss.join(", ")} block${miss.length > 1 ? "s" : ""}`);
    } else if (block.has(ref)) found.push(...problemsFor(tokens, world, ref, seen));
    else if (light.has(ref) || dark.has(ref)) found.push(`${where}: ${token} reads ${ref}, which is Press's own palette, or another world's`);
    else if (!base.has(ref)) found.push(`${where}: ${token} reads ${ref}, which is defined nowhere`);
  }
  return found;
}

function contractProblems(tokens) {
  const problems = [];
  for (const world of WORLDS)
    for (const token of world.colourOnly ? COLOUR : CONTRACT) problems.push(...problemsFor(tokens, world, token));
  return problems;
}

/* ------------------------------------------------------------------------------------------------ consumption */

/** Tailwind's colour and radius utilities, as { utility name -> token }, from tailwind.css's @theme. */
function utilityMap(tailwindCss) {
  const map = new Map();
  for (const m of stripComments(tailwindCss).matchAll(/--(color|radius)-([\w-]+)\s*:\s*var\((--[\w-]+)\)/g)) map.set(`${m[1]}:${m[2]}`, m[3]);
  return map;
}

function sourceFiles() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(e.name)) out.push(p);
    }
  };
  for (const d of ["src/components", "src/worlds"]) walk(path.join(galleryRoot, d));
  return out;
}

const COLOUR_PREFIX = "bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|divide|decoration|caret|from|via|to|placeholder|accent|shadow|inset-shadow";

/** Every colour and radius token the sources consume, with the files that read it. */
function consumption(files, utilities, known) {
  const used = new Map();
  const note = (token, file) => { if (!used.has(token)) used.set(token, new Set()); used.get(token).add(file); };
  const colours = [...utilities].filter(([k]) => k.startsWith("color:")).map(([k, t]) => [k.slice(6), t]);
  const radii = [...utilities].filter(([k]) => k.startsWith("radius:")).map(([k, t]) => [k.slice(7), t]);
  const escape = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const file of files) {
    const text = stripComments(fs.readFileSync(file, "utf8"));
    const rel = path.relative(galleryRoot, file);
    for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) if (known.has(m[1])) note(m[1], rel);
    for (const [name, token] of colours)
      if (new RegExp(`(?<![\\w-])(?:${COLOUR_PREFIX})-${escape(name)}(?![\\w-])`).test(text)) note(token, rel);
    for (const [name, token] of radii)
      if (new RegExp(`(?<![\\w-])rounded(?:-(?:t|b|l|r|s|e|ss|se|es|ee|tl|tr|bl|br))?-${escape(name)}(?![\\w-])`).test(text)) note(token, rel);
  }
  return used;
}

const definedIn = (tokens) => new Set([...tokens.light.keys(), ...tokens.dark.keys(), ...tokens.base.keys(), ...[...tokens.blocks.values()].flatMap((b) => [...b.keys()])]);

function consumptionProblems(tokens, used, utilities) {
  const defined = definedIn(tokens);
  const problems = [], partial = [];
  for (const [utility, token] of utilities) if (!defined.has(token)) problems.push(`tailwind.css maps ${utility.replace(":", "-")} to ${token}, which tokens.css never defines`);
  const mapped = new Set(utilities.values());
  const everyWorld = WORLDS.filter((w) => w.sel && !w.colourOnly);
  for (const [token, files] of used) {
    if (CONTRACT.includes(token) || token in GLOBAL || !(mapped.has(token) || token.startsWith("--radius-"))) continue;
    const setBy = everyWorld.filter((w) => tokens.blocks.get(w.id)?.has(token)).map((w) => w.id);
    if (setBy.length && setBy.length < everyWorld.length) partial.push(`${token}: set in ${setBy.join(", ")} only; read by ${files.size} file(s)`);
  }
  return { problems, partial };
}

/* ------------------------------------------------------------------------------------------------ run */

function run(tokensCss, tailwindCss) {
  const tokens = readTokens(tokensCss);
  const utilities = utilityMap(tailwindCss);
  const used = consumption(sourceFiles(), utilities, definedIn(tokens));
  const { problems: undefinedTokens, partial } = consumptionProblems(tokens, used, utilities);
  return { problems: [...contractProblems(tokens), ...undefinedTokens], partial, used };
}

const tokensCss = fs.readFileSync(path.join(assets, "tokens.css"), "utf8");
const tailwindCss = fs.readFileSync(path.join(assets, "tailwind.css"), "utf8");

if (process.argv.includes("--self-test")) {
  const clean = run(tokensCss, tailwindCss);
  const breaks = [
    ["Depth's warning mark missing from dark", (c) => c.replace(/\[data-theme="dark"\] \{[\s\S]*?--flat-status-warning-mark:[^;]*;/, (m) => m.replace(/--flat-status-warning-mark:[^;]*;/, ""))],
    ["Plain borrowing Press's danger text", (c) => c.replace("--danger: var(--plain-danger);", "--danger: var(--danger-fg);")],
    ["Rack without a well radius", (c) => c.replace("  --radius-well: 2px;\n", "")],
    ["Heat without its info mark in the prefers-color-scheme block", (c) => c.replace(/(@media \(prefers-color-scheme: dark\) \{[\s\S]*?)    --heat-status-info-mark:[^;]*;/, "$1")],
  ];
  const problems = [];
  if (clean.problems.length) problems.push(`the real tokens already fail: ${clean.problems[0]}`);
  for (const [name, mutate] of breaks) {
    const broken = mutate(tokensCss);
    if (broken === tokensCss) { problems.push(`self-test: "${name}" changed nothing, so it proves nothing`); continue; }
    const r = run(broken, tailwindCss);
    console.log(`  ${r.problems.length ? "caught" : "MISSED"}  ${name}${r.problems.length ? `: ${r.problems[0]}` : ""}`);
    if (!r.problems.length) problems.push(`not caught: ${name}`);
  }
  if (problems.length) { problems.forEach((p) => console.log(`  ✗ ${p}`)); console.log(`\ntoken contract self-test: ${problems.length} problem(s).`); process.exit(1); }
  console.log("\ntoken contract self-test: the real tokens pass and every break is caught.");
} else {
  const { problems, partial, used } = run(tokensCss, tailwindCss);
  const worlds = WORLDS.length;
  console.log(`token contract: ${used.size} colour and radius tokens read by components and worlds; ${CONTRACT.length} must be set by each of ${worlds} worlds (${COLOUR.length} colour, ${RADIUS.length} radius).`);
  if (partial.length) { console.log(`\n${partial.length} read in every world but set in some (partial, not a failure):`); partial.forEach((p) => console.log(`  - ${p}`)); }
  if (problems.length) { console.log(""); problems.forEach((p) => console.log(`  ✗ ${p}`)); console.log(`\n${problems.length} token contract failure(s).`); process.exit(1); }
  console.log("\nevery world sets its status, data and radius tokens in light and dark.");
}
