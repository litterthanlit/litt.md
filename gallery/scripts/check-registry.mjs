#!/usr/bin/env node
/**
 * Consumer-side registry check: verifies that every documented Install command (both full URLs and
 * the @matter/* short form) provides every module imported by its Usage snippet, and compiles every
 * generated registry item across all worlds with strict TypeScript and the flags a fresh Vite app sets
 * (unused names, switch fallthrough, erasable and verbatim module syntax), so `npm run build` passes there.
 *
 * Run after gen:registry and gen:llms:
 *   node scripts/check-registry.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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
    erasableSyntaxOnly: true,
    // The rest of what Vite's React template turns on. A one-world install that leaves a helper behind fails here.
    noUnusedLocals: true,
    noUnusedParameters: true,
    noFallthroughCasesInSwitch: true,
    verbatimModuleSyntax: true,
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
  if (failures || aliasFailures || errors.length) process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
