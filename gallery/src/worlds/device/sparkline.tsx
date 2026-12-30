/**
 * Sparkline, the Device body (proposals/worlds.md, Bodies): a row of lit dots in a well.
 *
 * - The ground is a well the size of the box (--field, its line and shade). A matrix of unlit dots covers it, one dot
 *   every 4px, the well's ink at 10%, 2px in from the top and bottom and 10px in from each end, where round corners curve
 *   away. At that pitch a 32px box has seven rows and a 24px box five, enough to keep the
 *   line's shape (the Chart's 6px loses it).
 * - The trend is one lit dot in every column, at the line's height there, and the dots between two columns where the
 *   line climbs or falls more than a dot, so the trace never breaks. It is the well's ink at 60%, with a `hue` or not:
 *   under Device's color rule (plans/024) a chart is the ink, never a hue. The dots are
 *   `data-part="matrix"`.
 * - Today is the strongest mark: the latest column's dot is full strength, with the dot above and the dot below it lit
 *   too, as the Chart's marker is stronger than its trace.
 * - A baseline is its row lit at 30% in every other column, in the ink whatever the hue. The trace wins where they meet.
 * - The dots answer the finger as the Chart's do: the column of the value under it fills from the floor up, the dots
 *   around it swell, and a small plate over the box names it. A pointer only: the image's summary and the figure the
 *   caller puts beside it are the words for everyone, so there is no tab stop in every table row.
 * - Nothing draws itself or fades in on arrival (R4, Device switches where it stands), so there is no fun path. An
 *   empty or unmeasured box is the box alone at its final height.
 */
import { useId, useState, type PointerEvent, type ReactNode } from "react";
import type { SparklineBodyProps } from "@/components/sparkline";

const PITCH = 4; // a dot and the gap after it
const DOT = 1.25; // a dot's radius
const PAD_X = 10; // between the well's end and the matrix, which round corners curve away from
const PAD_Y = 2; // between the well's top or bottom and the matrix
const TRACE = 0.6;
const BASELINE = 0.3;
const FILL = 0.4; // the column under the finger
const SWELL = 0.8; // how much the dot under the finger grows
const REACH = 2.5; // columns either side that feel it

/** Device: a row of lit dots in a well. */
export function SparklineDeviceBody({ boxRef, width, height, text, data, points, at, goal, className }: SparklineBodyProps) {
  const [on, setOn] = useState<number | null>(null);
  const id = "dots" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const n = data.length;
  const cols = Math.max(0, Math.floor((width - 2 * PAD_X) / PITCH));
  const rows = Math.max(0, Math.floor((height - 2 * PAD_Y) / PITCH));
  const x0 = (width - cols * PITCH) / 2;
  const y0 = (height - rows * PITCH) / 2;
  const cx = (c: number) => x0 + (c + 0.5) * PITCH;
  const cy = (r: number) => y0 + (rows - r - 0.5) * PITCH; // row 0 is the bottom one
  const rowOf = (t: number) => Math.max(0, Math.min(rows - 1, Math.round(t * (rows - 1))));

  const active = on !== null && on < n ? on : null;
  const under = active === null ? null : n > 1 ? Math.round((active * (cols - 1)) / (n - 1)) : cols - 1;
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const share = (e.clientX - box.left - (x0 * box.width) / width) / ((cols * PITCH * box.width) / width || 1);
    setOn(Math.round(Math.max(0, Math.min(1, share)) * (n - 1)));
  };

  const lit: ReactNode[] = [];
  if (width > 0 && cols > 0 && rows > 0 && n > 0) {
    const taken = new Set<string>();
    const light = (c: number, r: number, opacity: number, key: string, swells = true) => {
      if (c < 0 || c >= cols || r < 0 || r >= rows || taken.has(`${c}-${r}`)) return;
      taken.add(`${c}-${r}`);
      const near = under === null || !swells ? 0 : Math.exp(-(((c - under) / REACH) ** 2));
      lit.push(
        <circle
          key={`${key}-${c}-${r}`}
          data-dot=""
          cx={cx(c)}
          cy={cy(r)}
          r={DOT}
          opacity={opacity}
          style={{ transform: `scale(${1 + SWELL * near})` }}
          className="fill-field-ink [transform-box:fill-box] origin-center transition-transform duration-(--dur-instant) ease-matter"
        />,
      );
    };
    /* Today first, so its three dots are the full-strength ones. */
    const rLast = rowOf(at(data[n - 1]!));
    for (const dr of [0, 1, -1]) light(cols - 1, rLast + dr, 1, "now");
    /* The trace: each column takes the line's height there, and the dots between where it is steep. */
    let prev: number | null = null;
    for (let c = 0; c < cols; c++) {
      const pos = n > 1 && cols > 1 ? (c * (n - 1)) / (cols - 1) : n - 1;
      const i = Math.min(n - 1, Math.floor(pos));
      const next = Math.min(n - 1, i + 1);
      const t = at(data[i]!) + (at(data[next]!) - at(data[i]!)) * (pos - i);
      const r = rowOf(t);
      const from = prev === null ? r : r > prev ? prev + 1 : r < prev ? prev - 1 : r;
      prev = r;
      for (let q = Math.min(from, r); q <= Math.max(from, r); q++) light(c, q, TRACE, "line");
    }
    if (under !== null) {
      const top = rowOf(at(data[active!]!));
      for (let r = 0; r <= top; r++) light(under, r, FILL, "fill", false);
    }
    if (goal !== null) for (let c = 0; c < cols; c += 2) light(c, rowOf(goal), BASELINE, "goal", false);
  }

  const share = under === null || cols < 2 ? 1 : under / (cols - 1);
  return (
    <div
      ref={boxRef}
      data-body="device"
      className={"relative w-full min-w-0 touch-pan-y select-none " + className}
      style={{ height }}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={() => setOn(null)}
      onPointerCancel={() => setOn(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={text} data-part="matrix" className="absolute top-0 left-0 block overflow-visible">
          <defs>
            <pattern id={id} patternUnits="userSpaceOnUse" x={x0} y={y0} width={PITCH} height={PITCH}>
              <circle cx={PITCH / 2} cy={PITCH / 2} r={DOT} opacity={0.1} className="fill-field-ink" />
            </pattern>
          </defs>
          <g aria-hidden="true">
            <rect x={x0} y={y0} width={cols * PITCH} height={rows * PITCH} fill={`url(#${id})`} />
            {lit}
          </g>
        </svg>
      )}
      {under !== null && active !== null && points[active] && (
        /* Shifted by its own width as far as the point is along, so it never leaves the box's sides. */
        <span
          aria-hidden="true"
          data-point-label=""
          style={{ left: cx(under) - share * 2 * DOT, transform: `translateX(${-share * 100}%)` }}
          className="pointer-events-none absolute bottom-[calc(100%+0.25rem)] z-10 flex gap-2 rounded-[calc(var(--radius-control)-4px)] bg-surface-3 px-2 py-1 text-caption font-normal whitespace-nowrap text-fg tabular-nums shadow-tooltip forced-colors:border"
        >
          {points[active].name && <span className="text-fg-muted">{points[active].name}</span>}
          <span>{points[active].value}</span>
        </span>
      )}
    </div>
  );
}
