/**
 * Context meter, Heat's steps: the sources are mixed from ink toward the ground and not toward the slot, which is as dark
 * as the ground at night and lost the last source. The meter itself stays context-meter.tsx's.
 */
export const CONTEXT_STEP_HEAT = [
  "bg-[color-mix(in_oklab,var(--fg)_84%,var(--canvas))]",
  "bg-[color-mix(in_oklab,var(--fg)_66%,var(--canvas))]",
  "bg-[color-mix(in_oklab,var(--fg)_50%,var(--canvas))]",
  "bg-[color-mix(in_oklab,var(--fg)_36%,var(--canvas))]",
];
