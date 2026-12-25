/**
 * Stat, Heat's body (taste/matter-principles.md, Heat): the figure first, large in Saira, straight on the slab with its
 * unit small and grey. A group is one card: Heat's stripe along the top, the instruments' corners, and a hairline between
 * figures. A tile on its own is the same card with one figure. No chips and nothing boxed inside.
 */
import type { ReactNode } from "react";
import type { StatBodyProps } from "@/components/stat";
import { HeatCorners, HeatEdge } from "@/worlds/heat/dialog";

/* A unit written after the number ("318 km/h") is set small beside it. */
const UNIT = /^([^A-Za-z]*\d)\s+([A-Za-z°%µ].*)$/;

/** One figure. Inside a group it gives up its own frame to the group's. */
export function StatHeatBody({ label, figure, text, change, mark, trend, className }: StatBodyProps) {
  const split = figure === text ? UNIT.exec(text) : null;
  return (
    <div
      data-body="heat"
      data-stat=""
      className={"relative flex h-full min-w-0 flex-col rounded-none border border-line-strong bg-canvas pt-2 forced-colors:border " + className}
    >
      <span data-stat-own="" aria-hidden="true">
        <HeatEdge bordered />
        <HeatCorners />
      </span>
      <dt className="px-5 pt-4 text-small text-fg-muted">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col px-5 pt-1.5 pb-4.5">
        <span className="text-figure font-title tabular-nums [font-stretch:112%] text-fg">
          {split ? (
            <>
              {split[1]} <span className="text-h3 font-normal [font-stretch:100%] text-fg-muted">{split[2]}</span>
            </>
          ) : (
            figure
          )}
        </span>
        {change && (
          <span className="mt-2 inline-flex items-center gap-1.5 text-caption text-fg-muted">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}

/* Each tile draws its top and left rule; the grid is pulled out by that pixel so the outer ones hide under the frame. */
const JOINED =
  "[&>[data-stat]]:border-0 [&>[data-stat]]:border-t [&>[data-stat]]:border-l [&>[data-stat]]:border-line [&>[data-stat]]:pt-0 [&>[data-stat]>[data-stat-own]]:hidden";

/** The tiles as one card. */
export function StatGroupHeat({ className, children }: { className: string; children: ReactNode }) {
  const columns = className.includes("grid-cols-");
  return (
    <div data-body="heat" className="@container p-2">
      <div className="relative border border-line-strong bg-canvas pt-2 forced-colors:border">
        <HeatEdge bordered />
        <HeatCorners />
        <div className="overflow-hidden">
          <dl
            className={
              "-mt-px -ml-px grid *:min-w-0 " +
              (columns ? "[:where(&)]:grid-cols-2 " : "grid-cols-2 @max-[20rem]:grid-cols-1 @min-[40rem]:grid-cols-4 ") +
              JOINED +
              " " +
              className
            }
          >
            {children}
          </dl>
        </div>
      </div>
    </div>
  );
}
