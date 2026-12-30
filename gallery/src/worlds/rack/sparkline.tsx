/**
 * Sparkline, the Rack body: a skyline of square tiles, a column for each value.
 *
 * - A week of small counts is a block for each unit (see Blocks). Everything else is a column as many tiles tall as the
 *   line is high there, and never fewer than one, so the lowest day still shows.
 * - The latest value is the only column in colour: the caller's hue, or blue. The days before it are grey.
 * - More values than columns of 4px fit are averaged, and the last column stays the latest value itself.
 * - A baseline is one dashed line across the columns, at its own height.
 * - Nothing draws itself or fades in (Rack: things are there on the frame).
 */
import type { SparklineBodyProps, SparklineHue } from "@/components/sparkline";

const PITCH = 4; // the closest two columns stand
const DASH = "3 3";

/* The latest column in the caller's hue. */
const LATEST: Record<SparklineHue, string> = {
  blue: "fill-[var(--tile-blue-1)]",
  amber: "fill-[var(--tile-orange-1)]",
  teal: "fill-[var(--tile-green-1)]",
  violet: "fill-[var(--tile-lilac-1)]",
  rose: "fill-[var(--tile-pink-1)]",
  sky: "fill-[var(--tile-mint-1)]",
  bubblegum: "fill-[var(--tile-pink-0)]",
  sun: "fill-[var(--tile-orange-2)]",
};

const MOST_BLOCKS = 12; // past this a day is too tall to count

/**
 * A week a person can count: one clip for each unit, stacked by day. The clips up to the same day a week earlier are
 * blue and the ones above it pink, and the key says so in words.
 */
function Blocks({ boxRef, text, data, days, className }: SparklineBodyProps & { days: string[] }) {
  const n = days.length;
  const now = data.slice(-n);
  const then = data.slice(-2 * n, -n);
  const most = Math.max(1, ...now);
  const said = days.map((d, i) => `${d} ${now[i]}, the week before ${then[i]}`).join("; ");
  return (
    <div ref={boxRef} data-body="rack" data-blocks="" role="img" aria-label={`${text}. ${said}`} className={"w-full min-w-0 " + className}>
      <div aria-hidden="true" className="grid gap-x-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {now.map((v, i) => (
          <div key={i} className="flex flex-col-reverse gap-0.5" style={{ height: most * 11 - 2 }}>
            {Array.from({ length: v }, (_, k) => (
              <span key={k} className={"h-[9px] shrink-0 forced-colors:border " + (k < then[i]! ? CLIP_BEFORE : CLIP_MORE)} />
            ))}
          </div>
        ))}
        {days.map((d, i) => (
          <span key={i} className="truncate pt-1.5 text-center text-small text-fg-subtle">
            {d}
          </span>
        ))}
      </div>
      <p aria-hidden="true" className="mt-3 flex items-center gap-2 text-small text-fg-subtle">
        <span className={"size-2.5 shrink-0 forced-colors:border " + CLIP_MORE} />
        More than last week
      </p>
    </div>
  );
}

const CLIP_BEFORE = "bg-[var(--tile-blue-1)]";
const CLIP_MORE = "bg-[var(--tile-pink-1)]";

/** Rack: a skyline of tiles, a column for each value, or blocks for a week that can be counted. */
export function SparklineRackBody(props: SparklineBodyProps) {
  const { boxRef, width, height, text, data, at, goal, hue, days, className } = props;
  const n = data.length;
  if (days?.length && n >= 2 * days.length && data.every((v) => Number.isInteger(v) && v >= 0 && v <= MOST_BLOCKS)) return <Blocks {...props} days={days} />;

  const cols = Math.min(n, Math.max(1, Math.floor(width / PITCH)));
  /* As near to square as the box allows: the tiles are as wide as a column, or fill the height in at least three rows. */
  const rows = Math.max(3, Math.min(8, Math.round(height / Math.max(PITCH, width / Math.max(1, cols)))));
  const gap = 1;
  const edge = (c: number) => Math.round((c * (width + gap)) / cols);
  const line = (r: number) => Math.round((r * (height + gap)) / rows);
  const columns = Array.from({ length: width > 0 ? cols : 0 }, (_, c) => {
    const last = c === cols - 1;
    const part = last ? data.slice(-1) : data.slice(Math.floor((c * n) / cols), Math.max(Math.floor(((c + 1) * n) / cols), Math.floor((c * n) / cols) + 1));
    return { c, x: edge(c), w: edge(c + 1) - edge(c) - gap, tall: 1 + Math.round((part.reduce((sum, v) => sum + at(v), 0) / part.length) * (rows - 1)), last };
  });
  const level = goal === null ? 0 : Math.round((1 - goal) * (height - 1)) + 0.5;

  return (
    <div ref={boxRef} data-body="rack" className={"relative w-full min-w-0 " + className} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={text} shapeRendering="crispEdges" className="absolute top-0 left-0 block overflow-visible">
          <g aria-hidden="true">
            {columns.map(({ c, x, w, tall, last }) => (
              <g key={c} data-bar={last ? "now" : undefined}>
                {Array.from({ length: tall }, (_, j) => {
                  const top = line(rows - 1 - j);
                  return <rect key={j} x={x} y={top} width={w} height={line(rows - j) - top - gap} className={(last ? LATEST[hue ?? "blue"] : "fill-slot-fill") + " forced-colors:fill-[CanvasText]"} />;
                })}
              </g>
            ))}
            {goal !== null && <line x1={0} x2={width} y1={level} y2={level} strokeWidth={1} strokeDasharray={DASH} className="stroke-fg" />}
          </g>
        </svg>
      )}
    </div>
  );
}
