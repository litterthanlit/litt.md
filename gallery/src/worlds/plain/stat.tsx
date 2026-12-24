/**
 * Stat, the Plain body: a hairline across the top, then the label, the figure and the change in ink and grey on the page.
 * No box, no corner, no motion. A Stat on its own, or the first of a group, is the large figure and takes a row of the
 * group; the others are row-sized.
 */
import type { StatBodyProps } from "@/components/stat";

/** Plain: one figure under a hairline. */
export function StatPlainBody({ label, figure, change, mark, trend, className }: StatBodyProps) {
  return (
    <div data-body="plain" className={"group/stat flex min-w-0 flex-col gap-1 border-t border-line pt-3 first:not-only:basis-full " + className}>
      <dt className="text-small text-fg-muted">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-1">
        <span className="text-h3 tabular-nums text-fg [overflow-wrap:anywhere] group-first/stat:text-figure-lg">{figure}</span>
        {change && (
          <span className="inline-flex items-center gap-1.5 text-small text-fg-muted">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}
