/**
 * Stat, the Matte body: white paper holding one figure, as the Matte dashboard's week.
 *
 * - The card is paper (.matter-paper) with no edge. The label is small and grey.
 * - One big figure: a Stat on its own, or the first of a group, stands at the large figure size in the figure weight
 *   (380) and takes a row of the group. The others are row-sized (h2) in ink.
 * - The change is grey words after the arrow mark drawn from them. A number rolls to a new value (RollingNumber).
 */
import { RollingNumber, type StatBodyProps } from "@/components/stat";

/** Matte: one figure on paper. */
export function StatMatteBody({ label, value, figure, text, format, change, mark, trend, className }: StatBodyProps) {
  return (
    <div
      data-body="matte"
      data-part="paper"
      className={"group/stat matter-paper flex min-w-0 flex-col gap-2 rounded-surface bg-surface-1 p-6 first:not-only:basis-full forced-colors:border " + className}
    >
      <dt className="text-small text-fg-muted">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-1">
        <span className="text-h2 font-normal tabular-nums text-fg [overflow-wrap:anywhere] group-first/stat:text-figure-lg">
          {typeof value === "number" && figure === text ? <RollingNumber value={value} format={format} /> : figure}
        </span>
        {change && (
          <span className="inline-flex items-center gap-1.5 text-small text-fg-muted">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-4">{trend}</div> : null}
      </dd>
    </div>
  );
}
