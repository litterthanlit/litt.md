#!/usr/bin/env node
/**
 * Build the matter shadcn registry: one JSON file per item in public/r/, plus
 * public/r/registry.json (the index). Vercel serves them at
 * https://matterui.dev/r/<item>.json, so anyone can run
 *
 *   npx shadcn@latest add https://matterui.dev/r/button.json
 *   npx shadcn@latest add @matter/button      (with the @matter registry in components.json)
 *
 * The output is generated and gitignored. prebuild and verify run this script
 * after gen-docs, so the registry always matches the components.
 *
 *   node scripts/gen-registry.mjs                     write public/r
 *   node scripts/gen-registry.mjs --check             fail if public/r is missing or stale
 *   node scripts/gen-registry.mjs --out DIR           write somewhere else (the install test does)
 *   node scripts/gen-registry.mjs --explain           also name the pages that ship no example, and why
 *   node scripts/gen-registry.mjs --origin URL        origin used in registryDependencies
 *                                                     (default https://matterui.dev,
 *                                                     or $MATTER_REGISTRY_ORIGIN, or the preview URL on Vercel)
 *
 * WHAT IT SHIPS
 *   matter          registry:style  tokens, Tailwind names and material classes, CSS only
 *   base-styles   registry:style  OPT-IN: fonts, the role weights, control radius, focus ring
 *   motion        registry:lib    src/motion/* (spring tiers, the hooks)
 *   glide         registry:lib    components/glide.tsx (the gliding highlight)
 *   shopify       registry:lib    components/shopify.tsx, shipped as lib/matter/shopify.ts (the Storefront API client and the mapping)
 *   shopify-cart  registry:lib    components/shopify-cart.tsx (the cart kept in Shopify)
 *   <stem>        registry:ui     one per src/components/*.tsx that has a page
 *   <block>       registry:block  one per src/blocks/*.tsx: a whole screen built from the components, named after its page
 *   <stem>-demo   registry:example  the first demo on the component's page, as a working component (see EXAMPLES)
 *   <world>/...   each world's own install beside all of the above, which stays as it is: r/<world>/<part>.json (named
 *                 <world>-<part>) for every part in the world and every engine, its byWorld cut to that world's body,
 *                 and r/<world>/matter.json with :root and that world's tokens alone (see "one world's install")
 *
 * WHY THE FILES ARE TRANSFORMED (nothing in src/, tokens.css or tailwind.css is edited)
 *   tokens.css declares --accent, --font-sans, --radius-control and friends globally, and its
 *   @layer base restyles headings, buttons and focus. In a shadcn project (which has its own
 *   --accent, --radius, --background...) that would silently restyle the whole app. So the
 *   registry ships a namespaced copy:
 *     --X                 -> --matter-X            every custom property tokens.css defines or reads
 *     bg-surface-1        -> bg-matter-surface-1   every Tailwind theme key tailwind.css maps
 *     rounded-control     -> rounded-matter-control
 *     duration-(--dur-instant), shadow-[inset_0_0_0_1px_var(--line)], getPropertyValue("--travel")
 *                         -> the same with --matter-...
 *     ease-matter, matter-glass, matter-raised, matter-trim, matter-legend, matter-lit, matter-grain keep their names.
 *   The gallery builds Tailwind in strict mode, so every themed utility in a component is a matter
 *   token by construction. The key sets come from tokens.css and tailwind.css, never from a hand list.
 *
 * WHAT THE HOST KEEPS
 *   No strict mode, no reset of Tailwind's palette, radii, weights or text sizes, no default
 *   transition change (tailwind.css's --default-transition-* are not shipped), no color-scheme on
 *   :root, nothing on html, body, headings or buttons. Those live only in base-styles.
 *   Dark mode keeps Matter UI's model ([data-theme="dark"], [data-theme="light"], else the system
 *   preference) and also honours shadcn/next-themes: .dark acts like [data-theme="dark"],
 *   .light like [data-theme="light"].
 *
 * WHERE FILES LAND IN A HOST (shadcn puts a target without "~/" under src/ when the host has one)
 *   components/matter/<stem>.tsx       the components
 *   lib/matter/motion/{index,spring,tokens,rules,device,drag,deal,hand,fun,sound}.ts(x), lib/matter/glide.tsx, lib/matter/shopify.ts, lib/matter/shopify-cart.tsx     the engines
 *   components/matter-blocks/<block>.tsx   the blocks: outside components/matter/, because a block is a starting point the host edits
 *   Every import between shipped files is relative, so no alias in the host matters, and none of
 *   it collides with the host's own components/ui/button.tsx. registryDependencies are absolute
 *   URLs, because shadcn resolves a bare name against its own registry.
 *
 * SMALL PATCHES TO THE SHIPPED COPY (see PATCHES; each fails the build when its anchor moves)
 *   motion/tokens.ts   readLocked works on the server (Next.js renders client components once there), with
 *                      the values tokens.css ships, so no value is written twice.
 *   motion/index.tsx   __MATTER_UI_VERSION__ inlined (vite.config.ts defines it in the gallery).
 *   every .tsx         "use client" on the first line (a file that ships as .ts, such as lib/matter/shopify.ts, has none).
 *   Fixes that are right in the gallery too live in the source, not here: useMotionDial works without
 *   a provider (motion/index.tsx), and the Toaster draws its portal after hydration (toast.tsx).
 *   asChild            a written asChild becomes {...asChildProps}: shadcn's CLI rewrites the attribute to Base UI's
 *                      render prop in every host whose style starts with "base-" (the default of `shadcn init`).
 *
 * EXAMPLES
 *   shadcn's MCP server answers "show me a button example" with an item named <name>-demo, and with no such item it
 *   shows whatever loosely matches (asked for button-demo, it once answered with the code block's source). So every
 *   page whose first Stage has a code demo ships it: the same function the Code tab shows (src/gallery/docs/extract.ts,
 *   transpiled on the fly), exported as the default, its imports and token names rewritten like any component's, and
 *   installed to components/matter/examples/<stem>-demo.tsx with the components it uses as registryDependencies. A demo
 *   that needs the gallery's own plumbing (the kit, the fixtures) is left out and named in the log. An example is
 *   documentation, so it is not in registry.lock.json and needs no changelog line: it carries the version of the
 *   component it shows.
 *
 * VERSIONS (CHANGELOG.md, registry.lock.json; see scripts/changelog.mjs)
 *   Every item's version is the newest release in CHANGELOG.md that names it, by date (2026.10.19). It goes into
 *   the item's meta.version and into a comment at the top of every file it installs ("// @matter/button 2026.10.19
 *   ..."), so an installed copy can say where it came from. registry.lock.json, committed, keeps a hash of what each
 *   item installs (files, CSS and dependencies, not its words) and its version. When the hash changes, the changelog
 *   must name the item in a newer release, or the build fails: nobody changes a component without telling the people
 *   who installed it. The newest release stays open, so an item it already names may change again until the next
 *   release starts. A normal run rewrites the lock (commit it with the change); --check fails when it is stale.
 *
 * THE VERIFIER (always runs; any finding fails the build)
 *   Every shipped file: no unprefixed matter custom property or utility survives, every --name it
 *   uses is defined by the shipped CSS (or is Radix's or Tailwind's own), every relative import
 *   lands on a shipped file that the item depends on, every package is declared. The shipped CSS:
 *   every var() resolves, matter only declares matter names, no element selectors, no color-scheme,
 *   no resets, the dark and light aliases are present. Then Tailwind itself compiles the original
 *   classes against the gallery's strict theme and the renamed ones against the shipped theme in a
 *   host-like (non-strict) setup, and the two must produce the same CSS apart from the prefix.
 *   Every item is also checked against shadcn's registry-item schema (a copy of 4.21.0's rules;
 *   when the `shadcn` package can be resolved, its own zod schema runs as well).
 *
 * It fails (exit 1) on anything it cannot resolve, instead of writing partial data.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { createHash } from "node:crypto";
import { compareVersions, itemVersions, readChangelog } from "./changelog.mjs";
import { depthItems } from "./depth-registry.mjs";

// Anything this script cannot resolve is a message and exit 1, not a stack trace.
process.on("uncaughtException", (e) => {
  console.error(`gen-registry: ${e.message}`);
  process.exit(1);
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(root, "..");
const srcDir = path.join(root, "src");
const componentsDir = path.join(srcDir, "components");
const blocksDir = path.join(srcDir, "blocks");
const motionDir = path.join(srcDir, "motion");
const assetsDir = path.join(repo, "skills", "matter-ui", "assets");
const docsFile = path.join(srcDir, "generated", "docs.json");

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name) => {
  const i = argv.indexOf(name);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`${name} needs a value`);
  return v;
};
if (flag("--help") || flag("-h")) {
  console.log(`usage: node scripts/gen-registry.mjs [--out DIR] [--origin URL] [--check]
  --out DIR      write the registry here (default public/r)
  --origin URL   origin put into registryDependencies (default $MATTER_REGISTRY_ORIGIN, else https://matterui.dev)
  --check        fail if the output on disk differs from what would be written
The install test builds into a temp dir with --origin http://127.0.0.1:<port> and serves that dir at /r/.`);
  process.exit(0);
}
const check = flag("--check");
const outDir = path.resolve(option("--out") ?? path.join(root, "public", "r"));
const PRODUCTION_ORIGIN = "https://matterui.dev";
const origin = (
  option("--origin") ??
  process.env.MATTER_REGISTRY_ORIGIN ??
  (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : PRODUCTION_ORIGIN)
).replace(/\/+$/, "");

const norm = (f) => f.split(path.sep).join("/");
const rel = (f) => norm(path.relative(repo, f));
const collapse = (s) => s.replace(/\s+/g, " ").trim();
const fail = (msg) => { throw new Error(msg); };
const read = (f) => fs.readFileSync(f, "utf8");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ======================================================================== CSS reader */

/**
 * A small CSS reader: comments dropped, whitespace collapsed, strings and parentheses
 * respected (url(data:...;...) holds semicolons). Returns nodes:
 *   {k:"decl", prop, value} | {k:"rule", selector, nodes} | {k:"at", name, params, nodes|null}
 */
function parseCss(src, where) {
  let i = 0;
  const failAt = (m) => fail(`${where}:${src.slice(0, i).split("\n").length}: ${m}`);
  const skip = () => {
    for (;;) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src.startsWith("/*", i)) {
        const e = src.indexOf("*/", i + 2);
        if (e < 0) failAt("unterminated comment");
        i = e + 2;
      } else return;
    }
  };
  const prelude = () => {
    let out = "";
    let paren = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < src.length && src[j] !== c) j += src[j] === "\\" ? 2 : 1;
        out += src.slice(i, j + 1);
        i = j + 1;
        continue;
      }
      if (src.startsWith("/*", i)) {
        const e = src.indexOf("*/", i + 2);
        i = e < 0 ? src.length : e + 2;
        out += " ";
        continue;
      }
      if (c === "(") paren++;
      else if (c === ")") paren--;
      else if (paren <= 0 && (c === ";" || c === "{" || c === "}")) break;
      out += c;
      i++;
    }
    return collapse(out);
  };
  const list = (nested) => {
    const nodes = [];
    for (;;) {
      skip();
      if (i >= src.length) {
        if (nested) failAt("missing }");
        return nodes;
      }
      if (src[i] === "}") {
        if (!nested) failAt("unexpected }");
        i++;
        return nodes;
      }
      if (src[i] === ";") { i++; continue; }
      const head = prelude();
      const stop = src[i];
      if (stop === "{") {
        i++;
        const kids = list(true);
        if (head.startsWith("@")) {
          const m = /^@([\w-]+)\s*(.*)$/s.exec(head);
          nodes.push({ k: "at", name: m[1], params: m[2], nodes: kids });
        } else nodes.push({ k: "rule", selector: head, nodes: kids });
      } else {
        if (stop === ";") i++;
        if (head.startsWith("@")) {
          const m = /^@([\w-]+)\s*(.*)$/s.exec(head);
          nodes.push({ k: "at", name: m[1], params: m[2], nodes: null });
        } else {
          const c = head.indexOf(":");
          if (c < 0) failAt(`cannot read "${head}"`);
          nodes.push({ k: "decl", prop: head.slice(0, c).trim(), value: head.slice(c + 1).trim() });
        }
      }
    }
  };
  return list(false);
}

