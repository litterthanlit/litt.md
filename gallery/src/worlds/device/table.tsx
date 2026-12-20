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
 *   glass's ink for the row under the pointer, or the row the keyboard is in. The row's highlight is a
 *   tint of the ink behind it that switches in place on the instant tier.
 * - Rows never travel or fade (R4: Device switches where it stands).
 * - Forced colors drops fills and shadows: the glass keeps a real border, a lit lamp is Highlight and an unlit one an
 *   outline.
 */
import type { TableDress } from "@/components/table";

export const tableDeviceDress: TableDress = {
  region:
    "rounded-surface border border-line bg-cut bg-clip-padding forced-colors:border-[CanvasText]",
  head: "border-b border-line bg-surface-1 text-caption font-title text-fg-subtle",
  row:
    "group/row transition-[background-color] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] " +
    "hover:bg-surface-1 has-[:focus-visible]:bg-surface-1 " +
    "pointer-coarse:active:bg-surface-2",
  cell: "border-b border-line",
  primary: "text-fg font-title",
  secondary: "text-fg-muted pointer-coarse:group-active/row:text-fg",
};

