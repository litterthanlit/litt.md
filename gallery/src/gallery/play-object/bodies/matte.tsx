/**
 * Matte's player body: Flat's (bodies/flat.tsx), unchanged. Matte shares Flat's layout and motion, so the
 * player's screen is the same sheet and the same table; the tokens under data-material="matte" make the paper and the ring.
 */
import type { PlayObjectBody } from "../body";
import { flat } from "./flat";

export const matte: PlayObjectBody = { ...flat, name: "matte" };
