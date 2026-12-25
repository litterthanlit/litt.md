/**
 * The Gauge's Heat body (taste/matter-principles.md, Heat).
 *
 * - The arc fills in ink (amber at night), whatever the hue: red is kept for the redline, which stays red before the
 *   value reaches it and is named where it starts. Inside it the value's tick reaches further out, as the fill alone
 *   no longer shows where it is.
 * - The figure is the big one, as wide as its value, narrow at `min` and
 * wide at `max` (`.matter-climb`, tokens.css). The Gauge draws it only for a `figure`: the value text is a sentence, and
 * a sentence wraps and grows with the reader's text as words do.
 *
 * - The widest figure is laid out unseen beside the live one, so the room is kept. It is the longer of the figure shown
 *   and the same words with the range's ends in place of the value.
 * - A figure too wide for the opening is set smaller until it fits, centred. It never wraps, since a number broken in two
 *   reads as two numbers, and it never crosses the ticks.
 */
import type { CSSProperties } from "react";
import type { GaugeFigureProps, GaugeTicksProps } from "@/components/gauge";
import { countText } from "@/motion";

/** A figure's width in ems at Saira's widest, near enough to fit it in the opening. */
const widthInEms = (text: string) => [...text].reduce((ems, c) => ems + (/\d/.test(c) ? 0.76 : c === "%" ? 0.96 : /[\s.,:'\u2212-]/.test(c) ? 0.3 : /[MW]/.test(c) ? 1.1 : 0.9), 0);

export function GaugeFigureHeat({ shown, figure, value, min, max, share }: GaugeFigureProps) {
  if (figure === undefined) return <span className="text-h2 tabular-nums text-fg">{shown}</span>;
  const widest = [figure, countText(figure, value, min), countText(figure, value, max)].reduce((a, b) => (widthInEms(b) > widthInEms(a) ? b : a));
  return (
    <span data-body="heat" className="@container flex w-full justify-center">
      <span className="matter-climb text-figure-lg tabular-nums text-fg" data-widest={widest} style={{ "--climb": share, "--climb-em": widthInEms(widest) } as CSSProperties}>
        <span>{shown}</span>
      </span>
    </span>
  );
}

/** Heat's arc: ink up to the value, then quiet, then the red stretch and its name. */
export function GaugeTicksHeat({ count, lit, half, inner, outer, tick, run, redline }: GaugeTicksProps) {
  const last = count - 1;
  const red = redline === undefined ? count : Math.min(count, Math.ceil(redline * last - 1e-6));
  const angle = Math.PI * (1 - (redline ?? 1));
  const x = half + (outer + 9) * Math.cos(angle);
  const y = half - (outer + 9) * Math.sin(angle);
  return (
    <g data-body="heat" fill="none" strokeWidth={2.5} strokeLinecap="butt">
      <path d={run(Math.min(lit, red), red)} className="stroke-line-strong" />
      <path d={run(0, Math.min(lit, red))} className="stroke-accent-text" />
      {red < count && <path d={run(red, count)} className="stroke-danger-mark" />}
      {red < count && lit > red && <path d={tick(lit - 1, inner, outer + 4)} className="stroke-danger-mark" />}
      {redline !== undefined && (
        <text x={x} y={y + 4} textAnchor={redline < 0.5 ? "end" : "start"} className="fill-fg-muted text-caption" stroke="none">
          Redline
        </text>
      )}
    </g>
  );
}
