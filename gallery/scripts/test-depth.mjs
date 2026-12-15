import { strict as assert } from "node:assert";
import ts from "typescript";
import path from "node:path";
import { depthItems } from "./depth-registry.mjs";

const items = depthItems();
assert.equal(items.length, 10);
const files = new Map();
for (const item of items) {
  assert.match(item.name, /^depth-[a-z0-9-]+$/);
  assert.equal(item.type, "registry:block");
  assert.equal(item.$schema, "https://ui.shadcn.com/schema/registry-item.json");
  assert.match(item.meta?.component ?? "", /^[A-Z][A-Za-z0-9]*$/);
  const [component, style] = item.files;
  for (const file of item.files) {
    assert.equal(file.type, "registry:file");
    assert.equal(file.path, file.target);
    assert(!files.has(file.target));
    files.set(file.target, file.content);
  }
  assert(component.content.includes('import "./' + path.basename(style.target) + '"'));
  assert(style.content.includes("." + item.name + " {"));
  assert.equal(component.content.match(/^export function /gm)?.length, 1);
  assert(component.content.includes("export function " + item.meta.component + "("));
  assert(!component.content.includes("@/"));
  assert(!style.content.includes(".flat-filters"));
  assert(!style.content.includes(".study-panel"));
  assert(!style.content.includes("undefined"));
  if (item.name === "depth-image-export") assert(style.content.includes(".depth-image-export .formats {"));
  const css = style.content;
  for (const [, token] of css.matchAll(/var\((--[\w-]+)/g)) {
    assert(css.includes(token + ":") || component.content.includes('"' + token + '"') || token === "--tick-delay", token);
  }
}
// Type-check the files as installed, without the gallery's import aliases.
const options = { strict: true, noUnusedLocals: true, skipLibCheck: true, noEmit: true, erasableSyntaxOnly: true,
  target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler, types: ["react"] };
const host = ts.createCompilerHost(options);
const read = host.readFile;
host.readFile = file => files.get(file) ?? read(file);
const program = ts.createProgram([...files.keys()].filter(file => file.endsWith(".tsx")), options, host);
const errors = ts.getPreEmitDiagnostics(program);
if (errors.length) throw Error(ts.formatDiagnostics(errors, host));
console.log("Depth: all ten React examples compile independently with their styles.");
