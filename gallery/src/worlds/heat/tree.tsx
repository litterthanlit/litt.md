/**
 * Tree, Heat's chosen row (taste/matter-principles.md, Heat): the lit cell in brackets every other choice wears. The
 * rows, the keys and the lines stay tree.tsx's.
 */
import { HEAT_BRACKETS } from "@/worlds/heat/dialog";

/** The chosen row's classes, and its brackets. */
export const TREE_HEAT = {
  body: "heat",
  selected:
    "bg-block font-title text-fg forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:**:text-[HighlightText] forced-colors:[forced-color-adjust:none]",
  marks: <span aria-hidden="true" className={"pointer-events-none absolute inset-0 text-accent-text " + HEAT_BRACKETS} />,
};
