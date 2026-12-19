/**
 * Table, the Flat dress (proposals/worlds.md, Bodies): a paper sheet with hairline rows.
 *
 * - The region is a paper sheet (surface-1) with full-bleed rectangular rows separated by 1px hairlines.
 * - The header sits on opaque surface-1 at the title weight (500), one step above the 400 body cells.
 * - Hover and coarse-pointer press step a row to surface-3; selection is styled separately in Depth so hover
 *   and selected never collide.
 * - Sticky columns fill surface-1 and follow hover, coarse-pointer press, and selection, with a 1px edge hairline on scroll.
 * - Rows travel with the entrance cascade and change motion.
 */
import type { TableDress } from "@/components/table";

export const tableFlatDress: TableDress = {
  region: "matter-paper rounded-surface bg-surface-1",
  head: "border-b border-line bg-surface-1 text-caption font-title matter-legend",
  selectHead: "",
  row: "group/row transition-[background-color] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent]",
  cell: "border-b border-line transition-[background-color] duration-(--dur-instant) ease-matter group-hover/row:bg-surface-3 pointer-coarse:group-active/row:bg-surface-3",
  primary: "text-fg",
  secondary: "text-fg-subtle",
  skeleton: "border-b border-line",
  bar: "rounded-control bg-surface-3",
  error: "border-b border-line",
  alert: "text-fg-subtle",
  retry: "ghost",
  empty: "text-fg-muted",
  sticky1: [
    "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:start-0",
    "[&_thead_tr>*:first-child]:z-20 [&_tbody_tr>*:first-child]:z-1 [&_tbody_tr>*:first-child]:bg-surface-1",
    "[&_tbody_tr>*:first-child]:transition-[background-color] [&_tbody_tr>*:first-child]:duration-(--dur-instant) [&_tbody_tr>*:first-child]:ease-matter",
    "[@media(hover:hover)_and_(pointer:fine)]:[&_tbody_tr:hover>*:first-child]:bg-surface-3 pointer-coarse:[&_tbody_tr:active>*:first-child]:bg-surface-3",
    "[&_tr>*:first-child]:after:pointer-events-none [&_tr>*:first-child]:after:absolute [&_tr>*:first-child]:after:inset-y-0 [&_tr>*:first-child]:after:end-0",
    "[&_tr>*:first-child]:after:w-px [&_tr>*:first-child]:after:bg-line [&_tr>*:first-child]:after:opacity-0 data-scrolled:[&_tr>*:first-child]:after:opacity-100",
  ].join(" "),
  sticky2: [
    "[&_tr>*:nth-child(-n+2)]:sticky [&_tr>*:first-child]:start-0 [&_tr>*:nth-child(2)]:start-(--sticky-2)",
    "[&_thead_tr>*:nth-child(-n+2)]:z-20 [&_tbody_tr>*:nth-child(-n+2)]:z-1 [&_tbody_tr>*:nth-child(-n+2)]:bg-surface-1",
    "[&_tbody_tr>*:nth-child(-n+2)]:transition-[background-color] [&_tbody_tr>*:nth-child(-n+2)]:duration-(--dur-instant) [&_tbody_tr>*:nth-child(-n+2)]:ease-matter",
    "[@media(hover:hover)_and_(pointer:fine)]:[&_tbody_tr:hover>*:nth-child(-n+2)]:bg-surface-3 pointer-coarse:[&_tbody_tr:active>*:nth-child(-n+2)]:bg-surface-3",
    "[&_tr>*:nth-child(2)]:after:pointer-events-none [&_tr>*:nth-child(2)]:after:absolute [&_tr>*:nth-child(2)]:after:inset-y-0 [&_tr>*:nth-child(2)]:after:end-0",
    "[&_tr>*:nth-child(2)]:after:w-px [&_tr>*:nth-child(2)]:after:bg-line [&_tr>*:nth-child(2)]:after:opacity-0 data-scrolled:[&_tr>*:nth-child(2)]:after:opacity-100",
  ].join(" "),
  travels: true,
};
