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
 *   <block>       registry:block  one per src/blocks/*.tsx: a screen or a block (src/gallery/sections.ts) built from the components, named after its page
 *   <stem>-demo   registry:example  the first demo on the component's page, as a working component (see EXAMPLES)
 *   <world>/...   each world's own install beside all of the above, which stays as it is: r/<world>/<part>.json (named
 *                 <world>-<part>) for every part, screen and block in the world and every engine, its byWorld cut to
 *                 that world's body, and r/<world>/matter.json with :root and that world's tokens alone (see "one
 *                 world's install"). Matte's files are also cleaned for a buyer (matte-install.mjs): no comment about
 *                 another world's body or a file only this repo has, and no Device sound
 *   matte/setup     registry:lib    CSS only, once per app: Geist, the pale ground and dark mode for a shadcn page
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
 *   :root, nothing on html, body, headings or buttons. Those live only in base-styles. One exception: under
 *   data-material="matte" the tokens paint the page (MATTE_GROUND).
 *   Dark mode keeps Matter UI's model ([data-theme="dark"], [data-theme="light"], else the system
 *   preference, which Matte leaves to the page: matteDarkWithPage) and also honours shadcn/next-themes: .dark acts like [data-theme="dark"],
 *   .light like [data-theme="light"].
 *
 * WHERE FILES LAND IN A HOST (shadcn puts a target without "~/" under src/ when the host has one)
 *   components/matter/<stem>.tsx       the components
 *   lib/matter/motion/{index,spring,tokens,rules,device,drag,deal,hand,fun,sound,words}.ts(x), lib/matter/glide.tsx, lib/matter/shopify.ts, lib/matter/shopify-cart.tsx     the engines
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
import { buyerComment, matteDarkWithPage, matteSetupCss, pruneForeign, QUIET_SOUND, withMatteWeights } from "./matte-install.mjs";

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

/** Nodes -> the shape shadcn's `css` field takes. A key can appear once, so a repeat is an error, and so is a block in a rule. */
function toCssObject(nodes, where, inRule = false) {
  const obj = {};
  for (const n of nodes) {
    if (n.k === "decl") {
      if (n.prop in obj) fail(`${where}: "${n.prop}" is declared twice in one block; a registry css object holds it once`);
      obj[n.prop] = n.value;
    } else {
      const key = n.k === "rule" ? n.selector : `@${n.name}${n.params ? " " + n.params : ""}`;
      if (inRule && n.nodes) fail(`${where}: "${key}" sits inside a rule; shadcn's CLI would write it without its parent. Flatten it first (flattenNesting)`);
      if (key in obj) fail(`${where}: "${key}" appears twice at the same level; a registry css object holds it once. Merge them in tokens.css or teach gen-registry.mjs`);
      obj[key] = n.nodes ? toCssObject(n.nodes, `${where} > ${key}`, n.k === "rule") : {};
    }
  }
  return obj;
}

/* shadcn's CLI writes a rule inside a rule beside its parent and drops the parent's selector, so "[data-depth-part] {
   button { … } }" lands in the host as "button { … }". An at-rule inside a rule loses its parent the same way. So the depth
   files, which nest, ship as whole selectors with their at-rules outside. */

