/**
 * Writes src/generated/parts.ts from the pages and the blocks' imports; gen-docs.mjs runs it, so predev, prebuild and
 * verify always have it.
 *
 *   PartId      every part page's id, so the search's other names (synonyms.ts) cannot name a part that is not there.
 *   MADE_WITH   by world, what each block and screen draws, the most telling parts first. "Used in" reads it backwards.
 *
 * A part counts when what a world draws renders something from its component file (or calls its hook or toast()).
 * The walk starts at the block's page, so it reads what the page shows: a page that returns early for one world
 * (`if (material === "flat") return …`) shows that world no more. From there it goes into the block, takes only the
 * world's entry of a byWorld() call, and follows the declarations named into worlds/, blocks/ and the same file.
 * Only the page's first <Stage> counts, its main view. A page's own imports from components/ are its documentation chrome and do not count, nor do helpers (framed, icons, model-logos, brand-logos).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");
const outFile = path.join(src, "generated", "parts.ts");
const HELPERS = new Set(["framed", "icons", "model-logos", "brand-logos"]);
/* Blocks a world draws whole, with no part in them: Matte's Usage is a number and a line of its own. */
const NO_PARTS = new Set(["matte/usage"]);
const read = (f) => fs.readFileSync(f, "utf8");

/** A page's meta, read as data: what vite.config.ts does. */
function metaOf(file) {
  const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  for (const s of sf.statements) {
    if (!ts.isVariableStatement(s)) continue;
    const d = s.declarationList.declarations[0];
    if (d.name.getText() === "meta" && d.initializer) return new Function(`return (${d.initializer.getText()})`)();
  }
  throw new Error(`${file}: no meta`);
}

const pagesDir = path.join(src, "gallery", "pages");
const pageFiles = new Map();
const metas = fs.readdirSync(pagesDir).filter((f) => f.endsWith(".tsx")).map((f) => {
  const meta = metaOf(path.join(pagesDir, f));
  pageFiles.set(meta.id, path.join(pagesDir, f));
  return meta;
});
const parts = metas.filter((m) => m.group && m.group !== "Worlds" && !m.world && !m.wall);
const isPart = new Set(parts.map((m) => m.id));
const worlds = [...read(path.join(src, "gallery", "look.ts")).split("export const MATERIALS")[1].split("\n]")[0].matchAll(/\bid: "(\w+)"/g)].map((m) => m[1]);
if (worlds.length < 2) throw new Error("gen-parts: MATERIALS not read from look.ts");

const parsed = new Map();
/** A module's top-level declarations and imports by local name. */
function moduleOf(file) {
  if (parsed.has(file)) return parsed.get(file);
  const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const decls = new Map();
  const imports = new Map();
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s)) {
      const clause = s.importClause;
      if (!clause || clause.isTypeOnly || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) continue;
      for (const el of clause.namedBindings.elements) {
        if (!el.isTypeOnly) imports.set(el.name.text, { from: s.moduleSpecifier.text, name: (el.propertyName ?? el.name).text });
      }
    } else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name) decls.set(s.name.text, s);
    else if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name)) decls.set(d.name.text, d);
  }
  const mod = { decls, imports };
  parsed.set(file, mod);
  return mod;
}

function resolveFile(from, spec) {
  const base = spec.startsWith("@/") ? path.join(src, spec.slice(2)) : path.resolve(path.dirname(from), spec);
  const hit = [`${base}.tsx`, `${base}.ts`].find((f) => fs.existsSync(f));
  return hit;
}

/** byWorld's own fallback (motion/deal.ts): the world's body, Depth's for Matte, else Press's. */
function bodyFor(object, world) {
  const entry = (w) => object.properties.find((p) => p.name?.getText() === w);
  return entry(world) ?? (world === "matte" ? entry("flat") : undefined) ?? entry("press");
}

