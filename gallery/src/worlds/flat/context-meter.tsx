/**
 * ContextMeter, the Depth body (skills/matter-ui/taste/anatomies.md, Context meter): how much of the context window is
 * used. The loud thing is the percent.
 *
 * - On the page, no paper. The percent is the one figure ("62%" then "of context"). Past 90% its words become an amber
 *   triangle and "Nearly full", in ink. The figure changes in place: nothing animates when the sources change.
 * - No bar and no edge line: either would say the figure a second time. What fills the window is said in grey words under
 *   it, in order ("Files 38% · Conversation 16% · Tools 8%").
 * - Compact appears on demand: a ghost button that shows on hover or focus (always on touch) when `onCompact` is passed.
 * - Semantics: a group named by the title; the figure and its words are text, so a screen reader hears
 *   "62% of context, Files 38%, ...". The parts are a list.
 */
import { WarningIcon } from "@/components/icons";
import { Button } from "@/components/button";
import type { ContextMeterBodyProps } from "@/components/context-meter";

/** Depth: the share used as the one figure, its parts in grey words beneath. */
export function ContextMeterFlatBody({ title, sources, limit, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  return (
    <div role="group" aria-label={title} data-body="flat" data-depth-part="context-meter" className={"group grid w-full max-w-md min-w-0 gap-1.5 text-fg " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="text-figure-lg tabular-nums">{share}%</span>
          {nearly ? (
            <span className="inline-flex items-center gap-1.5 text-small text-fg">
              <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
              Nearly full
            </span>
          ) : (
            <span className="text-small whitespace-nowrap text-fg-muted">of context</span>
          )}
        </span>
        {onCompact && (
          <Button size="sm" variant="ghost" type="button" onClick={onCompact} className="[@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0">
            Compact
          </Button>
        )}
      </div>

      <ul className="m-0 flex list-none flex-wrap gap-x-1.5 p-0 text-small text-fg-muted">
        {sources.map((s, i) => (
          <li key={s.name} className="tabular-nums whitespace-nowrap">
            {s.name} {Math.round((s.tokens / Math.max(1, limit)) * 100)}%
            {/* The dot ends its own part, so a wrapped line never starts with one. */}
            {i < sources.length - 1 && (
              <span aria-hidden="true" className="ms-1.5">
                ·
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
