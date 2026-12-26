/**
 * Combobox, Heat's dress (taste/matter-principles.md, Heat): the list you search matches the list you pick from. The
 * shared frame (worlds/heat/dialog.tsx) and brackets on the row in hand. The field and the keys stay combobox.tsx's.
 */
import { HEAT_FRAME, HEAT_LIT, HeatEdge } from "@/worlds/heat/dialog";

/** The panel's classes, the list's and the stripe. */
export const COMBOBOX_HEAT = { body: "heat", panel: "matter-glass rounded-none pt-2 " + HEAT_FRAME, list: HEAT_LIT, edge: <HeatEdge /> };
