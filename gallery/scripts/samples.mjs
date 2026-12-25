#!/usr/bin/env node
/**
 * The Usage samples compile as pasted. Each part page's sample, as the page and docs/<page>.md publish it
 * (copy-prompt.ts, usageSnippet), and each screen page's `export const usage` (a full-bleed page with no <Page> publishes none), is put in a file of its own, wrapped in
 * a component and nothing else, and typechecked against the real components in one TypeScript program. Imports resolve
 * as they do after a shadcn install (@/components/matter, @/lib/matter, @/components/matter-blocks).
 *
 *   node scripts/samples.mjs              check every page (run gen-docs.mjs first; prebuild and verify do)
 *   node scripts/samples.mjs --self-test  inject faults, fail if any slips through
 *
 * The wrapping: imports and `export` or `function` declarations stay at the top of the file, other statements go in the
 * component's body, and JSX is returned in one fragment. A sample line that starts at column 0 starts a new piece.
 *
 * It also fails on what compiles and still shows the wrong thing: an array left empty but for a comment, a comment or a
 * lone "…" that would be drawn as text, and a name that only resolves to a browser global (`open`, `name`, `status`).
 * Exit codes: 0 clean, 1 a sample fails, 2 the check could not run.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");
const pagesDir = path.join(src, "gallery", "pages");
const sampleDir = path.join(root, ".samples"); // virtual, never written: it only has to sit where node_modules resolves
const read = (f) => fs.readFileSync(f, "utf8");
const stop = (msg) => {
  console.error(`samples: ${msg}`);
  process.exit(2);
};

/* Browser globals that a sample almost surely meant as its own name. TypeScript accepts them without a word. */
const AMBIGUOUS = new Set("blur close closed confirm event find focus frames history length location name open origin parent print prompt screen scroll self status stop top".split(" "));

/** A transpiled copy of one of the gallery's import-free modules, loaded under Node. */
async function loadModule(...file) {
  const js = ts.transpileModule(read(path.join(src, "gallery", ...file)), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "matter-samples-"));
  const tmp = path.join(dir, "module.mjs");
  fs.writeFileSync(tmp, js);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Every page's published sample: { page, code }, or { page, missing } for a screen with none. */
