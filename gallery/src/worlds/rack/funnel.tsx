/**
 * Funnel, the Rack rail: each step is the square bar the slider has. One quantity, so it is grey with an ink end,
 * whatever hue the caller names.
 */

/** Slider's square bar, with an ink line where the value ends, so a small drop still shows. */
export const funnelRackRail = {
  track: "h-2 overflow-hidden bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)] forced-colors:border",
  fill: "block h-full bg-slot-fill forced-colors:bg-[CanvasText]",
  end: " bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)]",
};
