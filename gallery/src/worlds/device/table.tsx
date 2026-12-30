/**
 * Table, the Device dress (proposals/worlds.md, Bodies): columns straight on the body.
 *
 * - No screen and no frame: the header row is engraved grey words over a hairline and a hairline parts the rows, so every
 *   row keeps its height. The header is sticky; it is
 *   see-through on the body and turns opaque only while rows are under it.
 * - The sorted column reads in ink, under its word's short ink bar.
 * - The row under the pointer or the keyboard takes a tint that switches in place on the instant tier. Rows never travel
 *   or fade (R4: Device switches where it stands).
 */
import type { TableDress } from "@/components/table";

export const tableDeviceDress: TableDress = {
  region: "",
  head: "border-b border-line-strong in-data-scrolled:bg-canvas text-caption font-title text-fg-subtle",
  row:
    "group/row transition-[background-color] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] " +
    "hover:bg-surface-2 has-[:focus-visible]:bg-surface-2 " +
    "pointer-coarse:active:bg-surface-3",
  cell: "border-b border-line data-sorted:text-fg",
  pinned: "in-data-aside:bg-canvas in-data-aside:group-hover/row:bg-surface-2",
  primary: "text-fg font-title",
  secondary: "text-fg-muted pointer-coarse:group-active/row:text-fg",
};

