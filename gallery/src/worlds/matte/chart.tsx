/**
 * Chart, the Matte body: ink on the paper, as the Matte dashboard's week.
 *
 * - No well, no frame, no gridlines: the baseline is a hairline with the first and last label under its ends.
 * - BarChart with one plain series: the latest bar is ink, the others a faint ink, and the one under the pointer or the
 *   keyboard a step between, its count taking the big figure's place. Several series and hued series keep their paint.
 *   Bars take the control radius.
 * - Chart (the line): a 2px line with round joins, ink for a plain series, ending in a dot ringed in the paper.
 * - StackedBarChart draws the contract's rails. Nothing moves on arrival.
 */
import { ChartAxis, type ChartBodyProps } from "@/components/chart";

const round = (n: number) => Math.round(n * 100) / 100;
const COLOUR = "transition-[fill] duration-(--dur-instant) ease-matter forced-colors:fill-[CanvasText]";
const REST = "fill-[color-mix(in_oklab,var(--fg)_13%,transparent)]";
const POINTED = "fill-[color-mix(in_oklab,var(--fg)_32%,transparent)]";

/** Matte: ink marks on the paper. */
export function ChartMatteBody({ kind, width, height, text, g, labels, marks, bars, traces, ring, band, emphasis, active }: ChartBodyProps) {
  const today = labels.length - 1;
  const one = bars.every((b) => b.series === 0);
  const focus = ring && <rect x={round(ring.x)} y={round(ring.y)} width={round(ring.width)} height={round(ring.height)} rx={8} fill="none" strokeWidth={2} className="stroke-focus" />;

  return (
    <svg data-body="matte" width={width} height={height} role="img" aria-label={text} className="block overflow-visible">
      <ChartAxis g={g} labels={labels} lineClass="stroke-line" />
      {band && <rect x={round(band.x)} y={round(band.y)} width={round(band.width)} height={round(band.height)} rx={8} className="fill-[color-mix(in_oklab,var(--fg)_4%,transparent)]" />}
      {kind === "bar" ? (
        <g aria-hidden="true">
          {bars.map((b) => (
            <rect
              key={b.key}
              x={round(b.x)}
              y={round(b.y)}
              width={round(b.width)}
              height={round(b.height)}
              rx={round(Math.min(b.width / 2, b.height / 2, 10))}
              className={COLOUR + " " + (one && !b.hue ? (b.index === today ? "fill-fg" : b.index === active ? POINTED : REST) : b.fill)}
            />
          ))}
          {focus}
        </g>
      ) : kind === "stack" ? (
        marks
      ) : (
        <g aria-hidden="true">
          {traces.map((t) => (
            <path
              key={t.key}
              d={t.points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ")}
              fill="none"
              stroke={t.stroke}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={t.dash}
            />
          ))}
          {emphasis !== null &&
            traces.map((t) => {
              const p = t.points[emphasis];
              return p ? (
                <g key={t.key}>
                  <circle cx={round(p.x)} cy={round(p.y)} r={6} className="fill-surface-1" />
                  <circle cx={round(p.x)} cy={round(p.y)} r={4} fill={t.marker} />
                </g>
              ) : null;
            })}
          {focus}
        </g>
      )}
    </svg>
  );
}
