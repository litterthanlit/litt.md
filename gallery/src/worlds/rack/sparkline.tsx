/**
 * Sparkline, the Rack body: clips that stand on a line, one for each day.
 *
 * - A week of small counts is a block for each unit (see Blocks). Everything else is a column for each value, as tall as
 *   the line is high there, in the same clip: the hue's own tint inside a 1px edge in its mark tone, square, with nothing
 *   mirrored, so each day shows once.
 * - The latest value is the strongest mark: its column is solid. With no hue the columns are grey and the latest is ink.
 * - More values than columns of 4px fit are averaged, and the last column stays the latest value itself.
 * - A baseline is one dashed line across the columns, at its own height.
 * - Nothing draws itself or fades in (Rack: things are there on the frame).
 */
import type { SparklineBodyProps } from "@/components/sparkline";

const PITCH = 4; // the closest two columns stand
const QUIET = 2; // the shortest column, so the lowest day still shows
const DASH = "3 3";

const MOST_BLOCKS = 12; // past this a day is too tall to count

/**
 * A week a person can count: one clip for each unit, stacked by day. The clips up to the same day a week earlier are
 * blue and the ones above it green, and the key says so in words.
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

const CLIP_BEFORE = "bg-data-blue-tint shadow-[inset_0_0_0_1px_var(--data-blue)]";
const CLIP_MORE = "bg-data-rose-tint shadow-[inset_0_0_0_1px_var(--data-rose)]";

/** Rack: a column for each value, or blocks for a week that can be counted. */
export function SparklineRackBody(props: SparklineBodyProps) {
  const { boxRef, width, height, text, data, at, goal, hued, tone, days, className } = props;
  const n = data.length;
  if (days?.length && n >= 2 * days.length && data.every((v) => Number.isInteger(v) && v >= 0 && v <= MOST_BLOCKS)) return <Blocks {...props} days={days} />;

  const cols = Math.min(n, Math.max(1, Math.floor(width / PITCH)));
  const gap = width / Math.max(1, cols) >= 8 ? 2 : 1;
  /* Whole pixels, so every column has the same crisp edges and every gap the same air. */
  const edge = (c: number) => Math.round((c * (width + gap)) / cols);
  const floor = height - 1;
  const tall = (share: number) => Math.round(QUIET + share * (floor - QUIET));
  const columns = Array.from({ length: width > 0 ? cols : 0 }, (_, c) => {
    const last = c === cols - 1;
    const part = last ? data.slice(-1) : data.slice(Math.floor((c * n) / cols), Math.max(Math.floor(((c + 1) * n) / cols), Math.floor((c * n) / cols) + 1));
    return { x: edge(c), w: edge(c + 1) - edge(c) - gap, h: tall(part.reduce((sum, v) => sum + at(v), 0) / part.length), last };
  });
  const level = goal === null ? 0 : floor - tall(goal) + 0.5;

  return (
    <div ref={boxRef} data-body="rack" className={"relative w-full min-w-0 " + className} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={text} shapeRendering="crispEdges" className="absolute top-0 left-0 block overflow-visible">
          <g aria-hidden="true">
            {columns.map(({ x, w, h, last }) =>
              hued && !last && w > 3 ? (
                <rect key={x} x={x + 0.5} y={floor - h + 0.5} width={w - 1} height={h - 1} strokeWidth={1} className={tone.clip + " " + tone.line + " forced-colors:fill-[CanvasText]"} />
              ) : (
                <rect key={x} data-bar={last ? "now" : undefined} x={x} y={floor - h} width={w} height={h} className={(hued ? tone.lit : last ? tone.dot : tone.clip) + " forced-colors:fill-[CanvasText]"} />
              ),
            )}
            <line x1={0} x2={width} y1={floor + 0.5} y2={floor + 0.5} strokeWidth={1} className="stroke-line-control forced-colors:stroke-[CanvasText]" />
            {goal !== null && <line x1={0} x2={width} y1={level} y2={level} strokeWidth={1} strokeDasharray={DASH} className="stroke-fg" />}
          </g>
        </svg>
      )}
    </div>
  );
}
