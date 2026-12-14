/**
 * Quiet's player body: Flat's (bodies/flat.tsx), unchanged. Quiet is Flat's calm with the colour moved into the ground,
 * so the player's screen is the same sheet and the same table; the tokens under data-material="quiet" make the glass.
 */
import type { PlayObjectBody } from "../body";
import { flat } from "./flat";

export const quiet: PlayObjectBody = { ...flat, name: "quiet" };
