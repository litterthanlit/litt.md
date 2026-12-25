/**
 * Stat, the Device body: a large plain figure straight on the body, its label over it and its change under it.
 *
 * - No card and no engraving. The label is grey in sentence case, the figure large in the sans with tabular numbers, its
 *   unit small and grey beside it. Grouped thousands, a sign and words all set the same way, so no value is cut in two.
 *   Seven-segment digits are their own part, not a Stat.
 * - A tile takes two rows of the group's grid (label, then the rest), so figures line up when one label runs to two
 *   lines. A hairline parts a row of tiles from the one above (StatGroup's Device grid).
 * - A changed figure is set at once; nothing moves on its own (R4).
 */
import type { StatBodyProps } from "@/components/stat";

/** A written value's number, and whatever unit follows it: "1,204", "−7" and "dBFS", "41" and "s". */
const PARTS = /^([+−-]?\d(?:[\d.,]*\d)?)\s*(\D*)$/;

/** Device: the figure on the body. */
export function StatDeviceBody({ label, text, figure, change, mark, trend, className }: StatBodyProps) {
  /* While fun mode counts, the figure is not yet the text: it is set as it comes. */
  const [, number, unit] = (figure === text && PARTS.exec(text)) || [];
  return (
    <div data-body="device" className={"row-span-2 grid h-full min-w-0 grid-rows-subgrid gap-y-2 " + className}>
      <dt className="text-body text-fg-muted">{label}</dt>
      <dd className="m-0 flex min-w-0 flex-col gap-2">
        <span className="min-w-0 text-[2.25rem] leading-10 font-title tracking-[-0.03em] tabular-nums wrap-anywhere text-fg">
          {number ?? figure}
          {unit && <span className={"text-[1.125rem] font-normal tracking-normal text-fg-muted " + (unit === "%" ? "ms-0.5" : "ms-1")}>{unit}</span>}
        </span>
        {change && (
          <span className="inline-flex items-center gap-2 text-small font-normal text-fg-muted">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}
