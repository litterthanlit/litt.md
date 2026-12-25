/**
 * Chart, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): sharp square telemetry marks with no gridlines
 * and no frame, the solid baseline as the only line, and an amber crosshair tracking the active reading.
 *
 * - No slab, no border and no corner brackets round the plot, and no value axis: the baseline in --line-strong with the
 *   first and last label at its two ends in mono figures.
 * - One series is Heat's ink (cream at night), with only the one being read, today until the pointer moves, in amber.
 *   Several keep their hues. Inside a chart Heat's first data hue is the ink (tokens.css), so none of them opens on blue.
 * - BarChart: sharp square telemetry bars (`crispEdges`) in their series' own tone, and 6px corner brackets in
 *   `--accent-text` snapping around the active column.
 * - Chart (the line): 2px miter-joined telemetry traces with square hollow points on a single series, a vertical dashed
 *   amber crosshair and a solid square reticle on the emphasised point, which is the latest value until the pointer moves.
 * - StackedBarChart: sharp square telemetry columns (2px segment gaps) that keep their hues, with the same crosshair and
 *   brackets on the one being read.
 * - All SVG coordinates are rounded to two decimals for deterministic SSR hydration.
 * - The contract (the large value, pointer layer, roving keyboard buttons, tooltip, hidden data table) stays in chart.tsx.
 */
import { ChartAxis, type ChartBodyProps } from "@/components/chart";

const MAX_COL = 14;
const PART_GAP = 2;
const EDGE = "stroke-[color-mix(in_oklab,var(--fg)_55%,transparent)]";
const COLOUR = "transition-colors duration-(--dur-instant) ease-matter";

/* The reading in hand, on a single series: amber, edged in the accent's text colour so it holds 3:1 by day. */
const NOW = "fill-accent stroke-accent-text forced-colors:fill-[Highlight]";

const round = (n: number) => Math.round(n * 100) / 100;
const crisp = (y: number) => Math.round(y) + 0.5;

