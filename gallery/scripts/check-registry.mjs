#!/usr/bin/env node
/**
 * Consumer-side registry check: verifies that every documented Install command (both full URLs and
 * the @matter/* short form) provides every module imported by its Usage snippet, and compiles every
 * generated registry item across all worlds with strict TypeScript + erasableSyntaxOnly (matching
 * fresh Vite and Next.js consumer apps). It also holds what a world's install promises: every screen in every world its
 * page is in, no other world's body, and for Matte its setup, its dark rule and files with nothing of this repo in them.
 *
 * Run after gen:registry and gen:llms:
 *   node scripts/check-registry.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { REPO_ONLY } from "./matte-install.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const gallery = process.argv[2] ? path.resolve(process.argv[2], "gallery") : path.resolve(here, "..");
const registry = path.join(gallery, "public", "r");
const docs = path.join(gallery, "public", "docs");

if (![registry, docs, path.join(gallery, "node_modules", "typescript")].every((p) => fs.existsSync(p))) {
  console.error("check-registry: missing generated public/r, public/docs or TypeScript. Run gen:registry and gen:llms first.");
  process.exit(2);
}

const ts = createRequire(path.join(gallery, "package.json"))("typescript");
const read = (p) => fs.readFileSync(p, "utf8");

const items = new Map();
for (const file of fs.readdirSync(registry, { recursive: true })) {
  const name = String(file);
  if (!name.endsWith(".json") || path.basename(name) === "registry.json") continue;
  items.set(name.replaceAll(path.sep, "/").slice(0, -5), JSON.parse(read(path.join(registry, name))));
}

// A gallery-only style can look correct in a preview but disappear when
// installed. Check that every Depth-specific marker in markup has matching
// styles in flat/matter, and every Depth-specific style selector has a
// matching part in the registry.
const selectors = (css) => Object.entries(css).flatMap(([key, value]) =>
  typeof value === "string" ? [] : [key, ...selectors(value)]);
const depthSelectors = selectors(items.get("flat/matter").css);
for (const [itemPath, item] of items) {
  if (!itemPath.startsWith("flat/") || item.type !== "registry:ui") continue;
  const id = itemPath.slice("flat/".length);
  const marker = id === "icons" ? "data-depth-glyph" : `data-depth-part="${id}"`;
  const hasMarkup = item.files.some((f) => f.content.includes(marker));
  const hasStyle = depthSelectors.some((s) => s.includes(marker));
  if (hasMarkup !== hasStyle) {
    throw new Error(`${itemPath}: Depth ${hasMarkup ? "styles" : "markup"} missing for ${marker} in the registry`);
  }
}

const broken = [];
const WORLDS = [...new Set([...items.keys()].filter((id) => id.endsWith("/matter")).map((id) => id.split("/")[0]))];

// Every screen and block installs in each world its page is in, as that world's own item.
const pagesDir = path.join(gallery, "src", "gallery", "pages");
for (const file of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".tsx"))) {
  const src = read(path.join(pagesDir, file));
  const block = /^ {2}block: "([\w-]+)",$/m.exec(src)?.[1];
  if (!block) continue;
  const only = /^ {2}worlds: \[([^\]]*)\],$/m.exec(src)?.[1];
  for (const world of only ? [...only.matchAll(/"(\w+)"/g)].map((m) => m[1]) : WORLDS) {
    const item = items.get(`${world}/${block}`);
    if (!item) broken.push(`${file}: no ${world} install, r/${world}/${block}.json`);
    else if (!item.docs.includes(`/${world === "flat" ? "depth" : world}/${block}.`)) broken.push(`${world}/${block}: "See it live" does not open in ${world}`);
  }
}

// Two items of one world never write different words into one file, or the second install asks "overwrite?" over the first.
const written = new Map();
for (const [id, item] of items) {
  const world = id.includes("/") ? id.split("/")[0] : "";
  if (world && !WORLDS.includes(world)) continue;
  for (const f of item.files ?? []) {
    const key = `${world}/${f.target}`;
    const first = written.get(key);
    if (!first) written.set(key, { id, content: f.content });
    else if (first.content !== f.content) broken.push(`${id}: writes ${f.target} differently from ${first.id}`);
  }
}

// What each world's bodies are called, read from the all-worlds items, as test-registry.mjs reads them from an installed app.
const BODY = /^components\/matter\/bodies\/[\w-]+\.([\w-]+)\.tsx$/;
const bodyNames = new Map();
for (const [id, item] of items) {
  if (id.includes("/")) continue;
  for (const f of item.files ?? []) {
    const world = BODY.exec(f.target)?.[1];
    if (world) for (const m of f.content.matchAll(/^export\s+(?:function|const|class)\s+(\w+)/gm)) bodyNames.set(m[1], (bodyNames.get(m[1]) ?? new Set()).add(world));
  }
}

// One world's install is that world's alone: no other world's body, no name one exports, no dependency outside it.
for (const [id, item] of items) {
  const world = id.includes("/") ? id.split("/")[0] : null;
  if (!world || !WORLDS.includes(world)) continue;
  for (const f of item.files ?? []) {
    const body = BODY.exec(f.target)?.[1];
    if (body && body !== world) broken.push(`${id}: ships ${f.target}`);
    for (const word of new Set(f.content.match(/\b\w+\b/g))) {
      const from = bodyNames.get(word);
      if (from && !from.has(world)) broken.push(`${id} ${f.target}: names ${word}, from ${[...from].join(" and ")}'s body`);
    }
  }
  for (const url of item.registryDependencies ?? []) if (!url.includes(`/r/${world}/`)) broken.push(`${id}: depends on ${url}`);
}

// Matte is what a new app gets first, so its files hold nothing of another world's or of this repo's.
const SYSTEM_DARK = "@media (prefers-color-scheme: dark)";
for (const [id, item] of items) {
  if (!id.startsWith("matte/")) continue;
  for (const f of item.files ?? []) {
    const where = `${id} ${f.target}`;
    if (/data-body="(?:flat|device|plain|rack|heat)"/.test(f.content)) broken.push(`${where}: marks a body as another world's`);
    if (/AudioContext|--matter-sound-/.test(f.content)) broken.push(`${where}: carries Device's sound`);
    for (const c of f.content.match(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/ [^\n]*/g) ?? []) {
      const left = REPO_ONLY.exec(c.replace(/^\/\/ @matter\/.*$/, ""));
      if (left) broken.push(`${where}: a comment names "${left[0]}", which a buyer does not have (matte-install.mjs, buyerComment)`);
    }
  }
}
// light-dark() reads color-scheme, which an app without the setup may not set: the colour is then blank, or day's at night.
for (const [id, item] of items) if (id.startsWith("matte/") && JSON.stringify([item.css, item.cssVars, item.files]).includes("light-dark(")) broken.push(`${id}: uses light-dark(), so give it a day and a night token instead`);
const foreign = JSON.stringify(items.get("matte/matter").css).match(/"--matter-(?:device|plain|rack|heat)-[\w-]+":/g);
if (foreign) broken.push(`matte/matter: declares ${foreign.length} tokens of other worlds`);

