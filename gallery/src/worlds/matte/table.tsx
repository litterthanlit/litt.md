/**
 * Table, the Matte dress: rows on one white sheet with nothing drawn between them, because the room between two rows
 * already parts them. The names over the columns are quiet, and the row under your hand is one soft rounded bar.
 *
 * - The line under the names shows only while rows pass beneath them.
 * - A column that can sort shows its arrow when you reach for it, and keeps it while it is the one sorted.
 * - The one moment: sort, and every row walks to its new place (useWalk in table.tsx).
 */
import type { TableDress } from "@/components/table";

export const tableMatteDress: TableDress = {
  region: "matter-paper rounded-surface bg-surface-1",
  head: "bg-surface-1 text-caption font-normal text-fg-subtle matter-legend border-b border-transparent in-data-scrolled:border-line forced-colors:border-line",
  row: "group/row [-webkit-tap-highlight-color:transparent]",
  cell:
    "border-y-2 border-transparent bg-clip-padding first:rounded-s-control last:rounded-e-control " +
    "group-hover/row:bg-surface-2 pointer-coarse:group-active/row:bg-surface-3",
  pinned: "in-data-aside:bg-surface-1 in-data-aside:group-hover/row:bg-surface-2",
  primary: "text-fg font-title",
  secondary: "text-fg-muted data-sorted:text-fg",
};
