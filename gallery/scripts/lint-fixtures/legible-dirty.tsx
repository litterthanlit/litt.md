/**
 * Lint fixture (not compiled, not shipped): R12 and R13. Text at rest is dimmed with text-fg-muted, never faded
 * below 70% opacity, and one row per part carries data-answer. Every line that ends in `// expect: <rule>` must fail
 * exactly that rule, and no other line may fail. A comment saying opacity-40 or data-answer is prose.
 */
export function Rows({ dim, picked }: { dim: boolean; picked: boolean }) {
  return (
    <ol>
      <li className="text-caption opacity-40">Edited lib/db.ts</li> {/* expect: type */}
      <li
        className={
          "flex h-9 items-center " +
          (dim ? "opacity-40" : "") // expect: type
        }
      >
        Ran pnpm test
      </li>
      <p className="text-body opacity-60">Updated 4s ago</p> {/* expect: type */}
      <li className="text-caption text-fg-muted line-through">Deleted lib/cache.ts</li>
      <li className="text-caption transition-opacity disabled:opacity-40 aria-disabled:opacity-40">Rewind</li>
      <li className="text-caption opacity-0">Entering</li>
      <span aria-hidden="true" className="opacity-40">·</span>
      <span className="absolute inset-0 bg-canvas opacity-60" />
      <span className={"font-normal tabular-nums " + (picked ? "text-select-ink" : "opacity-80")}>3/5</span>
      <li data-answer className="bg-surface-3">Ran pnpm test · Passed</li>
      <li data-answer className="bg-surface-3">Also the answer</li> {/* expect: other */}
    </ol>
  );
}
