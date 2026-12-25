/**
 * Stat, the Rack body: a panel that reads a level as a figure, not a key.
 *
 * - The tile is a panel (--surface-1) inside a 1px edge of --line-strong, at the surface radius, with the label small and
 *   grey along its top. Nothing casts and nothing is raised.
 * - The figure is the one loud thing: the figure step in ink, on the panel itself. No box round it, or it would read as
 *   something to press.
 * - The change is one grey line under it, in words. No box, arrow or dot: the words say which way.
 * - The trend slot is the caller's, at the foot of the tile. A Sparkline there that draws a week in blocks takes the
 *   larger figure, since the tile is then the thing on the screen.
 * - Nothing counts up or grows in (Rack's motion: things are there on the frame, R4). Forced colors keeps the borders.
 */
import type { StatBodyProps } from "@/components/stat";

/** Rack: the figure in ink on the panel, the change one grey line. */
export function StatRackBody({ label, figure, change, trend, className }: StatBodyProps) {
  return (
    <div data-body="rack" className={"flex h-full min-w-0 flex-col gap-1 rounded-surface border border-line-strong bg-surface-1 p-3 @min-[48rem]:p-4 " + className}>
      <dt className="text-small text-fg-subtle">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-0.5 [&:has([data-blocks])>[data-figure]]:text-[2rem]">
        <span data-figure="" className="min-w-0 text-figure tabular-nums text-fg [overflow-wrap:anywhere]">
          {figure}
        </span>
        {change && <span className="text-small text-fg-subtle">{change}</span>}
        {trend ? <div className="mt-auto pt-4">{trend}</div> : null}
      </dd>
    </div>
  );
}