/** What a declaration draws in a world: part id -> how often. */
function walk(file, name, world, seen, count) {
  const page = file.startsWith(pagesDir);
  const key = `${file}#${name}`;
  if (seen.has(key)) return;
  seen.add(key);
  const { decls, imports } = moduleOf(file);
  const start = decls.get(name);
  if (!start) return;
  const use = (id, rendered) => {
    if (decls.has(id)) return walk(file, id, world, seen, count);
    const from = imports.get(id);
    if (!from) return;
    const part = /^@\/components\/([\w-]+)$/.exec(from.from)?.[1];
    if (part) {
      if (!page && isPart.has(part) && !HELPERS.has(part) && (rendered || /^(toast$|use[A-Z])/.test(from.name))) count.set(part, (count.get(part) ?? 0) + 1);
      return;
    }
    if (!(page ? /^@\/blocks\// : /^(@\/(worlds|blocks)\/|\.)/).test(from.from)) return;
    const next = resolveFile(file, from.from);
    if (next) walk(next, from.name, world, seen, count);
  };
  const visit = (node) => {
    if (ts.isTypeNode(node)) return;
    /* A page's first stage is its main view. What only the demos under it draw is not what a reader would notice. */
    if (page && ts.isJsxElement(node) && node.openingElement.tagName.getText() === "Stage") {
      if (seen.has("stage")) return;
      seen.add("stage");
    }
    if (ts.isBlock(node)) {
      for (const statement of node.statements) {
        const only = ts.isIfStatement(statement) && /^material === "(\w+)"$/.exec(statement.expression.getText())?.[1];
        if (!only) visit(statement);
        else if (only === world) return visit(statement.thenStatement);
      }
      return;
    }
    if (ts.isCallExpression(node) && node.expression.getText() === "byWorld" && ts.isObjectLiteralExpression(node.arguments[1])) {
      const chosen = bodyFor(node.arguments[1], world);
      if (chosen) visit(ts.isShorthandPropertyAssignment(chosen) ? chosen.name : chosen.initializer);
      return;
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (ts.isIdentifier(node.tagName)) use(node.tagName.text, true);
      else visit(node.tagName);
      visit(node.attributes);
      return;
    }
    if (ts.isJsxClosingElement(node)) return;
    if (ts.isPropertyAccessExpression(node)) return visit(node.expression);
    if (ts.isPropertyAssignment(node)) return visit(node.initializer);
    if (ts.isJsxAttribute(node)) return node.initializer && visit(node.initializer);
    if (ts.isIdentifier(node)) return use(node.text, false);
    ts.forEachChild(node, (child) => {
      if (child !== node.name) visit(child);
    });
  };
  ts.forEachChild(start, (child) => {
    if (child !== start.name) visit(child);
  });
}

/** The name of a page's default export. */
const pageComponent = (file) => [...moduleOf(file).decls].find(([, node]) => node.modifiers?.some((x) => x.kind === ts.SyntaxKind.DefaultKeyword))?.[0];

function madeWith() {
  const blocks = parts.filter((m) => m.block);
  const out = {};
  for (const world of worlds) {
    const here = blocks.filter((m) => !m.worlds || m.worlds.includes(world));
    const uses = here.map((m) => {
      const file = pageFiles.get(m.id);
      const count = new Map();
      walk(file, pageComponent(file), world, new Set(), count);
      const none = NO_PARTS.has(`${world}/${m.id}`);
      if (!count.size && !none) throw new Error(`gen-parts: ${path.relative(root, file)} draws no part in ${world}`);
      if (count.size && none) throw new Error(`gen-parts: ${path.relative(root, file)} draws ${[...count.keys()]} in ${world}; take it out of NO_PARTS`);
      return [m.id, count];
    });
    /* The fewer blocks draw a part, the more it says about the one that does. */
    const spread = new Map();
    for (const [, count] of uses) for (const id of count.keys()) spread.set(id, (spread.get(id) ?? 0) + 1);
    out[world] = Object.fromEntries(
      uses.map(([id, count]) => [id, [...count.keys()].sort((a, b) => spread.get(a) - spread.get(b) || count.get(b) - count.get(a) || a.localeCompare(b))]),
    );
  }
  return out;
}

export function writeParts({ check = false } = {}) {
  const text =
    "/* Written by scripts/gen-parts.mjs from the pages and the blocks' imports. Never edit it. */\n" +
    `export type PartId =\n${parts.map((m) => m.id).sort().map((id) => `  | "${id}"`).join("\n")};\n\n` +
    `export const MADE_WITH: Record<string, Record<string, readonly PartId[]>> = ${JSON.stringify(madeWith(), null, 1)};\n`;
  const cur = fs.existsSync(outFile) ? read(outFile) : "";
  if (check) {
    if (cur !== text) {
      console.log("✗ src/generated/parts.ts differs from the pages and blocks (run npm run gen:docs)");
      process.exit(1);
    }
    return;
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  if (cur !== text) fs.writeFileSync(outFile, text);
}
