/**
 * Chart, the Plain body: hairline, ink and white. No well, no corner, no motion.
 *
 * - The baseline is a hairline with the first and last label under its ends.
 * - BarChart with one plain series: square bars, the current or pointed one in full ink, the others a grey. Several
 *   series and hued series keep their paint.
 * - Chart (the line): a 1.5px line with a small square on the emphasised value.
 * - StackedBarChart draws the contract's rails.
 */
import { ChartAxis, type ChartBodyProps } from "@/components/chart";

const round = (n: number) => Math.round(n * 100) / 100;

/** Plain: ink marks over a hairline. */
export function ChartPlainBody({ kind, width, height, text, g, labels, marks, bars, traces, ring, band, emphasis }: ChartBodyProps) {
  const focus = ring && <rect x={round(ring.x)} y={round(ring.y)} width={round(ring.width)} height={round(ring.height)} fill="none" strokeWidth={2} className="stroke-focus" />;

  return (
    <svg data-body="plain" width={width} height={height} role="img" aria-label={text} className="block overflow-visible">
      <ChartAxis g={g} labels={labels} lineClass="stroke-line" />
      {band && <rect {...band} className="fill-[color-mix(in_oklab,var(--fg)_6%,transparent)]" />}
      {kind === "bar" ? (
        <g aria-hidden="true">
          {bars.map((b) => (
            <rect key={b.key} x={round(b.x)} y={round(b.y)} width={round(b.width)} height={round(b.height)} className={b.fill + " forced-colors:fill-[CanvasText]"} />
          ))}
          {focus}
        </g>
      ) : kind === "stack" ? (
        marks
      ) : (
        <g aria-hidden="true">
          {traces.map((t) => (
            <path key={t.key} d={t.points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ")} fill="none" stroke={t.stroke} strokeWidth={1.5} strokeDasharray={t.dash} />
          ))}
          {emphasis !== null &&
            traces.map((t) => {
              const p = t.points[emphasis];
              return p ? <rect key={t.key} x={round(p.x) - 3.5} y={round(p.y) - 3.5} width={7} height={7} fill={t.marker} /> : null;
            })}
          {focus}
        </g>
      )}
    </svg>
  );
}
