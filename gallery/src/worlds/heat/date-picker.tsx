/**
 * Calendar, Heat's chosen day (taste/matter-principles.md, Heat): a lit cell in the brackets every other choice wears,
 * not a block of ink. The date field's popover takes Heat's frame from worlds/heat/popover.tsx.
 */

/** The chosen day's classes. The brackets are its ::after, in the selection's colour. */
export const CALENDAR_HEAT = {
  chosen:
    "bg-block font-title text-fg after:pointer-events-none after:absolute after:inset-0 after:text-accent-text after:bg-no-repeat " +
    "after:[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
    "after:[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
    "after:[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom] " +
    "forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
};
