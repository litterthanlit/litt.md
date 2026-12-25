/**
 * Time scrubber, Matte's room for its ruler. The track is 8px taller than the control so a failure can stand as a flag:
 * its round head is at the top of the track, wholly above the needle, so the needle never hides it (the needle starts
 * where the head ends). The hand, the keys and the drawing are time-scrubber.tsx's.
 */
import type { RulerLook } from "@/components/time-scrubber";

export const MATTE_RULER: RulerLook = {
  track: "h-16",
  ruler: "top-2 bottom-0",
  cap: "top-3",
  /* From the ruler's top, 8px down the track: the head sits 4px under the wall, 8px wide, and the pole runs down to the ticks' foot. */
  flag: { mark: "-top-1 h-8", head: "top-0 size-2" },
};
