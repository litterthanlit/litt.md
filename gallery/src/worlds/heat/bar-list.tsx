/**
 * Bar list, Heat's dress (taste/matter-principles.md, Heat): solid square-ended bars with no track and no rules between
 * rows. The leader is full ink (amber at night) with its words at the title weight, and the rest step back. A row's own
 * hue still names its kind; the list's one hue is not drawn. The contract stays bar-list.tsx's.
 */

export const BAR_LIST_HEAT = {
  body: "heat",
  row: "border-transparent!",
  track: "block h-4",
  lead: "bg-accent-text forced-colors:bg-[CanvasText]",
  rest: "bg-[color-mix(in_oklab,var(--fg)_42%,var(--canvas))] forced-colors:bg-[CanvasText]",
  leadWords: "font-title",
};
