// Merge the actual per-page measurements, not just the predicted assignments.
// Only a complete, successful main run can publish the next timing snapshot.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { routes } from "./routes.mjs";
import { COSTS_FILE } from "./shard.mjs";

function combine(pages, reports) {
  const snapshot = { a11y: {}, motion: {} };
  const expected = new Set(pages);
  for (const { suite, seconds, previous } of reports) {
    assert.ok(Object.hasOwn(snapshot, suite), "Unknown suite " + suite);
    const result = snapshot[suite];
    for (const [page, value] of Object.entries(seconds)) {
      assert.ok(expected.has(page), "Unexpected page " + page);
      assert.ok(!Object.hasOwn(result, page), suite + " duplicate " + page);
      assert.ok(Number.isFinite(value) && value > 0, "Invalid timing for " + page);
      const old = previous[page] ?? value;
      assert.ok(Number.isFinite(old) && old > 0, "Invalid prior weight for " + page);
      result[page] = Math.max(0.1, Math.round((old + value) * 5) / 10);
    }
  }
  for (const [suite, result] of Object.entries(snapshot)) {
    const missing = pages.filter(page => !Object.hasOwn(result, page));
    assert.equal(missing.length, 0, suite + " missing " + missing.slice(0, 10).join(", "));
  }
  return snapshot;
}

if (process.argv[2] === "--self-test") {
  const pages = ["a", "b"];
  const a = { suite: "a11y", previous: { a: 10 }, seconds: { a: 6 } };
  const b = { suite: "a11y", previous: {}, seconds: { b: 4 } };
  const motion = { suite: "motion", previous: {}, seconds: { a: 1, b: 2 } };
  assert.deepEqual(combine(pages, [a, b, motion]), { a11y: { a: 8, b: 4 }, motion: { a: 1, b: 2 } });
  assert.throws(() => combine(pages, [a, b, a, motion]), /duplicate/);
  assert.throws(() => combine(pages, [a, b]), /motion missing/);
  assert.throws(() => combine(pages, [b, motion]), /a11y missing/);
  assert.throws(() => combine(pages, [{ ...a, seconds: { a: null } }]), /Invalid timing/);
  assert.throws(() => combine(pages, [{ ...a, seconds: { c: 1 } }]), /Unexpected/);
} else {
  const dir = process.argv[2];
  // Keep the per-job folders distinct so duplicate filenames cannot overwrite
  // each other before duplicate coverage has been checked.
  const reports = fs.readdirSync(dir, { recursive: true })
    .filter(name => name.endsWith(".json"))
    .map(name => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")));
  const pages = routes();
  const next = combine(pages, reports);
  console.log("Verified " + pages.length + " routes exactly once for accessibility and reduced motion.");
  fs.writeFileSync(COSTS_FILE, JSON.stringify(next) + "\n");
}
