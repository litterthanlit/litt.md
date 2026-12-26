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

/* Depth's one drawing of glass bent round: a stretch of a circle in one colour with a line of light along it. The
   context ring and the gauge both draw with it, so they are the same glass. In forced colours it is a plain stroke in
   the text colour, and its groove keeps a thin edge. */
type ArcProps = {
  /** The centre, the radius and the thickness, in the units of the SVG it stands in. */
  c: number;
  r: number;
  width: number;
  /** Where it starts and how far it goes, as shares of a full turn, clockwise from 3 o'clock. */
  from?: number;
  length?: number;
};

const circle = ({ c, r, from = 0, length = 1 }: Omit<ArcProps, "width">) => {
  const around = 2 * Math.PI * r;
  return { cx: c, cy: c, r, fill: "none", ...(length < 1 || from > 0 ? { strokeDasharray: `${length * around} ${around}`, strokeDashoffset: -from * around } : {}) };
};

/** The empty groove the glass fills. */
export function GlassGroove({ width, cap, ...at }: ArcProps & { cap?: "round" }) {
  return <circle {...circle(at)} strokeWidth={width} strokeLinecap={cap} className="stroke-(--flat-ring-free) forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1px]" />;
}

/** A filled stretch. */
export function GlassArc({ width, cap, stroke, ...at }: ArcProps & { cap?: "round"; stroke: string }) {
  return <circle {...circle(at)} strokeWidth={width} strokeLinecap={cap} style={{ stroke }} className="forced-colors:stroke-[CanvasText]!" />;
}

/** The line of light, a quarter of the glass's thickness, a little outside its middle. */
export function GlassShine({ width, cap, r, ...at }: ArcProps & { cap?: "round" }) {
  return <circle {...circle({ ...at, r: r + width / 4 })} strokeWidth={width / 4} strokeLinecap={cap} className="stroke-(--flat-ring-shine) forced-colors:hidden" />;
}

/* The ring, in the units of its own 240 box. */
const R = 92;
const AROUND = 2 * Math.PI * R;
const GAP = 3;
const RING = { c: 120, r: R, width: 30 };
const HUES = ["var(--flat-ring-1)", "var(--flat-ring-2)", "var(--flat-ring-3)", "var(--flat-ring-4)"] as const;
const hue = (i: number) => HUES[i % HUES.length]!;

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
      <div className="relative grid aspect-square w-60 max-w-full shrink-0 place-items-center">
        <svg data-hook="ring" aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 size-full">
          {/* Turned in here, not on the svg, so its shadow still falls down. */}
          <g transform="rotate(-90 120 120)">
            <GlassGroove {...RING} />
            {sources.map((s, i) => {
              const length = (Math.min(100, exact[i]!) / 100) * AROUND;
              const start = from;
              from += length;
              return length > GAP ? <GlassArc key={s.name} {...RING} stroke={hue(i)} from={(start + GAP / 2) / AROUND} length={(length - GAP) / AROUND} /> : null;
            })}
            <GlassShine {...RING} />
          </g>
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
              <span data-hook="share" className="tabular-nums">{whole[i]}%</span>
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
