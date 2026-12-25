/**
 * ContextMeter, the Rack body: what fills the window is a row of clips in the track colours, the Breakdown's, and the
 * room left is the empty slot. The names stand under it in the clips' order, each with its colour's square and its share,
 * so colour is never the only way to tell them apart.
 *
 * - Past 90% an amber triangle and "Nearly full" in ink stand beside the percent, as every warning does.
 * - Compact shows on hover or focus, always on touch.
 */
import { Button } from "@/components/button";
import type { ContextMeterBodyProps } from "@/components/context-meter";
import { WarningIcon } from "@/components/icons";

/** A clip for each of the first five sources, in the Breakdown's order. */
const CLIPS = [
  "bg-data-blue-tint shadow-[inset_0_0_0_1px_var(--data-blue)]",
  "bg-data-amber-tint shadow-[inset_0_0_0_1px_var(--data-amber)]",
  "bg-data-teal-tint shadow-[inset_0_0_0_1px_var(--data-teal)]",
  "bg-data-violet-tint shadow-[inset_0_0_0_1px_var(--data-violet)]",
  "bg-data-rose-tint shadow-[inset_0_0_0_1px_var(--data-rose)]",
];
/** A source past the fifth, and the empty slot. */
const REST = "bg-slot shadow-[inset_0_0_0_1px_var(--line-control)]";
const EMPTY = "bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)]";
const k = (n: number) => (n >= 1e6 ? `${Number((n / 1e6).toFixed(2))}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

export function ContextMeterRackBody({ title, sources, limit, used, free, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  return (
    <div role="group" aria-label={title} data-body="rack" className={"group grid w-full max-w-md min-w-0 grid-cols-1 gap-3 text-fg " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span aria-hidden="true" className="flex min-w-0 items-baseline gap-2">
          <span className="text-figure-lg tabular-nums">{share}%</span>
          {nearly ? (
            <span className="inline-flex items-center gap-1.5 text-small whitespace-nowrap text-fg">
              <WarningIcon size={14} aria-hidden="true" className="shrink-0 self-center text-warning-mark forced-colors:text-[CanvasText]" />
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

      <div
        role="meter"
        aria-label={`${title} used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={`${share}% used, ${k(used)} of ${k(limit)} tokens`}
        className="flex h-6 gap-px"
      >
        {sources.map((s, i) =>
          s.tokens > 0 ? <span key={s.name} aria-hidden="true" data-part="fill" style={{ flexGrow: s.tokens }} className={"min-w-1 basis-0 forced-colors:border " + (CLIPS[i] ?? REST)} /> : null,
        )}
        {(free > 0 || used <= 0) && <span aria-hidden="true" style={{ flexGrow: free || 1 }} className={"basis-0 forced-colors:border " + EMPTY} />}
      </div>

      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-small">
        {sources.map((s, i) => (
          <li key={s.name} className="flex max-w-full min-w-0 items-center gap-2">
            <span aria-hidden="true" className={"size-2.5 shrink-0 forced-colors:border " + (CLIPS[i] ?? REST)} />
            <span className="min-w-0 truncate">{s.name}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-fg-subtle">{Math.round((s.tokens / Math.max(1, limit)) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