async function publishedSamples() {
  const docsJson = path.join(src, "generated", "docs.json");
  if (!fs.existsSync(docsJson)) stop("src/generated/docs.json is missing. Run npm run gen:docs first.");
  const componentDocs = JSON.parse(read(docsJson));
  const { usageSnippet } = await loadModule("docs", "copy-prompt.ts");
  const { isScreen } = await loadModule("sections.ts");
  const samples = [];
  for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith(".tsx")).sort()) {
    const page = f.replace(/^\d+-|\.tsx$/g, "");
    const file = ts.createSourceFile(f, read(path.join(pagesDir, f)), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
    const exported = {};
    for (const s of file.statements) {
      if (!ts.isVariableStatement(s) || !s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
      for (const d of s.declarationList.declarations) if (d.initializer) exported[d.name.getText()] = d.initializer;
    }
    if (exported.docs) {
      let docs;
      try {
        docs = new Function(`return (${exported.docs.getText()})`)();
      } catch (e) {
        stop(`${f}: docs must be a plain object literal (${e.message})`);
      }
      const comps = docs.components.map((s) => componentDocs[s] ?? stop(`${f}: docs.components names "${s}", which docs.json does not have`));
      samples.push({ page, code: usageSnippet(docs, comps) });
    } else if (isScreen(page) && /<Page\b/.test(file.text)) {
      // A screen drawn full-bleed, with no <Page>, has nowhere to publish a sample.
      const usage = exported.usage;
      samples.push(usage && ts.isNoSubstitutionTemplateLiteral(usage) ? { page, code: usage.text } : { page, missing: true });
    }
  }
  return samples;
}

/** The sample as a file: see the header for where each piece goes. */
function wrap(code) {
  const pieces = [];
  for (const line of code.split("\n")) {
    if (pieces.length && (line === "" || /^(\s|[})\]>:?.&|]|<\/|\/>)/.test(line))) pieces.at(-1).push(line);
    else pieces.push([line]);
  }
  const top = [];
  const body = [];
  const jsx = [];
  for (const lines of pieces) {
    const text = lines.join("\n").trimEnd();
    const bare = text.replace(/^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)+/, ""); // past leading comments
    if (!bare) continue;
    if (/^(import|export|function|async function)\b/.test(bare)) top.push(bare);
    else if (/^(<|\{(?!\s*[\w"]+\s*:))/.test(bare)) jsx.push(bare);
    else body.push(bare);
  }
  const isAsync = body.some((s) => /(^|=\s*)await\b/m.test(s));
  const text = [
    ...top,
    `export default ${isAsync ? "async " : ""}function Sample() {`,
    ...body,
    jsx.length ? `return (\n<>\n${jsx.join("\n")}\n</>\n);` : "return null;",
    "}",
    "export {};",
  ].join("\n");
  return { text, shows: jsx.length > 0 };
}

/** Where an install puts what a sample imports, back in the gallery's own tree. A sample's other "@/" paths do not exist for a buyer. */
function installed(spec) {
  let m;
  if ((m = /^@\/components\/matter\/bodies\/([\w-]+)\.([\w-]+)$/.exec(spec))) return `worlds/${m[2]}/${m[1]}`;
  if ((m = /^@\/components\/matter\/([\w-]+)$/.exec(spec))) return `components/${m[1]}`;
  if ((m = /^@\/components\/matter-blocks\/([\w-]+)$/.exec(spec))) return `blocks/${m[1]}`;
  if ((m = /^@\/lib\/matter\/motion(\/.*)?$/.exec(spec))) return `motion${m[1] ?? ""}`;
  if ((m = /^@\/lib\/matter\/(shopify(?:-cart)?|glide)$/.exec(spec))) return `components/${m[1]}`;
  return null;
}

/** Typecheck the samples in one program; returns [{ page, kind, message, line }]. */
function check(samples) {
  const config = ts.parseJsonConfigFileContent(ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile).config, ts.sys, root);
  const options = { ...config.options, noEmit: true, noUnusedLocals: false, noUnusedParameters: false };
  const files = new Map(samples.filter((s) => !s.missing).map((s) => [path.join(sampleDir, `${s.page}.tsx`), { page: s.page, ...wrap(s.code) }]));
  const host = ts.createCompilerHost(options, true);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (f) => files.has(f) || fileExists.call(host, f);
  host.readFile = (f) => files.get(f)?.text ?? readFile.call(host, f);
  host.getSourceFile = (f, lang, ...rest) => (files.has(f) ? ts.createSourceFile(f, files.get(f).text, lang, true, ts.ScriptKind.TSX) : getSourceFile.call(host, f, lang, ...rest));
  const cache = ts.createModuleResolutionCache(root, (f) => f, options);
  const resolve = (spec, from) => {
    if (files.has(from) && spec.startsWith("@/")) {
      const to = installed(spec);
      return to ? ts.resolveModuleName(`@/${to}`, from, options, host, cache).resolvedModule : undefined;
    }
    return ts.resolveModuleName(spec, from, options, host, cache).resolvedModule;
  };
  host.resolveModuleNameLiterals = (literals, from) => literals.map((l) => ({ resolvedModule: resolve(l.text, from) }));
  const program = ts.createProgram([...files.keys(), path.join(src, "vite-env.d.ts")].filter((f) => files.has(f) || fs.existsSync(f)), options, host);
  const checker = program.getTypeChecker();

  /* What a sample could import: a name it uses and does not have is then a missing import, not an undeclared name. */
  const exportedNames = new Set();
  for (const file of program.getSourceFiles()) {
    if (!/\/src\/(components|motion|blocks)\b|\/@types\/react\/index\.d\.ts$|\/motion\/dist\//.test(file.fileName)) continue;
    const symbol = checker.getSymbolAtLocation(file);
    for (const e of symbol ? checker.getExportsOfModule(symbol) : []) exportedNames.add(e.name);
  }
  for (const n of ["useState", "useEffect", "useRef", "useMemo", "useLayoutEffect", "useCallback", "Fragment", "motion", "React"]) exportedNames.add(n);

  const found = [];
  for (const s of samples) if (s.missing) found.push({ page: s.page, kind: "no sample", message: "a screen page needs `export const usage`", line: "" });
  for (const [name, { page, shows }] of files) {
    if (!shows) found.push({ page, kind: "draws nothing", message: "the sample renders no element", line: "" });
    const file = program.getSourceFile(name);
    const lineAt = (pos) => file.text.split("\n")[file.getLineAndCharacterOfPosition(pos).line].trim().slice(0, 100);
    const add = (kind, message, pos) => found.push({ page, kind, message, line: lineAt(pos) });
    const syntax = program.getSyntacticDiagnostics(file);
    for (const d of syntax.length ? syntax : program.getSemanticDiagnostics(file)) {
      const message = ts.flattenDiagnosticMessageText(d.messageText, " ");
      const named = /Cannot find name '([^']+)'|No value exists in scope for the shorthand property '([^']+)'|'([^']+)' refers to a UMD global/.exec(message);
      const id = named?.[1] ?? named?.[2] ?? named?.[3];
      let kind = "type error";
      if (syntax.length) kind = "syntax";
      else if (id) kind = exportedNames.has(id) && !/^set[A-Z]/.test(id) ? "missing import" : "undeclared name";
      else if (d.code === 2307 || d.code === 2305 || d.code === 2614) kind = "bad import";
      else if (/Property '[^']+' does not exist on type 'IntrinsicAttributes|Object literal may only specify known properties/.test(message)) kind = "unknown prop";
      add(kind, message.slice(0, 300), d.start ?? 0);
    }
    const walk = (node) => {
      if (ts.isArrayLiteralExpression(node) && !node.elements.length && node.getText().includes("/*")) add("draws nothing", "an array with only a comment in it", node.getStart());
      if (ts.isJsxText(node) && /^(\/\/|\/\*|…$)/.test(node.text.trim())) add("shows on screen", `"${node.text.trim().slice(0, 60)}" is drawn as text`, node.pos);
      if (ts.isIdentifier(node) && AMBIGUOUS.has(node.text)) {
        const symbol = ts.isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node);
        const decls = symbol?.declarations ?? [];
        const isName = (ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) || (ts.isPropertyAssignment(node.parent) && node.parent.name === node) || ts.isJsxAttribute(node.parent);
        if (!isName && decls.length && decls.every((d) => /\/typescript\/lib\/lib\.dom/.test(d.getSourceFile().fileName))) add("undeclared name", `'${node.text}' is only the browser's own global`, node.getStart());
      }
      ts.forEachChild(node, walk);
    };
    walk(file);
  }
  return [...new Map(found.map((f) => [JSON.stringify(f), f])).values()]; // an opening and a closing tag report once
}

