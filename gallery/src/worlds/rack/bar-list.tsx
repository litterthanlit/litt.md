/**
 * Bar list, the Rack rail: the square bar the slider has in each row. One series is grey with an ink end; a row that
 * names its own kind of thing keeps that kind's colour.
 */

/** Slider's square bar, with an ink line where the value ends, so a small drop still shows. */
export const barListRackRail = {
  track: "h-2 overflow-hidden bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)] forced-colors:border",
  fill: "block h-full bg-slot-fill forced-colors:bg-[CanvasText]",
  end: " bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)]",
};
