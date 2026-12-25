/**
 * ContextMeter, the Depth body (skills/matter-ui/taste/anatomies.md, Context meter): how much of the context window is
 * used, and what fills it. The loud thing is the percent.
 *
 * - A glass ring: one full turn is all the room, each source an arc of it in its own colour, the rest empty glass. The
 *   percent stands in the middle ("69%" over "of context"). Past 90% the words become an amber triangle and "Nearly
 *   full", in ink.
 * - A short list beside it, in the order you pass them: a glass swatch, the name, the share. The shares are rounded so
 *   they add up to the percent in the ring. On a narrow screen the list goes under the ring.
 * - Nothing animates when the sources change. In forced colours the ring is one arc of the text colour with a gap
 *   between sources, and the list says which is which.
 * - Compact appears on demand: a ghost button that shows on hover or focus (always on touch) when `onCompact` is passed.
 * - Semantics: a group named by the title; the figure and its words are text, the ring is hidden, the parts are a list.
 */
import { WarningIcon } from "@/components/icons";
import { Button } from "@/components/button";
import type { ContextMeterBodyProps } from "@/components/context-meter";
import { GlassArc, GlassGroove, GlassShine } from "@/worlds/flat/glass-arc";

/* The ring, in the units of its own 240 box. */
const R = 92;
const AROUND = 2 * Math.PI * R;
const GAP = 3;
const RING = { c: 120, r: R, width: 30 };
const HUES = 4;
const hue = (i: number) => `var(--flat-ring-${(i % HUES) + 1})`;

/** Whole percents that add up to `total`: each rounded down, then the largest remainders take what is left. */
function shares(exact: number[], total: number) {
  const out = exact.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left-- <= 0) break;
    out[i]! += 1;
  }
  return out;
}

/** Depth: a glass ring with the share used in its middle, and its parts listed beside it. */
export function ContextMeterFlatBody({ title, sources, limit, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const exact = sources.map((s) => (s.tokens / Math.max(1, limit)) * 100);
  const whole = shares(exact, share);
  let from = 0;
  return (
    <div role="group" aria-label={title} data-body="flat" data-depth-part="context-meter" className={"group flex w-full max-w-lg min-w-0 flex-wrap items-center justify-center gap-x-10 gap-y-4 text-fg " + className}>
      <div className="relative grid size-60 shrink-0 place-items-center">
        <svg data-part="ring" aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 size-full -rotate-90">
          <GlassGroove {...RING} />
          {sources.map((s, i) => {
            const length = (Math.min(100, exact[i]!) / 100) * AROUND;
            const start = from;
            from += length;
            return length > GAP ? <GlassArc key={s.name} {...RING} stroke={hue(i)} from={(start + GAP / 2) / AROUND} length={(length - GAP) / AROUND} /> : null;
          })}
          <GlassShine {...RING} />
        </svg>
        <div className="relative grid justify-items-center">
          <span data-part="figure" className="tabular-nums">{share}%</span>
          {nearly ? (
            <span className="inline-flex items-center gap-1.5 text-small text-fg">
              <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
              Nearly full
            </span>
          ) : (
            <span className="text-small whitespace-nowrap text-fg-muted">of context</span>
          )}
        </div>
      </div>
      <div className="grid w-56 max-w-full justify-items-start gap-2">
        <ul className="m-0 grid w-full list-none gap-5 p-0 text-body">
          {sources.map((s, i) => (
            <li key={s.name} className="flex items-center gap-3">
              <span aria-hidden="true" data-swatch="" style={{ "--part": hue(i) } as React.CSSProperties} className="size-6 shrink-0 forced-colors:border" />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span data-part="share" className="tabular-nums">{whole[i]}%</span>
            </li>
          ))}
        </ul>
        {onCompact && (
          <Button size="sm" variant="ghost" type="button" onClick={onCompact} className="mt-2 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0">
            Compact
          </Button>
        )}
      </div>
    </div>
  );
}