/** Split on top-level occurrences of `sep`, outside (), [] and strings. */
function splitTop(str, sep) {
  const parts = [];
  let depth = 0;
  let quote = "";
  let cur = "";
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (quote) {
      cur += c;
      if (c === "\\") cur += str[++i] ?? "";
      else if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    if (depth === 0 && c === sep) { parts.push(cur); cur = ""; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts;
}

/** Nodes -> the shape shadcn's `css` field takes. A key can appear once, so a repeat is an error. */
function toCssObject(nodes, where) {
  const obj = {};
  for (const n of nodes) {
    if (n.k === "decl") {
      if (n.prop in obj) fail(`${where}: "${n.prop}" is declared twice in one block; a registry css object holds it once`);
      obj[n.prop] = n.value;
    } else {
      const key = n.k === "rule" ? n.selector : `@${n.name}${n.params ? " " + n.params : ""}`;
      if (key in obj) fail(`${where}: "${key}" appears twice at the same level; a registry css object holds it once. Merge them in tokens.css or teach gen-registry.mjs`);
      obj[key] = n.nodes ? toCssObject(n.nodes, `${where} > ${key}`) : {};
    }
  }
  return obj;
}

/** The inverse, for compiling the shipped CSS with Tailwind in the cross-check. */
function cssObjectToText(obj, indent = "") {
  let out = "";
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string") out += `${indent}${k}: ${v};\n`;
    else if (k.startsWith("@") && Object.keys(v).length === 0 && /^@(import|custom-variant|plugin)/.test(k)) out += `${indent}${k};\n`;
    else out += `${indent}${k} {\n${cssObjectToText(v, indent + "  ")}${indent}}\n`;
  }
  return out;
}

/* ============================================================ the matter vocabulary */

const tokensText = read(path.join(assetsDir, "tokens.css"));
const tailwindText = read(path.join(assetsDir, "tailwind.css"));
const tokensCss = parseCss(tokensText, "tokens.css");
const depthImports = [...read(path.join(srcDir, "app.css")).matchAll(/@import "\.\/(depth-[\w-]+\.css)";/g)];
const depthCss = depthImports.flatMap(([, file]) => parseCss(read(path.join(srcDir, file)), file));
const tailwindCss = parseCss(tailwindText, "tailwind.css");

const matterUiVersion = /tokens\s*·\s*v([\d.]+)/.exec(tokensText)?.[1] ?? fail("tokens.css: no 'tokens · vX.Y' header to read the version from");

/** Every custom property tokens.css declares or reads, plus the ones tailwind.css reads. */
const tokenVars = new Set();
const declaredByTokens = new Set();
(function collectVars() {
  const walk = (nodes, into) => {
    for (const n of nodes) {
      if (n.k === "decl") {
        if (n.prop.startsWith("--")) { tokenVars.add(n.prop); into?.add(n.prop); }
        for (const m of n.value.matchAll(/var\(\s*(--[\w-]+)/g)) tokenVars.add(m[1]);
      } else if (n.nodes) walk(n.nodes, into);
    }
  };
  walk(tokensCss, declaredByTokens);
  walk(depthCss, null);
  walk(tailwindCss.filter((n) => !(n.k === "at" && n.name === "theme")), null);
  const theme = tailwindCss.find((n) => n.k === "at" && n.name === "theme" && n.params === "inline") ?? fail("tailwind.css: @theme inline block not found");
  for (const d of theme.nodes) if (d.k === "decl") for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) tokenVars.add(m[1]);
})();
for (const v of [...tokenVars]) if (v.startsWith("--matter-")) tokenVars.delete(v);
/** The shadcn variables Matte's block falls back from (var(--background, <calm value>)): a host's own, so never renamed to --matter-*. */
const SHADCN_BRIDGE = ["--background", "--foreground", "--card", "--muted-foreground", "--border", "--primary", "--primary-foreground", "--ring", "--radius"];
for (const v of SHADCN_BRIDGE) tokenVars.delete(v);
const tokenVarList = [...tokenVars].sort((a, b) => b.length - a.length);
const tokenVarRe = new RegExp(`(?<![\\w-])(${tokenVarList.map(esc).join("|")})(?![\\w-])`, "g");

/** --X -> --matter-X, wherever it appears in a piece of text. */
const renameVars = (text) => text.replace(tokenVarRe, (m) => `--matter-${m.slice(2)}`);

/* Tailwind theme keys. THEME_NS is longest-first so "inset-shadow" wins over "shadow" and "font-weight" over "font". */
const THEME_NS = ["default-transition", "inset-shadow", "font-weight", "container", "spacing", "radius", "shadow", "color", "text", "ease", "font"];
const SKIPPED_THEME_NS = new Set(["default-transition"]); // would change every host `transition` utility

/** @type {Map<string, Set<string>>} namespace -> base keys (the part before "--line-height" and the like) */
const themeKeys = new Map(THEME_NS.map((ns) => [ns, new Set()]));
/**
 * "ns:key" for keys tailwind.css never maps, found only because tokens.css redeclares a Tailwind theme variable
 * (ease-out, font-sans, font-mono). In code they are Matter UI's; in a sentence ("an ease-out tween") they are plain English.
 */
const impliedKeys = new Set();
/** [name, value] pairs of the mapping we ship, unprefixed: ["--color-canvas", "var(--canvas)"] */
const themeEntries = [];
const skippedThemeEntries = [];
(function collectTheme() {
  const theme = tailwindCss.find((n) => n.k === "at" && n.name === "theme" && n.params === "inline");
  for (const d of theme.nodes) {
    if (d.k !== "decl") continue;
    const ns = THEME_NS.find((x) => d.prop.startsWith(`--${x}-`)) ?? fail(`tailwind.css: theme key ${d.prop} is in a namespace gen-registry.mjs does not know; add it to THEME_NS`);
    if (SKIPPED_THEME_NS.has(ns)) { skippedThemeEntries.push(d.prop); continue; }
    themeKeys.get(ns).add(d.prop.slice(ns.length + 3).split("--")[0]);
    themeEntries.push([d.prop, d.value]);
  }
  // tokens.css also declares names Tailwind reads as theme variables without a mapping
  // (--font-sans, --font-mono, --ease-out): the gallery's utilities resolve to Matter UI's value, so map them too.
  for (const v of tokenVarList) {
    if (!declaredByTokens.has(v)) continue;
    const ns = THEME_NS.find((x) => v.startsWith(`--${x}-`));
    if (!ns || SKIPPED_THEME_NS.has(ns)) continue;
    const key = v.slice(ns.length + 3);
    if (themeKeys.get(ns).has(key)) continue;
    themeKeys.get(ns).add(key);
    impliedKeys.add(`${ns}:${key}`);
    themeEntries.push([v, `var(${v})`]);
  }
})();
const isMatterKey = (k) => k === "matter" || k.startsWith("matter-");
/** --ns-key -> --ns-matter-key (already-matter keys stay). */
const renameThemeName = (name) => {
  const ns = THEME_NS.find((x) => name.startsWith(`--${x}-`));
  const key = name.slice(ns.length + 3);
  return isMatterKey(key) ? name : `--${ns}-matter-${key}`;
};

/** Which utility prefixes read which theme namespace (Tailwind v4). */
const UTILITY_PREFIXES = {
  color: ["bg", "text", "border", "border-x", "border-y", "border-t", "border-r", "border-b", "border-l", "border-s", "border-e", "outline", "ring", "ring-offset", "inset-ring", "fill", "stroke", "accent", "caret", "decoration", "divide", "from", "via", "to", "placeholder", "shadow", "inset-shadow", "drop-shadow", "text-shadow"],
  spacing: ["p", "px", "py", "pt", "pr", "pb", "pl", "ps", "pe", "m", "mx", "my", "mt", "mr", "mb", "ml", "ms", "me", "w", "h", "size", "min-w", "min-h", "max-w", "max-h", "gap", "gap-x", "gap-y", "space-x", "space-y", "inset", "inset-x", "inset-y", "top", "right", "bottom", "left", "start", "end", "translate", "translate-x", "translate-y", "basis", "indent", "scroll-m", "scroll-mx", "scroll-my", "scroll-mt", "scroll-mr", "scroll-mb", "scroll-ml", "scroll-p", "scroll-px", "scroll-py", "scroll-pt", "scroll-pr", "scroll-pb", "scroll-pl", "border-spacing"],
  container: ["w", "min-w", "max-w", "basis", "columns"],
  text: ["text"],
  radius: ["rounded", "rounded-t", "rounded-r", "rounded-b", "rounded-l", "rounded-s", "rounded-e", "rounded-tl", "rounded-tr", "rounded-br", "rounded-bl", "rounded-ss", "rounded-se", "rounded-ee", "rounded-es"],
  shadow: ["shadow"],
  "inset-shadow": ["inset-shadow"],
  ease: ["ease"],
  font: ["font"],
  "font-weight": ["font"], // font-title, font-label: the role weights (R8)
};
/** prefix -> namespaces */
const prefixNs = new Map();
for (const [ns, prefixes] of Object.entries(UTILITY_PREFIXES)) for (const p of prefixes) prefixNs.set(p, [...(prefixNs.get(p) ?? []), ns]);

/**
 * A Tailwind class token -> the matter-prefixed one, or the token itself.
 * Handles variants (hover:, data-[x]:), the important mark, a leading minus and a /modifier.
 * Arbitrary values are left to renameVars.
 */
function renameClass(token, stats, prose = false) {
  const parts = splitTop(token, ":");
  let base = parts.pop();
  let bang = "";
  if (base.startsWith("!")) { bang = "!"; base = base.slice(1); }
  let tail = "";
  if (base.endsWith("!")) { tail = "!"; base = base.slice(0, -1); }
  let neg = "";
  if (base.startsWith("-")) { neg = "-"; base = base.slice(1); }
  const slash = splitTop(base, "/");
  const modifier = slash.length > 1 ? "/" + slash.slice(1).join("/") : "";
  const utility = slash[0];
  if (!/^[a-z][a-z0-9-]*$/.test(utility)) return token;
  for (let i = utility.indexOf("-"); i > 0; i = utility.indexOf("-", i + 1)) {
    const prefix = utility.slice(0, i);
    const key = utility.slice(i + 1);
    const nss = prefixNs.get(prefix);
    if (!nss || isMatterKey(key)) continue;
    const hit = nss.find((ns) => themeKeys.get(ns).has(key) && !(prose && impliedKeys.has(`${ns}:${key}`)));
    if (hit) {
      if (stats) stats.classes++;
      return [...parts, `${bang}${neg}${prefix}-matter-${key}${modifier}${tail}`].join(":");
    }
  }
  return token;
}

/** Rename inside one piece of source text. `mode`: "class" (string literals), "prose" (comments, JSX text). */
function renameText(text, mode, stats) {
  let out = text.replace(tokenVarRe, (m) => { if (stats) stats.vars++; return `--matter-${m.slice(2)}`; });
  if (mode === "class") return out.replace(/\S+/g, (tok) => renameClass(tok, stats));
  if (mode === "prose") {
    return out.replace(/\S+/g, (tok) => {
      const m = /^([`'"(]*)(.*?)([`'").,;:!?]*)$/s.exec(tok);
      return m[1] + renameClass(m[2], stats, true) + m[3];
    });
  }
  return out;
}

/* ================================================================== the CSS items */

/** Add .dark and .light to every selector that names a data-theme, so shadcn/next-themes hosts work. */
function aliasSelector(selector) {
  if (!selector.includes("data-theme")) return selector;
  return splitTop(selector, ",").map((raw) => {
    const part = raw.trim();
    if (part === '[data-theme="light"]') return `${part}, .light`;
    if (part === '[data-theme="dark"]') return `${part}, .dark`;
    if (part === "[data-theme]") return `${part}, .dark, .light`;
    if (part === ':root:not([data-theme="light"])') return ':root:not([data-theme="light"], .light)';
    if (!part.includes("data-theme")) return part;
    /* Device's Silver finish: light only, so it names the dark theme it steps aside for. */
    const not = /^(:root\[data-finish="silver"\]):not\((\[data-theme(?:="dark")?\])\)$/.exec(part);
    if (not) return `${not[1]}:not(${not[2]}, .dark${not[2] === "[data-theme]" ? ", .light" : ""})`;
    return fail(`tokens.css: the selector "${part}" mentions data-theme in a form gen-registry.mjs does not alias to .dark/.light; teach aliasSelector()`);
  }).join(", ");
}

/**
 * tokens.css -> two node lists. `shared` is everything but @layer base, with matter names, the
 * aliases, and color-scheme taken out. `scheme` is the color-scheme declarations that were taken
 * out, kept in the same nesting so base-styles can put them back. `base` is tokens.css's own @layer base.
 */
function splitTokens() {
  const scheme = [];
  const rewrite = (nodes, trail) => {
    const out = [];
    for (const n of nodes) {
      if (n.k === "decl") {
        if (n.prop === "color-scheme") continue;
        out.push({ ...n, prop: renameVars(n.prop), value: renameVars(n.value) });
      } else if (n.k === "rule") {
        const selector = aliasSelector(n.selector);
        const own = n.nodes.find((d) => d.k === "decl" && d.prop === "color-scheme");
        if (own) scheme.push({ trail, selector, value: own.value });
        out.push({ ...n, selector, nodes: rewrite(n.nodes, trail) });
      } else {
        out.push({ ...n, nodes: n.nodes ? rewrite(n.nodes, [...trail, n]) : n.nodes });
      }
    }
    return out;
  };
  const isBase = (n) => n.k === "at" && n.name === "layer" && n.params === "base";
  // Ship the same component rules as the gallery. The registry renames both
  // token variables and utility classes, including classes used as selectors.
  const shared = rewrite(tokensCss.filter((n) => !isBase(n)), []);
  // The shadcn CSS object can only hold one block per selector. Combine the
  // material and media wrappers shared by otherwise independent families.
  function appendRules(target, nodes) {
    for (const n of nodes) {
      if (n.k === "rule") n.selector = n.selector.replace(/\.([a-z][\w-]*)/g, (_, cls) => "." + renameClass(cls));
      const prev = n.nodes && target.find(t => n.k === t.k && (n.k === "rule"
        ? t.selector === n.selector : t.name === n.name && t.params === n.params));
      if (prev) appendRules(prev.nodes, n.nodes);
      else {
        if (n.nodes) {
          const children = n.nodes;
          n.nodes = [];
          appendRules(n.nodes, children);
        }
        target.push(n);
      }
    }
  }
  appendRules(shared, rewrite(depthCss, []));
  const base = tokensCss.filter(isBase);
  return { shared, scheme, base };
}

const split = splitTokens();

/** A rule list in tokens.css order with empty rules dropped. */
function prune(nodes) {
  return nodes
    .map((n) => (n.nodes ? { ...n, nodes: prune(n.nodes) } : n))
    .filter((n) => !(n.k !== "decl" && n.nodes && n.nodes.length === 0));
}

/* ---- the base item: tokens, material, theme names */

const sharedCss = prune(split.shared);
const baseCssObject = toCssObject(sharedCss, "tokens.css");
const themeVars = {};
for (const [name, value] of themeEntries) themeVars[renameThemeName(name).slice(2)] = renameVars(value);

/** Every class the shipped CSS defines on its own (.matter-glass...), found, not listed. */
const materialClasses = (() => {
  const found = new Set();
  const walk = (nodes) => {
    for (const n of nodes) {
      if (n.k === "rule") for (const m of n.selector.matchAll(/\.(matter-[\w-]+)/g)) found.add(m[1]);
      if (n.nodes) walk(n.nodes);
    }
  };
  walk(sharedCss);
  return [...found].sort();
})();
const materialRe = new RegExp(`(?<![\\w-])(${materialClasses.map(esc).join("|")})(?![\\w-])`);

/* ---- base-styles: tokens.css's @layer base + tailwind.css's, fonts, color-scheme */

function buildBaseStylesCss() {
  const css = {};
  css['@import "@fontsource/geist-sans/400.css"'] = {};
  css['@import "@fontsource/geist-sans/500.css"'] = {};
  css['@import "@fontsource/geist-sans/600.css"'] = {};
  css['@import "@fontsource/geist-mono/400.css"'] = {};
  // tailwind.css's html rule, minus the page colors: a shadcn host paints its own background and text.
  const twBase = tailwindCss.find((n) => n.k === "at" && n.name === "layer" && n.params === "base") ?? fail("tailwind.css: @layer base not found");
  const html = twBase.nodes.find((n) => n.k === "rule" && n.selector === "html") ?? fail("tailwind.css: @layer base html rule not found");
  const htmlDecls = html.nodes.filter((d) => d.k === "decl" && d.prop !== "background" && d.prop !== "color");
  const layer = {};
  layer.html = {};
  const tokensBase = split.base[0] ?? fail("tokens.css: @layer base not found");
  /* tailwind.css's nested-world rule: an element that sets a theme or a material sets the family again, so a part shown
     in another world takes that world's face. A host's .dark and .light set a theme too. */
  const nested = twBase.nodes.find((n) => n.k === "rule" && /^\[data-theme\],\s*\[data-material\]$/.test(n.selector)) ?? fail("tailwind.css: @layer base [data-theme], [data-material] rule not found");
  const rules = [
    ...tokensBase.nodes.filter((n) => n.k === "rule"),
    { k: "rule", selector: "html", nodes: htmlDecls },
    { k: "rule", selector: "[data-theme], [data-material], .dark, .light", nodes: nested.nodes.filter((d) => d.k === "decl") },
  ];
  for (const r of rules) {
    const decls = toCssObject(r.nodes.map((d) => ({ ...d, prop: renameVars(d.prop), value: renameVars(d.value) })), `@layer base ${r.selector}`);
    layer[r.selector] = { ...(layer[r.selector] ?? {}), ...decls };
  }
  css["@layer base"] = layer;
  // color-scheme, back under the same selectors and media queries the tokens use
  for (const s of split.scheme) {
    let target = css;
    for (const at of s.trail) {
      const key = `@${at.name} ${at.params}`.trim();
      target = target[key] ??= {};
    }
    (target[s.selector] ??= {})["color-scheme"] = s.value;
  }
  return css;
}
const baseStylesCss = buildBaseStylesCss();

/* ====================================================================== the sources */

const docs = JSON.parse(read(docsFile));
const stems = Object.keys(docs).sort();
/** The blocks: every file in src/blocks, each a whole screen that imports only components and the motion engine. */
const blockNames = fs.existsSync(blocksDir) ? fs.readdirSync(blocksDir).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort() : [];

/** The worlds that can have a body of their own (Press's lives in the contract), and a body's path under src/. */
const BODY_WORLDS = ["flat", "device", "plain", "rack", "heat", "matte"];
const BODY_FILE = new RegExp(`^worlds\\/(${BODY_WORLDS.join("|")})\\/([\\w-]+)\\.tsx$`);
const worldsDir = path.join(srcDir, "worlds");

/** A comment names a body by its source path (worlds/flat/button.tsx); in a host it is bodies/button.flat.tsx. */
const hostBodyPaths = (text) =>
  text.replace(/(?<![\w/])(src\/)?worlds\/([\w-]+|<\w+>)\/([\w-]+|<\w+>)\.tsx/g, (_, src, world, part) => `${src ? "src/components/" : ""}bodies/${part}.${world}.tsx`);

/** Where a source file lands in a host, relative to the host's src/ (or root). */
function targetOf(file) {
  const r = norm(path.relative(srcDir, file));
  if (r === "components/glide.tsx") return "lib/matter/glide.tsx";
  // No React in it, so it ships as .ts without "use client": a Next.js server component can fetch with it.
  if (r === "components/shopify.tsx") return "lib/matter/shopify.ts";
  if (r === "components/shopify-cart.tsx") return "lib/matter/shopify-cart.tsx";
  if (r.startsWith("blocks/")) return `components/matter-blocks/${r.slice("blocks/".length)}`;
  // A world's body (src/worlds/<world>/<part>.tsx) lands where it always has in a host: components/matter/bodies/<part>.<world>.tsx.
  const body = BODY_FILE.exec(r);
  if (body) return `components/matter/bodies/${body[2]}.${body[1]}.tsx`;
  if (r.startsWith("components/")) return `components/matter/${r.slice("components/".length)}`;
  if (r.startsWith("motion/")) return `lib/matter/motion/${r.slice("motion/".length)}`;
  return fail(`${rel(file)}: only src/components, src/blocks and src/motion can be shipped`);
}

/** Which item a source file belongs to. */
function itemOf(file) {
  const r = norm(path.relative(srcDir, file));
  if (r.startsWith("motion/")) return "motion";
  if (r === "components/agent-glyphs.ts") return "agent-mark";
  // A body (proposals/worlds.md, Bodies) ships inside the part it is named after: worlds/flat/switch.tsx is the switch's.
  const body = BODY_FILE.exec(r);
  if (body) return body[2];
  const m = /^(?:components|blocks)\/([\w-]+)\.tsx$/.exec(r);
  if (!m) return fail(`${rel(file)}: not a component or block file`);
  return m[1];
}

function resolveLocal(spec, fromFile) {
  const base = spec.startsWith("@/") ? path.join(srcDir, spec.slice(2)) : path.resolve(path.dirname(fromFile), spec);
  for (const cand of [base, `${base}.tsx`, `${base}.ts`, path.join(base, "index.tsx"), path.join(base, "index.ts")]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
  }
  return fail(`${rel(fromFile)}: cannot resolve the import "${spec}"`);
}

const isLocalSpec = (s) => s.startsWith("@/") || s.startsWith("./") || s.startsWith("../");
const packageOf = (s) => (s.startsWith("@") ? s.split("/").slice(0, 2).join("/") : s.split("/")[0]);

/** Edits are [start, end, text], applied last to first. */
const applyEdits = (text, edits) => edits.sort((a, b) => b[0] - a[0]).reduce((t, [s, e, r]) => t.slice(0, s) + r + t.slice(e), text);

/** Every comment range in a parsed file. */
function commentRanges(sf) {
  const seen = new Map();
  const add = (list) => { for (const r of list ?? []) seen.set(r.pos, r); };
  const walk = (node) => {
    add(ts.getLeadingCommentRanges(sf.text, node.pos));
    add(ts.getTrailingCommentRanges(sf.text, node.end));
    for (const c of node.getChildren(sf)) walk(c);
  };
  walk(sf);
  return [...seen.values()];
}

/**
 * The parts of a parsed file that can hold class names or custom property names: [start, end, mode].
 * "class" is a string or template literal (whitespace-separated class tokens), "prose" is a comment or JSX text.
 */
function textPieces(sf, skip = new Set()) {
  const out = [];
  const lit = (node, from, to) => {
    if (skip.has(node)) return;
    const start = node.getStart(sf) + from;
    const end = node.getEnd() - to;
    if (end > start) out.push([start, end, "class"]);
  };
  const walk = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateTail(node)) lit(node, 1, 1);
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node)) lit(node, 1, 2);
    else if (node.kind === ts.SyntaxKind.JsxText) out.push([node.getStart(sf), node.getEnd(), "prose"]);
    ts.forEachChild(node, walk);
  };
  walk(sf);
  for (const c of commentRanges(sf)) out.push([c.pos, c.end, "prose"]);
  return out;
}

/* ---- the patches: exact anchors, so a change in the source fails loudly */

/** Token values the server render falls back on, from tokens.css's own :root block. */
function ssrValues(names) {
  const rootBlock = tokensCss.find((n) => n.k === "rule" && n.selector === ":root") ?? fail("tokens.css: no :root block");
  const out = {};
  for (const name of names) {
    const d = rootBlock.nodes.find((x) => x.k === "decl" && x.prop === name) ?? fail(`motion/tokens.ts reads ${name}, but tokens.css's :root block does not define it`);
    out[name] = d.value;
  }
  return out;
}

const PATCHES = {
  "motion/tokens.ts": [
    {
      why: "readLocked runs while a client component renders on the server (Next.js), where there is no document. Fall back to the values tokens.css ships.",
      find: "function computed(name: string): string {\n  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();\n}",
      replace: (text) => {
        const names = [...new Set([...text.matchAll(/"(--[\w-]+)"/g)].map((m) => m[1]))];
        const values = ssrValues(names);
        const lines = Object.entries(values).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
        return (
          "/** What tokens.css ships, for a render with no document (a server). The browser reads the real values. */\n" +
          `const SERVER_VALUES: Record<string, string> = {\n${lines.join("\n")}\n};\n\n` +
          "function computed(name: string): string {\n" +
          '  if (typeof document === "undefined") return SERVER_VALUES[name] ?? "";\n' +
          "  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();\n}"
        );
      },
    },
  ],
};

/** The defines vite.config.ts injects into the gallery, which a host does not have. */
const DEFINES = { __MATTER_UI_VERSION__: JSON.stringify(matterUiVersion) };

/**
 * Analyse and transform one source file.
 * Returns { text, imports: [{spec, file?}], stats, usesMatter }.
 */
