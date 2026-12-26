/**
 * Sparkline, the Matte body: an ink line on the paper.
 *
 * - A 2px line in ink with round joins, ending in a small dot ringed in the surface color. A hued line takes its hue;
 *   the quiet one is full ink, not a grey.
 * - An optional dashed 1px baseline. No ground, no fill.
 * - Pointing, dragging or arrowing along it says each value in the shared label (tooltip.tsx).
 * - In fun mode (motion/fun.tsx) the line draws itself and the dot lands as the pen reaches it.
 */
import { useState } from "react";
import { motion } from "motion/react";
import { useFun } from "@/motion";
import type { SparklineBodyProps } from "@/components/sparkline";
import { PointReader } from "./tooltip";

const STROKE = 2; // the line's width
const DOT = 3.5; // the dot's radius: 7px across
const GAP = 2; // the ring around the dot
const AIR = 2; // between the line's edge and the box, above and below
const DASH = "4 3";

const round = (n: number) => Math.round(n * 100) / 100;

/** Matte: an ink line on the paper. */
export function SparklineMatteBody({ boxRef, width, height, label, points, text, data, at, goal, tone, hued, ring, className }: SparklineBodyProps) {
  const stroke = hued ? tone.line : "stroke-fg";
  const n = data.length;
  const top = AIR + STROKE / 2;
  const plotH = Math.max(0, height - 2 * top);
  const y = (v: number) => round(top + (1 - at(v)) * plotH);
  /* The line starts half a stroke in and ends a dot's radius short of the edge, so neither is cut. */
  const left = STROKE / 2;
  const right = Math.max(left, width - DOT);
  const x = (i: number) => round(n > 1 ? left + (i * (right - left)) / (n - 1) : right);

  /* Fun mode: on arrival the line draws itself at a steady hand and the dot lands as the pen reaches it. Each hands
     over to the plain mark once done (a drawn path keeps a dash pattern that antialiases its caps a hair differently). */
  const fun = useFun();
  const [drawing, setDrawing] = useState(() => !!fun);
  const [landing, setLanding] = useState(() => !!fun);
  const land = fun ? { ...fun.pop, delay: data.length > 1 ? fun.draw.duration : 0 } : undefined;
  const line = data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)} ${y(v)}`).join(" ");
  /* A 1px line is crisp on the half pixel. */
  const goalY = goal === null ? 0 : Math.round(round(top + (1 - goal) * plotH)) + 0.5;

  return (
    <div ref={boxRef} data-body="matte" className={"relative w-full min-w-0 " + className} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={text} className="absolute top-0 left-0 block overflow-visible">
          {goal !== null && (
            <line
              x1={0}
              x2={width}
              y1={goalY}
              y2={goalY}
              strokeWidth={1}
              strokeDasharray={DASH}
              shapeRendering="crispEdges"
              className="stroke-line-strong"
            />
          )}
          {n > 1 &&
            (fun && drawing ? (
              <motion.path
                d={line}
                fill="none"
                strokeWidth={STROKE}
                strokeLinejoin="round"
                strokeLinecap="round"
                className={stroke}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={fun.draw}
                onAnimationComplete={() => setDrawing(false)}
              />
            ) : (
              <path d={line} fill="none" strokeWidth={STROKE} strokeLinejoin="round" strokeLinecap="round" className={stroke} />
            ))}
          {n > 0 &&
            (fun && landing ? (
              <motion.g
                style={{ originX: `${x(n - 1)}px`, originY: `${y(data[n - 1]!)}px` }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={land}
                onAnimationComplete={() => setLanding(false)}
              >
                <circle cx={x(n - 1)} cy={y(data[n - 1]!)} r={DOT + GAP} stroke="none" className={ring} />
                <circle cx={x(n - 1)} cy={y(data[n - 1]!)} r={DOT} stroke="none" className={tone.dot} />
              </motion.g>
            ) : (
              <>
                <circle cx={x(n - 1)} cy={y(data[n - 1]!)} r={DOT + GAP} stroke="none" className={ring} />
                <circle cx={x(n - 1)} cy={y(data[n - 1]!)} r={DOT} stroke="none" className={tone.dot} />
              </>
            ))}
        </svg>
      )}
      {width > 0 && <PointReader label={label} points={points.map((p, i) => ({ ...p, x: x(i) / width, end: n > 1 ? (x(i) + (x(1) - x(0)) / 2) / width : 1 }))} />}
    </div>
  );
}
