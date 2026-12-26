/**
 * Heatmap, Heat's cells (taste/matter-principles.md, Heat): square cells in ink, five steps with the empty one. The
 * same ink at night, as cream: a faint amber on black reads brown. The grid, its keys and its tooltip stay
 * heatmap.tsx's.
 */
export const HEATMAP_HEAT = {
  empty: "bg-[color-mix(in_oklab,var(--fg)_8%,var(--canvas))]",
  fills: [
    "bg-[color-mix(in_oklab,var(--fg)_18%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_32%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_52%,var(--canvas))]",
    "bg-[color-mix(in_oklab,var(--fg)_80%,var(--canvas))]",
  ],
} as const;
