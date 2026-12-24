/**
 * Sparkline, the Plain body: a 1.5px ink line with a small square on the latest value. A hued line takes its hue. The
 * optional baseline is a dashed hairline. No ground, no corner, no motion.
 */
import type { SparklineBodyProps } from "@/components/sparkline";

const STROKE = 1.5;
const MARK = 5; // the square's side
const AIR = 2;

const round = (n: number) => Math.round(n * 100) / 100;

/** Plain: a thin line and a square. */
export function SparklinePlainBody({ boxRef, width, height, text, data, at, goal, tone, hued, className }: SparklineBodyProps) {
  const n = data.length;
  const top = AIR + MARK / 2;
  const plotH = Math.max(0, height - 2 * top);
  const y = (v: number) => round(top + (1 - at(v)) * plotH);
  const left = STROKE / 2;
  const right = Math.max(left, width - MARK / 2);
  const x = (i: number) => round(n > 1 ? left + (i * (right - left)) / (n - 1) : right);
  const goalY = goal === null ? 0 : Math.round(round(top + (1 - goal) * plotH)) + 0.5;

  return (
    <div ref={boxRef} data-body="plain" className={"relative w-full min-w-0 " + className} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={text} className="absolute top-0 left-0 block overflow-visible">
          {goal !== null && (
            <line x1={0} x2={width} y1={goalY} y2={goalY} strokeWidth={1} strokeDasharray="4 3" shapeRendering="crispEdges" className="stroke-line-strong" />
          )}
          {n > 1 && <path d={data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)} ${y(v)}`).join(" ")} fill="none" strokeWidth={STROKE} className={hued ? tone.line : "stroke-fg"} />}
          {n > 0 && <rect x={x(n - 1) - MARK / 2} y={y(data[n - 1]!) - MARK / 2} width={MARK} height={MARK} className={tone.dot} />}
        </svg>
      )}
    </div>
  );
}
