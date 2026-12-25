/**
 * AgentMark, the Device body: the agent's own shape, Depth's glyph (components/agent-glyphs.ts), printed as a halftone
 * of dots. Eight agents, eight shapes, so the roster says who is who with no colour (Nick: "agent shapes brilliant").
 *
 * - The dots (`data-part="matrix"`) are derived from the glyph's own path data, once per shape and grid, so a change to a
 *   glyph changes both worlds. They are ink, straight on the body, with no unlit grid behind them.
 * - Idle prints the shape. Thinking (and reasoning and planning) sends a ring out through it; working (and every other
 *   phase) runs a band across it. Waiting cuts a corner out for a yellow dot: it needs you. Done and Sorry give the shape
 *   up for a dot check and a dot cross, in the green and red state marks.
 * - Motion: one frame loop, only while the agent thinks or works, the mark is on screen and the tab is visible (R4).
 *   Reduced motion holds a still that still says the state: the middle thinned for thinking, fading to the right for
 *   working.
 * - Semantics: `role="img"` named by the agent and the state; `decorative` hides it when the agent is named beside it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMotionDial } from "@/motion";
import { AGENTS, AGENT_STATE_WORDS, type AgentMarkProps, type AgentMarkState } from "@/components/agent-mark";
import { GLYPHS, type GlyphPart } from "@/components/agent-glyphs";

/** The two marks an agent ends on, on the glyphs' 24-unit grid. */
const ENDS = {
  check: [{ el: "path", d: "M4.6 12.8 9.8 18 19.6 6.8", stroke: 4.2 }],
  cross: [{ el: "path", d: "M6 6 18 18M18 6 6 18", stroke: 4.2 }],
} satisfies Record<string, GlyphPart[]>;

type ShapeId = keyof typeof GLYPHS | keyof typeof ENDS;

/** One dot: its place from -1 to 1, and how much of its cell the shape covers. */
type Dot = { x: number; y: number; v: number };

/** Samples per cell, a side. */
const FINE = 6;
const printed = new Map<string, Dot[]>();

/** Paints a shape on a canvas `FINE` pixels to the cell and reads each cell's coverage. Once per shape and grid. */
function print(id: ShapeId, cols: number): Dot[] {
  const key = `${id}:${cols}`;
  const held = printed.get(key);
  if (held) return held;
  const side = cols * FINE;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.scale(side / 24, side / 24);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const parts: readonly GlyphPart[] = id === "check" || id === "cross" ? ENDS[id] : GLYPHS[id];
  for (const p of parts) {
    ctx.save();
    let path = new Path2D();
    if (p.el === "path") path = new Path2D(p.d);
    else if (p.el === "circle") path.arc(p.cx, p.cy, p.r, 0, TAU);
    else if (p.el === "rect") path.roundRect(p.x, p.y, p.width, p.height, p.rx);
    else {
      const [turn, cx, cy] = (p.transform?.match(/-?[\d.]+/g) ?? []).map(Number);
      if (turn !== undefined) {
        ctx.translate(cx!, cy!);
        ctx.rotate((turn * Math.PI) / 180);
        ctx.translate(-cx!, -cy!);
      }
      path.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, TAU);
    }
    if (p.el === "path" && p.stroke !== undefined) {
      ctx.lineWidth = p.stroke;
      ctx.stroke(path);
    } else {
      ctx.fill(path);
      if (p.el === "path" && p.edge !== undefined) {
        ctx.lineWidth = p.edge;
        ctx.stroke(path);
      }
    }
    ctx.restore();
  }
  const { data } = ctx.getImageData(0, 0, side, side);
  const dots: Dot[] = [];
  for (let j = 0; j < cols; j++)
    for (let i = 0; i < cols; i++) {
      let sum = 0;
      for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) sum += data[((j * FINE + b) * side + i * FINE + a) * 4 + 3]!;
      const v = sum / (FINE * FINE * 255);
      /* A sliver of a cell would print as dust. */
      if (v >= 0.18) dots.push({ x: ((i + 0.5) / cols) * 2 - 1, y: ((j + 0.5) / cols) * 2 - 1, v });
    }
  printed.set(key, dots);
  return dots;
}

const TAU = Math.PI * 2;
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** What the shape is doing: how heavily each dot prints, from 0 to 1. `t` is null when it is held still. */
type Look = "idle" | "thinking" | "working" | "waiting" | "done" | "sorry";

const INK: Partial<Record<Look, (d: Dot, t: number | null) => number>> = {
  thinking: (d, t) => 0.08 + 0.92 * (0.5 + 0.5 * Math.cos((Math.hypot(d.x, d.y) - 0.75) * 6.4 - (t ?? 0) * (TAU / 1.6))),
  working: (d, t) => {
    const u = d.x - d.y * 0.35;
    return 0.22 + 0.78 * (t === null ? clamp(0.5 - u * 0.95) : 0.5 + 0.5 * Math.cos(u * 2.4 - t * (TAU / 1.2)));
  },
};

