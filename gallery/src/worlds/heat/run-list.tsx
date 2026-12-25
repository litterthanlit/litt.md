/**
 * Run list, Heat's dress (taste/matter-principles.md, Heat): one row is loud, the run that needs you, filled with the
 * warning's yellow and answered where it stands. The open run is a lit cell in brackets. Status marks take their blue,
 * green and red from the tokens. The rows, the keys and the words stay run-list.tsx's.
 */
import { HEAT_BRACKETS } from "@/worlds/heat/dialog";

export const RUN_LIST_HEAT = {
  body: "heat",
  /** Behind the open run. The brackets sit on top of it. */
  selected: "bg-block text-accent-text forced-colors:border forced-colors:bg-[Highlight] " + HEAT_BRACKETS,
  /** The open run when it also needs you: brackets alone, so the fill stays. */
  selectedNeeds: "text-(--needs-ink) forced-colors:border forced-colors:bg-[Highlight] " + HEAT_BRACKETS,
  needsItem: "mb-1.5 bg-(--needs-fill)",
  /** On the row itself and not the item, so the button beside it keeps the page's inks. It reaches over the space under the fill, so a pointer going down is always on a row. */
  needsRow: "[--fg:var(--needs-ink)] [--fg-subtle:var(--needs-ink)] hover:bg-transparent! after:absolute after:inset-x-0 after:top-full after:h-1.5",
  needsMark: "[--status-warning-mark:var(--needs-mark)] [--status-warning-edge:var(--needs-ink)]",
};