function transformFile(file, targets, source) {
  const key = norm(path.relative(srcDir, file));
  let text = source ?? read(file);
  for (const p of PATCHES[key] ?? []) {
    if (!text.includes(p.find)) fail(`${rel(file)}: the patch anchor moved (${p.why}). Update PATCHES in gen-registry.mjs, or move the fix into the source.`);
    const replacement = p.replace(text);
    text = text.replace(p.find, () => replacement);
  }
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

  const edits = [];
  const imports = [];
  const stats = { vars: 0, classes: 0 };
  const specNodes = new Set();

  const specifier = (node) => {
    specNodes.add(node);
    const spec = node.text;
    if (!isLocalSpec(spec)) { imports.push({ spec }); return; }
    const resolved = resolveLocal(spec, file);
    const to = targets.get(resolved) ?? fail(`${rel(file)}: imports ${rel(resolved)}, which is not shipped`);
    let r = norm(path.relative(path.dirname(targetOf(file)), to)).replace(/\.(tsx?|mts)$/, "").replace(/\/index$/, "");
    if (!r.startsWith(".")) r = "./" + r;
    imports.push({ spec, file: resolved });
    edits.push([node.getStart(sf) + 1, node.getEnd() - 1, r]);
  };

  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifier(node.moduleSpecifier);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      specifier(node.arguments[0]);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      specifier(node.argument.literal);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  for (const [start, end, mode] of textPieces(sf, specNodes)) {
    const before = sf.text.slice(start, end);
    const after = renameText(mode === "prose" ? hostBodyPaths(before) : before, mode, stats);
    if (after !== before) edits.push([start, end, after]);
  }

  // asChild: shadcn's CLI rewrites a written asChild attribute into Base UI's render prop whenever the host's
  // style starts with "base-" (the default of `shadcn init`). These files use Radix, which has no render prop, so
  // the attribute is spread in from a constant, which the CLI does not look at.
  let usesAsChild = false;
  const asChildWalk = (node) => {
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === "asChild") {
      usesAsChild = true;
      const init = node.initializer;
      if (!init) edits.push([node.getStart(sf), node.getEnd(), "{...asChildProps}"]);
      else if (ts.isJsxExpression(init) && init.expression?.kind === ts.SyntaxKind.TrueKeyword) edits.push([node.getStart(sf), node.getEnd(), "{...asChildProps}"]);
      else if (ts.isJsxExpression(init) && init.expression) edits.push([node.getStart(sf), node.getEnd(), `{...{ asChild: ${init.expression.getText(sf)} }}`]);
      else fail(`${rel(file)}: asChild with a string value; gen-registry.mjs cannot spread that`);
    }
    ts.forEachChild(node, asChildWalk);
  };
  asChildWalk(sf);
  if (usesAsChild) {
    const lastImport = sf.statements.filter(ts.isImportDeclaration).pop() ?? fail(`${rel(file)}: uses asChild but has no import to put the constant after`);
    edits.push([
      lastImport.getEnd(),
      lastImport.getEnd(),
      "\n\n/* Radix's asChild, spread in: shadcn's CLI rewrites a written asChild to Base UI's render prop in base-* hosts. */\nconst asChildProps = { asChild: true } as const;",
    ]);
  }

  // identifiers vite.config.ts defines
  const defineWalk = (node) => {
    // Own keys only: `in` also matches Object.prototype names, and n.toLocaleString() shipped as the native function's source.
    if (ts.isIdentifier(node) && Object.hasOwn(DEFINES, node.text)) edits.push([node.getStart(sf), node.getEnd(), DEFINES[node.text]]);
    ts.forEachChild(node, defineWalk);
  };
  defineWalk(sf);

  // Overlap check, then apply.
  const sorted = [...edits].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sorted.length; i++) if (sorted[i][0] < sorted[i - 1][1]) fail(`${rel(file)}: two edits overlap at offset ${sorted[i][0]}`);
  text = applyEdits(text, edits);
  if ((targets.get(file) ?? file).endsWith(".tsx")) text = `"use client";\n\n${text}`;
  // The shipped copy must still parse: a bad edit here once shipped a chart that no host could compile.
  const reparsed = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  for (const d of reparsed.parseDiagnostics ?? []) fail(`${rel(file)}: the shipped copy does not parse at ${d.start}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);

  const usesMatter = stats.vars + stats.classes > 0 || materialRe.test(text);
  return { text, imports, stats, usesMatter };
}

/* ============================================================== item copy (plain words) */

/**
 * The description and the docs line the shadcn CLI prints after an install. Plain words,
 * short sentences, no em dashes. A missing entry fails the build, so a new component gets words.
 */
const COPY = {
  /* Device's own parts (proposals/worlds.md, Depth): each needs data-material="device" on <html>; its page says so. */
  "agent-indicator": {
    title: "Agent indicator",
    description: "What an agent is doing, in hardware: a seven-segment chase for thinking, a tuner for searching, stereo meters for reading, a dot matrix for reasoning, step lights for running and tape reels for writing, each moving only while tokens arrive. A Device part.",
    docs: "Needs data-material=\"device\" on <html>. Pass the phase and it crossfades between mechanisms; pass paused to hold it. Under reduced motion each holds one frame. It says the phase in words for a screen reader.",
  },
  "copy-button": {
    title: "Copy button",
    description: "A key that copies a command, beside the line that shows it. Under Device the line is LCD glass whose glyphs decode back in a wave; under Flat it is a white pill whose line swaps to Copied to clipboard. A Device and Flat part.",
    docs: "Needs data-material=\"device\" or \"flat\" on <html>. Pass the text to copy; it says Copied for a moment and goes back. Under reduced motion the line changes at once.",
  },
  "tape-progress": {
    title: "Tape progress",
    description: "Progress that eases in on a critically damped spring. Under Device, two tape reels: the supply empties and the take-up fills, each turning at the speed the tape's constant pace gives its radius. Under Flat, a large percentage over a fat ink pill on white paper. A Device and Flat part.",
    docs: "Needs data-material=\"device\" or \"flat\" on <html>. The same props as Progress (label, value, max, status), with message and an optional action at the foot. Under reduced motion it jumps to the value.",
  },
  "seven-segment": {
    title: "Seven-segment readout",
    description: "A figure or a count on seven-segment digits behind LCD glass, each digit's segments lit from the ink and fading like phosphor when they change. A Device part.",
    docs: "Needs data-material=\"device\" on <html>. Pass a value and the digits; a change rolls the segments on the instant tier. Under reduced motion they switch at once.",
  },
  /* Flat's own parts (skills/matter-ui/taste/matter-principles.md, Flat): each needs data-material="flat" on <html>; its page says so. */
  poll: {
    title: "Poll",
    description: "A question for your readers, its choices as pills, with everyone's share as a bar and the total votes as one large figure once they vote. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass the question and choices; choosing one reveals or moves your vote and announces the share in words. Under reduced motion the bars land at once.",
  },
  streak: {
    title: "Streak",
    description: "How long a run has lasted, such as a weekly letter sent or days read: the count as one large figure and a pill for each week or day, each a step warmer, with the current one outlined until it is logged. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass the slots and unit; mark the latest slot current so readers can toggle it. Under reduced motion the count and pill update at once.",
  },
  kudos: {
    title: "Kudos",
    description: "A way for readers to cheer a post, up to five times each: a pill whose heart fills in ink and a +N that rises. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass count and subject; one more at the cap clears the reader's kudos. Under reduced motion nothing springs or floats and the count updates at once.",
  },
  "fling-ruler": {
    title: "Fling ruler",
    description: "A ruler of ticks and numbers under a fixed needle that you drag and fling: it coasts, slows and lands on a whole unit, and gives like a rubber band past either end. The number it reads stands above it as one large light figure. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass label, unit, min, max and a value or defaultValue; onChange fires as the needle crosses units and onCommit once at rest. Arrow keys move one unit. Under reduced motion there is no coast and the ruler lands on the unit at once.",
  },
  "scrub-wave": {
    title: "Scrub wave",
    description: "A waveform drawn from a seed that you drag or tap to scrub, the played part in ink and the rest in grey, with a play button that runs a tiny built-in tone sequence and the time as one figure. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass label, seed and length; scrubbing while playing seeks. Nothing sounds before a press on Play, and sound={false} keeps it silent. Under reduced motion playback and scrubbing continue.",
  },
  "card-toss": {
    title: "Card toss",
    description: "A stack of photo cards drawn inline that you throw off the top with a flick: the card tilts with the drag, the next one rises, a short pull springs back, Undo brings the last one back and Shuffle again deals them anew. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass cards (id, title, tone) or use the five defaults; arrow keys throw and Escape undoes. Under reduced motion cards land at once.",
  },
  "reaction-bar": {
    title: "Reaction bar",
    description: "Quick reactions to a post, each a pill with a symbol and its count, outlined until a reader chooses it and tinted once they have. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass subject and optional items; choosing a reaction tints it and announces the updated count once. Under reduced motion nothing springs or floats.",
  },
  "reading-progress": {
    title: "Reading progress",
    description: "How far a reader is through a long post, chapter by chapter: the percent read as one large figure, the time left, and a bar of chapters to jump between. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass title and chapters; choosing a chapter jumps to it and announces the progress once.",
  },
  "goal-ring": {
    title: "Goal ring",
    description: "Progress toward one goal you can count, such as books read this year: a ring that fills, the count inside it as one large figure, and round − and + keys. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass title, target and unit; the circular − and + keys step the ring and announce progress once.",
  },
  /* Heat's own parts (proposals/heat.md; taste/matter-principles.md, Heat): each needs data-material="heat" on <html>; its page says so. */
  "pursuit-meter": {
    title: "Pursuit meter",
    description: "Heat's pursuit condition and bounty readout on a striped black slab framed by corner brackets, with a 16-dash amber meter and status in words. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Pass level from 1 to 5 and bounty; Cooldown and Raise heat step the condition and announce it once.",
  },
  "lap-timer": {
    title: "Lap timer",
    description: "A street-racing lap clock and sector split slab framed by corner brackets and hazard stripes, with amber-bracketed sector rows and Start, Record split and Reset keys. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Starts paused with reference splits; press Start lap to run the clock or Record split to log the next sector.",
  },
  "tune-menu": {
    title: "Tune menu",
    description: "A keyboard-driven street-racing tuning and settings slab with hazard-stripe bands, amber corner brackets and chevrons on the active row, dashed balance bars and keycap hints. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Drive rows with Up and Down arrows, tune levels or cycle presets with Left and Right arrows, or drag along any dash bar.",
  },
  /* Rack's own parts (proposals/rack.md; taste/matter-principles.md, Rack): each needs data-material="rack" on <html>; its page says so. */
  "clip-launcher": {
    title: "Clip launcher",
    description: "An Ableton-style Session View clip grid with color-coded tracks, seeded clip waveforms, empty stop slots, and Master scene launch buttons. A Rack part.",
    docs: "Needs data-material=\"rack\" on <html>. Click any clip to launch or stop it on the frame, or trigger a Master scene row to fire every track at once.",
  },
  "device-rack": {
    title: "Device rack",
    description: "An Audio Effect Rack module with color-coded rotary macro dials supporting vertical pointer drag, keyboard steps, a device bypass toggle, and instant preset recall. A Rack part.",
    docs: "Needs data-material=\"rack\" on <html>. Drag vertically on any dial, step with arrow keys, double-click to reset to default, or switch presets in the title bar.",
  },
  "step-sequencer": {
    title: "Step sequencer",
    description: "A step sequencer: lanes of steps to toggle and a Play / Stop playhead. Under Rack a colorful 8-step drum and bass grid with pattern presets; under Flat a monochrome grid of soft squares on white paper with the tempo as its figure. A Rack and Flat part.",
    docs: "Needs data-material=\"rack\" or \"flat\" on <html>. Starts stopped; click any step to toggle it, or press Play to step the playhead across the pattern.",
  },
  /* Press's own parts (plans/024, Press; taste/matter-principles.md, Press): tactile warm-stone product/deploy controls. */
  "deploy-status": {
    title: "Deploy status",
    description: "A tactile deployment pipeline where reached stages rise as stone blocks out of a recessed tray and pending stages stay flush, with Rebuild and Promote keys. A Press part.",
    docs: "Uses Press's default warm-stone materials (no data-material attribute needed). Click any stage or use Rebuild and Next stage to step the pipeline.",
  },
  "env-switch": {
    title: "Environment switch",
    description: "A tactile environment selector lifting Production, Preview or Development out of a recessed stone tray beside its host readout and cut-in load slot. A Press part.",
    docs: "Uses Press's default warm-stone materials. Select an environment to update the host, region, latency and cut-in load slot.",
  },
  "release-rail": {
    title: "Release rail",
    description: "Recent deploys resting quietly inside one recessed stone tray where only the selected release lifts up as a raised block, with a Promote to live key. A Press part.",
    docs: "Uses Press's default warm-stone materials. Select any older release to inspect its build duration and promote it to live.",
  },
  /* World-native agentic parts (2026-11-22): one signature agentic component built in each world's own materials. */
  "autonomy-gate": {
    title: "Autonomy gate",
    description: "A tactile agent autonomy selector, cut-in session budget slot and queued action approval gate on warm stone. A Press part.",
    docs: "Uses Press's default warm-stone materials. Pick Observe, Confirm or Autonomous in the recessed tray and allow or hold queued actions.",
  },
  "press-loader": {
    title: "Press loader",
    description: "Four tactile warm-stone agentic loaders built from Press trays, carved slots and top-lit blocks (keys, carriage, steps and draft). A Press part.",
    docs: "Uses Press's default warm-stone materials. Pick variant (keys, carriage, steps, draft) or pass phase, with size=\"sm\" for inline rows and paused tied to your live stream.",
  },
  "context-budget": {
    title: "Context budget",
    description: "A framed Flat paper (or ink) context window picker pairing a 28px standing percentage, one ink bar and plain source rows. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass title, sources and capacity; tapping any source tag attaches or excludes it.",
  },
  "checkpoint-rewind": {
    title: "Checkpoint rewind",
    description: "An agent's turns as checkpoints, a line each on one Flat paper, and a Now line you pull back up through them: a figure says how many turns a rewind undoes, each turn it passes turns muted and struck through and turns its mark back, the turn it lands on takes the one tint, the footer names what comes back, and Rewind and Redo apply it. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass checkpoints oldest first; drag Now or use the arrow keys on it, then restore on onRewind and reapply on onRedo.",
  },
  "agent-swarm": {
    title: "Agent swarm",
    description: "One question fanned out to parallel agents, a line each on one Flat paper: reports lift off into the findings below, a claim two agents back rises to the top in full ink, pointing at a finding lights its agents, a looping agent says so and offers Stop, and Answer now previews who it stops before it answers. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass agents and findings from your run, stop an agent on onStop and answer on onAnswer by setting answer; reports fly from an agent's line to its finding as new ids appear in a finding's by.",
  },
  "worktree-merge": {
    title: "Worktree merge",
    description: "Parallel agent worktrees landing on one branch, a line each on one Flat paper: an overlap opens in place with a two-line diff and a previewed fix, and holding the merge pulls the rows together into one stacked commit. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass worktrees from your agents and re-run one on onResolve; hold the pill by pointer, touch, or Space/Enter to merge, and press the commit to fan its worktrees out.",
  },
  "hold-confirm": {
    title: "Hold to confirm",
    description: "A framed Flat paper publishing card where holding the pill fills one ink bar alongside a live 28px percentage readout, then settles with one-tap Undo. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Hold the pill by pointer, touch, or Space/Enter to confirm, release early to rewind, or tap Undo once complete.",
  },
  "agent-run": {
    title: "Agent run",
    description: "A framed Flat paper card showing an editorial assistant turn from plain steps to streamed prose with a collapsible step toggle and one-tap replay. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Tap Run again to step through the turn and stream the draft, or fold steps behind Hide steps.",
  },
  "toast-stack": {
    title: "Toast stack",
    description: "Stacked Flat paper notices that tuck behind the newest card and fan out smoothly on hover, focus, or tap. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Hover or tap Fan out to spread notices apart, dismiss individual items, or add fresh notices to the deck.",
  },
  "crew-status": {
    title: "Crew status",
    description: "A crew's roster by urgency: the agent that needs you is one lifted row with its question and Deny and Allow, the rest are quiet rows with a glyph, name, activity, time and a status icon. A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass agents with their state, line, time and question, and handle onAnswer.",
  },
  "crew-run": {
    title: "Crew run",
    description: "One agent's run: the answer in ink, and its steps folded into one grey line (4 steps · 1m 12s) that opens on demand. Stop shows only while it works. A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Controlled: pass state, elapsed, steps and answer, and handle onStop. Escape stops a working run.",
  },
  "crew-approval": {
    title: "Crew approval",
    description: "An agent asking before it runs a command: the command, who asked in its hue, the risk in warning's words, and Deny, Always allow and Allow once in the pop. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Controlled: pass answer and handle onAnswer (null is Undo). Escape denies.",
  },
  "crew-swarm": {
    title: "Crew swarm",
    description: "A crew of agents on one task: a row and a bar per agent in its own hue, its status with the working wave, and the tasks done as the figure. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Controlled: pass each member's state, line and progress, and done of total.",
  },
  "crew-context": {
    title: "Crew context",
    description: "A crew's context window: the percent as the one figure, one bar of the sources, the parts listed in grey under it, and Compact on hover or focus. A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass sources with tokens and the window's limit, and onCompact to show Compact.",
  },
  "crew-changes": {
    title: "Crew changes",
    description: "The files a crew changed: each name in ink with its folder in grey, +/− counts, Undo per file on hover or focus, and a footer with the count, Undo all and Keep. A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass files in the order saved, and handle onUndo, onUndoAll and onKeep.",
  },
  "crew-composer": {
    title: "Crew composer",
    description: "Asking a crew for something: the ask is the loud thing, with quiet context chips, a ghost model picker and Send with ⌘↵. A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Controlled: pass value and onValueChange, and handle onSend. ⌘↵ sends.",
  },
  "agent-status": {
    title: "Agent status",
    description: "An agent's run on one Flat paper: the task and its state in words, the time live as a 44px figure, what it is doing now, three phase pills and only the actions that apply (Run, Stop, Allow, Try again). A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Controlled: pass state, step and tokens, and handle onRun, onStop and onAllow. Escape stops a live run.",
  },
  "prompt-box": {
    title: "Prompt box",
    description: "An agent prompt composer on one white Flat paper: optional removable file context chips above a clean borderless field, a quiet model pill switch on the bottom left, and one circular ink send/stop button. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass models, optional context chips, running, onSubmit and onStop; Enter sends and Shift+Enter adds a newline.",
  },
  "tool-connectors": {
    title: "Tool connectors",
    description: "An agent's connected apps and MCP tools on one white Flat paper: monochrome vector app logos (GitHub, Linear, Figma, Slack, Postgres, Notion, Terminal, Browser) paired with Flat's over-centre Switch and a live connected count. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass items ({ id, brand?, logo?, name, scope?, connected?, disabled? }[]); control connectedIds/onConnectedChange if needed.",
  },
  "agent-diff": {
    title: "Agent diff",
    description: "Compact file changes and monochrome diff review on one white Flat paper: touched files with tabular + / - line counts, expandable monochrome diff wells, and optional Revert and Apply actions. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass files ({ id, path, added, removed, lines? }[]); wire onApply/onRevert/applied when reviewing a patch.",
  },
  "tool-use": {
    title: "Tool use",
    description: "A run of agent tool calls on one white Flat paper, each anchored by a monochrome vector app logo (GitHub, Linear, Figma, Slack, Postgres, Terminal, Browser, Notion) in a pill badge that flips to full ink while running, with expandable call payloads. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass items with brand (built-in monochrome logo) or custom logo, tool, action, status and optional detail.",
  },
  "agent-timeline": {
    title: "Agent timeline",
    description: "A vertical step-by-step timeline of an agent's run on one white Flat paper: 24px step circles (checked grey bubble once done, ink while active, quiet outline ahead) on an ink progress rail, with expandable step notes. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass title and steps ({ id, title, summary?, status, time?, detail? }[]).",
  },
  "activity-timeline": {
    title: "Activity timeline",
    description: "A chronological Flat timeline for release changelogs, deploys, PR merges, and studio audit streams on pure white paper: 1px hairline rail, pure-white bordered icon tiles with color inside only (zero dots, zero duotone), interactive kind filters, and expandable receipts with copyable SHAs. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass events ({ id, group, kind, title, actor, time, status?, brand?, detail?, command?, sha? }[]), optional filterable and density (\"comfortable\" | \"compact\").",
  },
  "agent-usage": {
    title: "Agent usage",
    description: "An agent usage and quota card on one white Flat paper: a period switcher beside the title, percentage used as a rolling standing figure, one ink pill bar (warning in danger at 90%+), a reset line and quiet breakdown rows. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass windows ({ id, label, usedPct, summary, reset?, items }[]); control windowId/onWindowChange if needed.",
  },
  "subscribe-pill": {
    title: "Subscribe pill",
    description: "A newsletter or waitlist sign-up on one white Flat pill: an email field beside an ink submit pill that morphs on Flat's expressive spring into a confirmation line and a self-drawing check circle. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass placeholder, actionLabel, confirmedLabel and onSubscribe(email); invalid addresses show one quiet line underneath.",
  },
  "plan-card": {
    title: "Plan card",
    description: "A calm pricing card on one white Flat paper: the plan name beside a Monthly/Yearly segmented pill, the price as the standing rolling figure, a short list of included lines and one ink action pill. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass name, monthlyPrice, optional yearlyPrice, features and onSelect(billing); control billing/onBillingChange to link two cards.",
  },
  compare: {
    title: "Compare",
    description: "A before-and-after visual comparison on one white Flat paper: two layered frames separated by a crisp seam and a scrubbable ink handle, with quiet corner pills that step out of the way before the divider reaches them. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass before and after React nodes with beforeLabel and afterLabel; pass value and onValueChange to control the divider.",
  },
  "audio-player": {
    title: "Audio player",
    description: "A compact audio player on one white Flat paper: an ink Play/Pause circle, track title, tabular elapsed and total time, and a scrubbable bar waveform in ink over grey bubbles. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass title, subtitle?, src? or length + peaks?; pass playing/onPlayingChange and currentTime/onTimeChange to control playback.",
  },
  calendar: {
    title: "Calendar",
    description: "A timeslot booking calendar on one white Flat paper: open days in the ink, unavailable days quiet, the chosen day in an ink circle, and that day's timeslots as grey bubble pills that turn ink when picked; confirming turns the paper into the booked time as the standing figure. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass availability ({ date: 'YYYY-MM-DD', slots: string[] }[]) and handle onBook; pass day/onDayChange and slot/onSlotChange to control selection.",
  },
  "vu-meter": {
    title: "VU meter",
    description: "A level meter for a mic check on white Flat paper: the level as the large figure, its meaning in words, and a pill bar per channel with a peak mark that holds and falls, on the VU standard's ballistics. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Feed levels (linear amplitude per channel, 1 reads 0 dB) as often as you measure; the meter does the ballistics. Under reduced motion it shows each level at once.",
  },
  knob: {
    title: "Knob",
    description: "A detented control as a pill slider on white Flat paper, for a value a preset recalls: its name and value over a grey track with an ink fill and a paper thumb, on a linear or log taper, bipolar for a gain. A recalled value glides into place; the hand's lands at once. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass label, min, max, detents, taper?, bipolar?, format? and value with onValueChange; onSettle says a glided value has landed.",
  },
  fader: {
    title: "Fader",
    description: "A mixer channel's level as a fat vertical pill on white Flat paper: the ink fill is the level, the level in decibels above it, the name under it. Outside values glide on a motor while the hand's land at once; 0 dB catches the hand. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. value is the travel, 0 to 100 (75 is 0 dB), with onValueChange; onHoldChange says when a hand takes it, and owner says Auto or Yours.",
  },
  "dither-card": {
    title: "Dither cards",
    description: "A row of project cards on Flat's grey ground, each a white paper with a creature (a butterfly, a jellyfish, a bloom) in three-tone ordered dither drawn in the ink. Nothing moves on its own: the card under the hand lifts and its picture quickens, a press rings out. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html> and WebGL (without it the picture is the paper). Pass projects ({ id, title, line, year?, href, creature }) and, to feature one, active.",
  },
  "gradient-keys": {
    title: "Gradient keys",
    description: "A cover picker on white Flat paper: one live long exposure of streaks in the chosen cover's five colour stops, its name as the figure, and a swatch circle per cover. Nothing moves until a hand does; a new cover runs out along the streaks. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html> and WebGL (it falls back to a still gradient). Pass covers ({ id, name, line?, stops: five colours dark to light, seed? }) and value with onValueChange, or defaultValue.",
  },
  ticker: {
    title: "Ticker",
    description: "Notifications on one white Flat pill that types each message as it arrives, with the count and two grey circles to step through the queue; a long message slides with its caret and glides back. Warnings and alerts lead with words. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass messages ({ id, text, tone? }) oldest first and append as they arrive; messages there at mount show whole. Hover or focus holds it.",
  },
  "agent-mark": {
    title: "Agent mark",
    description: "Depth's eight agent glyphs (Vesper, Oriel, Rill, Admiral, Crocus, Moss, Dawn, Equinox), each in its own traditional Japanese colour with a three-stop gradient, top sheen from 24px up, 16% wash below 24px, and six states (idle, thinking, working, waiting, done, sorry). A Depth part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass agent, size (16 to 112), and state; pass decorative when the agent's name already sits beside it.",
  },
  "agent-shapes": {
    title: "Agent shapes",
    description: "Depth's AgentMark following an agent's run on white paper with the step in one sentence and short progress pills (or Device's dot-matrix screen under Device). A Depth and Device part.",
    docs: "Needs data-material=\"flat\" on <html> (or data-material=\"device\" for the dot-matrix screen). Pass phase, a label sentence, and step and steps for the pills; tie paused to your run so the mark moves only while the work does.",
  },
  "assistant-status": {
    title: "Assistant status",
    description: "One white Flat pill saying what a writing assistant is doing: an ink circle with a moving glyph per phase (thinking, searching, reading, weighing, checking, writing) and the phase in words. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass phase and detail, and tie paused to your stream so the glyph moves only while tokens arrive.",
  },
  "working-loader": {
    title: "Working loader",
    description: "Four Flat ways to say an assistant is working (shimmering words, a wave of squares, a stepping arc, typing pills), with what it is doing and how long. No dots. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pick variant, pass label, and tie paused to your stream; pass seconds to show a time you keep.",
  },
  "magnetic-button": {
    title: "Magnetic button",
    description: "A Flat ink pill with a little gravity: it leans toward a pointer that comes near on the responsive spring and springs home on Flat's expressive spring. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Use it for the one action a page is for; pressed makes it a toggle, strength and reach set the pull.",
  },
  "spotlight-card": {
    title: "Spotlight card",
    description: "A Flat paper with one large figure and a grey bubble that rides under the pointer, held in so the paper keeps its white rim; cards in a SpotlightGroup share one pointer. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Wrap cards in SpotlightGroup so the bubble crosses from one to the next.",
  },
  "agent-dispatch": {
    title: "Agent dispatch",
    description: "A four-channel hardware agent console on an aluminium plate with smoked LCD glass, monochrome token-burst meters, recessed signal lamps and tactile channel keys with synthesized sound. A Device part.",
    docs: "Needs data-material=\"device\" on <html>. Select channels with the hardware keys, approve waiting work when the orange lamp lights, or hold and retry channels.",
  },
  "agent-chain": {
    title: "Agent chain",
    description: "An Ableton-style modular five-stage agent signal chain with clip-colored stages, per-stage bypass switches, vertical-drag parameter boxes, tool toggles and instant-cut presets. A Rack part.",
    docs: "Needs data-material=\"rack\" on <html>. Drag parameter boxes vertically, bypass stages on the frame or recall a pipeline preset.",
  },
  "agent-throttle": {
    title: "Agent throttle",
    description: "A street-racing HUD steering and overdrive slab framed by corner brackets and hazard stripes with three 12-dash tuning rows and an instant Halt kill-switch. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Focus the slab to drive rows with Up and Down, tune dashes with Left and Right, press H to halt or R to reset to Cruise.",
  },
  "agent-transcript": {
    title: "Agent transcript",
    description: "A document-native agent step ledger with 1px rules, four corner brackets on the active filter, inline link-blue Approve, Skip, Inspect and Rollback controls, and zero motion. A Plain part.",
    docs: "Needs data-material=\"plain\" on <html>. Filter steps by state, inspect raw payloads inline, approve or skip queued steps or roll back after any applied step.",
  },
  matter: {
    title: "Matter UI tokens",
    description: "Matter UI's colors, type, space, shape, depth and motion as CSS variables, Tailwind names and the matter-glass, matter-raised, matter-trim, matter-lit and matter-grain classes. Every name starts with matter, so none of it touches your own.",
    docs: "Added to your global CSS: --matter-* variables, Tailwind names such as bg-matter-surface-1 and rounded-matter-control, and the matter-glass class and its siblings. Nothing of yours is changed. Dark follows .dark, [data-theme=\"dark\"] or the system setting. For Monochrome or Pink instead of Blue 4, set data-accent=\"mono\" or \"pink\" on <html>. For Flat instead of the press material, set data-material=\"flat\" on <html>.",
  },
  "base-styles": {
    title: "Matter UI base styles",
    description: "Optional. Loads Geist at 400, 500 and 600 and Geist Mono at 400, and applies Matter UI's page defaults: headings and bold at the title weight, table headers at the label weight, the control radius on native controls and the matter focus ring.",
    docs: "This one restyles your whole app: the html font, heading weight, button and input radius and the focus outline. No component needs it. Skip it if you only want the components.",
  },
  motion: {
    title: "Motion",
    description: "The motion engine the components share. Hooks for the instant, responsive and expressive tiers, exits, travel and stagger, and the compact and coarse device signals, all reading Matter UI's tokens.",
    docs: "Installed in lib/matter/motion. The components use it for you, and it needs no provider. Fun mode, a trial, is a <FunMode> around the app: springier motion, the same at rest. Under Device, useSound() answers a hand with synthesized Web Audio voices; wrap in <SoundProvider muted> to mute.",
  },
  glide: {
    title: "Glide",
    description: "The highlight that glides from row to row in the Menu and the Command menu.",
    docs: "Installed in lib/matter/glide.tsx. Menu and Command menu use it for you.",
  },
  button: {
    title: "Button",
    description: "Roomy and slightly rounded, with the label at the title weight, in primary, secondary and ghost, on the shared control scale. Hover and press are instant and never move the box.",
    docs: "Import Button from components/matter/button. Primary is the one accent fill in a view. An icon-only button needs an aria-label.",
  },
  kbd: {
    title: "Kbd",
    description: "The key cap for a real shortcut, such as ⌘K or esc. One chip everywhere, in Geist Mono.",
    docs: "Import Kbd from components/matter/kbd. Use it for real shortcuts only.",
  },
  icons: {
    title: "Icons",
    description: "99 solid icons and a status mark on one 16-unit grid: filled shapes with their details cut out, lines at 1.5, four keylines, in the text color.",
    docs: "Import the icons you need from components/matter/icons. They are decorative unless you label them. Draw a missing one on the same grid, never from another set.",
  },
  tooltip: {
    title: "Tooltip",
    description: "A small solid label for icons, shortcuts and status. It opens after a short hover or at once on focus, then grows from its trigger.",
    docs: "Import Tooltip from components/matter/tooltip. Mount TooltipProvider once near the root so tooltips share one skip window.",
  },
  tabs: {
    title: "Tabs",
    description: "Underline or segmented tabs. The indicator slides between tabs, the label only changes color and the panel fades in from the side of the tab you picked.",
    docs: "Import Tabs, TabsList, TabsTrigger, TabsPanels and TabsPanel from components/matter/tabs.",
  },
  menu: {
    title: "Menu",
    description: "A glass dropdown with one highlight that glides from row to row. It grows from its trigger and travels from the side it really opens on.",
    docs: "Import Menu and MenuItem from components/matter/menu. Its submenus are solid, never glass on glass.",
  },
  "command-menu": {
    title: "Command menu",
    description: "Search every page, project and action from the keyboard. The panel drops in over a dimmed canvas and one highlight glides between rows.",
    docs: "Import CommandMenu and useCommandShortcut from components/matter/command-menu. Give it groups of items and an onSelect.",
  },
  dialog: {
    title: "Dialog",
    description: "The one expressive moment. The panel is placed, not thrown: it rises a short distance and settles, and exits are quicker and never bounce.",
    docs: "Import Dialog, DialogTrigger, DialogContent and DialogClose from components/matter/dialog. Pair a form's submit with a Cancel, both at size md.",
  },
  toast: {
    title: "Toast",
    description: "Toasts arrive from just below the corner and leave sideways. Older ones stack behind the newest and open into a list on hover or focus.",
    docs: "Import Toaster, toast and useToast from components/matter/toast. Mount Toaster once, then call toast() anywhere.",
  },
  framed: {
    title: "Framed",
    description: "Whether a whole screen stands alone or sits inside a page that has its own main landmark and h1. Inside Framed, a block's Main is a div and its headings drop one level, so the page keeps one main, one h1 and an outline that never skips.",
    docs: "Import Framed from components/matter/framed and wrap a block's preview in it, such as a screen shown in a docs page. A block rendered as your page needs nothing.",
  },
  "list-cover": {
    title: "List cover",
    description: "The generated cover art used by project rows and cards.",
    docs: "Import ProjectCover from components/matter/list-cover.",
  },
  list: {
    title: "List and cards",
    description: "Airy project rows and raised cards that arrive in one staggered cascade. Filtering and inserting stay responsive, and hover never moves anything.",
    docs: "Import ProjectList, ProjectGrid, ProjectFilters and ProjectsEmpty from components/matter/list.",
  },
  input: {
    title: "Input",
    description: "A roomy, slightly rounded text field on the 32, 44 and 56 scale, with a label above and a hint or an error below. Focus and error turn the edge on the instant tier, and the box never moves.",
    docs: "Import TextField, Input and Textarea from components/matter/input. TextField wires the label, hint and error for you, and a bare Input needs an aria-label. Text is 16px on touch screens.",
  },
  select: {
    title: "Select",
    description: "One value from a short list. The trigger looks like the input, and the list is the menu's glass panel with 44px rows, a gliding highlight and a check on the current option. It stays anchored on phones.",
    docs: "Import Select or SelectField from components/matter/select. Pass options as { value, label } and a label, because a placeholder is not a label.",
  },
  switch: {
    title: "Switch",
    description: "An on or off setting. A pill track that fills with the foreground color when on, never the accent, and a thumb that slides on the instant tier.",
    docs: "Import Switch from components/matter/switch. Give it a label. Use align=\"end\" in a settings list so the switches line up at the row's end.",
  },
  slider: {
    title: "Slider",
    description: "A value on a range, such as an animation speed, or a span with two thumbs, such as builds that took 20s to 80s. A thin rail, a foreground range and round thumbs that follow the pointer one to one, with words for the two ends. The thumbs of a range never cross, and a form sends both values under one name.",
    docs: "Import Slider, or RangeSlider for a span, from components/matter/slider. Give it a label, and minLabel and maxLabel to say which way is which. A range value is [from, to], and each thumb is named by the label and its end.",
  },
  form: {
    title: "Form",
    description: "The pieces that turn fields into a page: settings sections, fieldsets, an error summary that takes focus and links to each field, and the action row.",
    docs: "Import FormSection, Fieldset, ErrorSummary and FormActions from components/matter/form. The fields themselves come from input, select, checkbox, switch and slider.",
  },
  checkbox: {
    title: "Checkbox and radio",
    description: "Real checkboxes and radios drawn in the matter look, with the label on the right and the whole row clickable. A group is a fieldset with a legend, and a select-all box can show the mixed state.",
    docs: "Import Checkbox, CheckboxGroup, Radio and RadioGroup from components/matter/checkbox. They are native inputs, so name and value work in a form. Pass appearance=\"native\" for the browser's own 16px box.",
  },
  segmented: {
    title: "Segmented control",
    description: "A short choice of two to five options in one track. The selected surface glides to your pick, and the control is built from native radios, so the arrow keys work.",
    docs: "Import Segmented from components/matter/segmented. Give it a legend, a value, onValueChange and options. In a form, pass showLegend and block.",
  },
  "card-picker": {
    title: "Card picker",
    description: "One choice shown as cards: tiles of a picture over a word in one tray, or cards with a title, a line and a detail such as a price, in a row when they fit and stacked when they do not. Native radios; the picked card is the raised block, gliding to the pick.",
    docs: "Import CardPicker from components/matter/card-picker. Give it a legend, options ({ value, label, description, detail, picture, disabled }), and value with onValueChange. size=\"sm\" draws tiles; name and required make it a form field.",
  },
  tag: {
    title: "Tag",
    description: "A small label at the control radius that names a thing or reports its state. A status tag colors its text, never the fill, and always says the status in words.",
    docs: "Import Tag from components/matter/tag. Leave status out for a plain label, or set it to success, warning, danger or neutral: the text takes that color and there is no dot, so the word carries the status.",
  },
  popover: {
    title: "Popover",
    description: "A floating glass panel for a small form, a share link or a detail card. It grows from its trigger's corner, slides in from the side it really opens on, and flips near an edge.",
    docs: "Import Popover, PopoverTrigger, PopoverContent and PopoverClose from components/matter/popover. It turns solid when its trigger sits inside glass.",
  },
  header: {
    title: "Glass header",
    description: "A sticky glass bar with a wordmark, a nav and your actions. The page blurs under it as it scrolls, and on a narrow bar the links fold behind a menu button instead of squeezing.",
    docs: "Import Header from components/matter/header. Pass a wordmark, links with a current flag and your actions. It needs no router and no provider; pass renderLink and onNavigate to use yours.",
  },
  card: {
    title: "Card",
    description: "A raised surface for one object that links somewhere. A linked card is one real link stretched over the whole card, and hover moves the fill one step, with no lift, growth or scale.",
    docs: "Import Card, CardCover, CardBody, CardTitle, CardDescription and CardLink from components/matter/card. Put CardLink around the title to make the card a link. Anything else you can press inside it needs relative.",
  },
  table: {
    title: "Table",
    description: "A table with real semantics, hairline rows, mono figures and a sticky header. It scrolls inside its own region on a phone, and its rows can arrive in one staggered cascade, sort, filter and insert. A virtual body draws ten thousand rows and loads more from a server as you scroll.",
    docs: "Import Table, TableHeader, TableBody, TableRow, TableHead and TableCell from components/matter/table. Give the Table a label, and a max height such as max-h-96 if you want the header to stick. The entrance is off until you pass entrance.",
  },
  stat: {
    title: "Stat",
    description: "A number tile for one figure: a small label, the value large in the sans with tabular numbers, and an optional change in words. Green and red are for good and bad news only. A group of tiles measures its own width.",
    docs: "Import Stat and StatGroup from components/matter/stat. Say the direction in the delta's words, and set tone to good, bad or neutral for whether it is news. Put the tiles in a StatGroup: two across, four across from 40rem.",
  },
  chart: {
    title: "Chart",
    description: "Bar, line and stacked charts in plain SVG, and a meter. The marks are never the accent: the quiet foreground by default, one series at 55% with the current mark full or up to three stepping down, or up to five data hues when color tells the series apart. The stacked chart draws each category's parts as one thin rail, a hue per series, with the total in the tooltip. Hairline gridlines, mono labels, a tooltip on hover and focus, and one entrance on the responsive tier.",
    docs: "Import BarChart, LineChart, StackedBarChart and Meter from components/matter/chart. Pass a label, the category labels and series of { name, values }, with an optional hue per series or hues on the chart. The chart measures its container, so give it a width. Every chart ships a hidden table and a summary for screen readers.",
  },
  "app-shell": {
    title: "App shell",
    description: "The frame around an app's pages: a 240px sidebar that runs the full height of the page with its links kept in view, and a main area. On a phone the sidebar goes, a glass top bar holds a menu button, and the nav opens in the bottom sheet.",
    docs: "Import AppShell, SidebarNav and SidebarLink from components/matter/app-shell. Pass a wordmark, a nav and the page. Mark the current link with current. It needs no router: pass as={Link} to a SidebarLink to use yours.",
  },
  pagination: {
    title: "Pagination",
    description: "Previous and next for a table that shows one page of many. The range comes first, in words and mono, like 21 to 40 of 143. Page numbers show only when the row is wide enough, and the buttons at either end disable.",
    docs: "Import Pagination from components/matter/pagination. Hold the page in state and pass page, pageSize, total and onPageChange. Give it a label that says what is paged.",
  },
  states: {
    title: "Empty and loading states",
    description: "What a view says when it has nothing yet, is waiting or has failed. Empty offers one action, a skeleton keeps the content's exact size, and an error says what went wrong and how to retry.",
    docs: "Import Empty, Skeleton, Loading and ErrorState from components/matter/states. Wrap Skeleton blocks in Loading, so a screen reader hears what is loading once.",
  },

  /* The data-color step (v0.11). Each entry is owned by the agent that builds the item; keep the order. */
  avatar: {
    title: "Avatar",
    description: "A round mark for a person, a client or a company, in three sizes: a photo, or initials on the tint of one of the five data hues, picked from the name so the same name always gets the same color. A group overlaps them with a ring in the surface they sit on, and counts the rest in a +N pill.",
    docs: "Import Avatar and AvatarGroup from components/matter/avatar. Pass a name: the initials and the hue come from it unless you set a hue. Set decorative when the name is written beside the avatar. Give AvatarGroup a label, the first few avatars and a total, and match its ring to the surface it sits on.",
  },
  callout: {
    title: "Callout",
    description: "An inline note in the page flow: a tip, a heads-up or a result to act on. A raised surface with a 16px icon, a title, a line of detail, and an optional action and close button. Only the icon takes the status color, and a hidden word before the title says the same thing, so there is never a rail, a tinted fill or a colored border. It measures its own width and drops the action below the text under 28rem.",
    docs: "Import Callout from components/matter/callout. Pass a title, a description and a tone, and an action (an sm Button or a Kbd) or onDismiss when there is something to do. Set live for a callout that appears after an action. It fills the width of its container, so give the container a width.",
  },
  timeline: {
    title: "Timeline",
    description: "The steps of a run in order, such as a deploy: when each started, a status icon on a hairline rail, the label and how long it took, grouped into phases. In a proportional timeline long steps draw their time as a bar in the phase's data hue, with the last run beside it. A strip shows the whole run at a glance.",
    docs: "Import Timeline, TimelinePhase, TimelineStep, TimelineResult and TimelineBar from components/matter/timeline. Put steps in phases, give each step an at, a label, a status and its seconds, and close with a TimelineResult. Feed TimelineBar the same data as the list, and keep it beside the list.",
  },
  "dot-plot": {
    title: "Dot plot",
    description: "A distribution drawn as stacks of dots, mirrored about a center line, so you see where most values fall. With a goal, dots inside it take a data hue and the rest stay gray; the median is a line, an outlier can be named, and the legend gives the shares in numbers.",
    docs: "Import DotPlot from components/matter/dot-plot. Pass a label, the values, a scale (log for durations) and a formatValue. Add a goal to split the dots, markers to name outliers. It measures its container, so give it a width. Each non-empty column is reachable with the arrow keys.",
  },
  heatmap: {
    title: "Heatmap",
    description: "A dot matrix whose depth says how much: usage per day in a month, deploys per day over a year, mail per hour of the week. One data hue in four steps over an empty dot, row labels and totals in mono, a tooltip on hover, touch and focus, and a legend from less to more. A wide grid scrolls sideways inside its own box.",
    docs: "Import Heatmap from components/matter/heatmap. Pass a label, rows of { label, values, total? } and columns that name each column, and pick a hue. Use null for a day with no data. The dots are a grid you can arrow through.",
  },
  gauge: {
    title: "Gauge",
    description: "One value against a range on a semicircle of fine ticks, with the label, the figure and a caption in the opening. The ticks up to the value take the foreground or one data hue, and the last, longer tick marks the value. Static, like the meter.",
    docs: "Import Gauge from components/matter/gauge. Pass a label, a value, a max and a value text (what a screen reader hears); add a figure, a caption or a hue. It scales down to its container.",
  },
  "bar-list": {
    title: "Bar list",
    description: "A ranked list where each row carries a thin bar for its share: top pages, most-used shortcuts, busiest repos. An optional lead, a label, a 4px rail, a mono value and a change in words. The bars line up across rows, and under 28rem the bar moves under the label.",
    docs: "Import BarList from components/matter/bar-list. Pass a label and items of { label, value }, plus a unit for screen readers. A row with an href is a link, and with onSelect the others are buttons.",
  },
  "token-input": {
    title: "Token input",
    description: "A field that collects short values as removable tokens: recipients, sender domains, tags. Enter, a comma or blur adds what you typed, a pasted list is split, and Backspace or the x removes one. The Input's own size, edge, label and focus ring, with the Tag's look inside. A long list folds into a +N token until the field is focused.",
    docs: "Import TokenInput from components/matter/token-input. Give it a label and hold the values in state with value and onValueChange, or pass a defaultValue. Add validate to reject a value with a message, max to cap the list, collapseAfter to fold it, and name to post every value with a form.",
  },
  pad: {
    title: "Pad",
    description: "Two values set at once on one surface, like a reply's tone against its length. A well with a static dot grid, a round thumb with dashed crosshairs, a dashed circle for the default, and a tooltip that says the value in words. It is the Slider in two dimensions, in the foreground and never the accent.",
    docs: "Import Pad from components/matter/pad. Give it a label, an x and a y axis ({ label, min, max, step, minLabel, maxLabel }), and hold the value in state with value and onValueChange. Pass defaultMark to show the default and formatValue to say the value in words. Each axis is a range input for the keyboard and screen readers, and the arrow keys move it.",
  },
  "spring-editor": {
    title: "Spring editor",
    description: "A spring shaped by hand, as time and bounce (Motion's visualDuration and bounce, Framer's Time and Bounce). The Pad's well with the spring's curve on its floor: drag the cap right for a slower spring and up for more bounce. It says what the spring does in words, a dot crosses a rail on it when you let go, and tier draws Matter UI's limits with a Fits or Change row per rule.",
    docs: "Import SpringEditor from components/matter/spring-editor. Give it a label and hold the spring ({ time, bounce }) in state with value and onValueChange. Pass tier=\"expressive\" or \"responsive\" to check it against Matter UI's motion rules, and defaultMark for the default. Time and Bounce are range inputs for the keyboard and screen readers.",
  },
  "curve-editor": {
    title: "Curve editor",
    description: "An easing shaped by hand, as a cubic Bézier: two round caps pull the curve from its start and its end, on a well that shows progress from -0.25 to 1.25. It writes the curve as CSS, says what it feels like in words, and a dot crosses a rail on it when you let go.",
    docs: "Import CurveEditor from components/matter/curve-editor. Give it a label and hold the curve ([x1, y1, x2, y2]) in state with value and onValueChange; toCubicBezier writes it as CSS. Pass defaultMark to show the default and duration for the preview. Each handle is one tab stop with two range inputs.",
  },
  inspector: {
    title: "Inspector",
    description: "A floating glass panel for tuning one thing live, built from Matter UI's own controls: groups that fold, versions you save and go back to, a check against your rules with a Fits or Change row each, and Copy tokens.",
    docs: "Import Inspector and InspectorGroup from components/matter/inspector. Hold every value in one object and pass it as value with onValueChange, then put a Slider, a Switch, a Spring editor or a Curve editor in each InspectorGroup. Add defaultValue for Reset, presets and storageKey for versions, checks for the rules and tokens for Copy tokens.",
  },
  tune: {
    title: "Tune",
    description: "One line that tunes a component: useTune(name, (t) => ({ … })) returns typed live values and builds a matter Inspector for them. Every corner, space and spring is checked against Matter UI's rules as you drag, values sit on Matter UI's tokens once they fit, takes are saved as versions, and Copy tokens writes Matter UI's own names. The panels show only in development unless you turn them on.",
    docs: "Import useTune and TuneRoot from components/matter/tune. Wrap the app in TuneRoot once, then call useTune with a name and fields from t (radius, space, spring, easing, toggle, choice, number, action). Pass enabled to show the panels in a production build, and inline to draw them after the children instead of floating. The code ships wherever tune is imported, hidden or not, so paste the copied tokens and remove the call once the values fit.",
  },
  /* The rails step: a data hue drawn as a thin line. Each entry is owned by the agent that builds the item. */
  breakdown: {
    title: "Breakdown",
    description: "One whole split into its parts: a thin split rail with a segment per part in the data hues, then a row per part with its own 4px rail, a label and a mono reading, or a small legend for a tile. Storage by file type, credits by feature.",
    docs: "Import Breakdown from components/matter/breakdown. Pass a label, the parts as { label, value } largest first, and the total when there is free space. Past five parts the rest fold into Other. Pin a hue on a part to keep a kind's color across a page.",
  },
  /* The growth step: more data views in the rail idiom, and a legend that filters. */
  funnel: {
    title: "Funnel",
    description: "How many went on at each step, as rows rather than a trapezoid: a thin 4px rail per step filled to its share of the first, in one data hue, with the label and a mono reading beside it, and between two steps a quiet line that says in words how many went on (\"38% continued\"). The header ends with the overall conversion. Static. Visited, signed up, activated, paid.",
    docs: "Import Funnel from components/matter/funnel. Pass a label and the steps as { label, value } in the order people go through them. Every rail is measured against the first step. hue picks the one data hue (blue by default), unit or formatValue writes the numbers, overallText replaces \"4.1% overall\", and formatStep(value, previous) rewrites the line between steps.",
  },
  "cohort-grid": {
    title: "Cohort grid",
    description: "Retention by signup week as a real table: a row per cohort, a column per period since signup, and in every cell the number in mono with a dot before it in one data hue's four steps. Younger cohorts have fewer periods and their empty cells draw nothing. An optional row sums up every cohort, weighted by size. The cohort column stays put while the periods scroll sideways inside the grid's own box. Static, with a legend from less to more.",
    docs: "Import CohortGrid from components/matter/cohort-grid. Pass a label and cohorts as { label, size, values }, oldest first. Each value is the share still active (0 to 100), or a count with valueType=\"count\", and a missing or null value is a period the cohort has not reached. Set periodLabel=\"Month\" or pass periods for other headers. Add average for an All cohorts row and pick a hue.",
  },
  legend: {
    title: "Legend",
    description: "Toggles which series a chart shows: a wrapping row of buttons, each a 12 by 4px hued rail swatch, the name and an optional mono reading, pressed while its series shows. Hidden turns the swatch to the grey track and the name to the subtle ink. The last shown series cannot be hidden.",
    docs: "Import Legend and legendHues from components/matter/legend. Pass a label and the items as { name, hue?, value? } in the chart's order, five at most. Control it with hidden and onHiddenChange, or start it with defaultHidden. Pass the chart only the shown series, each with hue: legendHues(items)[name], so a series keeps its color when another is hidden, and turn the chart's own legend off with legend={false}. Alt with a click or Enter shows only that series.",
  },
  sparkline: {
    title: "Sparkline",
    description: "A trend in one thin line, with no axes, gridlines or labels: a 2px line in the foreground or a data hue, a dot on the latest value and an optional dashed baseline. For a stat tile, a table cell or a list row. It shows shape, not values.",
    docs: "Import Sparkline from components/matter/sparkline. Pass a label and the values, oldest first. It fills its container's width, so give a table cell a wrapper with a width, and fix min and max so rows compare. Put the exact figure beside it. Stat takes one in its trend prop.",
  },
  spread: {
    title: "Spread",
    description: "How values spread, one thin rail per row on a shared scale: the full range faint, the middle half in a data hue, the median as a tick and in mono at the end. Build times by site, reply times by client. A row gives its values or its quartiles, a goal is a dashed line through every rail, and under 28rem the label moves above its rail. Static, with a legend in words.",
    docs: "Import Spread from components/matter/spread. Pass a label and items of { label, values } or { label, min, p25, median, p75, max }, and a formatValue that includes the unit. Rows share one scale (linear or log, with an optional domain and ticks) and an optional goal. It fills its container's width, so give the container a width.",
  },
  /* The agents step: chat, thinking and tool calls. Each entry is owned by the agent that builds the item. */
  message: {
    title: "Message",
    description: "A chat between a person and an agent. The agent's words sit on the page with no bubble, and the person's turn is a raised bubble on the right. MessageText styles what a markdown renderer produces, with no library: paragraphs, lists, accent links, inline code, a quiet pre and quotes with no rail. MessageActions puts Copy and Retry under a finished answer, and a turn that stopped says so with a Retry button. The conversation scrolls on its own in a column up to 48rem, follows the newest line while an answer streams, and offers Jump to latest once you scroll up.",
    docs: "Import Conversation, Message, MessageText and MessageActions from components/matter/message. Give the Conversation a label and a height, and mark it busy while the agent answers. Inside it put a Message with from=\"user\" for the person's turn, and a Message for the agent's, holding a MessageText (your markdown renderer's output goes inside it) and actions={<MessageActions copyText onRetry />}. Pass streaming while the text arrives, and error with onRetry for a turn that stopped.",
  },
  composer: {
    title: "Composer",
    description: "Where the person writes to an agent: a box on surface-1 with the Input's edge, a text field that grows a line at a time to eight rows, file chips, a toolbar for your controls and a round Send that turns into Stop while the agent answers. Send is the view's one accent fill. Enter sends, Shift+Enter starts a line, Esc stops, and Enter never sends mid-composition. Attach, paste and drop add files, suggestions fill the field, and a count shows near maxLength. FileChip is exported for a message that was already sent.",
    docs: "Import Composer (and FileChip) from components/matter/composer. Hold the files yourself and pass onSend, streaming and onStop: the field clears after a send, and Send becomes Stop while streaming is true. Pass onFiles to show Attach and take pastes and drops, files and onRemoveFile to draw the chips, tools for a model Select at sm, suggestions for an empty chat, hint for a line under the box, and maxLength for the count. On a touch screen Return adds a line and Send sends by itself (enterSends overrides it); keep the composer above the keyboard with useVisibleScreen.",
  },
  thinking: {
    title: "Thinking",
    description: "The agent's reasoning as a quiet disclosure above its answer: a row with a chevron, \"Thinking\" and a clock that counts whole seconds, never a shimmer, a pulse or a spinner, then \"Thought for 12s\". The reasoning sits under it in the quiet text tone with no box. It is open while the agent thinks and closes itself when it stops, unless the reader toggled it.",
    docs: "Import Thinking from components/matter/thinking. Pass active while the agent thinks and the reasoning as children: the clock counts from when active turned true. For a thought loaded from history leave active off and pass duration in seconds. open, defaultOpen and onOpenChange control it, and label replaces the words.",
  },
  "tool-call": {
    title: "Tool call",
    description: "What an agent did, one row per call: a status mark (a still half circle while it runs, never a spinner), the action in words, the target in mono cut at the end, what it found (\"5 sources\", \"+2 −2\") and the time. A call with an input or an output opens them under it, in a mono well; a part with its own surface (a log, a diff, a list of sources) opens as given in details. A group folds a run of calls and closes itself when they finish, and an approval asks first on a raised panel with Allow as the accent fill and Deny beside it, then becomes a row that says what was chosen.",
    docs: "Import ToolCall, ToolCallGroup and ToolApproval from components/matter/tool-call. Give a call a status, an action and a target, plus an input or an output to make it open. Put a LogView, a SourceList or a FileChanges in details, never in output, and say what the call found in result. Pass running to a group, and hold decision in state for an approval, setting it in onAllow and onDeny. Keep an approval outside a group, and disable your Send while it waits so the view holds one accent fill.",
  },
  plan: {
    title: "Plan",
    description: "An agent's steps for a task, ticked off as it works: the label and a mono count (\"3 of 7\") over a 4px rail in the foreground, then an ordered list of steps, each with a 16px status mark. The running step is a half-filled circle that never spins, a done step steps its color back and is never struck through, a failed step has a danger x and says Failed, a skipped one is a dashed circle that says Skipped, and any step can carry a detail line. A polite live region says which step started and when the plan is done. Statuses swap at once, and a step added later fades in.",
    docs: "Import Plan from components/matter/plan. Pass a label and steps of { id, label, status, detail? }, with status one of pending, running, done, failed or skipped. Hold the steps in state and change a status in place as the agent works, and give every step a stable id so only a step you add later fades in. The count is the done steps over all steps, and failed and skipped steps do not count. It fills its container and has no card, so put it in a turn or in a panel you draw.",
  },
  "code-block": {
    title: "Code block",
    description: "Code in an answer, a tool's output or a diff: mono on a quiet surface with a 32px header that holds the file name and a Copy button. tsx, ts, jsx and js are highlighted in the foreground's tones only (strings take a hint of the accent text), a diff shows a + in success and a - in danger on a faint band with hidden \"Added\" and \"Removed\" words, line numbers sit in a gutter that is not selected or copied, and long lines scroll sideways inside a focusable, labelled block. Static.",
    docs: "Import CodeBlock from components/matter/code-block. Pass the code, a lang (tsx, ts, jsx, js, diff, shell or text) and a filename for the header. The label names the scroll area and defaults to the file name. lineNumbers adds a gutter, wrap wraps long lines, and maxHeight (a number or a CSS length) makes a tall block scroll. A diff reads each line's first character as its sign. The syntax colors are declared on the block itself, so it needs no stylesheet. It imports sugar-high.",
  },
  /* The staples step (proposals/staples.md). Each entry is owned by the agent that builds the
     item; the lead checks every docs line against the finished component. */
  combobox: {
    title: "Combobox",
    description: "Type to find one value, or several, in a long list: a client, a framework, a teammate. The Input's field with the Menu's glass list under it: filtered as you type, ignoring case and accents, with the first match lit, one gliding highlight, a check on each pick and optional group labels. With multiple the picks sit in the field as removable tokens. Solid inside a dialog, and anchored under the field on a phone.",
    docs: "Import Combobox from components/matter/combobox. Give it a label and options as { value, label, disabled?, group? } or groups of { label, options }, and hold the value in state with value and onValueChange: a string (\"\" for none), or an array with multiple. Add hint, error and placeholder as on a field, and name to post the value with a form.",
  },
  "color-picker": {
    title: "Color picker",
    description: "One color as a hex string: a saturation and brightness area, a hue rail, the hex in mono, an eyedropper where the browser has one, and optional swatches as radios. A field in the Select trigger's look opens it in a popover, a bottom sheet on a phone. The thumbs follow the pointer and the keys at once, and every input says the color in words.",
    docs: "Import ColorPicker and ColorPanel from components/matter/color-picker, plus parseHex, describeColor, getContrastInk, hexToHsv and hsvToHex. Values are six-digit lowercase hex strings with the hash. ColorPicker needs a label; hold the value in state with value and onValueChange (null for none), pass name for a form, and swatches as { label, value }. Save with onValueCommit, which fires on release. Use getContrastInk for text drawn on the picked color.",
  },
  "time-scrubber": {
    title: "Time scrubber",
    description: "A moment in a run that already happened, found by dragging a ruler of its time under a fixed needle: ticks every step, labelled times, and what happened along the run marked in its status color. The ruler follows the pointer one to one and settles on the nearest step or an event, Page Up and Page Down go from event to event, and in fun mode it can be thrown.",
    docs: "Import TimeScrubber from components/matter/time-scrubber. Give it a label, max (and min), the run's events as marks ({ at, label, tone }) and a formatValue for the units (\"+12s\", \"09:30\"). Hold the value in state and show what it replays beside it, such as a LogView with the lines up to the needle. A setting that stays is a Slider.",
  },
  "slide-confirm": {
    title: "Slide to confirm",
    description: "A deliberate yes to something that cannot be undone: the segmented control's track and a raised thumb to slide to the end. The thumb follows the finger one to one, springs back on the responsive tier if let go early, and confirms at the end with a check. The thumb is also a button: Enter, Space or a screen reader confirms, a mouse click alone does not.",
    docs: "Import SlideConfirm from components/matter/slide-confirm. Give it a label that says what happens (\"Slide to delete Atelier Nord\"), a confirmedLabel and onConfirm, which runs once. Remount it with a new key to ask again. Use it for what cannot be undone, on touch screens; anything that can be undone should just happen, with Undo in a toast.",
  },
  "range-chart": {
    title: "Range chart",
    description: "One quantity over time as a barcode of thin bars, with labelled segments and their shares in a tray above, and a range you brush by hand: drag across the bars, drag either edge, or drag the whole span. The edges follow the pointer one to one and settle on a bar or a segment start; the segment that matches the range is raised. The total of what is brushed rolls as you go, its last group of digits in the quiet ink. In fun mode the span can be thrown and the bars it sweeps rise and settle.",
    docs: "Import RangeChart from components/matter/range-chart. Give it a label, bars as { label, value }, and optionally segments as { label, start }, axis ticks and a unit. Hold the range in state with value and onValueChange ([first, last], both inclusive), or load on onValueCommit, which fires once the edges have settled. The figure is a sum, so the values must add up. A single moment in a run is a TimeScrubber; a value that stays is a Slider.",
  },
  "run-card": {
    title: "Run card",
    description: "An agent's run as a card: what it is making, how far it has got in words (Step 2 of 3) and in a ring, and its steps. Hide folds it into a raised block you press to open again; the ring travels between the two while the words glide, and the height snaps. A polite status keeps saying the step while the card is folded.",
    docs: "Import RunCard from components/matter/run-card. Give it a title and the run's steps as Plan takes them (label, status, an id), and optionally progress from 0 to 1, a preview, actions such as a Stop button, and open with onOpenChange. Update steps in place as the agent works. A plan with no run behind it is a Plan.",
  },
  "rule-builder": {
    title: "Rule builder",
    description: "Conditions built from rows: a field, an operator and a value, joined by And or Or, grouped and nested, added, removed and reordered by a handle. A row picked up by its handle rises into a raised block and the others make room; the new order is committed once it has settled. Space lifts a row for the arrow keys.",
    docs: "Import RuleBuilder from components/matter/rule-builder. Give it a label and fields ({ id, label, type: text, number or choice, options, operators }) and hold the tree in state with value and onValueChange, or pass name and defaultValue in a form (it posts one JSON string). newCondition, newGroup and isGroup build and read the tree. errors by condition id says a problem under its row. A filter on one table column is a TableFilter.",
  },
  sources: {
    title: "Sources",
    description: "Where an answer came from: Sources holds a turn's sources and numbers them once, Citation is a quiet numbered chip in the running text that opens its source and previews it in a hover card (the site, the title, the passage, when it was read), and SourceList lists them under the answer or as what a search call found. Resting on a citation lights its row, and resting on a row lights its citations. A source the model gives a url that is not http or https shows as text.",
    docs: "Import Sources, Citation and SourceList from components/matter/sources. Wrap the turn's parts in Sources with the sources ({ id, title, url, site?, passage?, readAt?, kind? }); a source's number is its place in that list. Have your markdown renderer turn a #cite-<id> link into <Citation source=\"<id>\" /> (citationId reads the href, unlinkCitations cleans text for Copy). Put a SourceList after the answer, and a SourceList with the search's own sources in a ToolCall's details.",
  },
  "file-changes": {
    title: "File changes",
    description: "What an agent changed in a codebase, to review before keeping it: the files added, modified, deleted and renamed, each with its lines added and removed said in words and figures, each opening to its diff, each kept or undone on its row, and Keep all and Undo all for the rest. Send keeps the view's accent fill: Keep all is a raised block unless accent is set on a screen with no composer.",
    docs: "Import FileChanges from components/matter/file-changes. Pass changes ({ id, path, kind, diff?, added?, removed?, from? for a rename, state? }) and onDecide(ids, decision), and set each change's state from it: the component holds no decision of its own. Use one change in an edit call's details and every change at the end of the turn.",
  },
  "run-list": {
    title: "Run list",
    description: "An agent's runs for a sidebar or an inbox: each run's title, its status in words and a mark (running, needs you, done, failed, stopped), where it has got and when it last changed, the runs that need you first, the selected run as a raised block that glides from row to row, a filter by status with counts, and Stop or Archive on a row.",
    docs: "Import RunList from components/matter/run-list. Pass runs ({ id, title, status, detail?, progress?, updated, href? }) in your order, selectedId and onSelect, and onStop and onArchive for the row actions. updated is words you give (\"2m ago\"): the list reads no clock.",
  },
  "rolling-number": {
    title: "Rolling number",
    description: "A figure whose changed digits roll to the new value: each leaves half of the travel token and fades as the new one comes in from the other side, on the responsive tier, up when the value rises and down when it falls. Any Intl.NumberFormat format, tabular figures, the whole figure as text for screen readers. The first render and reduced motion just show the number.",
    docs: "Import RollingNumber from components/matter/rolling-number and pass it a number as value, with Intl.NumberFormat options as format and a locale. It takes the font, size and color of where it sits: pass it as a Stat's value to roll a tile, since Stat itself stays still. A change is not announced; say it in a live region if it matters.",
  },
  "date-picker": {
    title: "Date picker",
    description: "A day or a range from a month calendar, as YYYY-MM-DD strings. A field in the Select trigger's look opens the calendar in a popover, a bottom sheet on a phone, with optional presets. Day numbers in mono, the picked day filled with the foreground, today ringed, six weeks always, the full date-grid keyboard, and months that slide in from the side they come from.",
    docs: "Import DatePicker and Calendar from components/matter/date-picker, plus getToday, addDays and getWeekday for date math on YYYY-MM-DD strings. Values are YYYY-MM-DD strings, or { start, end } with mode=\"range\". DatePicker needs a label; hold the value in state with value and onValueChange, and pass name for a form (a range sends name-start and name-end). min, max and isDisabled rule days out; presets take { label, value }.",
  },
  accordion: {
    title: "Accordion",
    description: "Sections that open in place, split by hairlines: 56px triggers in headings with a chevron that turns half a turn, one section open at a time or several. The height snaps, the content fades in and drops a little, and the rows below move by transform, so the page never jumps.",
    docs: "Import Accordion, AccordionItem, AccordionTrigger and AccordionContent from components/matter/accordion. Give each AccordionItem a unique value and put an AccordionTrigger and an AccordionContent in it. Use type=\"multiple\" to let several stay open (the value is then a list), defaultValue or value with onValueChange for the open state, and headingLevel to fit the page's outline.",
  },
  "scroll-area": {
    title: "Scroll area",
    description: "A region that scrolls inside the page: native scrolling with Matter UI's 6px thumb, shown while it scrolls or a mouse is over it, and a hairline on any edge with more beyond it. While it scrolls it is a labelled Tab stop with an inset focus ring. No gradient fades.",
    docs: "Import ScrollArea from components/matter/scroll-area. Pass a label and give it a height (or a max height) in className; set orientation to \"horizontal\" or \"both\" to scroll sideways. Pass viewportRef to read or set the scroll position.",
  },
  breadcrumb: {
    title: "Breadcrumb",
    description: "Where a page sits, with a slash between the levels and the current page in the foreground. Past four levels the middle folds into a round ghost button that opens the Menu, and phones show the last two levels. No motion of its own.",
    docs: "Import Breadcrumb from components/matter/breadcrumb. Pass items as { label, href }, the last one being the current page. Pass renderLink and onNavigate to route with your router, and maxVisible to change where the trail folds.",
  },
  "context-menu": {
    title: "Context menu",
    description: "The Menu at the pointer: a right-click, Shift+F10 or a 500ms hold on touch. The same glass, rows, gliding highlight and solid submenus as the Menu, grown from the pointer's corner, and on a phone a submenu that replaces the list in place.",
    docs: "Import ContextMenu from components/matter/context-menu and fill it with the Menu's rows from components/matter/menu. Pass the target element as trigger and a label. Every action in it must also be reachable another way, such as a Menu on the row.",
  },
  progress: {
    title: "Progress",
    description: "A thin rail for work that is happening now, such as an upload or an import. It fills on the instant tier, ends done or failed in words, and with no value yet stays empty: nothing sweeps, pulses or shimmers.",
    docs: "Import Progress from components/matter/progress. Pass a label, a value and a max, and status=\"done\" or \"failed\" when it ends. A quantity that does not move while you watch is a Meter.",
  },
  "code-input": {
    title: "Code input",
    description: "A short one-time code drawn as one cell per character but built as one real field, so paste, one-time-code autofill and screen readers work as in any field. The last character runs onComplete once.",
    docs: "Import CodeInput from components/matter/code-input. Give it a label and check the code in onComplete; show what was wrong in error.",
  },
  "file-drop": {
    title: "File drop",
    description: "An area to drop files on or choose them from, that turns away the wrong type or size and says why, and rows that show each file uploading on a Progress rail, with Retry for one that failed.",
    docs: "Import FileDrop, FileList and FileRow from components/matter/file-drop. FileDrop hands the files that passed to onFiles; you upload them and render a FileRow for each.",
  },
  steps: {
    title: "Steps",
    description: "Where someone is in a flow of a few steps, in the step marks: a check for done, a half-filled circle for now, an empty circle for what is left. A row, a column, or in a narrow box Step 2 of 4 with a rail per step.",
    docs: "Import Steps from components/matter/steps. Pass the steps and the current index; onStepSelect lets done steps go back.",
  },
  media: {
    title: "Media",
    description: "One picture in a frame with a fixed shape, so the page never jumps when it arrives: still surface-2 while it loads, a fade in on the instant tier, and its words when it fails. A hairline lies over the image, and with onOpen the frame is a button that opens a Lightbox.",
    docs: "Import Media from components/matter/media. Pass src, a sentence of alt text and a ratio; priority only for the image the page opens on. Use it for every image in the page flow instead of a bare img.",
  },
  carousel: {
    title: "Carousel",
    description: "A row of slides that scrolls sideways with the browser's own scrolling, snaps each slide to the start edge and lets the next one peek. The range in words with Previous and Next, arrow keys on the track and a mouse drag. It never moves on its own.",
    docs: "Import Carousel, CarouselContent, CarouselItem and CarouselControls from components/matter/carousel, as shadcn's carousel is written. Give Carousel a label and perView; never add autoplay.",
  },
  lightbox: {
    title: "Lightbox",
    description: "One image of a set at the size of the screen, on the canvas, opened from a Media. Opening is the view's expressive moment; arrow keys, Previous and Next or a swipe move through the set, and Esc, Close or a click around the image closes it.",
    docs: "Import Lightbox from components/matter/lightbox and hold the open index in state: set it from each Media's onOpen and pass setIndex as onIndexChange. Give each item its width and height.",
  },
  "number-field": {
    title: "Number field",
    description: "A labelled number with − and + inside the field's end: steps by the arrow keys, a press or a hold, reads what is typed in the page's locale, keeps it between its bounds and on its step, and shows it formatted with Intl.NumberFormat.",
    docs: "Import NumberField from components/matter/number-field. Pass a label, min, max and step, and a unit or a format for a currency or a percent. The value is a number, or null when empty.",
  },
  "hover-card": {
    title: "Hover card",
    description: "A preview of what a link points at, opened after the pointer rests on it or at once on keyboard focus, and kept while the pointer crosses into it. Floating glass that grows from the link on the responsive tier. A touch never opens it.",
    docs: "Import HoverCard, HoverCardTrigger and HoverCardContent from components/matter/hover-card, as shadcn's hover card is written. The trigger must be a real link to the same information: never put anything only in the card.",
  },
  "action-bar": {
    title: "Action bar",
    description: "A glass bar that floats at the bottom of the view while rows or cards are selected: the count in words, the actions as small buttons and Clear. A toolbar with one Tab stop and the arrow keys inside; Esc clears.",
    docs: "Import ActionBar from components/matter/action-bar and place it after the list, inside the same scrolling area. Pass the count, a noun and onClear, and sm Buttons as children. Never an accent fill.",
  },
  tree: {
    title: "Tree",
    description: "Things inside things, opened a level at a time: a project's files, a docs site's pages. Indented rows with a hairline guide down each level, the selected row in the selected segment's look, and the keys of a file tree.",
    docs: "Import Tree and TreeNode from components/matter/tree. Pass a label and items as data ({ id, label, detail, children }); an item with children is a branch. Hold expanded and selected in state, or leave them to the tree.",
  },
  resizable: {
    title: "Resizable",
    description: "Panels side by side or stacked, with a hairline between each two that follows the pointer one to one. Each panel keeps between its smallest and largest size, the arrow keys move the line, a double click puts it back, and autoSaveId keeps the layout.",
    docs: "Import ResizablePanelGroup, ResizablePanel and ResizableHandle from components/matter/resizable, as shadcn's resizable is written. Sizes are percents. On a phone, show one panel at a time instead.",
  },
  "log-view": {
    title: "Log view",
    description: "A build's or a deploy's output as it arrives, on the code block's surface: numbered, timed lines, warnings and errors in their status color with a mark and a hidden word, following the newest line until you scroll up to read.",
    docs: "Import LogView and LogLine from components/matter/log-view. Append lines ({ time, level, text }) as the run writes, and give it a height. Say how the run ended in your own status; lines are not read out one by one.",
  },
  details: {
    title: "Details",
    description: "An information card of labelled facts about one thing, such as a deployment or a client: rows with the labels in one column, or a grid with each label above its value. Values can be copied, a missing one says Not set, and a loading card keeps its height.",
    docs: "Import Details, DetailsItem and DetailsLink from components/matter/details. Give Details a title and one DetailsItem per fact, with copy on the values people paste. Use layout=\"grid\" for a few short facts, and bare inside a dialog or a panel.",
  },
  "table-filter": {
    title: "Table filter",
    description: "A filter for one column of a Table, in its header: a funnel button that opens the column's values as Menu rows, checkboxes with how many rows each would show, or radio buckets for a number. A filtering column's button wears the selected segment.",
    docs: "Import TableFilter from components/matter/table-filter and pass it as a TableHead's filter. Hold the values on in state ([] is no filter) and filter your rows with them; count each value against the other filters. To keep them in the page address, so the view can be shared or reloaded, hold them with useUrlFilter (and a search or sort with useUrlParam) instead of useState.",
  },
  /* Blocks: whole screens. The docs line says where the sample data is, because that is the first thing to change. */
  dashboard: {
    title: "Dashboard block",
    description: "A deploy dashboard as one screen: an app shell with a full-height sidebar, four number tiles, a chart of deploys per day and a table of recent deploys with its pagination. On a phone the sidebar becomes a top bar and its nav opens in the bottom sheet.",
    docs: "Import Dashboard from components/matter-blocks/dashboard and render it as a whole page. The sample deploys and the sidebar links sit at the top of the file: replace them with your data and your routes.",
  },
  usage: {
    title: "Usage block",
    description: "A plan's usage as one screen, drawn only in rails: trends under the figures, storage and bandwidth by kind of file, the plan's limits against their budgets and build times by site. Each kind of file keeps one data hue on the whole screen, and nothing moves.",
    docs: "Import Usage from components/matter-blocks/usage. The sample data sits at the top of the file: keep one hue per kind of thing across the screen when you replace it.",
  },
  growth: {
    title: "Growth block",
    description: "Twelve weeks of growth as one screen: sign-ups by source as thin stacked columns with a legend and a week range that filter them, the funnel from visit to paid and retention by signup week. Each source keeps one data hue.",
    docs: "Import Growth from components/matter-blocks/growth. The sample weeks and sources sit at the top of the file: give each of your sources its own hue and keep it when the legend hides one.",
  },
  insights: {
    title: "Insights block",
    description: "Seven raised panels, one idea each: reply times as a dot plot, shortcuts as a bar list, a mail rule, a voice pad, a deploy timeline, a credits gauge and a heatmap of credits by day. Two columns when wide, one on a phone, and Create rule is the one accent fill.",
    docs: "Import Insights from components/matter-blocks/insights, or copy the panels you need: each is its own function in the file, with its sample data above it.",
  },
  agent: {
    title: "Agent block",
    description: "A chat with an agent as one screen, from the first word to the deploy: the conversation, the thinking, a plan, a run of tool calls, an approval, the answer with its code and the composer. A scripted run plays every state without a model and waits for you at the approval.",
    docs: "Import AgentChat from components/matter-blocks/agent and give its box a height; the conversation scrolls inside it. The run is a script: to wire in your agent, keep MatterTurn and the layout and replace useRun with your stream.",
  },
  "agent-workspace": {
    title: "Flat agent workspace",
    description: "A full-bleed Flat agent studio on pure white paper with a whisper-soft sidebar, standing RollingNumber count, live AgentShapes and WorkingLoader sweep, vertical ink AgentTimeline, crisp hairline review cards, continuous Chat, and Connectors & Usage.",
    docs: "Needs data-material=\"flat\" on <html>. Import FlatAgentWorkspace from components/matter-blocks/agent-workspace and render it full-bleed; pass headingAs=\"h1\" and topActions when it owns the page.",
  },
  "press-agent-workspace": {
    title: "Press agent workspace",
    description: "A full-bleed warm-stone Press agent workspace with raised top-lit plates, recessed trays, zero button outlines, tactile PressLoader mechanisms (keys, carriage, steps, draft), AutonomyGate, real company brand marks, and ⌘K / ? keyboard navigation.",
    docs: "Uses Press's default warm-stone materials. Import PressAgentWorkspace from components/matter-blocks/press-agent-workspace and render it full-bleed; pass headingAs=\"h1\" and topActions when it owns the page.",
  },
  "file-browser": {
    title: "File browser",
    description: "A Device hardware file browser with a cobalt screen-blue selection bar, Quick Look split preview pane, monochrome WaveformPreview with red playhead, and tactile micro-keycap footer.",
    docs: "Needs data-material=\"device\" on <html>. Import FileBrowser, WaveformGlyph and WaveformPreview from components/matter/file-browser.",
  },
  "waveform-player": {
    title: "Waveform player",
    description: "A frameless Device waveform scrubber with 1:1 pointer drag, a knife-thin signal-red playhead, sculpted micro-keycap transport controls, playback speed toggle, and a compact smoked-LCD timecode readout.",
    docs: "Needs data-material=\"device\" on <html>. Import WaveformPlayer from components/matter/waveform-player.",
  },
  "click-wheel": {
    title: "Click wheel",
    description: "A matte-black circular D-pad and rotary jog dial in a brushed collar with 4-way cardinal detents, angular drag scrubbing with Web Audio notch ticks, a center latch key, and a printed-on-glass tabular readout.",
    docs: "Needs data-material=\"device\" on <html>. Import ClickWheel from components/matter/click-wheel.",
  },
  "event-tape": {
    title: "Event tape",
    description: "A frameless Device chronological command and agent event log parted by 1px hairlines, with inline kind filters, cobalt keyboard selection, expandable Geist Mono receipts with gate approval, micro-keycaps, and a smoked-LCD status readout.",
    docs: "Needs data-material=\"device\" on <html>. Import EventTape from components/matter/event-tape.",
  },
  "patch-gate": {
    title: "Patch gate",
    description: "A frameless Device multi-file agent diff review and approval gate parted by 1px hairlines, with cobalt keyboard file selection, monochrome Geist Mono hunks, an orange waiting lamp, tactile Approve/Hold keys, and a compact smoked-LCD readout.",
    docs: "Needs data-material=\"device\" on <html>. Import PatchGate from components/matter/patch-gate.",
  },
  "context-meter": {
    title: "Context meter",
    description: "A frameless Device context-window instrument with a 24-segment monochrome smoked-LCD bar meter inside a concentric aluminium well, interactive bucket selection highlighted in cobalt, high-water red ceiling warning, and one-key trace compaction.",
    docs: "Needs data-material=\"device\" on <html>. Import ContextMeter from components/matter/context-meter.",
  },
  "tool-rack": {
    title: "Tool rack",
    description: "A frameless Device agent tool and MCP permission matrix with recessed signal lamps, Geist Mono capability scopes, concentric 3-way Off/Ask/Auto selector wells, Safe mode and Lock all keys, and a smoked-LCD armed readout.",
    docs: "Needs data-material=\"device\" on <html>. Import ToolRack from components/matter/tool-rack.",
  },
  "prompt-deck": {
    title: "Prompt deck",
    description: "A frameless Device agent prompt console with removable Geist Mono context file chips, a borderless All Geist multiline input, a recessed 3-key Fast/Balanced/Deep effort well, tactile Dispatch/Stop key, and a smoked-LCD run readout.",
    docs: "Needs data-material=\"device\" on <html>. Import PromptDeck from components/matter/prompt-deck.",
  },
  "agent-orchestrator": {
    title: "Agent orchestrator",
    description: "A frameless Device parent-to-subagent orchestration deck with 1px hairline branches, recessed worker lamps, cobalt keyboard selection, inline Geist Mono handoff notes, tactile Approve/Pause/Resume/Spawn keys, and a smoked-LCD run readout.",
    docs: "Needs data-material=\"device\" on <html>. Import AgentOrchestrator from components/matter/agent-orchestrator.",
  },
  "schedule-deck": {
    title: "Schedule deck",
    description: "A frameless Device 7-column calendar and recurring agent cron scheduler with cobalt active day, recessed job lamps, sculpted month-step and Run/Pause keys, and a smoked-LCD next-run countdown.",
    docs: "Needs data-material=\"device\" on <html>. Import ScheduleDeck from components/matter/schedule-deck.",
  },
  "checkpoint-rail": {
    title: "Checkpoint rail",
    description: "A frameless Device time-travel snapshot tape and rollback rail with a transform-driven signal-red HEAD needle, cobalt snapshot list, Geist Mono commit delta, and tactile Restore and Fork keys.",
    docs: "Needs data-material=\"device\" on <html>. Import CheckpointRail from components/matter/checkpoint-rail.",
  },
  "memory-bank": {
    title: "Memory bank",
    description: "A frameless Device persistent agent memory and workspace rules cartridge list with scope filter tabs, cobalt keyboard selection, recessed review lamps, Confirm/Pin/Mute/Forget/Undo keys, and a smoked-LCD slot count.",
    docs: "Needs data-material=\"device\" on <html>. Import MemoryBank from components/matter/memory-bank.",
  },
  "device-agent-workspace": {
    title: "Device agent console",
    description: "A full-bleed Device hardware agent workstation modeled on litterthanlit/components: crisp light-glass FileBrowser with Quick Look, black-bezel CommandMenu (⌘K) with cobalt bar and LCD footer, recessed AgentIndicators well plate, hairline tape timeline, and matte-black click-wheel D-pad.",
    docs: "Needs data-material=\"device\" on <html>. Import DeviceAgentWorkspace from components/matter-blocks/device-agent-workspace and render it full-bleed inside SoundProvider; pass headingAs=\"h1\" and topActions (MuteKey + SpaceTopNav) when it owns the page.",
  },
  projects: {
    title: "Projects block",
    description: "A studio's projects as one screen: a title with the count, a toolbar with the status filters, a search, a list or grid switch and New project, then the rows or the cards. Every empty case says why and offers the way back.",
    docs: "Import Projects from components/matter-blocks/projects and render it inside your app's shell. The sample projects sit at the top of the file in the list's Project shape; give each one an href to make its row a link.",
  },
  settings: {
    title: "Settings block",
    description: "An account's settings as one screen: the profile, the notifications and the appearance, Save and Cancel, and deleting the studio apart behind a slide to confirm. A failed save puts a summary on top that takes focus, and a good one ends in a toast.",
    docs: "Import Settings from components/matter-blocks/settings and render it inside your app's shell, with the Toaster mounted once near your root. The saved values sit at the top of the file, and useSave stands in for your request.",
  },
  "flat-analytics": {
    title: "Flat usage & analytics",
    description: "A full-bleed Flat usage and analytics studio on pure white paper with a whisper-soft left section rail, gliding window switcher (7d / 30d / 90d), standing RollingNumber KPIs synced live to a brushed RangeChart, click-to-filter pure-2D model mix bar, sortable workspace spend list with authentic brand marks inside pure-white tiles, Sparkline model latency trends, interactive monthly spend cap Slider with guardrail Switches and AgentUsage allowance, and expandable itemized invoices.",
    docs: "Needs data-material=\"flat\" on <html>. Import FlatAnalytics from components/matter-blocks/flat-analytics and render it full-bleed; pass headingAs=\"h1\" and topActions when it owns the page.",
  },
  "flat-settings": {
    title: "Flat studio settings",
    description: "A full-bleed Flat settings interface on pure white paper with a whisper-soft section rail, live '/' search filter, unsaved-changes bar (⌘S), Profile & Appearance, API key lifecycle (create, reveal, copy, revoke), connected apps with authentic company logos, embedded ActivityTimeline audit log, Billing, and a slug-confirmed Danger zone.",
    docs: "Needs data-material=\"flat\" on <html>. Import FlatSettings from components/matter-blocks/flat-settings and render it full-bleed; pass headingAs=\"h1\", theme/onThemeChange, and topActions when it owns the page.",
  },
  team: {
    title: "Team block",
    description: "A studio's people as one screen: the seats as a meter, and a table with each person's role to change in place, open invites, when they were last active and a menu of actions. Invite opens a dialog that takes several addresses, and a removal is undone from its toast.",
    docs: "Import Team from components/matter-blocks/team and render it inside your app's shell, with the Toaster mounted once near your root. The members and the seat count sit at the top of the file; setRole, remove and invite are where your requests go.",
  },
  activity: {
    title: "Activity block",
    description: "A studio's activity as one screen: a filter by kind, then the events grouped by day, each one sentence with who and what in the foreground and the time in the mono. A deploy says how it ended in a tag, and Show earlier adds the day before below.",
    docs: "Import Activity from components/matter-blocks/activity and render it inside your app's shell. The sample days sit at the top of the file, newest first; Show earlier is where your next page loads.",
  },
  deployment: {
    title: "Deployment block",
    description: "One deploy as a screen: its commit and who started it, the status, the facts and a progress rail, then the changed files in a tree beside the build log with a line to drag, and each file's diff a press away. On a phone the two take turns.",
    docs: "Import Deployment from components/matter-blocks/deployment and render it inside your app's shell. The deploy, its files and diffs and the build script sit at the top of the file; replace useBuild with your build's stream.",
  },
  "sign-in": {
    title: "Sign in block",
    description: "The page before the app: the wordmark, one left-aligned column with email, password, Sign in and a second way in, and a quiet column of what is new on a wide screen. Wrong fields say so under themselves and take focus, and a refusal shows in a callout.",
    docs: "Import SignIn from components/matter-blocks/sign-in and render it as a whole page. signIn at the top of the file stands in for your auth call; return your server's message the same way, and point the links at your routes.",
  },
  price: {
    title: "Price",
    description: "One amount at the title weight with tabular figures, formatted from Shopify's MoneyV2 shape (an amount and a currency code) in the page's locale. A sale strikes the old price through with hidden words, and can add a neutral tag with the saving. Never red, never the accent.",
    docs: "Import Price and formatMoney from components/matter/price. Pass price as { amount, currencyCode }; compareAt shows only when it is higher. multiplyMoney and sumMoney do a line's and a cart's sums.",
  },
  "option-picker": {
    title: "Option picker",
    description: "One option of a product (a size, a frame, a color) as native radios with a visible legend that names the pick. Words take the segmented track, colors and images take chips with a check in black or white. A sold-out value stays pickable and says so in words.",
    docs: "Import OptionPicker from components/matter/option-picker. Pass the option's name and values; give values a swatch ({ color } or { image }) to show chips. optionsFor from product-card marks which values are sold out among the other picks.",
  },
  "product-card": {
    title: "Product card",
    description: "One product in a grid: an inset 4/5 cover, the name and its price (From when the variants differ), as one link to its page. No buy button and no accent. Also the Product type and priceRange, findVariant, defaultPicks and optionsFor for a product page.",
    docs: "Import ProductCard and ProductGrid from components/matter/product-card. A Product is plain data: the shopify item's toProduct makes one from the Storefront API, or write your own. Give every card in a grid one ratio.",
  },
  cart: {
    title: "Cart",
    description: "The cart as a sheet from the right (a bottom sheet on a phone): lines with a quantity and Remove undone from a toast, and a summary with a free-shipping meter, a rolling subtotal and Check out. Plus the header's cart button, Add to cart with its Added state, and useCartState, a cart in memory.",
    docs: "Import Cart, CartButton, AddToCart and useCartState from components/matter/cart. Mount the Toaster once near your root for Remove's Undo. useShopifyCart from the shopify item returns the same CartState, so the parts work with either.",
  },
  shopify: {
    title: "Shopify",
    description: "Matter UI's commerce parts on a Shopify store: a small Storefront API client pinned to one version, getProduct, getProducts and getCollection that return Matter UI's Product, and toProduct for your own queries. No React in it, so it runs in a server component too.",
    docs: "Installed in lib/matter/shopify.ts. Make a client with createStorefront({ domain, token }) using the store's public Storefront token, and pass what getProduct returns to ProductCard, OptionPicker or the product block. For the cart, add shopify-cart.",
  },
  "shopify-cart": {
    title: "Shopify cart",
    description: "A cart kept in Shopify: ShopifyCart near the root and useShopifyCart() anywhere under it, with the same CartState as useCartState, so Cart, CartButton and AddToCart work unchanged. The cart's id survives a reload, and Check out goes to Shopify's hosted checkout.",
    docs: "Installed in lib/matter/shopify-cart.tsx. Wrap your app in <ShopifyCart storefront={storefront}> with a client from createStorefront, then pass useShopifyCart() to Cart as its cart.",
  },
  product: {
    title: "Product block",
    description: "One product's page for a store: the pictures beside the details (a carousel on a phone), the title, the price, the options with sold-out picks said in words, the quantity and Add to cart as the one accent fill, the rest in an accordion, and the cart as a sheet. Every picture opens a lightbox.",
    docs: "Import ProductPage from components/matter-blocks/product and render it as a page's content. The product sits at the top of the file: replace it with yours, or with one the shopify item's toProduct maps from your store. Mount the Toaster once near your root.",
  },
  collection: {
    title: "Collection block",
    description: "A store's products as a grid: the title and the count, a filter row with what to show and the order, product cards with no buy buttons (two across on a phone), an empty state for a filter with nothing in it, and the cart as a sheet.",
    docs: "Import Collection from components/matter-blocks/collection and render it as a page's content. The products sit at the top of the file: replace them with yours, or with the ones the shopify item's toProduct maps from a collection.",
  },
  "case-study": {
    title: "Case study block",
    description: "One project told as a page: a wide hero image, the facts in a row, the story with its labels in a narrow left column, the series in a carousel, the details in a grid and the next project as a card. Every image opens one lightbox that runs through them all, and the carousel follows it.",
    docs: "Import CaseStudy from components/matter-blocks/case-study and render it as a page's content. The project, its words and its images sit at the top of the file: replace the drawn stand-ins with your images and give each its width and height.",
  },
};

/* ======================================================================== examples */

const pagesDir = path.join(srcDir, "gallery", "pages");
const examplesDir = path.join(componentsDir, "examples"); // virtual: nothing is written there

/** extract.ts has no imports, so a plain transpile runs it under Node (gen-llms.mjs loads copy-prompt.ts the same way). */
async function loadExtract() {
  const src = read(path.join(srcDir, "gallery", "docs", "extract.ts"));
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "matter-registry-"));
  const tmp = path.join(dir, "extract.mjs");
  fs.writeFileSync(tmp, js);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * One demo per component page: [{ stem, page, name, file, text }] for the examples, and [{ page, why }] for the pages
 * left out. `file` is a path under src/components/examples that does not exist; transformFile gets the text instead.
 */
/**
 * The `code` of the first <Stage> in a page that has one, read with the TypeScript compiler, so a prop written before
 * it (an onReplay arrow, a byWorld map of other worlds' demos) cannot hide it. The example is always the shared demo:
 * a stage's byWorld alternatives (kit.tsx, WorldDemo) are the gallery's, in a world's words, and never ship.
 */
function firstStageCode(src, file) {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found;
  const visit = (node) => {
    if (found !== undefined) return;
    const tag = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    if (tag && tag.tagName.getText(sf) === "Stage") {
      const attr = tag.attributes.properties.find((p) => ts.isJsxAttribute(p) && p.name.getText(sf) === "code");
      if (attr?.initializer && ts.isStringLiteral(attr.initializer)) {
        found = attr.initializer.text;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

function collectDemos(extractDemo) {
  const demos = [];
  const skipped = [];
  for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith(".tsx")).sort()) {
    const src = read(path.join(pagesDir, f));
    const stem = /export const docs[^=]*=\s*\{\s*components:\s*\[\s*"([\w-]+)"/.exec(src)?.[1];
    if (!stem || !docs[stem]) continue;
    const name = firstStageCode(src, f);
    if (!name) {
      skipped.push({ page: f, why: "its first stages have no code demo" });
      continue;
    }
    if (demos.some((d) => d.stem === stem)) continue; // one example per component, from its first page
    let code;
    try {
      code = extractDemo(src, name, f);
    } catch (e) {
      skipped.push({ page: f, why: e.message });
      continue;
    }
    /* The kit is dropped from the extract. If the demo reaches for any of its names, the example would not compile. */
    const kitNames = [.../import\s*\{([^}]*)\}\s*from\s*"\.\.\/kit"/.exec(src)?.[1].split(",") ?? []]
      .map((x) => x.trim().replace(/^type\s+/, ""))
      .filter((x) => x && !/^(?:Page|Stage|TryIt)$/.test(x));
    const usesKit = kitNames.find((k) => new RegExp(`\\b${k}\\b`).test(code));
    if (usesKit) {
      skipped.push({ page: f, why: `${name} uses ${usesKit} from the gallery kit` });
      continue;
    }
    const outside = [...code.matchAll(/from\s+"((?:\.{1,2}\/|@\/)[^"]+)"/g)].map((m) => m[1]).find((spec) => !/^@\/(?:components|motion)(?:\/|$)/.test(spec));
    if (outside) {
      skipped.push({ page: f, why: `${name} imports ${outside}, which does not ship` });
      continue;
    }
    const exported = code.replace(new RegExp(`^function ${name}\\(`, "m"), `export default function ${name}(`);
    if (exported === code) {
      skipped.push({ page: f, why: `${name} is not a plain function declaration` });
      continue;
    }
    const file = path.join(examplesDir, `${stem}-demo.tsx`);
    demos.push({ stem, page: f, name, file, text: exported + "\n" });
  }
  return { demos, skipped };
}

/* =============================================================== assemble the items */

/**
 * A class with any variants in front of `rest`: named ones (hover:, pointer-coarse:) and arbitrary ones, whose
 * selector may hold one level of brackets ([&_tbody_tr[data-selected]>*:first-child]:). The transition checks use it,
 * so a transition behind an arbitrary variant is held to the same rule as any other.
 */
const VARIANTS_THEN = (rest) => new RegExp(String.raw`^(?:(?:[\w-]+|\[(?:[^\s\[\]]|\[[^\s\[\]]*\])*\]):)*` + rest);

const SCHEMA_URL = "https://ui.shadcn.com/schema/registry-item.json";
const urlOf = (name) => `${origin}/r/${name}.json`;
const ITEM_TYPE = { motion: "registry:lib", glide: "registry:lib", shopify: "registry:lib", "shopify-cart": "registry:lib" };

/**
 * An item made of source files: its dependencies come from what the files import. `urlOfDep` turns another item's
 * name (or "matter") into the URL the item depends on.
 */
function fileItem({ name, type, block = false, files, transformed, targets, urlOfDep, copy, docs }) {
  const deps = new Set();
  const pkgs = new Set();
  let usesMatter = false;
  for (const f of files) {
    const t = transformed.get(f);
    usesMatter ||= t.usesMatter;
    for (const imp of t.imports) {
      if (imp.file) { if (!files.includes(imp.file)) deps.add(itemOf(imp.file)); }
      else if (!["react", "react-dom"].includes(packageOf(imp.spec))) pkgs.add(packageOf(imp.spec));
    }
  }
  const registryDependencies = [...(usesMatter ? ["matter"] : []), ...[...deps].sort()].map(urlOfDep);
  return {
    $schema: SCHEMA_URL,
    name,
    type,
    title: copy.title,
    description: copy.description,
    ...(pkgs.size ? { dependencies: [...pkgs].sort() } : {}),
    ...(registryDependencies.length ? { registryDependencies } : {}),
    files: files.map((f) => ({
      // registry/matter/ui/button.tsx, registry/matter/lib/motion/index.tsx, registry/matter/blocks/dashboard.tsx
      path: `registry/matter/${type === "registry:lib" ? "lib/" : block ? "" : "ui/"}${targets.get(f).replace(/^(?:components|lib)\/matter\//, "")}`,
      // A block's file is a component in shadcn's terms; the block is the item that brings it with its dependencies.
      type: block ? "registry:component" : type,
      content: transformed.get(f).text,
      target: targets.get(f),
    })),
    docs,
  };
}