const LOOK: Record<AgentMarkState, Look> = {
  idle: "idle",
  thinking: "thinking",
  reasoning: "thinking",
  planning: "thinking",
  working: "working",
  searching: "working",
  organizing: "working",
  building: "working",
  running: "working",
  writing: "working",
  waiting: "waiting",
  done: "done",
  sorry: "sorry",
};

const TONE: Partial<Record<Look, string>> = { done: "fill-success-mark", sorry: "fill-danger-mark" };

/** The grid for a size: about one dot to 2.2px, and never so fine that the dots run into a grey. */
const gridFor = (px: number) => (px < 24 ? 10 : px < 32 ? 12 : px === 32 ? 16 : Math.max(16, Math.round(px / 2.2)));

const radius = (v: number, m: number, step: number) => step * (0.1 + 0.36 * Math.sqrt(v)) * Math.sqrt(m);
const opacity = (m: number) => 0.35 + 0.65 * m;

/** Seconds between frames: a halftone steps, it does not glide. */
const FRAME = 1 / 24;

/** Device's agent mark: the agent's own shape in dots, and its state in how they print. */
export function AgentMarkDeviceBody({ agent, size = 36, state = "idle", decorative = false, className = "" }: AgentMarkProps) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLSpanElement>(null);
  const group = useRef<SVGGElement>(null);
  const [visible, setVisible] = useState(true);
  const info = AGENTS.find((a) => a.id === agent) ?? AGENTS[0];
  const look = LOOK[state];
  const px = Math.max(16, Math.min(112, Math.round(size)));
  const cols = gridFor(px);
  const step = px / cols;
  const shape: ShapeId = look === "done" ? "check" : look === "sorry" ? "cross" : info.glyph;
  const waiting = look === "waiting";
  const dots = useMemo(() => {
    if (typeof document === "undefined") return [];
    const all = print(shape, cols);
    /* The corner the yellow dot takes. */
    return waiting ? all.filter((d) => Math.hypot(d.x - 0.74, d.y + 0.74) >= 0.5) : all;
  }, [shape, cols, waiting]);
  const ink = INK[look];
  const running = !!ink && !reduced && visible;
  const name = state === "idle" ? info.name : `${info.name}, ${AGENT_STATE_WORDS[state]}`;

  /* Off screen or in a hidden tab, it stops. */
  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState !== "hidden");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e!.isIntersecting;
      update();
    });
    io.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!running || !ink) return;
    const circles = group.current?.children;
    if (!circles) return;
    const paint = (t: number | null) =>
      dots.forEach((d, i) => {
        const m = ink(d, t);
        circles[i]!.setAttribute("r", radius(d.v, m, step).toFixed(2));
        circles[i]!.setAttribute("opacity", opacity(m).toFixed(2));
      });
    const start = performance.now();
    let drawn = -FRAME;
    let id = requestAnimationFrame(function tick(now) {
      const t = (now - start) / 1000;
      if (t - drawn >= FRAME) {
        drawn = t;
        paint(t);
      }
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      paint(null);
    };
  }, [running, ink, dots, step]);

  return (
    <span
      ref={root}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? "true" : undefined}
      data-body="device"
      data-part="matrix"
      data-agent={info.id}
      data-state={state}
      style={{ width: px, height: px }}
      className={"relative inline-grid shrink-0 select-none " + className}
    >
      <svg viewBox={`0 0 ${px} ${px}`} width={px} height={px} aria-hidden="true" focusable="false" className="block overflow-visible">
        {/* Keyed by what is printed, so a new state starts from its own still. */}
        <g ref={group} key={`${shape}-${look}`} className={(TONE[look] ?? "fill-fg") + " forced-colors:fill-[CanvasText]"}>
          {dots.map((d) => {
            const m = ink?.(d, null) ?? 1;
            return (
              <circle
                key={`${d.x},${d.y}`}
                cx={(((d.x + 1) / 2) * px).toFixed(2)}
                cy={(((d.y + 1) / 2) * px).toFixed(2)}
                r={radius(d.v, m, step).toFixed(2)}
                opacity={opacity(m).toFixed(2)}
              />
            );
          })}
        </g>
        {waiting && (
          <circle
            data-status-mark=""
            cx={px * 0.87}
            cy={px * 0.13}
            r={Math.max(2.5, px * 0.115)}
            className="fill-warning-mark stroke-(--status-warning-edge) forced-colors:fill-[Highlight]"
            strokeWidth={1}
          />
        )}
      </svg>
    </span>
  );
}
