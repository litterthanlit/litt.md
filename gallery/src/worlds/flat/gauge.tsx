/**
 * Gauge, the Depth body: one big number under a smooth glass arc.
 *
 * - The figure leads, alone and large. The label under it says what it counts ("more letters"), and the caption sits
 *   quietest at the foot. Nothing else is drawn inside the arc.
 * - The arc is a half turn in the ring's glass and light (glass-arc.tsx), filled to the value in one blue gradient. It
 *   only repeats what the words say, so it is hidden from assistive tech and the meter carries the value text.
 * - The figure is sized by its own length, so a longer one stays clear of the arc; the text is in flow below its top,
 *   so larger text grows the gauge downward and never climbs into the arc.
 * - Static. `hue`, `ramp` and `ticks` belong to the other worlds' ticks.
 */
import { useId } from "react";
import { GlassArc, GlassGroove, GlassShine } from "@/worlds/flat/glass-arc";

/* The arc in the units of its own 400 wide box. */
const C = 200;
const R = 176;
const WIDTH = 28;

export function GaugeFlatBody({ label, caption, shown, share, size, className, meter }: {
  label: string;
  caption: string | undefined;
  shown: string;
  /** How far along the range, 0 to 1. */
  share: number;
  size: number;
  className: string;
  /** The meter's aria, from the contract. */
  meter: Record<string, string | number | undefined>;
}) {
  const id = useId();
  const captionId = caption ? meter["aria-describedby"] : undefined;
  const turn = { c: C, r: R, width: WIDTH, from: 0.5, cap: "round" as const };
  return (
    <div {...meter} role="meter" data-body="flat" data-depth-part="gauge" className={"@container relative grid w-full grid-cols-[minmax(0,1fr)] " + className} style={{ maxWidth: size }}>
      <svg viewBox="0 0 400 214" aria-hidden="true" focusable="false" className="col-start-1 row-start-1 block h-auto w-full overflow-visible">
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={C - R} x2={C + R}>
            <stop offset="0" stopColor="var(--flat-arc-from)" />
            <stop offset="1" stopColor="var(--flat-arc-to)" />
          </linearGradient>
        </defs>
        <GlassGroove {...turn} length={0.5} />
        {share > 0 && (
          <g data-part="lit">
            <GlassArc {...turn} length={share / 2} stroke={`url(#${id})`} />
            <GlassShine {...turn} length={share / 2} />
          </g>
        )}
      </svg>
      <div aria-hidden="true" data-part="words" className="col-start-1 row-start-1 flex min-w-0 flex-col items-center self-start text-center text-fg">
        <span data-part="figure-floor">
          <span data-part="figure" className="tabular-nums whitespace-nowrap" style={{ "--chars": shown.length } as React.CSSProperties}>{shown}</span>
        </span>
        <span data-part="label">{label}</span>
        {caption && (
          <span id={captionId as string} data-part="caption" className="text-small text-fg-muted">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