function build(demos = []) {
  // 1. Which files ship, and where.
  const componentFiles = stems.map((s) => path.join(componentsDir, `${s}.tsx`));
  for (const f of componentFiles) if (!fs.existsSync(f)) fail(`docs.json lists "${path.basename(f, ".tsx")}", but ${rel(f)} does not exist. Run npm run gen:docs.`);
  const onDisk = fs.readdirSync(componentsDir).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort();
  if (onDisk.join() !== stems.join()) fail(`docs.json is stale: it has [${stems}] and src/components has [${onDisk}]. Run npm run gen:docs.`);
  // A part's bodies (src/worlds/<world>/<part>.tsx) ship inside its item at components/matter/bodies/<part>.<world>.tsx.
  const bodyFiles = (fs.existsSync(worldsDir) ? fs.readdirSync(worldsDir) : []).sort().flatMap((w) => {
    const dir = path.join(worldsDir, w);
    if (!BODY_WORLDS.includes(w)) fail(`${rel(dir)}: a world folder is one of ${BODY_WORLDS.join(", ")} (Press's bodies live in the contracts)`);
    return fs.readdirSync(dir).sort().map((f) => path.join(dir, f));
  });
  for (const f of bodyFiles) {
    const m = BODY_FILE.exec(norm(path.relative(srcDir, f)));
    if (!m) fail(`${rel(f)}: a body is src/worlds/<world>/<part>.tsx`);
    if (!stems.includes(m[2])) fail(`${rel(f)}: no component "${m[2]}" for this body to belong to`);
  }
  const motionFiles = ["index.tsx", "spring.ts", "tokens.ts", "rules.ts", "device.ts", "drag.ts", "deal.ts", "hand.ts", "fun.tsx", "sound.ts"].map((f) => path.join(motionDir, f));
  for (const f of motionFiles) if (!fs.existsSync(f)) fail(`${rel(f)} is missing`);
  // A block is named after the page that shows it, so its name finds that page, and never after a component.
  const blockFiles = blockNames.map((b) => path.join(blocksDir, `${b}.tsx`));
  const pageFiles = fs.readdirSync(pagesDir);
  for (const b of blockNames) {
    if (stems.includes(b)) fail(`src/blocks/${b}.tsx: "${b}" is already a component. Name the block after its page instead.`);
    if (!pageFiles.some((f) => f.replace(/^\d+-/, "") === `${b}.tsx`)) fail(`src/blocks/${b}.tsx: no gallery page with the id "${b}" shows it. A block is named after its page (src/gallery/pages/<NN>-${b}.tsx).`);
  }

  const componentHelpers = fs.readdirSync(componentsDir).filter((f) => f.endsWith(".ts")).sort().map((f) => path.join(componentsDir, f));
  const targets = new Map();
  for (const f of [...componentFiles, ...componentHelpers, ...bodyFiles, ...motionFiles, ...blockFiles]) targets.set(f, targetOf(f));

  // 2. Transform every file once.
  const transformed = new Map();
  for (const f of targets.keys()) transformed.set(f, transformFile(f, targets));

  // 3. Item graph.
  const itemFiles = new Map(); // item -> [files]
  for (const f of targets.keys()) {
    const name = itemOf(f);
    itemFiles.set(name, [...(itemFiles.get(name) ?? []), f]);
  }
  const itemNames = [...itemFiles.keys()].sort();
  for (const name of itemNames) if (!COPY[name]) fail(`gen-registry.mjs: no entry for "${name}" in COPY. Add a title, a description and a docs line.`);

  // 4. Cross-check against gen-docs: the closure of our graph must be the files docs.json lists.
  const closure = (name, seen = new Set()) => {
    if (seen.has(name)) return seen;
    seen.add(name);
    for (const f of itemFiles.get(name)) for (const imp of transformed.get(f).imports) if (imp.file) closure(itemOf(imp.file), seen);
    return seen;
  };
  for (const stem of stems) {
    const mine = [...closure(stem)].flatMap((n) => itemFiles.get(n)).map(rel).sort();
    const theirs = [...docs[stem].files].sort();
    if (mine.join() !== theirs.join()) {
      fail(`docs.json and gen-registry.mjs disagree on the files "${stem}" needs.\n  docs.json:    ${theirs.join(", ")}\n  gen-registry: ${mine.join(", ")}`);
    }
  }

  const items = [];
  const base = (extra) => ({ $schema: SCHEMA_URL, ...extra });

  // matter (tokens) and base-styles
  items.push(base({
    name: "matter",
    type: "registry:style",
    title: COPY.matter.title,
    description: COPY.matter.description,
    cssVars: { theme: themeVars },
    css: baseCssObject,
    docs: COPY.matter.docs,
  }));
  items.push(base({
    name: "base-styles",
    type: "registry:style",
    title: COPY["base-styles"].title,
    description: COPY["base-styles"].description,
    dependencies: ["@fontsource/geist-sans", "@fontsource/geist-mono"],
    registryDependencies: [urlOf("matter")],
    css: baseStylesCss,
    docs: COPY["base-styles"].docs,
  }));

  // components, engines and blocks
  for (const name of itemNames) {
    const block = blockNames.includes(name);
    items.push(fileItem({
      name,
      type: ITEM_TYPE[name] ?? (block ? "registry:block" : "registry:ui"),
      block,
      files: itemFiles.get(name),
      transformed,
      targets,
      urlOfDep: urlOf,
      copy: COPY[name],
      docs: block ? `${COPY[name].docs} See it live at ${PRODUCTION_ORIGIN}/#${name}.` : COPY[name].docs,
    }));
  }
  // standalone Depth interactive studies (self-contained TSX + scoped CSS)
  for (const study of depthItems()) items.push(study);
  // examples: the first demo of each component page
  for (const demo of demos) {
    const target = `components/matter/examples/${demo.stem}-demo.tsx`;
    targets.set(demo.file, target);
    const t = transformFile(demo.file, targets, demo.text);
    transformed.set(demo.file, t);
    const deps = new Set();
    const pkgs = new Set();
    for (const imp of t.imports) {
      if (imp.file) deps.add(itemOf(imp.file));
      else if (!["react", "react-dom"].includes(packageOf(imp.spec))) pkgs.add(packageOf(imp.spec));
    }
    const registryDependencies = [...(t.usesMatter ? ["matter"] : []), ...[...deps].sort()].map(urlOf);
    const pageId = demo.page.replace(/^\d+-/, "").replace(/\.tsx$/, "");
    items.push(base({
      name: `${demo.stem}-demo`,
      type: "registry:example",
      title: `${COPY[demo.stem].title} example`,
      description: `A working ${COPY[demo.stem].title.toLowerCase()}: ${demo.name}, the first demo on its page (${PRODUCTION_ORIGIN}/#${pageId}). It installs the components it uses.`,
      ...(pkgs.size ? { dependencies: [...pkgs].sort() } : {}),
      ...(registryDependencies.length ? { registryDependencies } : {}),
      files: [{ path: `registry/matter/examples/${demo.stem}-demo.tsx`, type: "registry:example", content: t.text, target }],
      docs: `Import ${demo.name} from components/matter/examples/${demo.stem}-demo, or read it for how @matter/${demo.stem} is used. ${COPY[demo.stem].docs}`,
      meta: { of: demo.stem },
    }));
  }
  return { items, targets, transformed, itemFiles };
}

