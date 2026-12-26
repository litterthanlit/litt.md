/**
 * Table, Heat's dress (proposals/heat.md; taste/matter-principles.md, Heat): a street-racing standings slab.
 *
 * - Square black slab (`rounded-none border border-line-strong bg-canvas`), topped by a diagonal hazard-stripe header
 *   band (`bg-surface-1` + 135deg stripes).
 * - Crisp 1px `--line` rows; hover fills `--surface-1`.
 * - Rows cut in where they stand.
 */
import type { TableDress } from "@/components/table";

const STRIPES = "[background-image:repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)]";

export const tableHeatDress: TableDress = {
  region: "rounded-none border border-line-strong bg-canvas",
  /* Fixed to the window, so the stripes run on from one header cell to the next. */
  head: "border-b border-line-strong bg-surface-1 bg-fixed text-caption text-fg " + STRIPES,
  row: "group/row transition-[background-color,color] duration-(--dur-instant) ease-matter hover:bg-surface-1 [-webkit-tap-highlight-color:transparent]",
  cell: "border-b border-line",
  /* Body cells only: a header cell keeps the header's own ground. */
  pinned: "in-[tbody]:in-data-aside:bg-canvas in-data-aside:group-hover/row:bg-surface-1",
  primary: "text-fg font-title",
  secondary: "text-fg-subtle",
};

