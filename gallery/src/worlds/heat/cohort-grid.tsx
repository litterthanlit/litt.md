/**
 * Cohort grid, Heat's dress (taste/matter-principles.md, Heat): no box and no rules. Each figure sits in a square cell
 * filled with its own shade of ink, so where people stay shows at a glance. The number is still there to read, and the
 * shades stop well short of it. The table stays cohort-grid.tsx's.
 */
export const COHORT_HEAT = {
  body: "heat",
  box: "border-transparent! bg-transparent!",
  table: "border-spacing-[3px]! [&_:is(th,td)]:h-9 [&_:is(th,td)]:border-transparent!",
  /* The pinned column needs a ground under it only while there is something to scroll behind it. */
  sticky: (scrolls: boolean) => (scrolls ? "bg-canvas!" : "bg-transparent!"),
  cell: "forced-colors:border",
  /** The share of ink in a cell, from the grid's smallest value (0) to its largest (1). */
  mix: (t: number) => Math.round(7 + t * 31),
  legend: [
    "bg-[color-mix(in_oklab,var(--fg)_7%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_15%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_23%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_30%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_38%,var(--canvas))]",
  ],
};