/* ====================================================================== one world's install */

/*
 * Beside every item above, each world gets an install of its own: r/<world>/<part>.json for every part in the world,
 * named <world>-<part>, and r/<world>/matter.json with :root and that world's tokens alone (plan 019, phase 4, shape A).
 * Nothing in src changes for it: the contract's byWorld map keeps the world's own body (or Press's, where byWorld
 * would fall back to it), and whatever only the other bodies used is dropped, imports included. The engines (motion,
 * glide, shopify, shopify-cart) ship the same files in every world, but each world has its own copy that depends on
 * r/<world>/matter.json, so nothing a world installs brings another world's tokens.
 */

/** Every world, in look.ts's order, with its name and the data-material it needs on <html> (Press needs none). */
async function loadWorlds() {
  const src = read(path.join(srcDir, "gallery", "look.ts"));
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "matter-registry-"));
  const tmp = path.join(dir, "look.mjs");
  fs.writeFileSync(tmp, js);
  try {
    const { MATERIALS } = await import(pathToFileURL(tmp).href);
    const worlds = MATERIALS.map((m) => ({ id: m.id, name: m.name, attribute: m.attribute }));
    for (const w of worlds) if (w.id !== "press" && !BODY_WORLDS.includes(w.id)) fail(`look.ts has the world "${w.id}", which BODY_WORLDS in gen-registry.mjs does not know`);
    return worlds;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const parseTsx = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** An exported `const name = { ... }` of a page, as its top-level properties' nodes. */
function pageObject(sf, name) {
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st) || !st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    for (const d of st.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer && ts.isObjectLiteralExpression(d.initializer)) {
        return new Map(d.initializer.properties.filter(ts.isPropertyAssignment).map((p) => [p.name.getText(sf), p.initializer]));
      }
    }
  }
  return null;
}
const stringsOf = (node, where) => {
  if (!ts.isArrayLiteralExpression(node) || !node.elements.every(ts.isStringLiteral)) fail(`${where}: expected an array of strings`);
  return node.elements.map((e) => e.text);
};

