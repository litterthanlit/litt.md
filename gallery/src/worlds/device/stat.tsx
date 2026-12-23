/**
 * Stat, the Device body (proposals/worlds.md, Bodies): the figure in seven segments on the body, the label engraved
 * above it.
 *
 * - The tile is a panel, which in Device is the body itself. The label is engraved capitals (matter-legend) at the caption
 *   size. The figure is the Seven-segment part at the h1 size, which says its value in words to a screen reader; the unit
 *   is engraved beside it.
 * - Segments show the digits, a minus, a dot and a space. Any other value (a word, an element) is set as plain text, so
 *   the tile never shows a wrong number.
 * - A changed figure lights its new segments at once and the old ones fade like phosphor (Seven-segment's own motion);
 *   nothing moves on its own (R4).
 */
import { SevenSegment } from "@/components/seven-segment";
import type { StatBodyProps } from "@/components/stat";

/** What seven segments can show. */
const SEGMENTS = /^[0-9. -]+$/;

/** Device: the figure on a panel. */
export function StatDeviceBody({ label, text, figure, change, mark, trend, className }: StatBodyProps) {
  /* A formatted unit ("41s") splits into its digits for the segments and its suffix, engraved beside it. */
  const [, digits = "", unit = ""] = /^([0-9. -]*[0-9.])\s*(.*)$/.exec(text) ?? [];
  return (
    <div data-body="device" className={"matter-raised flex h-full min-w-0 flex-col gap-2 rounded-surface p-4 forced-colors:border @min-[48rem]:p-6 " + className}>
      <dt className="matter-legend text-caption text-fg-subtle">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-2">
        <span className="flex items-end gap-2">
          {digits && SEGMENTS.test(digits) ? (
            <SevenSegment value={digits} className="[font-size:var(--type-h1-size)]" />
          ) : (
            <span className="font-mono text-h3 text-fg">{figure}</span>
          )}
          {unit && <span className="matter-legend text-caption text-fg-subtle">{unit}</span>}
        </span>
        {change && (
          <span className="inline-flex items-center gap-1.5 text-caption text-fg-subtle">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}
