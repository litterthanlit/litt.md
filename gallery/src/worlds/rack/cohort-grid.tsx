/**
 * Cohort grid, the Rack body: the whole cell is coloured, paler as fewer people stay, so the fall week by week is seen
 * before a number is read. The number stays in ink on top. Cells are square and 1px apart, as a sequencer's.
 *
 * The table, its scroll box and its sticky cohort column work as in every world (components/cohort-grid.tsx).
 */
import type { CohortGridBodyProps } from "@/components/cohort-grid";

const paint = (t: number) => `color-mix(in oklab, var(--data-teal-tint) ${Math.round(10 + 90 * t ** 0.8)}%, var(--surface-1))`;

const head = "px-3 py-3 text-small font-normal whitespace-nowrap text-fg-subtle";
const sticky = "sticky left-0 z-10 bg-surface-1 pr-3 pl-4 text-left";

export function CohortGridRackBody({ captionId, label, rows, summary, headers, cohortLabel, sizeLabel, format, formatSize, box, className }: CohortGridBodyProps) {
  const all = [...rows, ...(summary ? [summary] : [])].flatMap((c) => c.values).filter((v): v is number => typeof v === "number" && v > 0);
  const low = Math.min(...all);
  const high = Math.max(...all);
  const share = (v: number) => (high > low ? (v - low) / (high - low) : 1);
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
          <td key={p} className={"h-10 p-0 pr-px pb-px" + top}>
            {known ? (
              <span className="grid h-[39px] min-w-16 place-items-center px-1 text-small tabular-nums text-fg forced-colors:border" style={{ background: v > 0 ? paint(share(v)) : undefined }}>
                {format(v)}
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
        className="group relative w-full overflow-x-auto rounded-surface border border-line bg-surface-1 [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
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
      <div aria-hidden="true" className="flex items-center gap-2 justify-self-end text-small whitespace-nowrap text-fg-subtle">
        <span>Less</span>
        <span className="flex gap-px">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <span key={t} className="size-3.5 forced-colors:border" style={{ background: paint(t) }} />
          ))}
        </span>
        <span>More</span>
      </div>
    </div>
  );
}