/** The parts each world holds: a part is in a world when a page that documents it is (meta.worlds absent, or naming it). */
function partsByWorld(worlds) {
  const out = new Map(worlds.map((w) => [w.id, new Set()]));
  for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith(".tsx")).sort()) {
    const file = path.join(pagesDir, f);
    const sf = parseTsx(file, read(file));
    const docsOf = pageObject(sf, "docs")?.get("components");
    if (!docsOf) continue;
    const metaWorlds = pageObject(sf, "meta")?.get("worlds");
    const pageWorlds = metaWorlds ? stringsOf(metaWorlds, `${rel(file)} meta.worlds`) : worlds.map((w) => w.id);
    for (const stem of stringsOf(docsOf, `${rel(file)} docs.components`)) {
      if (!stems.includes(stem)) fail(`${rel(file)}: docs.components names "${stem}", which is not a component`);
      for (const w of pageWorlds) (out.get(w) ?? fail(`${rel(file)}: meta.worlds names "${w}", which look.ts does not have`)).add(stem);
    }
  }
  return out;
}

const WORLD_KEYS = new Set(["press", ...BODY_WORLDS]);

/**
 * A contract as one world draws it. Every byWorld(material, map) keeps one entry, the world's own or Press's where the
 * map has none (byWorld's own fallback, motion/deal.ts), written `{ press: <it> }`: the call still type-checks and
 * returns it under any material. The map is an object literal of world keys, or a top-level const in the same file
 * that is used only as byWorld maps; anything else fails, so a new shape is taught here, not shipped half rewritten.
 * Then whatever only the dropped entries used goes (dropUnused).
 */
