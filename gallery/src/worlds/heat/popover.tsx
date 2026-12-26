/**
 * Popover, Heat's dress (taste/matter-principles.md, Heat): the shared frame (worlds/heat/dialog.tsx), so a small panel
 * is a crisp edge under Heat's stripe. The phone sheet wears the same. The contract stays popover.tsx's.
 */
import { HEAT_FRAME, HeatEdge } from "@/worlds/heat/dialog";

/** The classes and the stripe for the anchored panel. */
export const POPOVER_HEAT = { body: "heat", surface: HEAT_FRAME + " pt-3", edge: <HeatEdge /> };
