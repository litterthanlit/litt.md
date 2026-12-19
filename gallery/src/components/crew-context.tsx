/**
 * CrewContext, a Depth part (skills/matter-ui/taste/anatomies.md, Context meter): how much of a crew's context window is
 * used. The loud thing is the percent.
 *
 * - Paper on the grey ground. The percent is the one figure (CrewFigure, "62%" "of context"), rolling on the expressive
 *   spring. Past 90% its words become an amber triangle and "Nearly full", in ink.
 * - One bar: a recessed track holding the sources as segments of one hue, each a lighter step than the one before, sized
 *   by tokens on the responsive spring. The free space is the track.
 * - The parts are listed in grey under the bar, in the bar's order, each with its share of the window. Colour never says
 *   which is which; the names do.
 * - Compact appears on demand: a ghost button that shows on hover or focus (always on touch) when `onCompact` is passed.
 * - Semantics: a group named "Context"; the bar is a meter with the share used and the full sentence as its value text and
 *   its segments aria-hidden; the parts are a list.
 */
import { motion } from "motion/react";
import { useTransition } from "@/motion";
import { WarningIcon } from "@/components/icons";
import { Button } from "@/components/button";
import { CrewFigure } from "@/components/crew-status";

export type CrewSource = {
  /** What it is: "Files", "Conversation", "Tools". */
  name: string;
  /** Tokens it takes. */
  tokens: number;
};

export type CrewContextProps = {
  /** The sources in the window, largest first reads best. */
  sources: CrewSource[];
  /** The window's size in tokens: 128000. */
  limit: number;
  /** Called by Compact. Leave it out and there is no Compact. */
  onCompact?: () => void;
  className?: string;
};

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** Each source a step lighter than the last, all one hue. */
const STEP = ["bg-data-blue", "bg-[color-mix(in_oklab,var(--data-blue)_60%,var(--surface-1))]", "bg-[color-mix(in_oklab,var(--data-blue)_35%,var(--surface-1))]", "bg-[color-mix(in_oklab,var(--data-blue)_18%,var(--surface-1))]"];

/** A crew's context window: the share used as the one figure, one bar, its parts in grey beneath. A Depth part. */
export function CrewContext({ sources, limit, onCompact, className = "" }: CrewContextProps) {
  const grow = useTransition("responsive");
  const used = sources.reduce((a, s) => a + s.tokens, 0);
  const share = Math.min(100, Math.round((used / limit) * 100));
  const nearly = share >= 90;
  const free = Math.max(0, limit - used);

  return (
    <div role="group" aria-label="Context" data-body="flat" data-depth-part="crew-context" data-part="paper" className={"group matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span aria-hidden="true" className="min-w-0">
          <CrewFigure
            value={`${share}%`}
            unit={
              nearly ? (
                <span className="inline-flex items-center gap-1.5 text-fg">
                  <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
                  Nearly full
                </span>
              ) : (
                <span className="whitespace-nowrap">of context</span>
              )
            }
          />
        </span>
        {onCompact && (
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={onCompact}
            className="[@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0"
          >
            Compact
          </Button>
        )}
      </div>

      <div
        role="meter"
        aria-label="Context used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={`${share}% used, ${k(used)} of ${k(limit)} tokens`}
        className="flex h-1.5 gap-px overflow-hidden rounded-pill bg-block forced-colors:border"
      >
        {sources.map((s, i) => (
          <motion.span key={s.name} aria-hidden="true" className={"min-w-px forced-colors:bg-[CanvasText] " + STEP[Math.min(i, STEP.length - 1)]} initial={false} animate={{ flexGrow: s.tokens }} transition={grow} />
        ))}
        <motion.span aria-hidden="true" initial={false} animate={{ flexGrow: free }} transition={grow} />
      </div>

      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-small text-fg-muted">
        {sources.map((s) => (
          <li key={s.name} className="tabular-nums whitespace-nowrap">
            {s.name} {Math.round((s.tokens / limit) * 100)}%
          </li>
        ))}
      </ul>
    </div>
  );
}