function selfTest() {
  const button = 'import { Button } from "@/components/matter/button";\n';
  const cases = [
    ["clean", null, 'import { useState } from "react";\n' + button + "const [n, setN] = useState(0);\n<Button onClick={() => setN(n + 1)}>Save</Button>"],
    ["missing-import", "missing import", "<Button>Save</Button>"],
    ["missing-hook", "missing import", button + "const [n] = useState(0);\n<Button>{n}</Button>"],
    ["unknown-prop", "unknown prop", button + '<Button tone="loud">Save</Button>'],
    ["undeclared", "undeclared name", button + "<Button onClick={save}>Save</Button>"],
    ["dom-global", "undeclared name", button + "<Button onClick={open}>Open</Button>"],
    ["not-installed", "bad import", 'import { Button } from "@/components/button";\n<Button>Save</Button>'],
    ["empty-values", "draws nothing", button + "const values: number[] = [/* … */];\n<Button>{values.length}</Button>"],
    ["nothing-drawn", "draws nothing", button + "function Save() {\n  return <Button>Save</Button>;\n}"],
    ["comment-text", "shows on screen", button + "<Button>Save</Button> // the primary one"],
    ["placeholder", "syntax", button + "<Button onClick={…}>Save</Button>"],
    ["no-usage", "no sample", null],
  ];
  const found = check(cases.map(([page, , code]) => (code === null ? { page, missing: true } : { page, code })));
  const bad = cases.filter(([page, kind]) => {
    const hits = found.filter((f) => f.page === page);
    return kind ? !hits.some((f) => f.kind === kind) : hits.length > 0;
  });
  for (const [page, kind] of bad) console.error(`  self-test: ${page} expected ${kind ?? "nothing"}, got ${JSON.stringify(found.filter((f) => f.page === page))}`);
  console.log(bad.length ? `samples self-test: ${bad.length} of ${cases.length} cases wrong` : `samples self-test: ${cases.length} cases behaved`);
  return bad.length ? 1 : 0;
}

const args = process.argv.slice(2);
if (args.some((a) => a !== "--self-test")) stop(`unknown option ${args.join(" ")}\nusage: node scripts/samples.mjs [--self-test]`);
if (args.length) process.exit(selfTest());

const samples = await publishedSamples();
const found = check(samples);
const pages = [...new Set(found.map((f) => f.page))];
for (const page of pages) {
  console.error(`\n${page}`);
  for (const f of found.filter((x) => x.page === page)) console.error(`  ${f.kind}: ${f.message}${f.line ? `\n      ${f.line}` : ""}`);
}
console.log(pages.length ? `\nsamples: ${pages.length} of ${samples.length} pages fail (${found.length} findings)` : `samples: ${samples.length} usage samples compile`);
process.exit(pages.length ? 1 : 0);
