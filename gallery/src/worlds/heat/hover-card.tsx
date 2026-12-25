/**
 * Hover card, Heat's dress (taste/matter-principles.md, Heat): the shared frame (worlds/heat/dialog.tsx), so the preview
 * is the same crisp panel a popover is. The contract stays hover-card.tsx's.
 */
import { HEAT_FRAME, HeatEdge } from "@/worlds/heat/dialog";

/** The classes and the stripe for the card. */
export const HOVER_CARD_HEAT = { body: "heat", surface: HEAT_FRAME + " pt-2", edge: <HeatEdge /> };
