/**
 * Stat, the Matte body: white paper holding one figure, as the Matte dashboard's week.
 *
 * - The card is paper (.matter-paper) with no edge. The label is small and grey.
 * - Every figure is one size, in the figure weight (380), and grows with its card (--matte-figure-size). The first of a
 *   group still takes a row of its own.
 * - The change is grey words after the arrow mark drawn from them. When the app says which way is good (`good`), the arrow
 *   turns green for good news and red for bad; it still says up or down, and the words stay grey. A number
 *   changes where it stands (RollingNumber, which is quiet in Matte).
 */
import { deltaMark, RollingNumber, type StatBodyProps } from "@/components/stat";

/** Matte: one figure on paper. */
export function StatMatteBody({ label, value, figure, text, format, change, mark, tone, trend, className }: StatBodyProps) {
  return (
    <div
      data-body="matte"
      data-part="paper"
      className={"group/stat matter-paper flex min-w-0 flex-col gap-2 rounded-surface bg-surface-1 p-6 first:not-only:basis-full @container forced-colors:border " + className}
    >
      <dt className="text-small text-fg-muted">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-1">
        <span className="text-figure-lg text-[length:var(--matte-figure-size)]! leading-[1.1]! tabular-nums text-fg [overflow-wrap:anywhere]">
          {typeof value === "number" && figure === text ? <RollingNumber value={value} format={format} /> : figure}
        </span>
        {change && (
          <span className="flex min-w-0 items-start gap-1.5 text-small text-fg-muted">
            <span className="flex h-[1lh] shrink-0 items-center">{tone === "neutral" ? mark : deltaMark(change, tone)}</span>
            <span className="min-w-0">{change}</span>
          </span>
        )}
        {trend ? <div className="mt-auto pt-4">{trend}</div> : null}
      </dd>
    </div>
  );
}
