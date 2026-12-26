/**
 * List, Heat's chosen filter (taste/matter-principles.md, Heat): the lit cell in brackets every other choice wears. The
 * list and its filters stay list.tsx's.
 */
import { HEAT_BRACKETS } from "@/worlds/heat/dialog";

/** The chosen filter's classes, and its brackets. */
export const LIST_HEAT = {
  body: "heat",
  chosen: "bg-block text-fg forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]",
  marks: <span aria-hidden="true" className={"pointer-events-none absolute inset-0 text-accent-text " + HEAT_BRACKETS} />,
};
