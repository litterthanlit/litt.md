/**
 * Funnel, the Rack rail: each step is a run of square tiles in its own hue, as long as its share of the first step, so
 * what is lost from one step to the next is the ground that shows.
 */
import { TILE_RUN } from "@/motion/tiles";

const HUES = [TILE_RUN.blue, TILE_RUN.pink, TILE_RUN.orange, TILE_RUN.lilac, TILE_RUN.mint];

export const funnelRackRail = {
  track: TILE_RUN.track,
  /** The last step is what the funnel is for, so it is green. */
  fill: (step: number, steps: number) => (step === steps - 1 ? TILE_RUN.green : HUES[step % HUES.length]!),
};
