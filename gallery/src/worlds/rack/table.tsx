/**
 * Table, the Rack dress (proposals/rack.md): a list in an instrument's browser. One flat panel, thin rows.
 *
 * - The region is one panel (surface-1) inside a 1px edge of --line-strong, at the surface radius. No tray, no slats.
 * - The header is a darker strip (surface-3) with the label type, its rule --line-strong.
 * - Rows are thin: each cell keeps the table's padding and a 1px --line rule under it, so a row is the same height as
 *   in every world, and nothing stands up. Under the hand a row fills surface-2. Never the accent:
 *   the yellow lights a switch, not a row (R6).
 * - Rows appear where they stand (Rack: things are there on the frame, R4).
 */
import type { TableDress } from "@/components/table";

export const tableRackDress: TableDress = {
  region: "rounded-surface border border-line-strong bg-surface-1",
  head: "border-b border-line-strong bg-surface-3 text-caption matter-legend",
  row: "group/row transition-[background-color] duration-(--dur-instant) ease-matter hover:bg-surface-2 [-webkit-tap-highlight-color:transparent]",
  cell: "border-b border-line",
  /* Body cells only: a header cell keeps the header's own ground. */
  pinned: "in-[tbody]:in-data-aside:bg-surface-1 in-data-aside:group-hover/row:bg-surface-2",
  primary: "text-fg font-title",
  secondary: "text-fg-subtle",
};

