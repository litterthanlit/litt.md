// Run from the repository root. Compare the PR merge commit with its base, including
// deletions and both sides of renames. Never treat a missing base as a docs-only PR.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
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

function plan(event, files) {
  if (event !== "pull_request" || !files.length) return { mode: "full" };
  const docs = /^(README\.md$|LICENSE$|proposals\/|evals\/|skills\/litt-md\/taste\/)/;
  if (files.every((file) => docs.test(file))) return { mode: "docs" };
  // Large changes are faster on the parallel matrix than in a single browser job.
  const selected = pages(files);
  if (!selected.length || selected.length > 48) return { mode: "full" };
  assert.ok(selected.every((page) => /^[a-z0-9/-]+$/.test(page)));
  return { mode: "targeted", pages: selected.join(",") };
}

function pages(files) {
  // Always cover all six worlds and an overlay, even for shared CSS or shell changes.
  const only = ["systems", "button", "flat/dialog"];
  const changed = new Set(files);
  const parts = new Set();
  for (const file of files) {
    const part = /^gallery\/src\/(?:components|blocks)\/([^/]+)\.tsx?$/.exec(file);
    const world = /^gallery\/src\/worlds\/([^/]+)\/([^/]+)\.tsx?$/.exec(file);
    if (part) parts.add(part[1]);
    if (world) only.push(world[1] + "/" + world[2]);
  }
  for (const page of pageMetas()) {
    // A page may document several components, e.g. shopify also covers shopify-cart.
    if (changed.has("gallery/src/gallery/pages/" + page.file) || parts.has(page.id) || page.components.some((id) => parts.has(id))) {
      // A bare world selector expands to every page in that world.
      only.push(WORLD_IDS.includes(page.id) ? page.id + "/components" : page.id);
    }
  }
  return routes({ only });
}

if (process.argv[2] === "--self-test") {
  const readme = ["README.md"];
  assert.equal(plan("pull_request", readme).mode, "docs");
  assert.equal(plan("push", readme).mode, "full");
  assert.equal(plan("workflow_dispatch", []).mode, "full");
  assert.equal(plan("pull_request", []).mode, "full");
  assert.equal(plan("pull_request", [...readme, "gallery/src/main.tsx"]).mode, "targeted");
  assert.equal(plan("pull_request", [".github/workflows/gallery.yml"]).mode, "targeted");
  assert.equal(plan("pull_request", pageMetas().map((p) => "gallery/src/gallery/pages/" + p.file)).mode, "full");
  const selected = pages([
    "gallery/src/components/shopify-cart.tsx",
    "gallery/src/components/checkpoint-rewind.tsx",
    "gallery/src/gallery/pages/20-worktree-merge.tsx",
    "gallery/src/worlds/flat/checkbox.tsx",
    "gallery/src/gallery/pages/00-flat.tsx",
  ]);
  const expected = [...WORLD_IDS.map((id) => id + "/button"), "flat/checkpoint-rewind", "flat/worktree-merge",
    "flat/checkbox", "flat/components", "press/shopify"];
  for (const page of expected) assert.ok(selected.includes(page), page);
  assert.ok(selected.length < 25);
  const { scripts } = JSON.parse(fs.readFileSync("gallery/package.json", "utf8"));
  assert.ok(scripts.verify.startsWith(scripts.prebuild + " && ") && !scripts.postbuild, "CI relies on verify running all build hooks");
} else {
  const event = process.env.GITHUB_EVENT_NAME;
  const files = event === "pull_request" ? changedFiles(process.env.BASE_SHA) : [];
  for (const [key, value] of Object.entries(plan(event, files))) console.log(key + "=" + value);
}