function oneWorld(file, text, world) {
  const sf = parseTsx(file, text);
  const at = (node) => `${rel(file)}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`;
  const refuse = (node, why) => fail(`${at(node)}: the per-world rewrite does not understand this byWorld (${why}). Write it as byWorld(material, { press: X, flat: Y, ... }), or teach oneWorld() in gen-registry.mjs the new shape.`);
  const calls = [];
  const named = new Map(); // identifier text -> its Identifier nodes
  (function walk(node) {
    if (ts.isIdentifier(node)) named.set(node.text, [...(named.get(node.text) ?? []), node]);
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "byWorld") calls.push(node);
    ts.forEachChild(node, walk);
  })(sf);
  for (const id of named.get("byWorld") ?? []) {
    const p = id.parent;
    const callee = ts.isCallExpression(p) && p.expression === id;
    const imported = ts.isImportSpecifier(p) && !p.propertyName;
    if (!callee && !imported) refuse(id, "byWorld is used as a value, not called");
  }
  const maps = new Set();
  const isMapArg = (node) => ts.isCallExpression(node.parent) && node.parent.arguments[1] === node && calls.includes(node.parent);
  for (const call of calls) {
    if (call.arguments.length !== 2) refuse(call, `${call.arguments.length} arguments`);
    let map = call.arguments[1];
    if (ts.isIdentifier(map)) {
      const decl = sf.statements.filter(ts.isVariableStatement).flatMap((s) => s.declarationList.declarations).find((d) => ts.isIdentifier(d.name) && d.name.text === map.text);
      if (!decl || !(decl.parent.flags & ts.NodeFlags.Const)) refuse(call, `${map.text} is not a top-level const of this file`);
      if (!decl.initializer || !ts.isObjectLiteralExpression(decl.initializer)) refuse(call, `${map.text} is not an object literal`);
      const elsewhere = (named.get(map.text) ?? []).filter((n) => n !== decl.name && !isMapArg(n));
      if (elsewhere.length) refuse(elsewhere[0], `${map.text} is also used outside byWorld, so rewriting it would change that use`);
      map = decl.initializer;
    }
    if (!ts.isObjectLiteralExpression(map)) refuse(call, "the map is not an object literal or a const naming one");
    maps.add(map);
  }
  const edits = [];
  for (const map of maps) {
    const entries = new Map();
    for (const p of map.properties) {
      if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && WORLD_KEYS.has(p.name.text)) entries.set(p.name.text, p.initializer.getText(sf));
      else if (ts.isShorthandPropertyAssignment(p) && WORLD_KEYS.has(p.name.text)) entries.set(p.name.text, p.name.text);
      else refuse(p, `"${p.getText(sf).slice(0, 40)}" is not a world's entry`);
    }
    if (!entries.has("press")) refuse(map, "the map has no press entry to fall back on");
    edits.push([map.getStart(sf), map.getEnd(), `{ press: ${entries.get(world) ?? (world === "matte" ? entries.get("flat") : null) ?? entries.get("press")} }`]);
  }
  if (!edits.length) return text;
  return dropUnused(file, text, applyEdits(text, edits));
}

/**
 * Drop what a rewrite left unused, as noUnusedLocals would flag it in a host: a top-level declaration (not exported)
 * or an imported name that `before` used and `after` no longer does. Repeats until nothing more goes, since a body
 * that goes can leave its own helpers unused.
 */
function dropUnused(file, before, after) {
  const uses = (sf) => {
    const decls = new Set();
    for (const st of sf.statements) for (const d of declared(st)) decls.add(d.name);
    const count = new Map();
    (function walk(node) {
      if (ts.isIdentifier(node) && !decls.has(node) && !isMemberName(node)) count.set(node.text, (count.get(node.text) ?? 0) + 1);
      ts.forEachChild(node, walk);
    })(sf);
    return count;
  };
  /* A name that is a member, not a reference: Math.round's round, an object's key, a JSX attribute. Shadowing is not
     resolved, so a local with an outer name's text keeps that name: the drop can keep too much, never too little. */
  const isMemberName = (node) => {
    const p = node.parent;
    if (ts.isPropertyAccessExpression(p) || ts.isQualifiedName(p)) return (p.name ?? p.right) === node;
    if (ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p) || ts.isMethodSignature(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p) || ts.isEnumMember(p) || ts.isJsxAttribute(p)) return p.name === node;
    if (ts.isBindingElement(p) || ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return p.propertyName === node;
    return false;
  };
  const wasUsed = uses(parseTsx(file, before));
  for (;;) {
    const sf = parseTsx(file, after);
    const now = uses(sf);
    const gone = (name) => wasUsed.has(name.text) && !now.has(name.text);
    const edits = [];
    const lineEnd = (end) => (after[end] === "\n" ? end + 1 : end);
    for (const st of sf.statements) {
      const names = declared(st);
      if (!names.length || !names.some((d) => gone(d.name))) continue;
      if (ts.isImportDeclaration(st)) {
        const keep = names.filter((d) => !gone(d.name));
        if (!keep.length) edits.push([st.getStart(sf), lineEnd(st.getEnd()), ""]);
        else {
          const clause = st.importClause;
          if (clause.name || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) fail(`${rel(file)}: dropping part of "${st.getText(sf)}" is not taught to dropUnused()`);
          const b = clause.namedBindings;
          edits.push([b.getStart(sf), b.getEnd(), `{ ${keep.map((d) => d.node.getText(sf)).join(", ")} }`]);
        }
      } else if (names.length === 1) {
        edits.push([st.getFullStart(), st.getEnd(), ""]);
      } else fail(`${rel(file)}: "${st.getText(sf).slice(0, 60)}" declares several names and some went unused; dropUnused() removes whole statements only`);
    }
    if (!edits.length) return after;
    after = applyEdits(after, edits);
  }
}

/** The names a top-level statement declares that a rewrite may leave unused: [{ name: Identifier, node }]. Exports are kept. */
function declared(st) {
  if (st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword || m.kind === ts.SyntaxKind.DeclareKeyword)) return [];
  if (ts.isImportDeclaration(st)) {
    const c = st.importClause;
    if (!c) return [];
    const out = [];
    if (c.name) out.push({ name: c.name, node: c.name });
    if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) out.push({ name: c.namedBindings.name, node: c.namedBindings });
    if (c.namedBindings && ts.isNamedImports(c.namedBindings)) for (const e of c.namedBindings.elements) out.push({ name: e.name, node: e });
    return out;
  }
  if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isEnumDeclaration(st)) && st.name) return [{ name: st.name, node: st }];
  if (ts.isVariableStatement(st)) return st.declarationList.declarations.filter((d) => ts.isIdentifier(d.name)).map((d) => ({ name: d.name, node: d }));
  return [];
}

/** Where one world's item lives: r/<world>/<part>.json. */
const worldUrlOf = (world, name) => `${origin}/r/${world}/${name}.json`;

/** :root and one world's tokens: every rule for another world's data-material goes, and what it leaves empty. */
function worldCss(world) {
  const others = [...BODY_WORLDS].filter((w) => w !== world);
  const other = (part) => others.some((w) => part.includes(`data-material="${w}"`));
  /* A selector list loses only the parts that name another world: the reduced-motion and more-contrast blocks list
     every world that restates them beside :root, and must still reach this one. A rule goes when nothing is left. */
  const own = (selector) => splitTop(selector, ",").map((p) => p.trim()).filter((p) => !other(p)).join(", ");
  const keep = (nodes) =>
    nodes.flatMap((n) => {
      if (n.k === "rule") {
        const selector = own(n.selector);
        return selector ? [selector === n.selector ? n : { ...n, selector }] : [];
      }
      return [n.nodes ? { ...n, nodes: keep(n.nodes) } : n];
    });
  return toCssObject(prune(keep(sharedCss)), `tokens.css for ${world}`);
}

/**
 * Every world's items, named <world>-<part> (and <world>-matter), each with the files it ships. A world holds its parts
 * (partsByWorld) and any item they import, so its items only ever depend on its own.
 */
function buildWorlds(worlds, { targets, transformed, itemFiles }) {
  const parts = partsByWorld(worlds);
  return worlds.map((w) => {
    const out = [];
    const attr = w.attribute ? `data-material="${w.attribute}"` : null;
    out.push({
      $schema: SCHEMA_URL,
      name: `${w.id}-matter`,
      type: "registry:style",
      title: `Matter UI tokens, ${w.name}`,
      description: `${COPY.matter.description.replace(/ Every name starts with matter.*$/, "")} ${w.name}'s alone: the defaults (:root) and ${attr ? `${w.name}'s own tokens, under ${attr}` : "nothing for another world"}. Every name starts with matter, so none of it touches your own.`,
      cssVars: { theme: themeVars },
      css: worldCss(w.id),
      docs: `Added to your global CSS: --matter-* variables and Tailwind names such as bg-matter-surface-1, with ${w.name}'s tokens and no other world's. ${attr ? `Put ${attr} on <html> for ${w.name} to draw. ` : ""}Dark follows .dark, [data-theme="dark"] or the system setting. Install ${w.name}'s parts from ${origin}/r/${w.id}/<part>.json.`,
    });
    const queue = [...parts.get(w.id)].sort();
    const done = new Set();
    while (queue.length) {
      const stem = queue.shift();
      if (done.has(stem)) continue;
      done.add(stem);
      /* The files: the item's own (the contract, an engine's modules), each as this world draws it, and the bodies they
         still import. A body of another world left behind is a bug here. */
      const mine = itemFiles.get(stem);
      const local = new Map(transformed);
      const files = mine.filter((f) => !BODY_FILE.test(norm(path.relative(srcDir, f))));
      /* The engine defines byWorld and draws no body: only a component is cut to one world. */
      for (const f of files) if (f.startsWith(componentsDir + path.sep)) local.set(f, transformFile(f, targets, oneWorld(f, read(f), w.id)));
      for (let i = 0; i < files.length; i++) {
        for (const imp of local.get(files[i]).imports) if (imp.file && mine.includes(imp.file) && !files.includes(imp.file)) files.push(imp.file);
      }
      for (const f of files) {
        const body = BODY_FILE.exec(norm(path.relative(srcDir, f)));
        if (body && body[1] !== w.id && !(w.id === "matte" && body[1] === "flat")) fail(`${w.id}-${stem}: ships ${rel(f)}, ${body[1]}'s body`);
      }
      const item = fileItem({
        name: `${w.id}-${stem}`,
        type: ITEM_TYPE[stem] ?? "registry:ui",
        files,
        transformed: local,
        targets,
        urlOfDep: (dep) => worldUrlOf(w.id, dep),
        copy: { title: `${COPY[stem].title}, ${w.name}`, description: `${COPY[stem].description} ${w.name}'s install: ${w.name}'s body alone.` },
        docs: `${COPY[stem].docs}${attr && !COPY[stem].docs.includes(attr) ? ` Draws ${w.name}: put ${attr} on <html>.` : ""}`,
      });
      out.push(item);
      for (const url of item.registryDependencies ?? []) {
        const m = new RegExp(`/r/${w.id}/([\\w-]+)\\.json$`).exec(url);
        if (!m) fail(`${w.id}-${stem}: depends on ${url}, outside ${w.id}`);
        if (m[1] !== "matter" && !done.has(m[1])) queue.push(m[1]);
      }
    }
    return { world: w.id, items: out };
  });
}

/** A world's item by the name its file has under r/<world>/: device-button is button.json. */
const bareName = (world, name) => name.slice(world.length + 1);

/* ========================================================================= versions */

const lockFile = path.join(root, "registry.lock.json");
const CHANGELOG_URL = `${PRODUCTION_ORIGIN}/changelog.md`;

/** What an item installs, as a stable hash: files, CSS and dependencies. Its title, description and docs are not part of it. */
function installHash(item) {
  const nameOf = (url) => url.slice(url.lastIndexOf("/") + 1).replace(/\.json$/, "");
  const shape = {
    type: item.type,
    dependencies: item.dependencies ?? [],
    registryDependencies: (item.registryDependencies ?? []).map(nameOf),
    cssVars: item.cssVars ?? null,
    css: item.css ?? null,
    files: (item.files ?? []).map((f) => ({ target: f.target, type: f.type, content: f.content })),
  };
  return createHash("sha256").update(JSON.stringify(shape)).digest("hex").slice(0, 16);
}

/** The comment that opens every installed file. */
const stampOf = (name, version) => `// @matter/${name} ${version}. What changed: ${CHANGELOG_URL}`;

/**
 * Give every item its version, check it against the lock, and stamp it. Returns the lock to write and any errors.
 * Runs before the verifier, so the verifier sees the stamped files.
 */
function versionItems(items) {
  const errs = [];
  let changelog;
  try {
    changelog = readChangelog();
  } catch (e) {
    return { errs: [e.message], lock: null };
  }
  let versions;
  try {
    versions = itemVersions(changelog, items.filter((i) => i.type !== "registry:example").map((i) => i.name));
  } catch (e) {
    return { errs: [e.message], lock: null };
  }
  const released = new Map(changelog.releases.map((r) => [r.version, r.date]));
  const latest = changelog.releases[0].version;
  const old = fs.existsSync(lockFile) ? JSON.parse(read(lockFile)) : { items: {} };
  const lock = {};
  for (const item of items) {
    if (item.type === "registry:example") {
      /* Documentation, not a component: no lock entry, the version of the component it shows. */
      const version = versions.get(item.meta.of);
      item.meta = { version, released: released.get(version), changelog: CHANGELOG_URL, example: `@matter/${item.meta.of}` };
      for (const f of item.files) f.content = f.content.replace(/^"use client";\n/, `"use client";\n// @matter/${item.name}, an example for ${item.meta.example} ${version}. What changed: ${CHANGELOG_URL}\n`);
      continue;
    }
    const version = versions.get(item.name);
    const hash = installHash(item);
    const before = old.items?.[item.name];
    if (before && compareVersions(version, before.version) < 0) {
      errs.push(`${item.name}: registry.lock.json has it at ${before.version}, but the newest CHANGELOG.md entry that names it is ${version}. Put its entry back.`);
    } else if (before && before.hash !== hash && compareVersions(version, before.version) === 0 && version !== latest) {
      // The newest release stays open: an item it already names can change again until the next release starts.
      errs.push(`${item.name}: what it installs changed since ${before.version}, but CHANGELOG.md has no newer entry for it. Add one under today's release ("- **changed** \`${item.name}\`: ..."), then run npm run gen:registry and commit registry.lock.json.`);
    }
    lock[item.name] = { version, hash };
    item.meta = { ...(item.meta ?? {}), version, released: released.get(version), changelog: CHANGELOG_URL };
    for (const f of item.files ?? []) {
      const stamp = f.target?.endsWith(".css")
        ? `/* @matter/${item.name} ${version}. What changed: ${CHANGELOG_URL} */`
        : stampOf(item.name, version);
      f.content = f.content.startsWith('"use client";\n') ? `"use client";\n${stamp}\n${f.content.slice('"use client";\n'.length)}` : `${stamp}\n${f.content}`;
    }
  }
  const sorted = Object.fromEntries(Object.keys(lock).sort().map((k) => [k, lock[k]]));
  return { errs, lock: { $comment: "Written by scripts/gen-registry.mjs. What each registry item installs, hashed, and the release that last changed it. Commit it with the change.", latest: changelog.releases[0].version, items: sorted } };
}

/* ================================================================ schema validation */

const ITEM_TYPES = ["registry:lib", "registry:block", "registry:component", "registry:ui", "registry:hook", "registry:page", "registry:file", "registry:theme", "registry:style", "registry:item", "registry:base", "registry:font", "registry:example", "registry:internal"];
const ITEM_KEYS = ["$schema", "extends", "name", "title", "author", "description", "dependencies", "devDependencies", "registryDependencies", "files", "tailwind", "cssVars", "css", "envVars", "meta", "docs", "categories", "type"];

/** The rules of shadcn 4.21.0's registryItemSchema, as far as our items use them. */
function validateItem(item) {
  const errs = [];
  const bad = (m) => errs.push(`${item.name ?? "?"}: ${m}`);
  const isStr = (v) => typeof v === "string";
  const strList = (k) => { if (item[k] !== undefined && !(Array.isArray(item[k]) && item[k].every(isStr))) bad(`${k} must be a list of strings`); };
  for (const k of Object.keys(item)) if (!ITEM_KEYS.includes(k)) bad(`unknown field "${k}"`);
  if (!isStr(item.name) || !item.name) bad("name must be a non-empty string");
  if (!ITEM_TYPES.includes(item.type)) bad(`type "${item.type}" is not a registry item type`);
  if (item.type === "registry:base" || item.type === "registry:font") bad(`${item.type} has extra required fields; not used here`);
  for (const k of ["title", "description", "docs", "extends", "$schema"]) if (item[k] !== undefined && !isStr(item[k])) bad(`${k} must be a string`);
  if (item.author !== undefined && (!isStr(item.author) || item.author.length < 2)) bad("author needs at least 2 characters");
  for (const k of ["dependencies", "devDependencies", "registryDependencies", "categories"]) strList(k);
  if (item.files !== undefined) {
    if (!Array.isArray(item.files)) bad("files must be a list");
    else for (const f of item.files) {
      if (!isStr(f.path) || !f.path) bad("a file needs a path");
      if (!ITEM_TYPES.includes(f.type)) bad(`file ${f.path}: type "${f.type}" is not a registry item type`);
      if (f.content !== undefined && !isStr(f.content)) bad(`file ${f.path}: content must be a string`);
      if (f.target !== undefined && !isStr(f.target)) bad(`file ${f.path}: target must be a string`);
      if ((f.type === "registry:file" || f.type === "registry:page") && !f.target) bad(`file ${f.path}: ${f.type} needs a target`);
      for (const k of Object.keys(f)) if (!["path", "content", "type", "target"].includes(k)) bad(`file ${f.path}: unknown field "${k}"`);
    }
  }
  if (item.cssVars !== undefined) {
    for (const [k, v] of Object.entries(item.cssVars)) {
      if (!["theme", "light", "dark"].includes(k)) bad(`cssVars.${k} is not theme, light or dark`);
      else if (!v || typeof v !== "object" || !Object.values(v).every(isStr)) bad(`cssVars.${k} must map names to strings`);
    }
  }
  const cssOk = (v) => isStr(v) || (Array.isArray(v) && v.every((x) => isStr(x) || (x && typeof x === "object" && Object.values(x).every(isStr)))) || (v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every(cssOk));
  if (item.css !== undefined && !(item.css && typeof item.css === "object" && Object.values(item.css).every(cssOk))) bad("css must be nested objects of strings");
  return errs;
}

/** shadcn's own zod schema, when the package can be found (SHADCN_PKG, or `shadcn` next to the gallery). */
async function loadShadcnSchema() {
  const candidates = [];
  if (process.env.SHADCN_PKG) candidates.push(path.join(path.resolve(process.env.SHADCN_PKG), "dist", "schema", "index.js"));
  try { candidates.push(createRequire(path.join(root, "package.json")).resolve("shadcn/schema")); } catch { /* not installed */ }
  for (const c of candidates) {
    try {
      const mod = await import(pathToFileURL(c).href);
      if (mod.registryItemSchema) return mod;
    } catch { /* try the next */ }
  }
  return null;
}

/* ===================================================================== the verifier */

const ALLOWED_FOREIGN_VARS = [/^--radix-/, /^--tw-/, new RegExp(`^(?:${SHADCN_BRIDGE.join("|")})$`)];
/* Read by matter and set by the caller, never declared: a dialog's glass shadow, and the face a project chooses, which every
   world's --matter-font-sans reads first (tokens.css, proposals/worlds.md decision 14). */
