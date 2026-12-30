/**
 * Bar list, the Rack rail: each row is a run of square tiles, as long as its share. One series is blue; a row that names
 * its own kind of thing takes that kind's hue.
 */
import { DATA_TILE, TILE_RUN, type TileHue } from "@/motion/tiles";

export const barListRackRail = {
  track: TILE_RUN.track,
  fill: (hue?: keyof typeof DATA_TILE) => TILE_RUN[(hue ? DATA_TILE[hue][0] : "blue") as Exclude<TileHue, "yellow" | "ink" | "off">],
};
