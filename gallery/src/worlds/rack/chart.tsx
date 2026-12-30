/**
 * Chart, the Rack body (proposals/rack.md, round two): an arrangement. The plot is a dark panel, and the data are
 * square tiles on it in the colour of what they say.
 *
 * - The ground is a well (--tray, --tray-shade) at the plot, square at the control radius, with the first and last label
 *   outside it in the caption size, tabular. There are no gridlines and no value axis: the baseline is the only line, the
 *   ink at a share the dark well can show (the line token would vanish on it).
 * - A single series is the ink, never the accent: a clip of the ink at 14% with the ink as its line. A second series is
 *   a grey one.
 * - A bar is a wall of square tiles in its series' hue, laid from its foot, so only the top row is cut to the exact value.
 *   The emphasised bar (the last, or the one under the pointer or focus) is the deep shade throughout. A quiet series
 *   (no hue) is a flat block of the ink at 55%, the emphasised one full; several quiet series step down 100%, 55% and 30%,
 *   the third with its 1px edge.
 * - A line is a 2px line in the mark tone, square at the joins, over a pale field of the same hue when it is the chart's only
 *   series (several series would hide each other, so they keep the line alone). The emphasised point is a square in the
 *   text tone. A series told apart by dashes is still dashed (WCAG 1.4.1).
 * - A stack is one column of tiles per category, a hue for each part, the first at the bottom. The active column takes the
 *   deep shade.
 * - Nothing grows, draws or fades in (Rack's motion: things are there on the frame, R4): marks are drawn at their final
 *   size and only their colour changes, on the instant tier. There is no fun path.
 * - The contract (the pointer layer, the buttons, the tooltip, the table) is chart.tsx's. Forced colors keeps a border
 *   on the well.
 */
import { ChartAxis, type ChartBodyProps, type ChartHue } from "@/components/chart";
import { DATA_TILE, tileFill, TILE_RUN, toneAt } from "@/motion/tiles";

const MAX_COLUMN = 44; // a stacked column
const MAX_TILE = 26; // a wider bar is several tiles across
const GAP = 1; // the seam between two tiles

const HUE = /^fill-data-(blue|amber|teal|violet|rose|sky|bubblegum|sun)/;
/** The data hue a paint class names, or null for the quiet ink. */
const hueOf = (fill: string): ChartHue | null => (HUE.exec(fill)?.[1] as ChartHue | undefined) ?? null;

const EDGE = "stroke-[color-mix(in_oklab,var(--fg)_55%,transparent)]";
const BASELINE = "stroke-[color-mix(in_oklab,var(--fg)_45%,transparent)]";
const BAND = "fill-[color-mix(in_oklab,var(--fg)_8%,transparent)]";
const INK_CLIP = "fill-[color-mix(in_oklab,var(--fg)_14%,transparent)]";
const COLOUR = "transition-colors duration-(--dur-instant) ease-matter";

/** Rack: tiles on a dark well. */
export function ChartRackBody({ kind, width, height, text, g, labels, bars, traces, columns, ring, band, emphasis }: ChartBodyProps) {
  const single = traces.length === 1;

  const grid = <ChartAxis g={g} labels={labels} lineClass={BASELINE} />;

  /* A block of data as square tiles, laid from its foot, so its height stays the exact value: only the top row is cut. */
  const wall = (key: string, x: number, y: number, w: number, h: number, hue: ChartHue, strong: boolean) => {
    const across = Math.max(1, Math.ceil(w / MAX_TILE));
    const side = w / across;
    const rows = Math.ceil(h / side);
    const [tile, own] = DATA_TILE[hue];
    return (
      <g key={key} shapeRendering="crispEdges" className="forced-colors:[&>rect]:fill-[CanvasText]">
        {Array.from({ length: across * rows }, (_, i) => {
          const row = Math.floor(i / across);
          const foot = y + h - row * side;
          const top = Math.max(y, foot - side);
          const seam = foot - top > GAP * 2 ? GAP : 0;
          return <rect key={i} x={x + (i % across) * side} y={top + seam} width={Math.max(1, side - (across > 1 || w > 8 ? GAP : 0))} height={Math.max(1, foot - top - seam)} style={{ fill: tileFill(tile, strong ? 0 : own === 1 ? toneAt(Math.round(x) + i) : own) }} />;
        })}
      </g>
    );
  };

  let marks;
  if (kind === "bar") {
    marks = bars.map((b) => {
      const hue = hueOf(b.fill);
      if (hue) return wall(b.key, b.x, b.y, b.width, b.height, hue, b.strong);
      return (
        <rect
          key={b.key}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
          strokeWidth={1}
          shapeRendering="crispEdges"
          className={COLOUR + " " + b.fill + (b.edge ? " " + EDGE : " stroke-transparent")}
        />
      );
    });
  } else if (kind === "stack") {
    const bw = Math.max(2, Math.min(MAX_COLUMN, Math.floor(g.slotW * 0.8)));
    marks = columns.map((c) => {
      const x = Math.round(c.x - bw / 2);
      let y = g.y(0);
      return c.parts.map((p) => {
        const h = Math.max(2, p.height);
        const top = y - h;
        y = top;
        return wall(p.key, x, top, bw, h, hueOf(p.fill) ?? "blue", emphasis === c.index);
      });
    });
  } else {
    marks = traces.map((t) => {
      const hue = hueOf(t.fill);
      const points = t.points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
      const first = t.points[0];
      const last = t.points[t.points.length - 1];
      const area = single && first && last && t.points.length > 1 ? `${points} L${last.x} ${g.base} L${first.x} ${g.base} Z` : null;
      const at = emphasis === null ? null : t.points[emphasis];
      return (
        <g key={t.key}>
          {area && <path d={area} stroke="none" className={hue ? undefined : INK_CLIP} style={hue ? { fill: tileFill(DATA_TILE[hue][0], 2) } : undefined} />}
          <path
            d={points}
            fill="none"
            stroke={t.stroke}
            strokeWidth={2}
            strokeLinejoin="miter"
            strokeLinecap={t.dash ? "round" : "butt"}
            strokeDasharray={t.dash}
          />
          {at && <rect x={at.x - 3.5} y={at.y - 3.5} width={7} height={7} fill={t.marker} stroke="none" />}
        </g>
      );
    });
  }

  return (
    <>
      <div
        aria-hidden="true"
        data-well=""
        className="absolute -z-10 rounded-control bg-tray shadow-(--tray-shade) forced-colors:border"
        style={{ left: g.left, top: g.top, width: g.plotW, height: g.plotH }}
      />
      <svg width={width} height={height} role="img" aria-label={text} className="block overflow-visible">
        {grid}
        {band && <rect {...band} className={BAND} />}
        <g aria-hidden="true">
          {marks}
          {ring && <rect {...ring} fill="none" strokeWidth={2} className="stroke-focus" />}
        </g>
      </svg>
    </>
  );
}

/* ----------------------------------------------------------------- the meter */

/** A run of square tiles, as long as the value. */
export const meterRackRail = {
  track: TILE_RUN.track,
  fill: TILE_RUN.blue,
  end: "",
  /** A count of a few: a tile for each. */
  cells: "flex h-6 gap-0.5",
  cell: "h-full flex-1 bg-slot forced-colors:border",
  full: "h-full flex-1 bg-[var(--tile-blue-1)] forced-colors:bg-[CanvasText]",
};
