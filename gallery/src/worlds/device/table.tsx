/**
 * Table, the Device dress (proposals/worlds.md, Bodies): a screen of mono columns.
 *
 * - The region is LCD glass (--field, its line and shade) at the surface radius. The cells are the mono (font-field) in
 *   the glass's ink, the row's name full and the rest in --field-ink-subtle; numbers stay tabular and right-aligned.
 *   A faint hairline of the ink (12%) parts the rows, where the other worlds keep their 1px rule, so every row keeps its
 *   height; --field-line was too loud between rows on the dark glass.
 * - The header is engraved on the bezel: matter-legend capitals in grey on a plate strip (--block) across the top of the
 *   glass, sticky and opaque, so the rows pass under it.
 * - Each row starts with a lamp, a ::before in the first cell's padding (never a column): a dim dot at rest, lit in the
 *   glass's ink for the row under the pointer, the row the keyboard is in and a selected row. The row's highlight is a
 *   tint of the ink behind it that switches in place on the instant tier.
 * - Sticky columns are the glass, opaque, tinted with the row; their edge is a --field-line hairline.
 * - A skeleton is a dim bar of the ink on the glass; the failed page's Retry is a key, since a ghost's grey words would
 *   sink into the glass.
 * - Rows never travel or fade (R4: Device switches where it stands). With `entrance` or `animateChanges` they appear.
 * - Forced colors drops fills and shadows: the glass keeps a real border, a lit lamp is Highlight and an unlit one an
 *   outline.
 */
import type { TableDress } from "@/components/table";

export const tableDeviceDress: TableDress = {
  region:
    "rounded-surface border border-line bg-cut bg-clip-padding forced-colors:border-[CanvasText]",
  head: "border-b border-line bg-surface-1 text-caption font-title text-fg-subtle",
  selectHead: "",
  row:
    "group/row transition-[background-color] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] " +
    "hover:bg-surface-1 has-[:focus-visible]:bg-surface-1 " +
    "pointer-coarse:active:bg-surface-2 " +
    "data-selected:bg-surface-2",
  cell: "border-b border-line",
  primary: "text-fg font-title",
  secondary: "text-fg-muted group-data-selected/row:text-fg pointer-coarse:group-active/row:text-fg",
  skeleton: "border-b border-line",
  bar: "rounded-well bg-surface-2",
  error: "border-b border-line",
  alert: "text-fg-muted",
  retry: "secondary",
  empty: "text-fg-subtle",
  sticky1: [
    "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:start-0",
    "[&_thead_tr>*:first-child]:z-20 [&_tbody_tr>*:first-child]:z-1 [&_tbody_tr>*:first-child]:bg-cut",
    "[&_tbody_tr>*:first-child]:transition-[background-color] [&_tbody_tr>*:first-child]:duration-(--dur-instant) [&_tbody_tr>*:first-child]:ease-matter",
    "[@media(hover:hover)_and_(pointer:fine)]:[&_tbody_tr:hover>*:first-child]:bg-surface-1",
    "[&_tbody_tr[data-selected]>*:first-child]:bg-surface-2",
    "[&_tr>*:first-child]:after:pointer-events-none [&_tr>*:first-child]:after:absolute [&_tr>*:first-child]:after:inset-y-0 [&_tr>*:first-child]:after:end-0",
    "[&_tr>*:first-child]:after:w-px [&_tr>*:first-child]:after:bg-line [&_tr>*:first-child]:after:opacity-0 data-scrolled:[&_tr>*:first-child]:after:opacity-100",
  ].join(" "),
  sticky2: [
    "[&_tr>*:nth-child(-n+2)]:sticky [&_tr>*:first-child]:start-0 [&_tr>*:nth-child(2)]:start-(--sticky-2)",
    "[&_thead_tr>*:nth-child(-n+2)]:z-20 [&_tbody_tr>*:nth-child(-n+2)]:z-1 [&_tbody_tr>*:nth-child(-n+2)]:bg-cut",
    "[&_tbody_tr>*:nth-child(-n+2)]:transition-[background-color] [&_tbody_tr>*:nth-child(-n+2)]:duration-(--dur-instant) [&_tbody_tr>*:nth-child(-n+2)]:ease-matter",
    "[@media(hover:hover)_and_(pointer:fine)]:[&_tbody_tr:hover>*:nth-child(-n+2)]:bg-surface-1",
    "[&_tbody_tr[data-selected]>*:nth-child(-n+2)]:bg-surface-2",
    "[&_tr>*:nth-child(2)]:after:pointer-events-none [&_tr>*:nth-child(2)]:after:absolute [&_tr>*:nth-child(2)]:after:inset-y-0 [&_tr>*:nth-child(2)]:after:end-0",
    "[&_tr>*:nth-child(2)]:after:w-px [&_tr>*:nth-child(2)]:after:bg-line [&_tr>*:nth-child(2)]:after:opacity-0 data-scrolled:[&_tr>*:nth-child(2)]:after:opacity-100",
  ].join(" "),
  travels: false,
};
