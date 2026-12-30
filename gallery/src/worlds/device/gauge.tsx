/**
 * Gauge, the Device body: the Slider's ruler bent round. The ticks up to the value are ink, the rest pale, and the last
 * one passed is the longest, where a needle would point. Under a pointer the ticks beside it stand up, as the ruler's do
 * beside a held cap; the value and the figure stay as they are, since a gauge is read, not set.
 */
import { useState, type PointerEvent } from "react";
import type { GaugeTicksProps } from "@/components/gauge";

const WIDTH = 2; // a tick's width in px
const MARK = 4; // how much further the value's tick reaches
const RISE = 0.55; // how much longer the tick under the pointer is
const REACH = 0.045; // how far along the arc the others feel it, 0 to 1

export function GaugeTicksDevice({ count, lit, half, inner, outer, tick }: GaugeTicksProps) {
  const [at, setAt] = useState<number | null>(null);
  /* Where the pointer is along the arc, 0 at the start and 1 at the end. */
  const point = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement!;
    const box = svg.getBoundingClientRect();
    const k = svg.viewBox.baseVal.width / box.width;
    const angle = Math.atan2(half - (e.clientY - box.top) * k, (e.clientX - box.left) * k - half);
    setAt(1 - Math.max(0, Math.min(Math.PI, angle)) / Math.PI);
  };
  return (
    <g fill="none" strokeWidth={WIDTH} strokeLinecap="butt" onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)}>
      {/* The band the ticks stand in takes the pointer, so the gaps between them do not drop it. */}
      <path d={`M${half - outer} ${half}A${outer} ${outer} 0 0 1 ${half + outer} ${half}H${half + inner - 6}A${inner - 6} ${inner - 6} 0 0 0 ${half - inner + 6} ${half}Z`} fill="transparent" stroke="none" />
      {Array.from({ length: count }, (_, i) => {
        const p = i / (count - 1);
        const angle = Math.PI * (1 - p);
        const near = at === null ? 0 : Math.exp(-(((p - at) / REACH) ** 2));
        return (
          <path
            key={i}
            vectorEffect="non-scaling-stroke"
            d={tick(i, inner, i === lit - 1 ? outer + MARK : outer)}
            style={{ transformOrigin: `${half + inner * Math.cos(angle)}px ${half - inner * Math.sin(angle)}px`, transform: `scale(${1 + RISE * near})` }}
            className={
              "transition-transform duration-(--dur-instant) ease-matter forced-colors:stroke-[CanvasText] " +
              (i < lit ? "stroke-fg" : "stroke-[color-mix(in_oklab,var(--fg)_22%,transparent)] forced-colors:opacity-40")
            }
          />
        );
      })}
    </g>
  );
}
