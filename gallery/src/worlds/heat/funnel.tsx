/**
 * Funnel, Heat's body (taste/matter-principles.md, Heat): one row per step. The ink bar is who went on, measured
 * against the first step, and the hatched stretch beside it is who left since the step before. The share that went on
 * stands at the row's end; in a narrow box it moves under the bar. Every step's share of the first is still in its
 * meter's words for a screen reader.
 */
import { useId } from "react";
import type { FunnelBodyProps } from "@/components/funnel";

const width = (share: number) => `${Math.round(Math.max(0, Math.min(1, share)) * 1e5) / 1e3}%`;

/** Rows of ink bars with striped ends. */
export function FunnelHeatBody({ label, reading, spoken, rows, max, className }: FunnelBodyProps) {
  const id = useId();
  return (
    <div data-body="heat" className={"@container grid grid-cols-1 content-start gap-3 " + className}>
      <div aria-hidden="true" className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 truncate text-small font-title text-fg">{label}</span>
        {reading && <span className="shrink-0 whitespace-nowrap text-small tabular-nums text-fg-muted">{reading}</span>}
      </div>
      {spoken && <p className="sr-only">{spoken}</p>}

      <ol role="list" aria-label={label} className="m-0 grid list-none grid-cols-[fit-content(10rem)_minmax(0,1fr)_auto_auto] gap-x-4 p-0 @max-[26rem]:grid-cols-[fit-content(7rem)_minmax(0,1fr)_auto] @max-[26rem]:gap-x-3">
        {rows.map((row, i) => (
          <li key={`${i}-${row.label}`} className="col-span-full grid min-h-10 grid-cols-subgrid content-center items-center py-1">
            <span aria-hidden="true" id={`${id}-${i}`} className="truncate text-small text-fg">
              {row.label}
            </span>
            <div role="meter" aria-labelledby={`${id}-${i}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={row.now} aria-valuetext={row.text} className="flex h-5 min-w-0">
              <span className="h-full bg-accent-text forced-colors:bg-[CanvasText]" style={{ width: width(row.share) }} />
              {row.lost > 0 && (
                <span
                  data-lost=""
                  className="h-full bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--fg)_42%,transparent)_0_2px,transparent_2px_6px)] forced-colors:border"
                  style={{ width: width(row.lost) }}
                />
              )}
            </div>
            <span aria-hidden="true" className="text-right text-small font-title whitespace-nowrap tabular-nums text-fg">
              {row.shown}
            </span>
            <span className="min-w-[8.5ch] text-right text-caption font-normal whitespace-nowrap tabular-nums text-fg-muted @max-[26rem]:col-start-2 @max-[26rem]:col-end-[-1] @max-[26rem]:text-left @max-[12rem]:col-start-1 @max-[12rem]:whitespace-normal">
              {row.between}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