const CALLER_VARS = new Set(["--matter-glass-shadow", "--matter-font-choice"]);

/** The variables a shipped file declares for itself: an arbitrary property ([--cmd-list-max:none]) or a style key ("--x": ...). */
const localVars = (text) =>
  [...text.matchAll(/\[(--[a-zA-Z][\w-]*):/g), ...text.matchAll(/["'](--[a-zA-Z][\w-]*)["']\s*:/g)].map((m) => m[1]).filter((n) => !n.startsWith("--matter-"));

/**
 * Check items as a host sees them. A world's view (main) also passes `matterUrl`, its own tokens item; `anotherWorld`, the
 * custom properties only another world's tokens declare, which its CSS may read behind a var() fallback (font-field
 * reads Device's --field-font, else the sans); and `inherited`, per item, the local variables of the all-worlds item it
 * is cut from, so it is held to that item's standard and no lower.
 */
function verify(items, targets, transformed, shadcn, { matterUrl = urlOf("matter"), anotherWorld = new Set(), inherited = new Map() } = {}) {
  const errs = [];
  const byName = new Map(items.map((i) => [i.name, i]));
  const bad = (where, m) => errs.push(`${where}: ${m}`);

  for (const item of items) errs.push(...validateItem(item));
  if (shadcn) {
    for (const item of items) {
      const r = shadcn.registryItemSchema.safeParse(item);
      if (!r.success) bad(item.name, `shadcn's schema: ${r.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
    }
  }

  // ---- the shipped CSS: what is declared, what is read
  const matter = byName.get("matter");
  const declared = new Set(); // custom properties the shipped CSS defines
  const read = new Set(); // custom properties it reads
  const bareRead = new Set(); // ...of which these are read somewhere with no fallback
  const reads = (v) => {
    for (const m of v.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
      read.add(m[1]);
      if (!m[2]) bareRead.add(m[1]);
    }
  };
  const selectors = [];
  const walkCss = (obj, trail) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "string") {
        if (k.startsWith("--")) declared.add(k);
        reads(v);
        selectors.push({ trail, decl: k, value: v });
      } else {
        if (!k.startsWith("@")) selectors.push({ trail, selector: k });
        walkCss(v, [...trail, k]);
      }
    }
  };
  walkCss(matter.css, []);
  for (const [k, v] of Object.entries(matter.cssVars.theme)) {
    declared.add(`--${k}`);
    reads(v);
  }
  const inputs = new Set([...read].filter((v) => !declared.has(v) && !(anotherWorld.has(v) && !bareRead.has(v)))); // read, never defined: set by the caller
  for (const v of inputs) if (!ALLOWED_FOREIGN_VARS.some((re) => re.test(v)) && !CALLER_VARS.has(v)) bad("matter", `reads ${v}, which nothing defines`);

  const themeShape = new RegExp(`^--(?:${THEME_NS.join("|")})-matter(?:-|$)`);
  for (const name of declared) {
    if (!(name.startsWith("--matter-") || themeShape.test(name))) bad("matter", `declares ${name}, which is not a matter name`);
  }
  for (const s of selectors) {
    if (s.selector !== undefined) {
      for (const part of splitTop(s.selector, ",").map((x) => x.trim())) {
        // A nested element selector inherits its parent scope. Only global
        // element rules (including those within media queries) style the host.
        if (s.trail.every(parent => parent.startsWith("@")) && /^(html|body|h[1-6]|button|input|select|textarea|a|p|\*|b|strong|th)\b/.test(part)) bad("matter", `has an element selector "${part}"; element styles belong in base-styles`);
      }
      if (s.selector.includes("data-theme")) {
        for (const part of splitTop(s.selector, ",").map((x) => x.trim())) {
          if (part === '[data-theme="dark"]' && !s.selector.includes(".dark")) bad("matter", `"${s.selector}" lacks the .dark alias`);
          if (part === '[data-theme="light"]' && !s.selector.includes(".light")) bad("matter", `"${s.selector}" lacks the .light alias`);
          if (part === "[data-theme]" && !(s.selector.includes(".dark") && s.selector.includes(".light"))) bad("matter", `"${s.selector}" lacks the .dark/.light aliases`);
        }
        if (s.selector.includes(":not([data-theme=\"light\"])")) bad("matter", `"${s.selector}" lacks the .light exclusion`);
      }
    }
    if (s.decl === "color-scheme") bad("matter", "sets color-scheme, which would change the host's scrollbars and form controls");
    if (s.value === "initial" || s.value === "unset" || s.value === "revert") bad("matter", `resets ${s.decl} with ${s.value}`);
  }
  const trailText = selectors.map((s) => s.trail.join(" ")).join("|");
  if (/@layer base/.test(trailText)) bad("matter", "has an @layer base rule; those belong in base-styles");
  if (!("@media (prefers-color-scheme: dark)" in matter.css)) bad("matter", "lost the system dark preference block");
  if (/^--(color|radius|shadow|text|font-weight)-\*$/.test(Object.keys(matter.cssVars.theme).join("|"))) bad("matter", "resets a Tailwind theme namespace");

  const styles = byName.get("base-styles");
  const stylesWalk = (obj) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "string") {
        for (const m of v.matchAll(/var\(\s*(--[\w-]+)/g)) if (!declared.has(m[1])) bad("base-styles", `reads ${m[1]}, which matter does not define`);
        if (k.startsWith("--") && !k.startsWith("--matter-")) bad("base-styles", `declares ${k}, which is not a matter name`);
      } else stylesWalk(v);
    }
  };
  if (styles) stylesWalk(styles.css);

  // ---- the shipped files
  const isDepthStudy = (item) => item.name.startsWith("depth-") && Boolean(item.meta?.component);
  const shippedTargets = new Set([...targets.values(), ...items.flatMap((i) => (i.files ?? []).map((f) => f.target))]);
  const unprefixedVarRe = tokenVarRe; // global regex; reset lastIndex per use
  const closureOf = (item, seen = new Set()) => {
    for (const u of item.registryDependencies ?? []) {
      const n = byName.get(u.slice(u.lastIndexOf("/") + 1, -".json".length)) ?? bad(item.name, `registryDependency ${u} is not an item of this registry`);
      if (n && !seen.has(n.name)) { seen.add(n.name); closureOf(n, seen); }
    }
    return seen;
  };
  const stringLiterals = (text, name) => {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    return textPieces(sf).filter((p) => p[2] === "class").map(([a, b]) => text.slice(a, b));
  };
  /** Words a second renaming pass would still change: matter utilities that kept their old name. */
  const survivors = (text, name) => {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const found = [];
    for (const [a, b, mode] of textPieces(sf)) {
      const before = text.slice(a, b);
      const after = renameText(before, mode);
      if (after === before) continue;
      const was = before.split(/\s+/);
      const now = after.split(/\s+/);
      was.forEach((w, i) => { if (w !== now[i]) found.push(w); });
    }
    return found;
  };

  // A component may keep variables of its own: ones a shipped file declares as an arbitrary property
  // ([--cmd-list-max:none]) or a style key ("--x": ...). Another file may read them when its item depends on the
  // declaring item, so the host always has both (the popover reads the dialog's --sheet-foot). Matter tokens are not
  // local: they must come from the shipped CSS.
  const itemByName = new Map(items.map((i) => [i.name, i]));
  const depsOf = (item, seen = new Set()) => {
    if (seen.has(item.name)) return seen;
    seen.add(item.name);
    for (const url of item.registryDependencies ?? []) {
      const dep = itemByName.get(url.split("/").pop().replace(/\.json$/, ""));
      if (dep) depsOf(dep, seen);
    }
    return seen;
  };
  const localsOf = (item) => new Set([...depsOf(item)].flatMap((n) => (itemByName.get(n).files ?? []).flatMap((f) => localVars(f.content))));

  for (const item of items) {
    const scopedStudy = isDepthStudy(item);
    const local = new Set([...localsOf(item), ...(inherited.get(item.name) ?? [])]);
    for (const file of item.files ?? []) {
      const where = `${item.name} ${file.target}`;
      const text = file.content;
      if (/(?<![\w$])__[A-Z][A-Z_]*__(?![\w$])/.test(text)) bad(where, "uses a build-time global (__X__) that a host does not define");
      if (!(item.registryDependencies ?? []).includes(matterUrl) && (text.match(/--matter-|-matter-|matter-(glass|raised|trim|lit|grain)/))) {
        bad(where, "uses matter names but the item does not depend on matter");
      }
      if (file.target.endsWith(".css")) continue;
      if (!scopedStudy) {
        unprefixedVarRe.lastIndex = 0;
        const stray = [...text.matchAll(unprefixedVarRe)].map((m) => m[0]);
        if (stray.length) bad(where, `unprefixed matter custom property survives: ${[...new Set(stray)].join(", ")}`);
        /* An example's or a block's text is a page's words too ("git push --force"), so it is read only where CSS reads a property. */
        const varRe = item.type === "registry:example" || item.type === "registry:block" ? /(?:var\(\s*|\(|["'`])(--[a-zA-Z][\w-]*)/g : /(?<![\w-])(--[a-zA-Z][\w-]*)/g;
        const names = new Set([...text.matchAll(varRe)].map((m) => m[1]));
        for (const n of names) {
          if (ALLOWED_FOREIGN_VARS.some((re) => re.test(n))) continue;
          if (local.has(n)) continue;
          /* sound.ts reads Device's --matter-sound-* tokens and returns null when absent outside Device. */
          if (file.target === "lib/matter/motion/sound.ts" && anotherWorld.has(n)) continue;
          if (!declared.has(n) && !CALLER_VARS.has(n)) bad(where, `uses ${n}, which the shipped CSS does not define`);
        }
        const left = survivors(text, file.target);
        if (left.length) bad(where, `unprefixed matter utility survives: ${[...new Set(left)].join(", ")}`);
        for (const lit of stringLiterals(text, file.target)) {
          const words = lit.split(/\s+/);
          if (words.some((w) => VARIANTS_THEN("transition(?:-|$)").test(w)) && !(words.some((w) => VARIANTS_THEN("duration-").test(w)) && words.some((w) => VARIANTS_THEN("ease-").test(w)))) {
            bad(where, `"${lit.slice(0, 60)}..." has a transition without its own duration and ease; a host's default transition would apply`);
          }
        }
      }
      if (!text.startsWith('"use client";') && file.target.endsWith(".tsx")) bad(where, 'lacks "use client"');

      const sf = ts.createSourceFile(file.target, text, ts.ScriptTarget.Latest, true, file.target.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const closure = closureOf(item);
      const importsOf = [];
      const visit = (node) => {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) importsOf.push(node.moduleSpecifier.text);
        else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) importsOf.push(node.arguments[0].text);
        ts.forEachChild(node, visit);
      };
      visit(sf);
      const findAsChild = (node) => {
        if (ts.isJsxAttribute(node) && node.name.getText(sf) === "asChild") bad(where, "has a written asChild attribute; shadcn's CLI would turn it into a render prop in a base-* host");
        ts.forEachChild(node, findAsChild);
      };
      findAsChild(sf);
      for (const spec of importsOf) {
        if (spec.startsWith("@/") || spec.startsWith("~/")) { bad(where, `imports "${spec}", which depends on the host's alias`); continue; }
        if (spec.startsWith(".")) {
          const dir = path.posix.dirname(file.target);
          const joined = path.posix.normalize(path.posix.join(dir, spec));
          const hit = [joined, `${joined}.tsx`, `${joined}.ts`, `${joined}/index.tsx`, `${joined}/index.ts`].find((c) => shippedTargets.has(c));
          if (!hit) { bad(where, `imports "${spec}", which is not a shipped file`); continue; }
          const owner = items.find((i) => (i.files ?? []).some((f) => f.target === hit));
          if (owner.name !== item.name && !closure.has(owner.name)) bad(where, `imports ${hit} from ${owner.name}, which is not in its registryDependencies`);
        } else {
          const pkg = packageOf(spec);
          if (pkg === "react" || pkg === "react-dom") continue;
          const have = new Set([...(item.dependencies ?? []), ...[...closure].flatMap((n) => byName.get(n).dependencies ?? [])]);
          if (!have.has(pkg)) bad(where, `imports ${pkg}, which neither the item nor its dependencies declare`);
        }
      }
    }
    for (const u of item.registryDependencies ?? []) if (!u.startsWith("http://") && !u.startsWith("https://")) bad(item.name, `registryDependency "${u}" is not an absolute URL (shadcn would look for it in its own registry)`);
  }
  return errs;
}

/* ---- the Tailwind cross-check: the same classes, original theme vs shipped theme */

/** CSS class selector text -> the token it was made from (`.hover\:bg-x` -> `hover:bg-x`). */
const unescapeCss = (s) => s.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, "$1");

/** Tailwind's output -> Map<token, canonical CSS of every rule it made, sorted>. Only the utilities layer. */
function utilityRules(css) {
  const out = new Map();
  const text = (nodes) => nodes.map((n) => (n.k === "decl" ? `${n.prop}:${n.value}` : n.k === "rule" ? `${n.selector}{${text(n.nodes)}}` : `@${n.name} ${n.params}${n.nodes ? `{${text(n.nodes)}}` : ""}`)).join(";");
  const visit = (nodes, trail) => {
    for (const n of nodes) {
      if (n.k === "at" && n.nodes) {
        if (trail === null) { if (n.name === "layer" && n.params === "utilities") visit(n.nodes, ""); }
        else visit(n.nodes, `${trail}@${n.name} ${n.params} `);
      }
      else if (n.k === "rule" && trail !== null) {
        const m = /^\.((?:\\.|[\w-])+)/.exec(n.selector);
        if (!m) continue;
        const token = unescapeCss(m[1]);
        out.set(token, [...(out.get(token) ?? []), `${trail}${n.selector}{${text(n.nodes)}}`]);
      }
    }
  };
  visit(parseCss(css, "tailwind output"), null);
  return new Map([...out].map(([k, v]) => [k, v.sort().join(" ")]));
}

async function tailwindCrossCheck(items) {
  const errs = [];
  let compile;
  let twRoot;
  try {
    const req = createRequire(path.join(root, "package.json"));
    twRoot = path.dirname(req.resolve("tailwindcss/package.json"));
    ({ compile } = await import(pathToFileURL(path.join(twRoot, "dist", "lib.mjs")).href));
  } catch {
    return { errs: ["the Tailwind cross-check needs the tailwindcss package (npm ci --prefix gallery)"], count: 0 };
  }
  const loadStylesheet = async (id) => {
    const m = /^tailwindcss(?:\/(.+))?$/.exec(id);
    if (!m) return fail(`cross-check: cannot load stylesheet ${id}`);
    const p = path.join(twRoot, m[1] ? (m[1].endsWith(".css") ? m[1] : `${m[1]}.css`) : "index.css");
    return { path: p, base: path.dirname(p), content: read(p) };
  };

  // Candidates: every whitespace-separated word of every original string literal, with its renamed twin.
  const pairs = new Map();
  for (const f of [componentsDir, motionDir, blocksDir, ...BODY_WORLDS.map((w) => path.join(worldsDir, w))].filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).map((x) => path.join(d, x)))) {
    if (!/\.tsx?$/.test(f)) continue;
    const sf = ts.createSourceFile(f, read(f), ts.ScriptTarget.Latest, true, f.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const take = (s) => { for (const tok of s.split(/\s+/)) if (/[a-z]/.test(tok)) pairs.set(tok, renameText(tok, "class")); };
    const walk = (node) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) take(node.text);
      ts.forEachChild(node, walk);
    };
    walk(sf);
  }

  // A: the gallery's stylesheet, strict mode on (what sync-tokens.mjs makes). B: a host with Tailwind's
  // default theme (not strict) plus exactly what the matter item ships.
  const matter = items.find((i) => i.name === "matter");
  const strict = "@theme {\n  --color-*: initial;\n  --radius-*: initial;\n  --shadow-*: initial;\n  --font-weight-*: initial;\n  --text-*: initial;\n  --font-weight-normal: 400;\n}\n";
  const galleryCss = `@import "tailwindcss";\n${strict}${tokensText}\n${tailwindText.replace(/@import "tailwindcss";\s*@import "\.\/tokens\.css";/, "").replace(/@custom-variant[^\n]*\n/, "")}`;
  const hostCss = `@import "tailwindcss";\n@theme inline {\n${Object.entries(matter.cssVars.theme).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}\n${cssObjectToText(matter.css)}`;
  const a = await compile(galleryCss, { base: root, loadStylesheet });
  const b = await compile(hostCss, { base: root, loadStylesheet });
  const rulesA = utilityRules(a.build([...pairs.keys()]));
  const rulesB = utilityRules(b.build([...new Set(pairs.values())]));

  let checked = 0;
  for (const [orig, ren] of pairs) {
    const ca = rulesA.get(orig);
    if (ca === undefined) {
      if (process.env.MATTER_REGISTRY_DEBUG && orig !== ren) console.log(`renamed but not a utility in the gallery: ${orig} -> ${ren}`);
      continue; // not a utility in the gallery
    }
    checked++;
    const cb = rulesB.get(ren);
    // transition utilities fall back on --default-transition-*, which the gallery points at the instant tier and
    // a host keeps for itself. The source check in verify() makes sure every one sets its own duration and ease.
    if (VARIANTS_THEN("transition(?:-|$)").test(orig) && cb !== undefined) continue;
    if (cb === undefined) { errs.push(`class "${orig}" makes CSS in the gallery, but "${ren}" makes none in a host`); continue; }
    // Same CSS once the prefix is taken off: --matter-x -> --x, bg-matter-x -> bg-x.
    const strip = (css) => css.replace(/(?<=[-.\\(])matter-/g, "");
    if (strip(ca) !== strip(cb)) errs.push(`class "${orig}" -> "${ren}" changes meaning:\n      gallery: ${ca}\n      host:    ${cb}`);
  }
  return { errs, count: checked };
}

/* ===================================================================== write it out */

/** One registry directory's files: an item per <bare name>.json and its registry.json index. */
function serialize(items, { dir = "", bare = (name) => name, name = "matter", homepage = PRODUCTION_ORIGIN } = {}) {
  const files = new Map();
  for (const item of items) files.set(`${dir}${bare(item.name)}.json`, JSON.stringify(item, null, 2) + "\n");
  const index = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name,
    homepage,
    items: items.map((i) => {
      const { $schema, files: fs_, ...rest } = i;
      void $schema;
      return { ...rest, ...(fs_ ? { files: fs_.map(({ path: p, type, target }) => ({ path: p, type, target })) } : {}) };
    }),
  };
  files.set(`${dir}registry.json`, JSON.stringify(index, null, 2) + "\n");
  return files;
}

async function main() {
  const shadcn = await loadShadcnSchema();
  const { extractDemo } = await loadExtract();
  const { demos, skipped } = collectDemos(extractDemo);
  const built = build(demos);
  const { items, targets, transformed } = built;
  const worlds = await loadWorlds();
  const worldItems = buildWorlds(worlds, built);
  const versioned = versionItems([...items, ...worldItems.flatMap((w) => w.items)]);
  if (versioned.errs.length) {
    console.error(`gen-registry: ${versioned.errs.length} version problem${versioned.errs.length === 1 ? "" : "s"}:`);
    for (const e of versioned.errs) console.error(`  - ${e}`);
    process.exit(1);
  }
  const errs = verify(items, targets, transformed, shadcn);
  /* A world's items are verified as the registry a host sees through r/<world>/, under their bare names, so every
     dependency and every token must resolve inside that world. */
  const rootItem = new Map(items.map((i) => [i.name, i]));
  const anotherWorld = new Set();
  (function walk(obj) {
    for (const [k, v] of Object.entries(obj)) if (typeof v === "string") { if (k.startsWith("--")) anotherWorld.add(k); } else walk(v);
  })(rootItem.get("matter").css);
  for (const { world, items: own } of worldItems) {
    const view = own.map((i) => ({ ...i, name: bareName(world, i.name) }));
    const shipped = new Map(view.flatMap((i) => (i.files ?? []).map((f) => [f.target, f.target])));
    const inherited = new Map(view.map((i) => [i.name, (rootItem.get(i.name)?.files ?? []).flatMap((f) => localVars(f.content))]));
    errs.push(...verify(view, shipped, transformed, shadcn, { matterUrl: worldUrlOf(world, "matter"), anotherWorld, inherited }).map((e) => `${world}: ${e}`));
  }
  const cross = await tailwindCrossCheck(items);
  errs.push(...cross.errs);
  if (errs.length) {
    console.error(`gen-registry: ${errs.length} problem${errs.length === 1 ? "" : "s"}:`);
    for (const e of errs) console.error(`  - ${e}`);
    process.exit(1);
  }

  const files = serialize(items);
  // Keep /r/depth/<id>.json beside /r/depth-<id>.json for direct study links and the gallery viewer.
  for (const item of items) {
    if (item.name.startsWith("depth-") && item.meta?.component) {
      files.set(`depth/${item.name.slice("depth-".length)}.json`, JSON.stringify(item, null, 2) + "\n");
    }
  }
  for (const { world, items: own } of worldItems) {
    for (const [k, v] of serialize(own, { dir: `${world}/`, bare: (n) => bareName(world, n), name: `matter-${world}`, homepage: `${PRODUCTION_ORIGIN}/#${world}` })) files.set(k, v);
  }
  const lockText = JSON.stringify(versioned.lock, null, 2) + "\n";
  const lockStale = !fs.existsSync(lockFile) || read(lockFile) !== lockText;
  if (check && lockStale) {
    console.error("gen-registry: registry.lock.json is stale. Run npm run gen:registry and commit it.");
    process.exit(1);
  }
  // Only the real registry keeps the lock; the install test builds elsewhere with --out.
  if (!check && lockStale && !option("--out")) fs.writeFileSync(lockFile, lockText);
  if (check) {
    const stale = [];
    for (const [name, text] of files) {
      const f = path.join(outDir, name);
      if (!fs.existsSync(f) || read(f) !== text) stale.push(name);
    }
    if (stale.length) {
      console.error(`gen-registry: ${path.relative(root, outDir) || "."} is stale or missing: ${stale.join(", ")}. Run npm run gen:registry.`);
      process.exit(1);
    }
  } else {
    // Write beside it, then swap, so something reading outDir never sees half a registry.
    const next = `${outDir}.next-${process.pid}`;
    fs.rmSync(next, { recursive: true, force: true });
    fs.mkdirSync(next, { recursive: true });
    for (const [name, text] of files) {
      fs.mkdirSync(path.dirname(path.join(next, name)), { recursive: true });
      fs.writeFileSync(path.join(next, name), text);
    }
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.renameSync(next, outDir);
  }

  if (flag("--explain")) for (const sk of skipped) console.log(`  no example: ${sk.page}: ${sk.why}`);
  const fileCount = items.reduce((n, i) => n + (i.files?.length ?? 0), 0);
  console.log(
    `gen-registry: ${items.length} items, ${fileCount} files, and ${worldItems.map((w) => `${w.items.length} in ${w.world}/`).join(", ")} -> ${path.relative(root, outDir) || "."} ` +
      `(${demos.length} examples, ${skipped.length} pages without one; origin ${origin}, ${cross.count} classes cross-checked${shadcn ? ", shadcn schema ok" : ""}, release ${versioned.lock.latest}${lockStale && !check && !option("--out") ? ", registry.lock.json updated" : ""})`,
  );
}

main().catch((e) => {
  console.error(`gen-registry: ${e.message}`);
  process.exit(1);
});
