/**
 * Cohort grid, the Rack body: every cell is a tile that has drained to its share, so the fall week by week is seen before
 * a number is read. A full cell is the group on the day it joined, and it is the text colour. The number stands in its
 * tile, or on top of it once the tile is too low to hold it.
 *
 * The table, its scroll box and its sticky cohort column work as in every world (components/cohort-grid.tsx).
 */
import type { CohortGridBodyProps } from "@/components/cohort-grid";

const HIGH = 50; // a cell
const ROOM = 26; // the least a tile can be and hold its number

const head = "px-3 py-3 text-small font-normal whitespace-nowrap text-fg-subtle";
const sticky = "sticky left-0 z-10 bg-surface-1 pr-3 pl-4 text-left";

export function CohortGridRackBody({ captionId, label, rows, summary, headers, cohortLabel, sizeLabel, format, formatSize, box, className }: CohortGridBodyProps) {
  const all = [...rows, ...(summary ? [summary] : [])].flatMap((c) => c.values).filter((v): v is number => typeof v === "number" && v > 0);
  const high = Math.max(...all);
  const share = (v: number) => Math.max(0, Math.min(1, v / high));
  const tall = (v: number) => Math.round(share(v) * HIGH);
  const holds = (v: number) => tall(v) >= ROOM;
  const row = (cohort: (typeof rows)[number], key: string, top = "") => (
    <tr key={key}>
      <th scope="row" className={"h-10 text-small font-normal whitespace-nowrap text-fg " + sticky + top}>
        {cohort.label}
      </th>
      <td className={"px-3 text-right text-small text-fg-subtle tabular-nums" + top}>{formatSize(cohort.size)}</td>
      {headers.map((_, p) => {
        const v = cohort.values[p];
        const known = typeof v === "number" && Number.isFinite(v);
        return (
          <td key={p} className={"p-0 pr-0.5 pb-0.5" + top}>
            {known ? (
              <span className="relative block min-w-14 bg-slot text-center text-small leading-none tabular-nums forced-colors:border" style={{ height: HIGH }}>
                {/* Where the tile is too low to hold its number, the number stands on it. */}
                <span aria-hidden="true" className={"absolute inset-x-0 bottom-0 forced-color-adjust-none forced-colors:hidden " + (share(v) === 1 ? "bg-fg" : "bg-[var(--tile-blue-1)]")} style={{ height: tall(v) }} />
                <span className={"absolute inset-x-0 forced-colors:text-[CanvasText] " + (!holds(v) ? "text-fg" : share(v) === 1 ? "text-canvas" : "text-[var(--tile-ink)]")} style={{ bottom: holds(v) ? 7 : tall(v) + 5 }}>
                  {format(v)}
                </span>
              </span>
            ) : (
              <span className="sr-only">no data</span>
            )}
          </td>
        );
      })}
    </tr>
  );

  return (
    <div data-body="rack" className={"grid min-w-0 grid-cols-1 gap-3 " + className}>
      <div
        {...box}
        className="group relative w-full overflow-x-auto rounded-surface bg-surface-1 forced-colors:border [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      >
        {/* The air after the last column and under the last row is the table's margin, so it scrolls with it. */}
        <div className="w-max min-w-full pr-4 pb-4">
          <table className="w-full border-separate border-spacing-0 text-left">
            <caption id={captionId} className="sr-only">
              {label}
            </caption>
            <thead>
              <tr>
                <th scope="col" className={head + " " + sticky}>
                  {cohortLabel}
                </th>
                <th scope="col" className={head + " text-right"}>
                  {sizeLabel}
                </th>
                {headers.map((h, p) => (
                  <th key={p} scope="col" className={head + " text-center"}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{rows.map((c, i) => row(c, `${i}-${c.label}`))}</tbody>
            {summary && <tfoot>{row(summary, "summary", " border-t border-line-strong")}</tfoot>}
          </table>
        </div>
      </div>
    </div>
  );
}