// Matte's parts turn dark with a shadcn page and never before it: the computer's setting alone is not enough.
for (const id of ["matter", "matte/matter", "base-styles"]) {
  for (const selector of Object.keys(items.get(id).css[SYSTEM_DARK] ?? {})) {
    if (selector.includes(':root:not([data-theme="light"], .light)')) broken.push(`${id}: ${SYSTEM_DARK} still reaches Matte with ${selector}`);
  }
}

// The setup: one item, no question from the CLI, Matte's tokens alone, and named before the part on every Matte page.
const setup = items.get("matte/setup");
if (!setup) broken.push("matte/setup is missing");
else {
  if (/^registry:(?:style|theme|base|font|item|file)$/.test(setup.type)) broken.push(`matte/setup: ${setup.type} makes the shadcn CLI ask before it writes`);
  if (setup.files?.length || setup.registryDependencies.length !== 1 || !setup.registryDependencies[0].endsWith("/r/matte/matter.json")) broken.push("matte/setup: brings more than Matte's tokens");
  if (setup.cssVars) broken.push("matte/setup: cssVars would overwrite the app's own");
}
const llms = path.join(gallery, "public", "llms.txt");
for (const file of [llms, ...fs.readdirSync(docs).filter((f) => f.endsWith(".md")).map((f) => path.join(docs, f))]) {
  const install = read(file).split("## Install")[1]?.split("\n## ")[0] ?? "";
  if (!/\/r\/matte\/(?!setup)/.test(install)) continue;
  const first = install.indexOf("/r/matte/");
  if (!install.startsWith("/r/matte/setup.json", first)) broken.push(`${path.basename(file)}: Install names a Matte part before Matte's setup`);
  if (!install.includes("An app has one world.")) broken.push(`${path.basename(file)}: Install does not say an app has one world`);
}

// Said now: a break above can also stop what follows with a worse message.
for (const b of broken) console.error(`check-registry: ${b}`);