/** One selector inside another, as CSS nesting reads it: & is the parent, and a selector without one is a descendant. */
function nestSelector(selector, parent) {
  if (!parent) return selector;
  const whole = splitTop(parent, ",").length > 1 ? `:is(${parent})` : parent;
  const compound = !/[\s>+~]/.test(parent.replace(/"[^"]*"/g, "").replace(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, ""));
  return splitTop(selector, ",").map((part) => part.trim()).map((part) =>
    part.includes("&") ? part.replace(/&/g, (_, at) => (at === 0 || compound ? whole : `:is(${parent})`)) : `${whole} ${part}`,
  ).join(", ");
}

/** Nested nodes -> [{ trail, node }] in source order: a rule that holds only declarations, and the at-rules around it. */
function flattenNesting(nodes, parent = "", trail = []) {
  const out = [];
  let run = null;
  for (const n of nodes) {
    if (n.k === "decl") {
      if (!parent) fail(`"${n.prop}" is declared outside a rule`);
      if (!run) out.push({ trail, node: (run = { k: "rule", selector: parent, nodes: [] }) });
      run.nodes.push(n);
      continue;
    }
    run = null;
    if (n.k === "rule") out.push(...flattenNesting(n.nodes, nestSelector(n.selector, parent), trail));
    else if (n.name === "keyframes" || !n.nodes) out.push({ trail, node: n });
    else out.push(...flattenNesting(n.nodes, parent, [...trail, n]));
  }
  return out;
}

/**
 * Add flat rules to `target` in source order. A css object holds a key once a level, and the CLI adds to a block it finds, so
 * a block that comes back after others would move up to where it first stood and lose to rules it should beat (a hover over
 * a press). Such a block opens a new section, @supports (--matter-section: n), which every browser takes as true.
 */
function appendInOrder(target, flat) {
  const same = (a, b) => a.k === b.k && (a.k === "rule" ? a.selector === b.selector : a.name === b.name && a.params === b.params);
  let sections = 0;
  let section = target;
  const place = (nodes, trail, node) => {
    const next = trail[0] ?? node;
    const found = nodes.find((n) => same(n, next));
    if (!found) {
      nodes.push(trail.reduceRight((inner, at) => ({ ...at, nodes: [inner] }), node));
      return true;
    }
    return trail.length > 0 && found === nodes.at(-1) && place(found.nodes, trail.slice(1), node);
  };
  for (const { trail, node } of flat) {
    if (place(node.name === "keyframes" ? target : section, trail, node)) continue;
    const wrap = { k: "at", name: "supports", params: `(--matter-section: ${++sections})`, nodes: [] };
    target.push(wrap);
    section = wrap.nodes;
    place(section, trail, node);
  }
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
    const not = /^(:root:where\(\[data-finish="silver"\]\)):not\((\[data-theme(?:="dark")?\])\)$/.exec(part);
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
  const renameSelectors = (n) => {
    if (n.k === "rule") n.selector = n.selector.replace(/\.([a-z][\w-]*)/g, (_, cls) => "." + renameClass(cls));
    n.nodes?.forEach(renameSelectors);
    return n;
  };
  // Ship the same component rules as the gallery. The registry renames both
  // token variables and utility classes, including classes used as selectors.
  const shared = rewrite(tokensCss.filter((n) => !isBase(n)), []);
  appendInOrder(shared, flattenNesting(rewrite(depthCss, []).map(renameSelectors)));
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
const baseStylesCss = matteDarkWithPage(buildBaseStylesCss());

/* Matte brings its own pale grey page, so its white cards keep their edge: the one element rule in the tokens items.
   It goes by the bridge (--canvas is the host's --background when it sets one), and :where() in @layer base leaves it
   weaker than any rule or utility of the host's own. The ink goes with it, or a dark ground would swallow black words:
   the host's --foreground, else black or white by how light the ground is, as a host that sets --background alone may
   be light under a dark system or the other way round. */
const MATTE_GROUND_SELECTOR = ':where(:root[data-material="matte"])';
const MATTE_GROUND = { "background-color": "var(--matter-canvas)", color: "var(--foreground, oklch(from var(--matter-canvas) clamp(0.19, (0.62 - l) * 1000, 0.97) 0 0))" };
const withMatteGround = (css) => ({ ...css, "@layer base": { [MATTE_GROUND_SELECTOR]: { ...MATTE_GROUND } } });

/* ---- Matte's setup (matte-install.mjs), from tokens.css's own values */

/** A Matte value in one theme, from the block tokens.css sets it in. */
function matteValue(theme, name) {
  const rule = tokensCss.find((n) => n.k === "rule" && n.selector.split(",").some((s) => s.trim() === `[data-theme="${theme}"]`) && n.nodes.some((d) => d.k === "decl" && d.prop === name));
  const value = rule?.nodes.find((d) => d.k === "decl" && d.prop === name).value;
  return /^#[0-9a-f]{6}$/i.test(value ?? "") ? value : fail(`tokens.css: ${name} is not a hex colour in the ${theme} theme, and Matte's setup is counted from it`);
}
const matteFonts = (() => {
  const values = tokensCss.filter((n) => n.k === "rule" && n.selector.includes('[data-material="matte"]')).flatMap((n) => n.nodes.filter((d) => d.k === "decl" && d.prop === "--font-sans"));
  return /^var\(--font-choice, (.+)\)$/s.exec(values.at(-1)?.value ?? "")?.[1] ?? fail("tokens.css: Matte's --font-sans is not var(--font-choice, <fonts>)");
})();

/* The weights Matte is drawn at: app.css's rule, since check.mjs holds tokens.css to one weight per role (R8). */
const MATTE_WEIGHTS = (() => {
  const isWeight = (d) => d.k === "decl" && /^--weight(?:-title|-label)?$/.test(d.prop);
  const drawn = parseCss(read(path.join(srcDir, "app.css")), "app.css").find((n) => n.k === "rule" && n.selector.includes('[data-material="matte"]') && n.nodes.some(isWeight));
  const root = tokensCss.find((n) => n.k === "rule" && n.selector === ":root" && n.nodes.some(isWeight));
  if (!drawn || !root) fail("Matte's weights: app.css or tokens.css no longer sets --weight, --weight-title and --weight-label");
  const [weights, defaults] = [drawn, root].map((r) => Object.fromEntries(r.nodes.filter(isWeight).map((d) => [renameVars(d.prop), renameVars(d.value)])));
  return { weights, defaults };
})();
const matteSetup = matteSetupCss({ tokens: matteValue, fonts: matteFonts });

/* ====================================================================== the sources */

const docs = JSON.parse(read(docsFile));
const stems = Object.keys(docs).sort();
/** The blocks: every file in src/blocks, a screen or a block (src/gallery/sections.ts), that imports only components and the motion engine. */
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
  if (r === "components/agent-crew.ts") return "parallel-agents";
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
  "seven-segment": {
    title: "Seven-segment readout",
    description: "A figure or a count on seven-segment digits straight on the body, each digit's segments lit from the ink and fading like phosphor when they change. A Device part.",
    docs: "Needs data-material=\"device\" on <html>. Pass a value and the digits; a change rolls the segments on the instant tier. Under reduced motion they switch at once.",
  },
  /* Flat's own parts (skills/matter-ui/taste/matter-principles.md, Flat): each needs data-material="flat" on <html>; its page says so. */
  "fling-ruler": {
    title: "Fling ruler",
    description: "A ruler of ticks and numbers under a fixed needle that you drag and fling: it coasts, slows and lands on a whole unit, and gives like a rubber band past either end. The number it reads stands above it as one large light figure. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Pass label, unit, min, max and a value or defaultValue; onChange fires as the needle crosses units and onCommit once at rest. Arrow keys move one unit. Under reduced motion there is no coast and the ruler lands on the unit at once.",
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
  /* Heat's own parts (proposals/heat.md; taste/matter-principles.md, Heat): each needs data-material="heat" on <html>; its page says so. */
  "pursuit-meter": {
    title: "Pursuit meter",
    description: "Heat's pursuit condition and bounty readout on a striped black slab framed by corner brackets, with a 16-dash amber meter and status in words. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Pass level from 1 to 5 and bounty; Cooldown and Raise heat step the condition and announce it once.",
  },
  "lap-timer": {
    title: "Lap timer",
    description: "A lap clock with a bar for each sector, on a slab with corner brackets and a hazard stripe, with Start lap, Record split and Reset. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Starts paused with reference splits; press Start lap to run the clock, then Record split at the end of each sector.",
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
  /* Press's own parts (plans/024, Press; taste/matter-principles.md, Press): tactile product/deploy controls. */
  "env-switch": {
    title: "Environment switch",
    description: "A tactile environment selector lifting Production, Preview or Development out of a recessed tray beside its host readout and cut-in load slot. A Press part.",
    docs: "Uses Press's default mist blue materials. Select an environment to update the host, region, latency and cut-in load slot.",
  },
  /* World-native agentic parts (2026-11-22): one signature agentic component built in each world's own materials. */
  "checkpoints": {
    title: "Checkpoints",
    description: "An agent's turns as checkpoints, a line each on the page, and a Now line you pull back up through them: each turn it passes turns grey and struck through and turns its mark back, the footer says in words what Rewind undoes (\"Undoes three turns\"), and Rewind and Redo apply it (at rest there is only the list and the Now line, and the footer shows once Now moves back or after a rewind). There are no times and no figure. Device draws the same turns on a tape with a red HEAD needle and a list with Rewind and Redo keys.",
    docs: "Import Checkpoints from components/matter/checkpoints. Pass checkpoints oldest first ({ id, kind, target, added, removed, result? }) and a label, which names the part and is not drawn. In Depth drag Now or use the arrow keys on it, in Device pick a turn on the tape or the list, then restore on onRewind and reapply on onRedo.",
  },
  "approval": {
    title: "Approval",
    description: "An agent asking before it runs something: the question as the title with the command inline in mono, one muted line for the risk and who asked, and Always allow, Deny and Allow once. Answering swaps the buttons for the outcome and Undo in the same place.",
    docs: "Import Approval from components/matter/approval. Pass request ({ command, where, risk, question }), the agent that asked and the answer, and handle onAnswer (null is Undo). Enter allows once and Escape denies while it waits.",
  },
  "tool-permissions": {
    title: "Tool permissions",
    description: "Which tools an agent may use, one switch each: the logo and scope in grey, the name in ink and a switch at the end that alone says on or off. No count, no paper, no bead behind the logo; a locked tool says why in its scope line. Device draws hairline rows with a toggle key.",
    docs: "Needs data-material=\"flat\" or \"device\" on <html>. Pass tools ({ id, brand?, logo?, name, scope?, allowed?, disabled? }[]) and label; control the allowed ids with value and onValueChange if needed. For a locked tool, set disabled and put the reason in scope.",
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
  "agent-mark": {
    title: "Agent mark",
    description: "Depth's eight agent glyphs (Vesper, Oriel, Rill, Admiral, Crocus, Moss, Dawn, Equinox), each in its own traditional Japanese color with a three-stop gradient, top sheen from 24px up, 16% wash below 24px, and six states (idle, thinking, working, waiting, done, sorry), plus seven phases of work (searching, organizing, reasoning, planning, building, running, writing) as states of the same mark. Device draws the state as a halftone form on a small dot matrix.",
    docs: "Pass agent, size (16 to 112), and state (a state or a phase); pass decorative when the agent's name already sits beside it. Depth colors the glyph; Device draws a halftone dot matrix.",
  },
  "spotlight-card": {
    title: "Spotlight card",
    description: "A Flat paper with one large figure and a grey bubble that rides under the pointer, held in so the paper keeps its white rim; cards in a SpotlightGroup share one pointer. A Flat part.",
    docs: "Needs data-material=\"flat\" on <html>. Wrap cards in SpotlightGroup so the bubble crosses from one to the next.",
  },
  "agent-throttle": {
    title: "Agent throttle",
    description: "Reasoning, workers and guardrail as three 12-dash rows on a slab with corner brackets and a hazard stripe, with one sentence on the run and Halt. A Heat part.",
    docs: "Needs data-material=\"heat\" on <html>. Focus the slab to drive rows with Up and Down, tune dashes with Left and Right, press H to halt or resume.",
  },
  matter: {
    title: "Matter UI tokens",
    description: "Matter UI's colors, type, space, shape, depth and motion as CSS variables, Tailwind names and the matter-glass, matter-raised, matter-trim, matter-lit and matter-grain classes. Every name starts with matter, so none of it touches your own.",
    docs: "Added to your global CSS: --matter-* variables, Tailwind names such as bg-matter-surface-1 and rounded-matter-control, and the matter-glass class and its siblings. Nothing of yours is changed, save that under data-material=\"matte\" the page takes Matte's pale grey ground and ink (your --background and --foreground win where you set them). Dark follows .dark, [data-theme=\"dark\"] or the system setting. For Monochrome or Pink instead of Blue 4, set data-accent=\"mono\" or \"pink\" on <html>. For Flat instead of the press material, set data-material=\"flat\" on <html>.",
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
    description: "100 line icons and a status mark on one 24-unit grid: one 2.2 line with round ends and corners, four keylines, in the text color.",
    docs: "Import the icons you need from components/matter/icons. They are decorative unless you label them. Draw a missing one on the same grid, never from another set.",
  },
  tooltip: {
    title: "Tooltip",
    description: "One short line that names an icon-only button or finishes cut-off text, with its key in grey. It opens after half a second of hover or at once on focus, then grows from its trigger.",
    docs: "Import Tooltip from components/matter/tooltip. It takes content, keys and the trigger. Mount TooltipProvider once near the root so a neighbouring tooltip opens at once.",
  },
  tabs: {
    title: "Tabs",
    description: "One row of words over one panel. The open tab is in ink with a rule that slides between tabs, the label only changes color and the panel fades in from the side of the tab you picked. Past six tabs the row is a Select.",
    docs: "Import Tabs from components/matter/tabs and pass tabs (each a value, a label and a panel), label, and optionally value and onValueChange. For a view switch with no panels use Segmented.",
  },
  menu: {
    title: "Menu",
    description: "A glass dropdown with one highlight that glides from row to row. It grows from its trigger and travels from the side it really opens on.",
    docs: "Import Menu and MenuItem from components/matter/menu. Its submenus are solid, never glass on glass.",
  },
  "command-menu": {
    title: "Command menu",
    description: "Search every page, project and action from the keyboard. One field and one list, with no tabs and no footer of key hints: what you type leads, then the first match, a soft fill, with the letters you typed at the title weight, grey group labels and grey shortcuts on the right. Recent items show only before you type, and a search that finds nothing says so in one line and offers the nearest thing (\"Search the docs for teel\"). The panel drops in over a dimmed canvas when a pointer opens it and appears at once from the keyboard.",
    docs: "Import CommandMenu and useCommandShortcut from components/matter/command-menu. Give it open, onOpenChange, groups of { id, heading, items, kind? } and an onSelect, which gets the item and the query. A group with kind \"recent\" shows only before you type, and one with kind \"fallback\" only when nothing matches, with the query after each row. placeholder names the field.",
  },
  dialog: {
    title: "Dialog",
    description: "The one expressive moment. The panel is placed, not thrown: it rises a short distance and settles, and exits are quicker and never bounce.",
    docs: "Import Dialog from components/matter/dialog. Keep open in state and set it from your button; put a Cancel and the confirm in actions, both at size md.",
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
  "model-logos": {
    title: "Model logos",
    description: "The marks of Claude, OpenAI, Gemini and Grok at 16px in their makers' own colors, for the composer's model picker and anywhere a model is named. The marks belong to their owners.",
    docs: "Import ClaudeLogo, OpenAILogo, GeminiLogo and GrokLogo from components/matter/model-logos and pass one as a model's logo in ModelPicker.",
  },
  "brand-logos": {
    title: "Brand logos",
    description: "The marks of GitHub, Stripe, Brex, Vercel, Next.js and npm, for a company's avatar, a source's icon or a sign-in button. Stripe's and npm's keep their colour and the rest are ink. The marks belong to their owners.",
    docs: "Import GitHubLogo, StripeLogo, BrexLogo, VercelLogo, NextLogo and NpmLogo from components/matter/brand-logos and pass one as Avatar's company, a Source's icon or a Button's icon.",
  },
  "list-cover": {
    title: "List cover",
    description: "The generated cover art used by project rows and cards.",
    docs: "Import ProjectCover from components/matter/list-cover.",
  },
  list: {
    title: "List",
    description: "One row per item: a title in ink, one grey line under it and one grey value at the end, with no lines between rows. A row's own action shows on hover or focus. Project cards and filters live in the same file.",
    docs: "Import List and projectItem, and ProjectGrid, ProjectFilters and ProjectsEmpty for cards, from components/matter/list. List takes items, onOpen, label, empty and children, such as an AddRow.",
  },
  input: {
    title: "Input",
    description: "A roomy, slightly rounded text field on the 32, 44 and 56 scale, with a label above and a hint or an error below. Focus and error turn the edge on the instant tier, and the box never moves.",
    docs: "Import TextField, Input and Textarea from components/matter/input. TextField wires the label, hint and error for you, and a bare Input needs an aria-label. Text is 16px on touch screens.",
  },
  select: {
    title: "Select",
    description: "One value from a short list. The trigger looks like the input, and the list is the menu's glass panel with 44px rows, a gliding highlight and a check on the current option. It stays anchored on phones.",
    docs: "Import Select from components/matter/select. Pass options as { value, label } and a label, because a placeholder is not a label.",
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
    description: "A form in one column with one accent, the submit. After a submit, a short list at the top says in words how many things to fix, links to each field and takes focus, or says that it worked. Sections are a heading under a hairline; fieldsets have a grey legend and no frame.",
    docs: "Import Form, FormSection, Fieldset and FormActions from components/matter/form. Form's onSubmit gets the FormData and returns the problems ({ id, message }), the words that say it worked, or nothing, now or as a promise. Keep the problems in state and pass each field its error. The fields come from input, select, checkbox, switch and slider.",
  },
  checkbox: {
    title: "Checkbox and radio",
    description: "Real checkboxes and radios. The option's words lead, the box sits left of them and the whole row is the target. Checked is the ink with a tick, some-but-not-all a dash. A group has a grey legend, no frame, and a help line that an error takes with a mark and words.",
    docs: "Import Checkbox, CheckboxGroup, Radio and RadioGroup from components/matter/checkbox. Checkbox takes label, description, checked (true, false or \"mixed\"), onCheckedChange and disabled. CheckboxGroup takes legend, options ({ value, label, description, disabled }), value, onValueChange and error. They are native inputs, so name and value work in a form.",
  },
  segmented: {
    title: "Segmented control",
    description: "A short choice of two to five options in one track. The selected surface glides to your pick, and the control is built from native radios, so the arrow keys work.",
    docs: "Import Segmented from components/matter/segmented. Give it a label, a value, onValueChange and options. In a form, put your own text above it and pass className=\"w-full\".",
  },
  "card-picker": {
    title: "Card picker",
    description: "One choice shown as a column of cards, each with a picture or a detail such as a price. Native radios; the chosen card has a 2px ink ring where the others have a hairline, and nothing else.",
    docs: "Import CardPicker from components/matter/card-picker. Give it a legend, options ({ value, label, description, detail, picture, disabled }), and value with onValueChange. name and required make it a form field. A choice with neither a picture nor a detail is a Segmented or a CheckboxGroup.",
  },
  tag: {
    title: "Tag",
    description: "A small label that names a thing or says how it stands: grey words on a soft tint, no border. A status tag puts a mark in the status color beside the word, which says the status. A removable tag shows its × when reached for.",
    docs: "Import Tag from components/matter/tag. It takes children, status (success, warning, danger or neutral) and onRemove, which shows a × named \"Remove\" and the tag's word on hover or focus, and always on touch.",
  },
  popover: {
    title: "Popover",
    description: "A floating panel for one small task: a form, a share link or a detail card. It grows from its trigger, slides in from the side it really opens on, flips near an edge, and has no close button. On a phone it is a bottom sheet.",
    docs: "Import Popover from components/matter/popover. It takes trigger, children, title, open and onOpenChange. It turns solid when its trigger sits inside another floating surface.",
  },
  header: {
    title: "Header",
    description: "A sticky bar with a wordmark, a nav and your actions. The page scrolls under it, and on a narrow bar the links fold behind a menu button instead of squeezing.",
    docs: "Import Header from components/matter/header. Pass a wordmark, links with a current flag and your actions. It needs no router and no provider; pass renderLink and onNavigate to use yours.",
  },
  card: {
    title: "Card",
    description: "A raised surface for one object that links somewhere. A linked card is one real link stretched over the whole card, and hover moves the fill one step, with no lift, growth or scale.",
    docs: "Import Card, CardCover, CardBody, CardTitle, CardDescription and CardLink from components/matter/card. Put CardLink around the title to make the card a link. Anything else you can press inside it needs relative.",
  },
  table: {
    title: "Table",
    description: "A table with real semantics, written as data: columns and rows. The row's name is the loud cell, headers are small grey labels, numbers are tabular and hairlines part the rows. It scrolls inside its own region on a phone and sorts when you ask.",
    docs: "Import Table from components/matter/table. Pass an aria-label, the columns ({ id, label, numeric, sortable, filter, cell }) and the rows (each with an id); the first column is the row's name. Sort the rows yourself from sort and onSortChange, and give the Table a max height such as max-h-96 if you want the header to stick.",
  },
  stat: {
    title: "Stat",
    description: "A number tile for one figure: a small label, the value large in the sans with tabular numbers, and an optional change in words. Green and red are for good and bad news only. A group of tiles measures its own width.",
    docs: "Import Stat and StatGroup from components/matter/stat. Write a unit into the figure with format (Intl.NumberFormat options), and say the direction in the change's words (\"Up 4 since 9:00\"). Put the tiles in a StatGroup: two across, four across from 40rem.",
  },
  chart: {
    title: "Chart",
    description: "A line chart that writes its latest value large above it, ending in a dot there, plus bar and stacked charts and a meter, in plain SVG. No gridlines and no frame: only the baseline, with the first and last label at its two ends. One series is the data color and a second is grey; the marks are never the accent. A tooltip on hover and focus, and one entrance on the responsive tier.",
    docs: "Import Chart, BarChart, StackedBarChart and Meter from components/matter/chart. Pass a label, the category labels and series of { name, values }, and format((value) => string) to say a value in your unit. Chart takes baseline for a line that lives far from zero. The chart measures its container, so give it a width. Every chart ships a hidden table and a summary for screen readers.",
  },

  "app-shell": {
    title: "App shell",
    description: "The frame around an app's pages: a 240px sidebar that runs the full height of the page with its links kept in view, and a main area. On a phone the sidebar goes, a glass top bar holds a menu button, and the nav opens in the bottom sheet.",
    docs: "Import AppShell, SidebarNav and SidebarLink from components/matter/app-shell. Pass a wordmark, a nav and the page. Mark the current link with current. It needs no router: pass as={Link} to a SidebarLink to use yours.",
  },
  pagination: {
    title: "Pagination",
    description: "Previous and next for a table that shows one page of many. Where you are comes first, in words: 21 to 40 of 312 orders, the range in ink and the rest grey. Previous and Next are quiet buttons that stay in place, disabled, at either end. No row of page numbers.",
    docs: "Import Pagination from components/matter/pagination. Hold the page in state and pass page, pageSize, total and onPageChange. Pass as label what is paged, in the plural as it reads after a number (\"orders\"): the range says it and the nav is named \"Pages of orders\".",
  },
  states: {
    title: "Empty and loading states",
    description: "What a view says when it has nothing yet, is waiting or has failed. Empty offers one action, a skeleton keeps the content's exact size, and an error says what went wrong and how to retry.",
    docs: "Import Empty, Skeleton, Loading and ErrorState from components/matter/states. Wrap Skeleton blocks in Loading, so a screen reader hears what is loading once.",
  },

  /* The data-color step (v0.11). Each entry is owned by the agent that builds the item; keep the order. */
  avatar: {
    title: "Avatar",
    description: "A face for a person, a client or a company, in three sizes: a photo, or initials on the tint of one of the five data hues, picked from the name so the same name always gets the same color. A status dot shows only when you say whether they are there, and its word is in the avatar's name. A stack shows three faces and a +N circle, and its label has every name.",
    docs: "Import Avatar and AvatarGroup from components/matter/avatar. Pass a name: the initials and the color come from it. Set status (online, away, busy or offline) only when presence matters. Set aria-hidden when the name is written beside the avatar. AvatarGroup shows the first three of the Avatars you pass and counts the rest from total.",
  },
  callout: {
    title: "Callout",
    description: "A note in the page flow with no box: a status mark on the left, then one sentence in ink. A grey second line only when it adds something, at most one action as a text button on the sentence's line, and a quiet × to dismiss. Only the mark takes the status color, and a warning or an error is announced once.",
    docs: "Import Callout from components/matter/callout. It takes tone (neutral, success, warning or danger), title (the sentence), children (a grey second line), action ({ label, onClick }) and onDismiss. Information is a note; success and warning are polite statuses and danger an alert.",
  },
  distribution: {
    title: "Distribution",
    description: "How a whole divides into its parts: the biggest share named large above one bar of shades of the data color, biggest first, at most four parts and Other, and a legend under it that writes every value. No donut and no hover-only numbers.",
    docs: "Import Distribution from components/matter/distribution. Pass a label and parts as { name, value }, in any order: the four biggest keep their own and the rest fold into Other. format((value, total) => string) says each value in your unit; the default is the share as a percent.",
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
    description: "A field that collects short values as removable tokens: recipients, sender domains, tags. Enter, a comma, a paste or leaving the field makes a Tag, and Backspace takes the last one back into the text. Field's own label and recessed field with real Tags inside. A value that fails its check stays, marked, and past three the Tags fold into words.",
    docs: "Import TokenInput from components/matter/token-input. Give it a label and hold the values in state with value and onValueChange, or pass a defaultValue. Add validate to mark a value that is wrong and say why (check with the same function before you send), max to cap the list, and name to post every value with a form.",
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
    docs: "Import Inspector and InspectorGroup from components/matter/inspector. Hold every value in one object and pass it as value with onValueChange, then put a Slider, a Switch, a Spring editor or a Curve editor in each InspectorGroup. Add defaultValue for Reset, presets and storageKey for versions, checks for the rules and tokens for Copy tokens. Mount the Toaster once near your root, so deleting a version offers Undo.",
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
  "stat-switch": {
    title: "Stat switch",
    description: "Four numbers in one tray with the pressed one raised as a white key; its change, its days and its line show under the tray, and the line is read by pointing, touching or arrowing along it. A Press part.",
    docs: "Import StatSwitch from components/matter/stat-switch and give each stat its value, its period and its points, oldest first.",
  },
  sparkline: {
    title: "Sparkline",
    description: "A trend in one thin line, with no axes, gridlines or labels: a 2px line in the foreground or a data hue, a dot on the latest value and an optional dashed baseline. For a stat tile, a table cell or a list row. It shows shape, not values.",
    docs: "Import Sparkline from components/matter/sparkline. Pass a label and the values, oldest first. It fills its container's width, so give a table cell a wrapper with a width, and fix min and max so rows compare. Put the exact figure beside it. Stat takes one in its trend prop.",
  },
  /* The agents step: chat, thinking and tool calls. Each entry is owned by the agent that builds the item. */
  message: {
    title: "Message",
    description: "A chat between a person and an agent. The agent's words sit on the page with no bubble and no paper, and the person's turn is an ink bubble on the right. MessageText styles what a markdown renderer produces, with no library: paragraphs, lists, accent links, inline code, a quiet pre and quotes with no rail. MessageActions puts Copy and Retry under a finished answer, on hover or focus and always under the latest turn, and a turn that stopped says so in one line of red words with a Retry button. The conversation scrolls on its own in a column up to 48rem, follows the newest line while an answer streams, and offers Jump to latest once you scroll up.",
    docs: "Import Conversation, Message, MessageText and MessageActions from components/matter/message. Give the Conversation a label and a height, and mark it busy while the agent answers. Inside it put a Message with from=\"user\" for the person's turn, and a Message for the agent's, holding a MessageText (your markdown renderer's output goes inside it) and then a MessageActions with copyText and onRetry. Message takes from, name (a heading with an Avatar, for a thread with more than two speakers), streaming, error and onRetry; a person's attachments are children, and sit above their bubble.",
  },
  composer: {
    title: "Composer",
    description: "Where the person writes to an agent: a field that grows a line at a time to eight rows, the files the ask is about, a row for the model, and Send, which turns into Stop while the agent answers. Files can be picked, dropped or pasted, @ and / offer names above the field, and a microphone stands ready when you pass one. ModelPicker is the model and its effort behind one quiet button. Under Matte it is one sheet of white paper: click anywhere and type, a picture shows as a picture, and speaking turns the row into your voice as a line of bars. FileChip is exported for a message that was already sent.",
    docs: "Import Composer, ModelPicker and FileChip from components/matter/composer. Pass onSend, streaming and onStop: the field clears after a send, and Send becomes Stop while streaming is true. The text area's own attributes (value, onChange, placeholder, disabled, aria-label) pass through. onFiles hands you the files a person picks, drops or pastes; put them in files with an onRemove, a progress and, for a picture, a preview address. suggest lists what @ and / offer. voice puts a microphone in the row: you own the recording and put the words in value. Enter sends and Shift+Enter adds a line; in Depth Cmd+Enter sends and Enter adds a line, and on a touch screen Return adds a line. Keep the composer above the keyboard with useVisibleScreen.",
  },
  thinking: {
    title: "Thinking",
    description: "The agent's reasoning as one grey line above its answer: a chevron and the word \"Thinking\" while the agent works, \"Thought\" when it is done, with no clock, no duration, no shimmer, no pulse and no spinner. The reasoning sits under it in grey with no box. It is open while the agent thinks and closes itself when it stops, unless the reader toggled it.",
    docs: "Import Thinking from components/matter/thinking. Pass active while the agent thinks and the reasoning as children. For a thought loaded from history leave active off: it reads Thought and starts closed. open and onOpenChange control it.",
  },
  "tool-call": {
    title: "Tool call",
    description: "What an agent did, one grey line per call: a status mark (a still half circle while it runs, never a spinner), the action in grey, the target in ink mono cut at the end, and what it found in grey words (\"five sources\"; a diff's counts keep green and red). There is no card and no duration. A call with children opens them on demand, text in one grey well and a part with its own surface (a log, a diff, a list of sources) as it is. A group folds a run of calls into one line that says the count in words, and says \"one failed\" on that line when a call inside it failed. Failed, waiting, denied and stopped say themselves in a word, and a call that turns failed is said once in a polite status.",
    docs: "Import ToolCall and ToolCallGroup (and ToolLogo, a tool's monochrome mark) from components/matter/tool-call. Give a call a status, an action and a target, and children to make it open: text for a grey well, or a LogView, a SourceList, a FileChanges or a CodeBlock as it is. Say what the call found in result. ToolCallGroup takes a summary and the calls, and says the count in words without one. To ask before a call runs, use the Approval part.",
  },
  plan: {
    title: "Plan",
    description: "An agent's steps for a task, on the page with no card and no rail: one grey line says how far it has got in words (\"Three of seven done\") and the step that is running stands in ink at weight, with a half-filled circle that never spins. Press the line to open every step: done steps are grey with a tick, waiting steps are grey with an empty ring, and a failed or skipped step says so in a word. A step can carry one grey detail line while it runs or fails. There are no times. A polite live region says which step started and when the plan is done.",
    docs: "Import Plan from components/matter/plan. Pass a label and steps of { label, status, detail? }, with status one of pending, running, done, failed or skipped. Hold the steps in state and change a status in place as the agent works. The count is the done steps over all steps, and failed and skipped steps do not count. It fills its container and has no card, so put it in a turn or in a panel you draw.",
  },
  "code-block": {
    title: "Code block",
    description: "Code in an answer, a tool's output or a diff: mono in one grey well with no header bar and no hairline, the filename as a grey mono line above it, and Copy in the corner on hover or focus. tsx, ts, jsx and js are highlighted in the foreground's tones only (strings take a hint of the accent text), a diff shows a + in success and a - in danger on a faint band with hidden \"Added\" and \"Removed\" words, line numbers sit in a gutter that is not selected or copied, and long code scrolls inside a focusable, labelled well. Static.",
    docs: "Import CodeBlock from components/matter/code-block. Pass the code, a lang (tsx, ts, jsx, js, diff, shell or text) and a filename for the grey line above the well. The label names the scroll area and defaults to the filename. lineNumbers adds a gutter. A diff reads each line's first character as its sign. The syntax colors are declared on the block itself, so it needs no stylesheet. It imports sugar-high.",
  },
  /* The staples step (proposals/staples.md). Each entry is owned by the agent that builds the
     item; the lead checks every docs line against the finished component. */
  combobox: {
    title: "Combobox",
    description: "Type to find one value, or several, in a long list: a client, a framework, a teammate. What you type leads, then the first match: the list under the field filters as you type, ignoring case and accents, each option grey with the letters you typed in ink and the first match a soft fill, with a check on each pick and optional grey group labels. No match says so in one grey line (\"Nothing called teel\"). With multiple up to three picks sit in the field as Tags whose x shows when reached for, and more fold into words (\"Four chosen\"). Solid inside a dialog, and anchored under the field on a phone.",
    docs: "Import Combobox from components/matter/combobox. Give it a label and options as { value, label, disabled?, group? } or groups of { label, options }, and hold the value in state with value and onValueChange: a string (\"\" for none), or an array with multiple. Pass name to post the value with a form. Without a visible label pass aria-label; for an error set aria-invalid and link your message with aria-describedby. It imports Tag.",
  },
  "color-picker": {
    title: "Color picker",
    description: "One color as a hex string: a square of shade over a thin hue line, then the color and its hex in mono, then optional swatches as radios. A recessed field with a chip and the hex opens it in a popover, a bottom sheet on a phone. A drag changes it live, and every input says the color in words.",
    docs: "Import ColorPicker and ColorPanel from components/matter/color-picker, plus describeColor and getContrastInk. Both take label, value, onValueChange and swatches ({ label, value }); values are six-digit lowercase hex strings with the hash. ColorPicker's value may be null for none, and name sends it with a form. Write an error yourself and link it with aria-invalid and aria-describedby. Use getContrastInk for text drawn on the picked color.",
  },
  "time-scrubber": {
    title: "Time scrubber",
    description: "A moment in a run that already happened, found by dragging a ruler of its time under a fixed needle: ticks every step, labelled times, and what happened along the run marked in its status color. The ruler follows the pointer one to one and settles on the nearest step or an event, Page Up and Page Down go from event to event, and in fun mode it can be thrown.",
    docs: "Import TimeScrubber from components/matter/time-scrubber. Give it a label, max (and min), the run's events as marks ({ at, label, tone }) and a formatValue for the units (\"+12s\", \"09:30\"). Hold the value in state and show what it replays beside it, such as a LogView with the lines up to the needle. A setting that stays is a Slider.",
  },
  confirm: {
    title: "Confirm",
    description: "A deliberate yes to a weighty action, by one of two gestures. Slide drags a thumb to the end of a track: it follows the finger one to one, springs back if let go early and confirms at the end and says Done; the thumb is also a button, so the right arrow, End, Enter, Space or a screen reader confirms. Hold fills a button while it is pressed and runs back if let go early.",
    docs: "Import Confirm from components/matter/confirm. Give it a label that says what happens (\"Slide to publish Atelier Nord\"), and onConfirm, which runs once, and method=\"hold\" for a button held until it fills instead of a track to slide. Remount it with a new key to ask again. Use it for a weighty action such as publish, send, accept, cancel a plan or update firmware, never to delete: a permanent delete asks for the thing's name in a Dialog, and anything that can be undone should just happen, with Undo in a toast.",
  },
  "range-chart": {
    title: "Range chart",
    description: "One quantity over time as a barcode of thin bars, with labelled segments and their shares in a tray above, and a range you brush by hand: drag across the bars, drag either edge, or drag the whole span. The edges follow the pointer one to one and settle on a bar or a segment start; the segment that matches the range is raised. The total of what is brushed rolls as you go. In fun mode the span can be thrown and the bars it sweeps rise and settle.",
    docs: "Import RangeChart from components/matter/range-chart. Give it a label, bars as { label, value }, and optionally segments as { label, start }, axis ticks, a unit, or a format for money. Hold the range in state with value and onValueChange ([first, last], both inclusive), or load on onValueCommit, which fires once the edges have settled. The figure is a sum, so the values must add up. A single moment in a run is a TimeScrubber; a value that stays is a Slider.",
  },
  "rule-builder": {
    title: "Rule builder",
    description: "Conditions built from rows: a field, an operator and a value, joined by And or Or, grouped and nested, added, removed and reordered by a handle. A row picked up by its handle rises into a raised block and the others make room; the new order is committed once it has settled. Space lifts a row for the arrow keys.",
    docs: "Import RuleBuilder from components/matter/rule-builder. Give it a label and fields ({ id, label, type: text, number or choice, options, operators }) and hold the tree in state with value and onValueChange, or pass name and defaultValue in a form (it posts one JSON string). newCondition, newGroup and isGroup build and read the tree. errors by condition id says a problem under its row. A filter on one table column is a TableFilter.",
  },
  sources: {
    title: "Sources",
    description: "Where an answer came from: Sources holds a turn's sources and numbers them once, Citation is a small grey number in the running text that opens its source and previews it in a hover card (the site, the title and the passage), and SourceList lists them under the answer, or as what a search call found, with no paper, no count and no times. Resting on a citation lights its row, and resting on a row lights its citations. A source the model gives a url that is not http or https shows as text.",
    docs: "Import Sources, Citation and SourceList from components/matter/sources. Wrap the turn's parts in Sources with the sources ({ id, title, url, site?, passage? }); a source's number is its place in that list. Have your markdown renderer turn a #cite-<id> link into <Citation source=\"<id>\" /> (citationId reads the href, unlinkCitations cleans text for Copy). Put a SourceList after the answer, and a Sources with the search's own sources holding a SourceList in a ToolCall's details: the rows the turn cites wear its numbers.",
  },
  "file-changes": {
    title: "File changes",
    description: "What an agent changed in a codebase, to review before keeping it: the files added, modified, deleted and renamed, each with its lines added and removed said in words and figures, each opening to its diff, each kept or undone on its row, and Keep all and Undo all for the rest.",
    docs: "Import FileChanges from components/matter/file-changes. Pass changes ({ id, path, kind, diff?, added?, removed?, from? for a rename, state? }) and onDecide(ids, decision), and set each change's state from it: the component holds no decision of its own. Use one change in an edit call's details and every change at the end of the turn.",
  },
  "run": {
    title: "Run",
    description: "One agent's run: the answer in ink, and the steps it took folded into one line (\"4 steps · 1m 12s\") that opens on demand, with Stop while it works. Depth draws a paper, Press a raised card, Device an instrument on the body, and Plain a numbered ledger.",
    docs: "Import Run from components/matter/run. Pass state, steps ({ id, text, detail? }), answer once there is one, elapsed in seconds and onStop.",
  },
  "parallel-agents": {
    title: "Crew",
    description: "A crew of agents, the one that needs you first: its question with Deny and Allow, two or more stacked oldest first with only the first Allow primary, and everyone else folded into one grey line (\"Three others working\") that opens to quiet rows. With nothing asking the whole crew is one line (\"Four agents working\"). No times and no bars. Depth draws a white paper, Press a raised card, Device draws it straight on the body and Rack in one outlined panel. It also holds the one-agent row that AgentStatus used to be.",
    docs: "Import ParallelAgents from components/matter/parallel-agents. Pass agents ({ name, hue, state, line?, question? }) and onAnswer, called with the agent and \"deny\" or \"allow\" by the buttons on an agent that asks. Pass a single working agent for one loader row. AgentStatus is gone: use ParallelAgents.",
  },
  "run-list": {
    title: "Run list",
    description: "An agent's runs for a sidebar or an inbox: a mark, the title in ink and one grey line for each, the run that needs you first with its title at the title weight and Needs you in a word, a thin progress line under a running row whose percent shows on hover or focus, an All or Needs you filter with no counts, the open run lifted, and Stop or Archive on hover or focus. There are no times.",
    docs: "Import RunList from components/matter/run-list. Pass runs ({ id, title, status, detail?, progress?, href? }) in your order, selectedId and onSelect, onAction(run, \"stop\" | \"archive\") for the row actions, and a label. The list reads no clock and shows no times.",
  },
  "date-picker": {
    title: "Date picker",
    description: "A day or a range as YYYY-MM-DD strings, shown in words (\"Tue 14 Jan\"), never a format hint. Type a date in any common form, or open a month calendar from the button at the field's start, in a popover (a bottom sheet on a phone): today in ink, the chosen day an ink fill, days you can't pick grey, a range's days tinted between its ends, and presets as grey words above it. Six weeks always, the full date-grid keyboard, and months that slide in from the side they come from.",
    docs: "Import DatePicker and Calendar from components/matter/date-picker, plus getToday, addDays, getWeekday and parseDay for dates as YYYY-MM-DD strings. Values are YYYY-MM-DD strings, or { start, end } with mode=\"range\". DatePicker takes label, value, onValueChange, mode and range; range is { min, max, isDisabled, presets }, and a preset is { label, value }. Pass name for a form (a range sends name-start and name-end), and your own error through aria-invalid and aria-describedby.",
  },
  accordion: {
    title: "Accordion",
    description: "Sections that open in place: titles in ink split by hairlines, each in a heading with a grey chevron at its end, and the open one at the title weight. One section open at a time or several. Opening pushes what is below, and nothing animates on first paint.",
    docs: "Import Accordion from components/matter/accordion. Pass items as { id, title, content, disabled? }. Hold the open section in value with onValueChange (an id, \"\" when all are closed); set multiple to let several stay open, and the value is then a list of ids. Pass headingLevel to fit the page's outline.",
  },
  "scroll-area": {
    title: "Scroll area",
    description: "A region that scrolls inside the page: native scrolling with Matter UI's 6px thumb, shown while it scrolls or a mouse is over it, and a hairline on any edge with more beyond it. While it scrolls it is a labelled Tab stop with an inset focus ring. No gradient fades.",
    docs: "Import ScrollArea from components/matter/scroll-area. Pass a label and give it a height (or a max height) in className; set orientation to \"horizontal\" or \"both\" to scroll sideways. Pass viewportRef to read or set the scroll position.",
  },
  breadcrumb: {
    title: "Breadcrumb",
    description: "Where a page sits: the current page in ink and not a link, the levels before it as grey links split by a grey slash. Past four levels the middle folds behind a \"…\" button named in words that unfolds them in place, and phones show the last two levels. No motion of its own.",
    docs: "Import Breadcrumb from components/matter/breadcrumb. Pass items as { label, href }, the last one being the current page, and a label for the nav when a page has more than one. Every level is a plain link.",
  },
  progress: {
    title: "Progress",
    description: "How far along work is that is happening now, such as an upload or an import: the reading on the label's line in tabular figures and one thin bar under it. With no value yet the bar moves and the label says what is happening. At max it says Done in words and the row goes.",
    docs: "Import Progress from components/matter/progress. Pass a label, a value and a max, and format((value, max) => string) to say it as \"3.2 of 8 MB\". Leave value out while it is not known. A quantity that does not move while you watch is a Meter.",
  },
  "code-input": {
    title: "Code input",
    description: "A one-time code drawn as one cell per digit but built as one real field, so paste, one-time-code autofill and screen readers work as in any field. The last digit runs onComplete once, and the answer shows under the cells.",
    docs: "Import CodeInput from components/matter/code-input. Give it a label that says where the code went, and check the code in onComplete: return or resolve to a string that says what is wrong, or true when it worked.",
  },
  "add-row": {
    title: "Add row",
    description: "The last row of a list, and the only one while it is empty, for things a name is enough to make. It becomes a field in the same place, Enter adds and keeps it open, and Escape closes it.",
    docs: "Import AddRow from components/matter/add-row. It is an <li>: put it in a <ul> or in List as its child. Pass label, first, empty, hint and onAdd(name); return a sentence from onAdd to refuse a name. Where a name is not enough, use Empty.",
  },
  "file-drop": {
    title: "File drop",
    description: "A dashed well with one sentence that says what to do (\"Drop PDFs here, or choose files\"), written from the types it takes. A file it can't take says why on its own row, and the ones that got in are rows split by a hairline, with a thin line while they upload and Retry for one that failed.",
    docs: "Import FileDrop, FileList and FileRow from components/matter/file-drop. Give FileDrop a label, accept and maxSize; it writes its own words and hands the files that passed to onFiles. You upload them and render a FileRow for each, with file ({ name, size }), progress and error.",
  },
  steps: {
    title: "Steps",
    description: "Where someone is in a flow of a few steps, in words: \"Step two of four\" over a row of names with a hairline between, done ones grey with a tick. In a narrow box it is one sentence.",
    docs: "Import Steps from components/matter/steps. Pass a label, steps of { id, label } and the current index; onStepSelect lets done steps go back.",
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
    description: "A labelled number in ink with tabular figures and its unit in grey inside the field: − and + show when reached for, the arrow keys always step, a held stepper repeats, out of range says the limit in words under the field, and what is typed is read in the page's locale and kept in range and on its step.",
    docs: "Import NumberField from components/matter/number-field. Pass a label, a unit and range { min, max, step }; hold the value with value and onValueChange. The value is a number, or null when empty. A field with no visible label takes aria-label.",
  },
  "hover-card": {
    title: "Hover card",
    description: "A preview of what a link points at, opened after the pointer rests on it or at once on keyboard focus, and kept while the pointer crosses into it. Floating glass that grows from the link on the responsive tier. A touch never opens it.",
    docs: "Import HoverCard, HoverCardTrigger and HoverCardContent from components/matter/hover-card, as shadcn's hover card is written. The trigger must be a real link to the same information: never put anything only in the card.",
  },
  "action-bar": {
    title: "Action bar",
    description: "A bar that floats at the foot of a list while something in it is selected: the count in words, quiet actions and Clear. A toolbar with one Tab stop and the arrow keys inside; it takes no focus when it appears, says that it has, and Esc clears.",
    docs: "Import ActionBar from components/matter/action-bar and place it after the list, inside the same scrolling area. Render it always and pass count, a plural noun and onClear, with ghost Buttons as children and a danger Button for one that destroys. Never an accent fill.",
  },
  tree: {
    title: "Tree",
    description: "Things inside things, opened a level at a time: a project's files, a docs site's pages. Rows set in by level with no guide lines, the selected row on a soft fill at weight, a row's detail when you reach for it, and the keys of a file tree.",
    docs: "Import Tree and TreeNode from components/matter/tree. Pass a label and items as data ({ id, label, icon, detail, children }); an item with children is a branch, and icon: null draws none. Hold selected in state or leave it to the tree; defaultExpanded opens branches to start with.",
  },
  resizable: {
    title: "Resizable",
    description: "Panels side by side or stacked, with a hairline between each two that follows the pointer one to one. Each panel keeps between its smallest and largest size, the arrow keys move the line, a double click puts it back, and autoSaveId keeps the layout.",
    docs: "Import ResizablePanelGroup, ResizablePanel and ResizableHandle from components/matter/resizable, as shadcn's resizable is written. Sizes are percents. On a phone, show one panel at a time instead.",
  },
  "log-view": {
    title: "Log view",
    description: "A build's or a deploy's output as it arrives, on the code block's surface: numbered, timed lines, warnings and errors with a mark in their status color and the word before the line, following the newest line until you scroll up to read.",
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
    docs: "Import TableFilter from components/matter/table-filter and pass it as a column's filter in a Table. Hold the values on in state ([] is no filter) and filter your rows with them; count each value against the other filters. To keep them in the page address, so the view can be shared or reloaded, hold them with useUrlFilter (and a search or sort with useUrlParam) instead of useState.",
  },
  /* Screens and blocks (src/gallery/sections.ts). The docs line says where the sample data is, because that is the first thing to change. */
  dashboard: {
    title: "Dashboard block",
    description: "A deploy dashboard as one screen: an app shell with a full-height sidebar, four number tiles, a chart of deploys per day and a table of recent deploys with its pagination. On a phone the sidebar becomes a top bar and its nav opens in the bottom sheet. Under Depth it is what the studio's agents spend instead: a figure over a chart you brush by hand, the models, the monthly cap and the invoices. Under Matte it is a quiet page: a card for what didn't go live, this week's deploys as one number over its seven days, and the latest builds. The file also exports Growth (twelve weeks of sign-ups, the funnel and retention) and Insights (inbox and build panels in the data colors).",
    docs: "Import Dashboard from components/matter-blocks/dashboard and render it as a whole page; under Depth set data-material=\"flat\" on <html>, render it full-bleed and pass headingAs=\"h1\" and topActions. The sample deploys and the sidebar links sit at the top of the file, and Depth's and Matte's sample data at the top of their own bodies: replace them with your data and your routes. Growth and Insights are exported from the same file and each is a whole view.",
  },
  "weight-board": {
    title: "Board with weight",
    description: "A Press task board where a card is as tall as the work in it and a column is as deep as the work it may hold. A card that does not fit does not go in, and the words over the column say why. Drag with a mouse, hold with a finger, or lift with Space.",
    docs: "Needs data-material=\"press\" on <html>. Import WeightBoard from components/matter-blocks/weight-board and give it your cards (each with its days of work), your columns (holds is the most days one may hold, done marks the finished one) and order, the card ids in each column. onOrderChange hands back the new order once, when a card is put down: save it there. On a phone the board runs 16px past its box on each side, to the page's edges.",
  },
  "share-budget": {
    title: "Share a budget",
    description: "One amount shared between a few things on a Device desk of motor faders: the whole never changes, so pushing one up drives the others down by their size. A share can be locked, the split can be put back or shared evenly, and what it comes to is the one loud line.",
    docs: "Needs data-material=\"device\" on <html>. Import ShareBudget from components/matter-blocks/share-budget, hold shares in state and pass onSharesChange. Give each share a note for the words under its amount, step for the smallest amount that moves, format for your currency, and the loud line as children.",
  },
  "split-bill": {
    title: "Split the bill",
    description: "A Matte receipt with a slip for each person along its foot: pick a person, press the lines they had, and when every line has someone the slips tear off and go out. The odd cent is placed, so the slips always add up to the bill.",
    docs: "Needs data-material=\"matte\" on <html>. Import SplitBill from components/matter-blocks/split-bill. Prices are in the currency's smallest unit; put tax or a tip in as a line. Hold had, the person ids by line id, in state. onSend gets what each person owes by id: return your request's promise, and if it rejects the block says it didn't send and offers the same button again.",
  },
  usage: {
    title: "Usage block",
    description: "What a plan has spent as one small object: the month's spend as the one loud figure, how it changed in grey words, one line chart of the month, and three quiet facts under a hairline. The file also exports Allowance, an agent's token quota as one small card. Under Matte the figure becomes the total by the day you point at, drag to or arrow to, the facts are gone, and Allowance says what is left of the limit that runs out first.",
    docs: "Import Usage from components/matter-blocks/usage. The sample spend, its daily values and the three facts sit at the top of the file: replace them with your billing's.",
  },
  agent: {
    title: "Agent block",
    description: "A chat with an agent beside the work it makes, as one screen: one line that folds the thought, the plan and the tool calls, one sentence, and the question before it deploys. The work is the changed files with Keep and Undo, then a preview of the site. On a phone the work fills the screen and the question, the message field and the conversation come from the bottom. A scripted run plays every state without a model and waits for you at the question.",
    docs: "Import AgentChat from components/matter-blocks/agent and give its box a height; the layout follows the box, and the conversation scrolls inside it. The run is a script: to wire in your agent, keep MatterTurn and Screen and replace useRun with your stream. The preview's words are at SITE at the top of the file; pass your own picture as the picture prop, or leave it out for words alone.",
  },
  "agent-workspace": {
    title: "Agent workspace",
    description: "An agent workspace on one screen, drawn by each world: what your agents finished, what needs you, and the one action that moves it on.",
    docs: "Import AgentWorkspace from components/matter-blocks/agent-workspace and render it full-bleed; Press, Depth and Device each draw their own body; pass headingAs=\"h1\" and topActions when it owns the page.",
  },
  "file-browser": {
    title: "File browser",
    description: "A Device hardware file browser with a cobalt screen-blue selection bar, Quick Look split preview pane, monochrome WaveformPreview with red playhead, and tactile micro-keycap footer.",
    docs: "Needs data-material=\"device\" on <html>. Import FileBrowser, WaveformGlyph and WaveformPreview from components/matter/file-browser.",
  },
  "click-wheel": {
    title: "Click wheel",
    description: "A matte-black circular D-pad and rotary jog dial in a brushed collar with 4-way cardinal detents, angular drag scrubbing with Web Audio notch ticks, a center latch key, and a printed-on-glass tabular readout.",
    docs: "Needs data-material=\"device\" on <html>. Import ClickWheel from components/matter/click-wheel.",
  },
  "event-tape": {
    title: "Event tape",
    description: "A Device event log on tape: frames with a status mark and word run past a red read head, and the one under it is said below with its Approve write or Output key. Device's own scope control and keys.",
    docs: "Needs data-material=\"device\" on <html>. Import EventTape from components/matter/event-tape.",
  },
  "context-meter": {
    title: "Context meter",
    description: "How full the context window is, and what filled it: the percent as the one figure (\"62% of context\"), the parts in grey words under it, and Compact on hover or focus. No bar in Depth, which would say the figure twice. Device draws it as a smoked-LCD bar with the sources as a listbox.",
    docs: "Import ContextMeter from components/matter/context-meter. Pass sources with name and tokens and the window's limit, and onCompact to show Compact.",
  },
  "schedule-deck": {
    title: "Schedule deck",
    description: "A frameless Device 7-column calendar and recurring agent cron scheduler with cobalt active day, recessed job lamps, sculpted month-step and Run/Pause keys, and a next-run countdown.",
    docs: "Needs data-material=\"device\" on <html>. Import ScheduleDeck from components/matter/schedule-deck.",
  },
  "memory-bank": {
    title: "Memory bank",
    description: "A Device list of the rules an agent keeps: a count in words, a scope control, and one row per memory with the one waiting for review on top and its Confirm and Forget keys. The other rows show Pin, Mute and Forget when pointed at or focused.",
    docs: "Needs data-material=\"device\" on <html>. Import MemoryBank from components/matter/memory-bank.",
  },
  projects: {
    title: "Projects block",
    description: "A studio's projects as one screen: a title with the count, a toolbar with the status filters, a search, a list or grid switch, then the cards, or the rows, with a row that makes a new project. Every empty case says why and offers the way back. Under Matte it is the count in words over one card of rows with a picture each, search behind an icon, and Select for archiving with Undo.",
    docs: "Import Projects from components/matter-blocks/projects and render it inside your app's shell. The sample projects sit at the top of the file in the list's Project shape; give each one an href to make its row a link. Mount the Toaster once near your root: Matte's archive is undone from it. Pass pictures, or give a project an image, to show a picture on Matte's rows in place of the drawn cover.",
  },
  settings: {
    title: "Settings block",
    description: "An account's settings as one screen: the profile, the notifications and the appearance, Save and Cancel, and deleting the studio apart, behind a dialog that asks for its name. A failed save lists what to fix on top and takes focus, and a good one says so in the same place. Under Depth it is rows instead: grey section labels, the name of each setting in ink with its switch at the end, and Change and Delete that appear on hover or focus and open a dialog. Under Matte it has no form and no Save: rows on white cards that save as they change, with Name and Email edited in their own row.",
    docs: "Import Settings from components/matter-blocks/settings and render it inside your app's shell, with the Toaster mounted once near your root. The saved values sit at the top of the file, and useSave stands in for your request. Under Matte, the save in bodies/settings.matte is where each change goes.",
  },
  team: {
    title: "Team block",
    description: "A studio's people as one screen: the seats as a meter, and a table with each person's role to change in place, open invites, when they were last active and a menu of actions. Invite opens a dialog that takes several addresses, and a removal is undone from its toast. Under Matte it is the count of people in words over one card of rows that open in place, with the open invites under it.",
    docs: "Import Team from components/matter-blocks/team and render it inside your app's shell, with the Toaster mounted once near your root. The members and the seat count sit at the top of the file; setRole, remove and invite are where your requests go. Matte's body brings its own Send again and Sent: point that at your request too.",
  },
  activity: {
    title: "Activity block",
    description: "A studio's activity as one feed: a filter by kind, then the events grouped by day, each one sentence with who and what in the foreground and the time in the mono. A deploy says how it ended in a tag, and Show earlier adds the day before below. Under Matte it is Today as the heading, a quiet Everything menu for the filter, plain sentences on a white page with lines between the rows, See why on a failed deploy, and the time shown on the row you point at or focus, and always on touch.",
    docs: "Import Activity from components/matter-blocks/activity and render it inside your app's shell. The sample days sit at the top of the file, newest first; Show earlier is where your next page loads.",
  },
  deployment: {
    title: "Deployment block",
    description: "Where one deploy is, as one small object: the project and its commit, the step names as the progress (past in ink, the current at weight, the rest grey, no bars), the state in one word beside its mark (Building, Failed, Ready), Logs as a ghost button that opens the build log and Cancel as a secondary one. When it is live, Redeploy and Visit site take Cancel's place. Under Matte the title is the news (Halo site is live, or didn't go live and why), with one thin line while it builds and one button that is Cancel, then Visit site or Try again.",
    docs: "Import Deployment from components/matter-blocks/deployment and render it inside your app's shell. The deploy, its steps and the build script sit at the top of the file; replace useBuild with your build's stream, and point visit at your site.",
  },
  "sign-in": {
    title: "Sign in block",
    description: "The page before the app: the wordmark, one left-aligned column with email, password, Sign in and a second way in, and a quiet column of what is new on a wide screen. Wrong fields say so under themselves and take focus, and a refusal shows in a callout. Under Matte it is just the form: Welcome back, one white card and two quiet ways under it, with no news column.",
    docs: "Import SignIn from components/matter-blocks/sign-in and render it as a whole page. signIn at the top of the file stands in for your auth call; return your server's message the same way, and point the links at your routes.",
  },
  price: {
    title: "Price",
    description: "One amount at the title weight with tabular figures, formatted from Shopify's MoneyV2 shape (an amount and a currency code) in the page's locale. A sale strikes the old price through with hidden words, and can add a neutral tag with the saving. Never red, never the accent.",
    docs: "Import Price and formatMoney from components/matter/price. Pass price as { amount, currencyCode }; compareAt shows only when it is higher. multiplyMoney and sumMoney do a line's and a cart's sums.",
  },
  "option-picker": {
    title: "Option picker",
    description: "One option of a product (a size, a fit, a color) with the chosen value written after its name. A few words are the Segmented control, more or longer ones a Select, colors and images are round swatches ringed in ink. A sold-out value stays pickable, struck by one line.",
    docs: "Import OptionPicker from components/matter/option-picker. Pass the option's name and values; give every value a swatch ({ color } or { image }) to show circles. optionsFor from product-card marks which values are sold out among the other picks.",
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
    description: "One product's page for a store: the pictures beside the details (a carousel on a phone), the title, the price, the options with sold-out picks said in words, the quantity and Add to cart as the one accent fill, the rest in an accordion, and the cart as a sheet. Every picture opens a lightbox. Under Matte it is the framed print beside the name, the price, the sizes, the frame colors and Add to cart.",
    docs: "Import ProductPage from components/matter-blocks/product and render it as a page's content. The product sits at the top of the file: replace it with yours, or with one the shopify item's toProduct maps from your store. Or pass your own as product; under Matte its pictures are the art alone, since the page draws the frame. Mount the Toaster once near your root.",
  },
  collection: {
    title: "Collection block",
    description: "A store's products as a grid: the title and the count, a filter row with what to show and the order, product cards with no buy buttons (two across on a phone), an empty state for a filter with nothing in it, and the cart as a sheet. Under Matte it is the count of prints in words over a wall of framed prints, with one menu for what to show and the order.",
    docs: "Import Collection from components/matter-blocks/collection and render it as a page's content. The products sit at the top of the file: replace them with yours, or with the ones the shopify item's toProduct maps from a collection. Or pass your own as products; under Matte each first picture is the art alone, since the page draws the frame.",
  },
  "case-study": {
    title: "Case study block",
    description: "One project told as a page: a wide hero image, the facts in a row, the story with its labels in a narrow left column, the series in a carousel, the details in a grid and the next project as a card. Every image opens one lightbox that runs through them all, and the carousel follows it. Under Matte it is the work first: a large picture, the title, the other pictures on an uneven grid, then the story, the facts and the next project.",
    docs: "Import CaseStudy from components/matter-blocks/case-study and render it as a page's content. The project, its words and its images sit at the top of the file: replace the drawn stand-ins with your images and give each its width and height. Matte's page takes them as the pictures prop too, and keeps its own 16px margin.",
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
    const exported = code.replace(new RegExp(`^(?:export )?function ${name}\\(`, "m"), `export default function ${name}(`);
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
    if (!stems.includes(m[2]) && !blockNames.includes(m[2])) fail(`${rel(f)}: no component or block "${m[2]}" for this body to belong to`);
  }
  const motionFiles = ["index.tsx", "spring.ts", "tokens.ts", "rules.ts", "device.ts", "drag.ts", "deal.ts", "hand.ts", "fun.tsx", "sound.ts", "words.ts", "light.tsx"].map((f) => path.join(motionDir, f));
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
    css: matteDarkWithPage(withMatteGround(withMatteWeights(baseCssObject, MATTE_WEIGHTS.weights, MATTE_WEIGHTS.defaults))),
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
      docs: block ? `${COPY[name].docs} See it live at ${PRODUCTION_ORIGIN}/${name}.` : COPY[name].docs,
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
    const { MATERIALS, publicRoute } = await import(pathToFileURL(tmp).href);
    const worlds = MATERIALS.map((m) => ({ id: m.id, name: m.name, attribute: m.attribute, route: publicRoute(m.id) }));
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

/** The parts and blocks each world holds: one is in a world when a page that documents it is (meta.worlds absent, or naming it). */
function partsByWorld(worlds) {
  const out = new Map(worlds.map((w) => [w.id, new Set()]));
  for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith(".tsx")).sort()) {
    const file = path.join(pagesDir, f);
    const sf = parseTsx(file, read(file));
    const meta = pageObject(sf, "meta");
    const docsOf = pageObject(sf, "docs")?.get("components");
    const block = meta?.get("block");
    if (!docsOf && !block) continue;
    if (block && !(ts.isStringLiteral(block) && blockNames.includes(block.text))) fail(`${rel(file)}: meta.block is not the name of a file in src/blocks`);
    const metaWorlds = meta?.get("worlds");
    const pageWorlds = metaWorlds ? stringsOf(metaWorlds, `${rel(file)} meta.worlds`) : worlds.map((w) => w.id);
    for (const stem of [...(docsOf ? stringsOf(docsOf, `${rel(file)} docs.components`) : []), ...(block ? [block.text] : [])]) {
      if (!stems.includes(stem) && !blockNames.includes(stem)) fail(`${rel(file)}: docs.components names "${stem}", which is not a component`);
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
 * that goes can leave its own helpers unused. A component's own prop goes too, from where its parameter takes it apart.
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
    if (ts.isBindingElement(p)) return p.initializer !== node;
    if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return p.propertyName === node;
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
    (function walk(node) {
      if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name) && !node.name.elements.some((e) => e.dotDotDotToken)) {
        const { elements } = node.name;
        const keep = elements.filter((e) => !(ts.isIdentifier(e.name) && gone(e.name)));
        if (keep.length < elements.length) edits.push([node.name.getStart(sf), node.name.getEnd(), `{ ${keep.map((e) => e.getText(sf)).join(", ")} }`]);
      }
      ts.forEachChild(node, walk);
    })(sf);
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

/** Said with a world's tokens, which come with every part, since a second world's part over the first would replace the file they share. */
const ONE_WORLD = (w) => `An app has one world: to draw ${w.name} beside another, install every part from ${origin}/r/<part>.json instead.`;

/**
 * Where a source file lands in one world. Matte draws some of Depth's bodies (byWorld, motion/deal.ts), so in its install
 * each is Matte's body, or the base of Matte's own where it has one.
 */
function worldTargets(world, targets) {
  if (world !== "matte") return targets;
  const own = new Map(targets);
  for (const f of targets.keys()) {
    const body = BODY_FILE.exec(norm(path.relative(srcDir, f)));
    if (body?.[1] !== "flat") continue;
    const base = targets.has(path.join(worldsDir, "matte", `${body[2]}.tsx`));
    own.set(f, `components/matter/bodies/${body[2]}${base ? "-base" : ""}.matte.tsx`);
  }
  return own;
}

/** What a Matte file calls the names of a Depth body it is, or imports: a base of Matte's own body, or Matte's body. */
function borrowedNames(f, text) {
  const files = [f, ...[...text.matchAll(/from "@\/worlds\/flat\/([\w-]+)"/g)].map((m) => path.join(worldsDir, "flat", `${m[1]}.tsx`))];
  return files
    .filter((file) => path.dirname(file) === path.join(worldsDir, "flat"))
    .flatMap((file) => {
      const as = fs.existsSync(path.join(worldsDir, "matte", path.basename(file))) ? "MatteBase" : "Matte";
      return [...read(file).matchAll(/^export (?:function|const|class) (\w+)/gm)].map(([, name]) => [name, name.includes("Flat") ? name.replace("Flat", as) : `${as}${name}`]);
    });
}

/** A source file as one world's install starts from it: for Matte, with nothing in it that belongs to this repo or another world. */
function worldSource(world, f) {
  const r = norm(path.relative(srcDir, f));
  if (world === "matte" && r === "motion/sound.ts") return QUIET_SOUND;
  let text = f.startsWith(motionDir + path.sep) ? read(f) : oneWorld(f, read(f), world);
  if (world !== "matte") return text;
  for (const [from, to] of borrowedNames(f, text)) text = text.replace(new RegExp(`\\b${from}\\b`, "g"), to);
  const sf = parseTsx(f, text);
  const edits = commentRanges(sf).map((c) => [c.pos, c.end, buyerComment(text.slice(c.pos, c.end))]);
  return applyEdits(text, edits).replaceAll('data-body="flat"', 'data-body="matte"');
}

/**
 * Every world's items, named <world>-<part> (and <world>-matter), each with the files it ships. A world holds its parts and
 * blocks (partsByWorld) and any item they import, so its items only ever depend on its own.
 */
function buildWorlds(worlds, { targets: shared, transformed, itemFiles }) {
  const parts = partsByWorld(worlds);
  return worlds.map((w) => {
    const out = [];
    const matte = w.id === "matte";
    const targets = worldTargets(w.id, shared);
    const attr = w.attribute ? `data-material="${w.attribute}"` : null;
    const tokens = {
      $schema: SCHEMA_URL,
      name: `${w.id}-matter`,
      type: "registry:style",
      title: `Matter UI tokens, ${w.name}`,
      description: `${COPY.matter.description.replace(/ Every name starts with matter.*$/, "")} ${w.name}'s alone: the defaults (:root) and ${attr ? `${w.name}'s own tokens, under ${attr}` : "nothing for another world"}. Every name starts with matter, so none of it touches your own.`,
      cssVars: { theme: themeVars },
      css: worldCss(w.id),
      docs: `Added to your global CSS: --matter-* variables and Tailwind names such as bg-matter-surface-1, with ${w.name}'s tokens and no other world's. ${attr ? `Put ${attr} on <html> for ${w.name} to draw. ` : ""}${
        matte
          ? `Your --background, --foreground, --primary and --radius win where you set them. In a new app, run npx shadcn@latest add ${worldUrlOf(w.id, "setup")} once, for Geist, the pale grey page and dark mode. Dark follows .dark or [data-theme="dark"], as a shadcn page does; add data-theme="system" to <html> only if your own colors follow the computer's setting.`
          : `Dark follows .dark, [data-theme="dark"] or the system setting.`
      } Install ${w.name}'s parts from ${origin}/r/${w.id}/<part>.json. ${ONE_WORLD(w)}`,
    };
    out.push(tokens);
    const queue = [...parts.get(w.id)].sort();
    const done = new Set();
    while (queue.length) {
      const stem = queue.shift();
      if (done.has(stem)) continue;
      done.add(stem);
      const block = blockNames.includes(stem);
      /* The files: the item's own (the contract, an engine's modules), each as this world draws it, and the bodies they
         still import. A body of another world left behind is a bug here. */
      const mine = itemFiles.get(stem);
      const local = new Map(transformed);
      const files = mine.filter((f) => !BODY_FILE.test(norm(path.relative(srcDir, f))));
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        /* The engine defines byWorld and draws no body: only a component or a block is cut to one world. */
        if (matte || f.startsWith(componentsDir + path.sep) || f.startsWith(blocksDir + path.sep)) local.set(f, transformFile(f, targets, worldSource(w.id, f)));
        for (const imp of local.get(f).imports) if (imp.file && mine.includes(imp.file) && !files.includes(imp.file)) files.push(imp.file);
      }
      for (const f of files) {
        const body = BODY_FILE.exec(norm(path.relative(srcDir, f)));
        if (body && body[1] !== w.id && !(matte && body[1] === "flat")) fail(`${w.id}-${stem}: ships ${rel(f)}, ${body[1]}'s body`);
      }
      const item = fileItem({
        name: `${w.id}-${stem}`,
        type: ITEM_TYPE[stem] ?? (block ? "registry:block" : "registry:ui"),
        block,
        files,
        transformed: local,
        targets,
        urlOfDep: (dep) => worldUrlOf(w.id, dep),
        copy: { title: `${COPY[stem].title}, ${w.name}`, description: `${COPY[stem].description} ${w.name}'s install: ${w.name}'s body alone.` },
        docs: `${matte ? COPY[stem].docs.replace(/ Under Device, useSound\(\)[^.]*\./, "") : COPY[stem].docs}${attr && !COPY[stem].docs.includes(attr) ? ` Draws ${w.name}: put ${attr} on <html>.` : ""}${block ? ` See it live at ${PRODUCTION_ORIGIN}/${w.route}/${stem}.` : ""}`,
      });
      out.push(item);
      for (const url of item.registryDependencies ?? []) {
        const m = new RegExp(`/r/${w.id}/([\\w-]+)\\.json$`).exec(url);
        if (!m) fail(`${w.id}-${stem}: depends on ${url}, outside ${w.id}`);
        if (m[1] !== "matter" && !done.has(m[1])) queue.push(m[1]);
      }
    }
    if (matte) {
      if (done.has("setup")) fail('a part is named "setup", which is Matte\'s setup item (r/matte/setup.json)');
      tokens.css = matteDarkWithPage(withMatteGround(pruneForeign(withMatteWeights(tokens.css, MATTE_WEIGHTS.weights), themeVars, out.flatMap((i) => (i.files ?? []).map((f) => f.content)))));
      out.push({
        $schema: SCHEMA_URL,
        name: "matte-setup",
        /* Not registry:style: that type makes the CLI warn that it overwrites components, and this has none. */
        type: "registry:lib",
        title: "Matte setup",
        description: "Run once in a new app, so it looks like Matte's gallery: Geist, the pale grey page, the blue focus ring and dark mode. It reads the white and greys shadcn init wrote as Matte's, and keeps every other --background, --foreground, --primary, --radius and font you set.",
        dependencies: ["@fontsource-variable/geist", "@fontsource/geist-mono"],
        registryDependencies: [worldUrlOf(w.id, "matter")],
        css: matteSetup,
        docs: `Added to your global CSS. Put ${attr} on <html> (app/layout.tsx in Next.js). A plain white --background now reads as Matte's grey, as white is what shadcn init writes; for a white page, delete the --matter-canvas and --matter-well lines this added. The page is dark under .dark, so add dark mode the way shadcn's guide does (next-themes), and it can follow the computer.`,
      });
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

/** Every light-dark() an item would ship, by file or CSS rule. Nothing that ships may use it: it follows color-scheme, which an installed app does not set. */
function lightDarkUses(item) {
  const uses = (item.files ?? []).filter((f) => /light-dark\(/i.test(f.content ?? "")).map((f) => f.path);
  const walk = (obj, trail) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object") walk(v, [...trail, k]);
      else if (/light-dark\(/i.test(`${k} ${v}`)) uses.push([...trail, k].join(" "));
    }
  };
  walk({ cssVars: item.cssVars ?? {}, css: item.css ?? {} }, []);
  return uses;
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
  /* Matte's ground, exactly as written above, is the one rule allowed on the page itself. */
  const { "@layer base": baseLayer, ...tokensOnly } = matter.css;
  if (baseLayer && JSON.stringify(baseLayer) !== JSON.stringify({ [MATTE_GROUND_SELECTOR]: MATTE_GROUND })) bad("matter", "has an @layer base rule other than Matte's ground; those belong in base-styles");
  walkCss(tokensOnly, []);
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
        // An element rule, in a media query or not, styles the host.
        if (/^(html|body|h[1-6]|button|input|select|textarea|a|p|\*|b|strong|th)\b/.test(part)) bad("matter", `has an element selector "${part}"; element styles belong in base-styles`);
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
  /* Skipping is quiet, one page at a time, so a change that drops every example has to stop here. */
  if (!demos.length) throw new Error(`No page gave an example. The first says: ${skipped[0]?.page}: ${skipped[0]?.why}`);
  const built = build(demos);
  const { items, targets, transformed } = built;
  const worlds = await loadWorlds();
  const worldItems = buildWorlds(worlds, built);
  /* Before the versions, so this is what a person reads first: adding a changelog bullet would not help. */
  const lightDark = [...items, ...worldItems.flatMap((w) => w.items)].flatMap((i) => lightDarkUses(i).map((use) => `${i.name}: ${use}`));
  if (lightDark.length) {
    console.error(`gen-registry: ${lightDark.length} shipped place${lightDark.length === 1 ? " uses" : "s use"} light-dark():`);
    for (const e of lightDark) console.error(`  - ${e}`);
    console.error("  light-dark() follows color-scheme, which an installed app does not set, so there the color stays on its day value or is lost at night.");
    console.error("  Give the color a token in tokens.css, with its day value in :root and its night value in both dark blocks, and read the token.");
    process.exit(1);
  }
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
