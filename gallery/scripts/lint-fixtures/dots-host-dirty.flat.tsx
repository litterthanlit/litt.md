/**
 * Lint fixture (not compiled, not shipped): a Flat body as a host has it (components/matter/bodies/<part>.flat.tsx), in
 * the namespaced names. `node scripts/lint-matter.mjs --self-test` lints it in host mode: every line that ends in
 * `// expect: other` must fail, and no other line may.
 */
export function Status({ on }: { on: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-matter-pill bg-matter-fg" /> {/* expect: other */}
      <span className="h-2 w-full rounded-matter-pill bg-matter-fg" />
      <span className="h-matter-control-sm rounded-matter-pill px-3 text-matter-small">{on ? "Live" : "Draft"}</span>
    </div>
  );
}
