/**
 * Gauge, the Rack body: the device's arc. One solid square-ended band, filled grey up to the value, with an ink pointer
 * across it where the value ends, and the figure large in the opening. One series, so no hue.
 */
import type { GaugeBodyProps } from "@/components/gauge";

const CX = 132;
const CY = 130;
const OUTER = 126;
const INNER = 114;
const at = (r: number, a: number) => `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY - r * Math.sin(a)).toFixed(2)}`;
const band = (from: number, to: number, inner: number, outer: number) =>
  `M${at(outer, from)}A${outer} ${outer} 0 0 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 0 0 ${at(inner, from)}Z`;

export function GaugeRackBody({ label, shown, caption, captionId, share, size, meter, className }: GaugeBodyProps) {
  const a = Math.PI * (1 - share);
  return (
    <div {...meter} data-body="rack" className={"@container relative w-full " + className} style={{ maxWidth: Math.round(size * 1.1) }}>
      <svg viewBox="0 0 264 131" aria-hidden="true" focusable="false" className="block h-auto w-full overflow-visible">
        <path d={band(Math.PI, 0, INNER, OUTER)} className="fill-slot" />
        {share > 0 && <path d={band(Math.PI, a, INNER, OUTER)} className="fill-slot-fill forced-colors:fill-[CanvasText]" />}
        <path d={band(Math.PI, 0, INNER + 0.5, OUTER - 0.5)} fill="none" stroke="rgba(0,0,0,0.32)" className="forced-colors:stroke-[CanvasText]" />
        <path d={`M${at(INNER - 8, a)}L${at(OUTER, a)}`} strokeWidth={3} className="stroke-fg" />
      </svg>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex flex-col items-center px-[12%] text-center">
        <span className="text-small text-fg-subtle">{label}</span>
        <span className="text-figure text-[length:min(var(--type-figure-size),14cqi)]! tabular-nums text-fg">{shown}</span>
        {caption && (
          <span id={captionId} className="text-small text-fg-subtle">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
