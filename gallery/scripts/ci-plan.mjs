// Run from the repository root. Compare the PR merge commit with its base, including
// deletions and both sides of renames. Never treat a missing base as a docs-only PR.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pageMetas, routes, WORLD_IDS } from "./routes.mjs";

function changedFiles(base) {
  if (!/^[a-f0-9]{40}$/.test(base)) return [];
  try {
    return execFileSync("git", ["diff", "--name-only", "--no-renames", "-z", base, "HEAD"], { encoding: "utf8" }).split("\0").filter(Boolean);
  } catch {
    console.warn("Cannot compare against the base. Running the full suite.");
    return [];
  }
}

const docs = /^(README\.md$|LICENSE$|proposals\/|evals\/|skills\/matter-ui\/taste\/)/;
const part = /^gallery\/src\/(?:(?:components|blocks)|worlds\/[^/]+|gallery\/pages)\/[^/]+\.tsx?$/;
const metadata = /^gallery\/(CHANGELOG\.md|registry\.lock\.json)$/;
const full = { mode: "full" };

function docsOnly(event, files) {
  return event === "pull_request" && files.length > 0 && files.every(file => docs.test(file));
}

// Parse real TS imports (including re-exports and lazy imports), not examples in
// template strings. Track reverse edges so a helper change reaches its consumers.
async function importers() {
  const { default: ts } = await import("typescript");
  const edges = new Map();
  const root = "gallery/src";
  for (const relative of fs.readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(relative) || relative.startsWith("generated/")) continue;
    const file = root + "/" + relative;
    const tree = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
    function visit(node) {
      let ref;
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) ref = node.moduleSpecifier;
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) ref = node.arguments[0];
      if (ref && ts.isStringLiteralLike(ref) && /^(?:@|\.\.?)\//.test(ref.text)) {
        const base = ref.text.startsWith("@/") ? root + ref.text.slice(1) : path.join(path.dirname(file), ref.text);
        const stem = base.replace(/\.[jt]sx?$/, "");
        for (const target of [stem, stem + "/index"]) {
          if (!edges.has(target)) edges.set(target, new Set());
          edges.get(target).add(file);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  return edges;
}

function select(files, graph, changelog = false) {
  const only = new Set(["systems", "button", "flat/dialog"]);
  if (changelog) only.add("changelog");
  const metas = pageMetas();
  const all = routes();
  for (const file of files) {
    const seen = new Set([file]);
    const matched = new Set();
    for (const current of seen) {
      /* The wall's small versions borrow parts and nothing else imports them, so a part they draw stays a targeted run. */
      if (current === "gallery/src/gallery/home-small.tsx") continue;
      if (!part.test(current)) return full; // shared shell, motion or other infrastructure
      if (current.startsWith("gallery/src/gallery/pages/")) {
        const page = metas.find(p => current.endsWith("/" + p.file));
        if (!page || page.world || WORLD_IDS.includes(page.id)) return full;
        matched.add(page.id);
        continue;
      }
      const stem = current.replace(/\.tsx?$/, "");
      const name = path.basename(stem);
      for (const page of metas) {
        if (page.id === name || page.components.includes(name)) matched.add(page.id);
      }
      for (const parent of graph.get(stem) ?? []) seen.add(parent);
    }
    // A missing mapping must not slip through behind the baseline or another change.
    if (!matched.size) return full;
    for (const id of matched) {
      if (!all.some(route => route.split("/").at(-1) === id)) return full;
      only.add(id);
    }
  }
  const selected = routes({ only: [...only] });
  if (!selected.length || selected.length > 48) return full;
  assert.ok(selected.every(page => /^[a-z0-9/-]+$/.test(page)));
  return { mode: "targeted", pages: selected.join(",") };
}

async function plan(event, files, force = false) {
  if (force || event !== "pull_request" || !files.length) return full;
  if (docsOnly(event, files)) return { mode: "docs" };
  const inputs = files.filter(file => !docs.test(file) && !metadata.test(file));
  if (!inputs.length || inputs.some(file => !part.test(file) || !fs.existsSync(file))) return full;
  return select(inputs, await importers(), files.includes("gallery/CHANGELOG.md"));
}

if (process.argv[2] === "--self-test") {
  const pr = "pull_request";
  const readme = ["README.md"];
  assert.equal((await plan(pr, readme)).mode, "docs");
  for (const event of ["push", "workflow_dispatch", "merge_group"]) assert.equal(await plan(event, readme), full);
  assert.equal(await plan(pr, []), full);
  const local = "gallery/src/components/checkpoints.tsx";
  assert.equal(await plan(pr, [local], true), full);
  for (const shared of ["gallery/src/app.css", "gallery/src/gallery/route.ts", "gallery/package-lock.json",
    "skills/matter-ui/assets/tokens.css", "gallery/scripts/a11y.mjs", ".github/workflows/gallery.yml",
    "gallery/src/components/deleted-file.tsx", "gallery/vite.config.ts"]) {
    assert.equal(await plan(pr, [local, shared]), full, shared);
  }
  const selected = await plan(pr, [local, "gallery/src/components/shopify-cart.tsx", "gallery/src/gallery/pages/20-parallel-agents.tsx"]);
  const expected = [...WORLD_IDS.map(id => id + "/button"), "flat/checkpoints", "flat/parallel-agents", "press/shopify"];
  for (const page of expected) assert.ok(selected.pages.split(",").includes(page), page);
  const helper = "gallery/src/components/private-helper";
  const graph = new Map([[helper, [local]]]);
  assert.ok(select([helper + ".ts"], graph).pages.includes("flat/checkpoints"));
  graph.clear(); // hide the only dependency: CI must fall back to every page
  assert.equal(select([local, helper + ".ts"], graph), full);
  assert.equal(select(pageMetas().map(p => "gallery/src/gallery/pages/" + p.file), graph), full);
  const { scripts } = JSON.parse(fs.readFileSync("gallery/package.json", "utf8"));
  assert.equal(scripts.verify, "npm run -s prebuild && npm run -s check:registry && npm run -s verify:source",
    "Keep the parallel CI commands in sync with verify");
  assert.ok(!scripts.postbuild && !scripts.preverify && !scripts.postverify, "Include lifecycle hooks in CI before adding them");
} else {
  const event = process.env.GITHUB_EVENT_NAME;
  const files = event === "pull_request" ? changedFiles(process.env.BASE_SHA) : [];
  const force = process.env.FULL_SUITE === "true";
  if (process.argv[2] === "--preflight") console.log("docs=" + (!force && docsOnly(event, files)));
  else for (const [key, value] of Object.entries(await plan(event, files, force))) console.log(key + "=" + value);
}
