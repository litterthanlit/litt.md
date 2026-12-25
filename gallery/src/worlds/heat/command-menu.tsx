/**
 * Command menu, Heat's dress (taste/matter-principles.md, Heat): the shared frame (worlds/heat/dialog.tsx) and, for the
 * row in hand, a lit cell in brackets as in Heat's menus. The search, the rows and the keys stay command-menu.tsx's.
 */
import { HEAT_FRAME, HEAT_LIT, HeatEdge } from "@/worlds/heat/dialog";

/** The panel's classes, the list's and the stripe. */
export const COMMAND_HEAT = {
  body: "heat",
  panel: "rounded-none px-px pt-2 [&_[data-command-search]]:border-line " + HEAT_FRAME,
  list: HEAT_LIT,
  edge: <HeatEdge />,
};
