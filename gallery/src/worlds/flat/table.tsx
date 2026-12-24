/**
 * Table, the Flat dress (proposals/worlds.md, Bodies): a paper sheet with hairline rows.
 *
 * - The region is a paper sheet (surface-1) with full-bleed rectangular rows separated by 1px hairlines.
 * - Loud: each row's name, the first column, in ink at weight 500; every other cell is regular.
 * - The header is a 12px grey label on opaque surface-1, in regular weight; the sorted column's label is in ink with its
 *   arrow, and an unsorted column's arrow shows only under the hand.
 * - Hover and coarse-pointer press step a row to surface-3. No zebra stripes and no vertical lines.
 */
import type { TableDress } from "@/components/table";

export const tableFlatDress: TableDress = {
  region: "matter-paper rounded-surface bg-surface-1",
  head: "border-b border-line bg-surface-1 text-caption font-normal text-fg-subtle matter-legend",
  row: "group/row transition-[background-color] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent]",
  cell: "border-b border-line transition-[background-color] duration-(--dur-instant) ease-matter group-hover/row:bg-surface-3 pointer-coarse:group-active/row:bg-surface-3",
  pinned: "in-data-aside:bg-surface-1 in-data-aside:group-hover/row:bg-surface-3",
  primary: "text-fg font-title",
  secondary: "text-fg",
};