function installed(names) {
  const seen = new Set();
  const modules = new Set();
  function visit(name) {
    if (seen.has(name)) return;
    seen.add(name);
    const item = items.get(name);
    if (!item) throw new Error(`Missing registry item ${name}`);
    for (const f of item.files ?? []) {
      modules.add("@/" + f.target.replace(/(\/index)?\.tsx?$/, ""));
    }
    for (const dep of item.registryDependencies ?? []) {
      visit(dep.replace(/^.*\/r\//, "").replace(/\.json$/, ""));
    }
  }
  names.forEach(visit);
  return modules;
}

const pages = fs.readdirSync(docs).filter((f) => f.endsWith(".md")).sort();
if (!items.size || !pages.length) throw new Error("check-registry: missing generated items or docs");

let failures = 0;
let aliasFailures = 0;
let worldChecks = 0;
for (const page of pages) {
  const md = read(path.join(docs, page));
  const install = md.split("## Install")[1]?.split("## Usage")[0];
  const snippet = md.split("## Usage")[1]?.match(/```tsx\s*([\s\S]*?)```/)?.[1];
  const commandBlock = install?.match(/```bash\s*([\s\S]*?)```/)?.[1] ?? "";
  const commands = [...commandBlock.matchAll(/https?:\/\/[^/]+\/r\/([\w/-]+)\.json/g)].map((m) => m[1]);
  if (!snippet || !commands.length) throw new Error(`check-registry: unexpected Markdown format in ${page}`);

  const src = ts.createSourceFile(`${page}.tsx`, snippet, ts.ScriptTarget.Latest, true);
  const imports = new Set(
    src.statements
      .filter(ts.isImportDeclaration)
      .map((s) => s.moduleSpecifier.text)
      .filter((name) => name.startsWith("@/") || name.startsWith(".")),
  );
  const targets = installed(commands);
  const missing = [...imports].filter((name) => !targets.has(name));
  if (missing.length) {
    failures++;
    console.error(`${page}: unresolved in full Install command: ${missing.join(", ")}`);
  }

  const aliases = [...install.matchAll(/npx shadcn@latest add ((?:@matter\/[\w/-]+\s*)+)/g)].flatMap((m) =>
    m[1]
      .trim()
      .split(/\s+/)
      .map((item) => item.slice("@matter/".length)),
  );
  if (!aliases.length) throw new Error(`check-registry: no @matter install in ${page}`);
  const short = installed(aliases);
  const lost = [...imports].filter((name) => !short.has(name));
  if (lost.length) {
    aliasFailures++;
    console.error(`${page}: unresolved in @matter short form: ${lost.join(", ")}`);
  }

  // Check each world's links independently. A universal install can mask a missing single-world dependency.
  const worlds = new Map();
  for (const [, world, stem] of install.matchAll(/https?:\/\/[^/]+\/r\/([\w-]+)\/([\w-]+)\.json/g)) {
    if (!worlds.has(world)) worlds.set(world, []);
    worlds.get(world).push(`${world}/${stem}`);
  }
  if (!worlds.size) throw new Error(`check-registry: no single-world install in ${page}`);
  for (const [world, names] of worlds) {
    const provided = installed(names);
    const missing = [...imports].filter((name) => !provided.has(name));
    worldChecks++;
    if (missing.length) {
      failures++;
      console.error(`${page}: unresolved in ${world} install: ${missing.join(", ")}`);
    }
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "matter-consumer-"));
try {
  const roots = [];
  for (const [id, item] of items) {
    const root = path.join(dir, "hosts", id.includes("/") ? id.split("/")[0] : "all");
    for (const file of item.files ?? []) {
      if (!/\.tsx?$/.test(file.target)) continue;
      const dest = path.resolve(root, file.target);
      if (!dest.startsWith(root + path.sep)) throw new Error(`Unexpected install target in ${id}`);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, file.content, { flag: "wx" });
      roots.push(dest);
    }
  }
  fs.symlinkSync(path.join(gallery, "node_modules"), path.join(dir, "node_modules"), "junction");
  const program = ts.createProgram(roots, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
    // As `npm create vite` sets them, so an install never fails a new app's own build.
    erasableSyntaxOnly: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
  });
  const errors = ts.getPreEmitDiagnostics(program);
  const distinct = new Map();
  for (const e of errors) {
    const name = e.file?.fileName.replace(/([/\\]hosts[/\\])[^/\\]+/, "$1*");
    const place = e.file?.getLineAndCharacterOfPosition(e.start ?? 0);
    const key = [name, place?.line, place?.character, e.code, ts.flattenDiagnosticMessageText(e.messageText, " ")].join("|");
    if (!distinct.has(key)) distinct.set(key, e);
  }
  if (errors.length) {
    console.error(
      ts.formatDiagnostics([...distinct.values()], {
        getCanonicalFileName: (f) => f,
        getCurrentDirectory: () => dir,
        getNewLine: () => "\n",
      }),
    );
  }
  console.log(
    `check-registry: ${pages.length} docs, ${worldChecks} world installs (${failures} install, ${aliasFailures} short-form issues), ${items.size} registry items / ${roots.length} TS files (${errors.length} diagnostics)`,
  );
  if (failures || aliasFailures || errors.length || broken.length) process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
