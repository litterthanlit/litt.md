/**
 * Table, the Plain dress (proposals/plain.md): a table as a page sets one. Grey column names over one ink line, a
 * hairline between rows, no fill and no frame. Each row's name is at the title weight, and the column the rows are sorted by
 * is in the ink. The first and last cells stand flush with the page's edges.
 */
import type { TableDress } from "@/components/table";

export const tablePlainDress: TableDress = {
  region: "border-0",
  head: "border-b border-fg bg-canvas font-normal first:*:ps-0 last:*:pe-0 first:ps-0 last:pe-0",
  row: "group/row [-webkit-tap-highlight-color:transparent]",
  cell: "border-b border-line data-sorted:text-fg first:ps-0 last:pe-0 first:*:ps-0",
  pinned: "bg-canvas in-data-aside:bg-canvas",
  primary: "text-fg font-title",
  secondary: "text-fg-muted",
};