/** Four 5px SVG corner brackets around a box, in `--accent-text`. */
function CornerBrackets({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const m = Math.min(5, width / 2, height / 2);
  const x0 = round(x);
  const y0 = round(y);
  const x1 = round(x + width);
  const y1 = round(y + height);
  const d = [
    `M${x0} ${round(y0 + m)}V${y0}H${round(x0 + m)}`,
    `M${round(x1 - m)} ${y0}H${x1}V${round(y0 + m)}`,
    `M${x0} ${round(y1 - m)}V${y1}H${round(x0 + m)}`,
    `M${round(x1 - m)} ${y1}H${x1}V${round(y1 - m)}`,
  ].join(" ");
  return <path d={d} fill="none" strokeWidth={1.5} className="stroke-accent-text forced-colors:stroke-[Highlight]" />;
}

/** Heat: sharp telemetry slab, dashed gridlines, square bars/traces, and amber crosshair tracking. */
export function ChartHeatBody({ kind, width, height, text, g, labels, bars, traces, columns, ring, band, emphasis, active }: ChartBodyProps) {
  const n = labels.length;
  const single = traces.length === 1;
  /* The column being read is marked in every chart, so the large value always has its place: today until the pointer moves. */
  const activeIdx = active ?? emphasis ?? n - 1;
  /* A series pinned to another hue keeps it; only the ink one, Heat's first data hue, turns amber where it is read. */
  const barsNow = kind === "bar" && new Set(bars.map((b) => b.index)).size === bars.length && bars.every((b) => b.fill.includes("data-blue"));
  const stackNow = kind === "stack" && columns.every((c) => c.parts.length <= 1 && c.parts.every((p) => p.fill.includes("data-blue")));
  const traceNow = single && traces[0]!.stroke === "var(--data-blue)";

  const crosshair =
    activeIdx >= 0 && activeIdx < n ? (
      <line
        x1={crisp(g.cx(activeIdx))}
        x2={crisp(g.cx(activeIdx))}
        y1={round(g.top)}
        y2={round(g.base)}
        strokeWidth={1}
        strokeDasharray="2 2"
        shapeRendering="crispEdges"
        className="stroke-accent-text opacity-70 forced-colors:stroke-[Highlight]"
      />
    ) : null;

  let marks;
  if (kind === "bar") {
    const activeBars = bars.filter((b) => b.index === activeIdx);
    const bracketBox =
      activeBars.length > 0
        ? {
            x: Math.min(...activeBars.map((b) => b.x)) - 2,
            y: Math.min(...activeBars.map((b) => b.y)) - 2,
            width: Math.max(...activeBars.map((b) => b.x + b.width)) - Math.min(...activeBars.map((b) => b.x)) + 4,
            height: g.y(0) - Math.min(...activeBars.map((b) => b.y)) + 4,
          }
        : null;
    marks = (
      <g aria-hidden="true">
        {bars.map((b) => (
          <g key={b.key} shapeRendering="crispEdges">
            <rect
              x={round(b.x)}
              y={round(b.y)}
              width={round(b.width)}
              height={round(b.height)}
              strokeWidth={1}
              className={COLOUR + " " + (barsNow && b.index === activeIdx ? NOW : b.fill + (b.edge ? " " + EDGE : " stroke-transparent"))}
            />
          </g>
        ))}
        {bracketBox && <CornerBrackets {...bracketBox} />}
      </g>
    );
  } else if (kind === "stack") {
    const bw = Math.max(4, Math.min(MAX_COL, Math.floor(g.slotW * 0.55)));
    marks = (
      <g aria-hidden="true">
        {columns.map((c) => {
          const x = Math.round(c.x - bw / 2);
          let y = g.y(0);
          const parts = c.parts.map((p, k, all) => {
            const h = Math.max(2, p.height - (k < all.length - 1 ? PART_GAP : 0));
            const top = y - h;
            y = top - PART_GAP;
            return { ...p, h, top };
          });
          const last = parts.at(-1);
          return (
            <g key={c.index} shapeRendering="crispEdges">
              {parts.map((p) => (
                <rect
                  key={p.key}
                  x={x}
                  y={round(p.top)}
                  width={bw}
                  height={round(p.h)}
                  className={COLOUR + " " + (stackNow && c.index === activeIdx ? NOW : p.fill)}
                />
              ))}
              {last && c.index === activeIdx && <CornerBrackets x={x - 2} y={last.top - 2} width={bw + 4} height={g.y(0) - last.top + 4} />}
            </g>
          );
        })}
      </g>
    );
  } else {
    marks = (
      <g aria-hidden="true">
        {traces.map((t) => {
          const d = t.points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ");
          const at = t.points[activeIdx];
          return (
            <g key={t.key}>
              <path
                d={d}
                fill="none"
                stroke={t.stroke}
                strokeWidth={2}
                strokeLinejoin="miter"
                strokeLinecap={t.dash ? "butt" : "square"}
                strokeDasharray={t.dash}
              />
              {single &&
                t.points.map((pt, i) =>
                  i === activeIdx ? null : (
                    <rect
                      key={i}
                      x={round(pt.x - 2.5)}
                      y={round(pt.y - 2.5)}
                      width={5}
                      height={5}
                      stroke={t.marker}
                      strokeWidth={1.5}
                      className="fill-canvas"
                    />
                  ),
                )}
              {at && (
                <g>
                  <rect
                    x={round(at.x - 3.5)}
                    y={round(at.y - 3.5)}
                    width={7}
                    height={7}
                    fill={traceNow ? undefined : t.marker}
                    strokeWidth={1.5}
                    className={traceNow ? NOW : "forced-colors:fill-[Highlight]"}
                  />
                  <CornerBrackets x={at.x - 7} y={at.y - 7} width={14} height={14} />
                </g>
              )}
            </g>
          );
        })}
      </g>
    );
  }

  return (
    <svg data-body="heat" width={width} height={height} role="img" aria-label={text} className="block overflow-visible">
      <ChartAxis g={g} labels={labels} font="font-sans" />
      {crosshair}
      {band && <rect x={round(band.x)} y={round(band.y)} width={round(band.width)} height={round(band.height)} className="fill-surface-1 opacity-75" />}
      {marks}
      {ring && <rect x={round(ring.x)} y={round(ring.y)} width={round(ring.width)} height={round(ring.height)} fill="none" strokeWidth={2} className="stroke-focus" />}
    </svg>
  );
}
