/**
 * App shell, Heat's current page (taste/matter-principles.md, Heat): the lit cell in brackets every other choice wears,
 * not a boxed row, which reads as a field. The rows, the sheet and the keys stay app-shell.tsx's.
 */
import { HEAT_BRACKETS } from "@/worlds/heat/dialog";

/** The current row's classes, and its brackets. */
export const SIDEBAR_HEAT = {
  body: "heat",
  current: "relative bg-block font-title text-fg",
  marks: <span aria-hidden="true" className={"pointer-events-none absolute inset-0 text-accent-text " + HEAT_BRACKETS} />,
};
