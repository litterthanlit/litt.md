/**
 * AgentShapes, the Device body (after the components repo's Visualizer, Nick, 2026-12-07: "post them on a screen like
 * the visualizer"): the agent's phase drawn as a halftone form on a dot-matrix screen, a tape of ticks under it with
 * the red head on the step the run is on, and the step's sentence and figure printed below.
 *
 * - The screen (`data-part="screen"`): a pale glass with a faint grid of unlit dots over its whole face. The phase lights
 *   dots in the ink, each dot's size the form's density there, so a ring, a sweep or a stack reads as halftone. On the
 *   Silver finish the glass sits in a black bezel (--window-rim); on Screen it is the white face alone.
 * - Eight forms, one per phase: thinking a ring that breathes, searching a band that sweeps a faint field, organizing
 *   four tiles that step round, reasoning two masses in orbit, planning a form that keeps changing its outline,
 *   building three bars that stack, running a wave that travels, writing lines that fill from the left.
 * - The tape (`data-part="tape"`): a tick per step, longer every fifth, and the red head (--signal) on the current
 *   step, which moves to the next on the responsive tier. The figure ("03 / 08") is the object's one figure.
 * - Motion: one frame loop draws the screen while `paused` is false, the part is on screen and the tab is visible; a
 *   new phase fades its form in over the old one. Paused, it holds the frame it is on. It runs while the work does,
 *   never on its own (R4). Under reduced motion it draws one still frame of each phase and nothing fades.
 * - Semantics: role="status" named by the sentence and the step, read once a change; the screen, tape and lettering
 *   are aria-hidden.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionDial } from "@/motion";
import { SHAPE_LINES, type AgentShapePhase, type AgentShapesProps } from "@/components/agent-shapes";

type Field = (x: number, y: number, t: number) => number;

const TAU = Math.PI * 2;
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const bell = (d: number, w: number) => Math.exp(-((d / w) ** 2));
const box = (x: number, y: number, cx: number, cy: number, w: number, h: number) =>
  clamp(1 - Math.max(Math.abs(x - cx) / w, Math.abs(y - cy) / h)) * 6;
const ease = (p: number) => p * p * (3 - 2 * p);

/** Each phase's form: how dense the ink is at (x, y), in a frame from -1 to 1 tall and wider by the screen's aspect. */
const FIELDS: Record<AgentShapePhase, Field> = {
  thinking: (x, y, t) => {
    const d = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const r = 0.56 + 0.04 * Math.sin(t * 2.2);
    return bell(d - r, 0.15) * (0.7 + 0.3 * Math.sin(a * 3 + t * 1.6)) + 0.35 * bell(d - r, 0.42);
  },
  searching: (x, y, t) => {
    const sx = Math.sin(t * 1.3) * 1.25;
    const field = 0.14 * bell(Math.hypot(x * 0.8, y), 0.6);
    return field + bell(x - sx, 0.1) * clamp((0.85 - Math.abs(y)) * 4) * 0.95;
  },
  organizing: (x, y, t) => {
    const k = Math.floor(t / 0.9);
    const p = ease(clamp((t / 0.9 - k) * 1.8));
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const a0 = ((i + k) % 4) * (TAU / 4) + TAU / 8;
      const a = a0 + p * (TAU / 4);
      v = Math.max(v, clamp(box(x, y, Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.22, 0.22)));
    }
    return v;
  },
  reasoning: (x, y, t) => {
    const a = t * 1.4;
    const ax = Math.cos(a) * 0.62;
    const ay = Math.sin(a) * 0.3;
    return clamp(bell(Math.hypot(x - ax, y - ay), 0.3) + bell(Math.hypot(x + ax, y + ay), 0.3)) + 0.12 * bell(Math.abs(y + (x * ay) / (ax || 1)), 0.05);
  },
  planning: (x, y, t) => {
    const d = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const r = 0.5 + 0.13 * Math.cos(5 * a + t * 1.1) + 0.06 * Math.sin(3 * a - t * 0.7);
    return clamp((r - d) * 5) * (0.55 + 0.45 * clamp((r - d) * 3)) + bell(d - r, 0.07) * 0.5;
  },
  building: (x, y, t) => {
    const c = (t % 3.6) / 3.6;
    let v = 0;
    for (let i = 0; i < 3; i++) {
      const p = ease(clamp((c - i * 0.22) * 4));
      const cy = 0.55 - i * 0.5;
      const yy = cy - (1 - p) * 1.6;
      v = Math.max(v, clamp(box(x, y, 0, yy, 0.62 - i * 0.12, 0.17)) * p);
    }
    return v;
  },
  running: (x, y, t) => {
    const w1 = 0.32 * Math.sin(3 * x - t * 3);
    const w2 = 0.18 * Math.sin(5.5 * x + t * 2.2);
    return bell(y - w1, 0.1) + 0.55 * bell(y - w2, 0.08);
  },
  writing: (x, y, t) => {
    const c = (t % 4) / 4;
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const cy = -0.54 + i * 0.36;
      const end = -1.1 + clamp(c * 4 - i) * (i === 3 ? 1.3 : 2.2);
      const word = Math.sin(x * 9 + i * 2) > -0.75 ? 1 : 0.15;
      if (x < end) v = Math.max(v, bell(y - cy, 0.09) * word);
    }
    return v;
  },
};

/* The run starts 1.2s in, so a held form looks mid-work. */
const AHEAD = 1.2;
const FADE = 0.45;

type Paint = (t: number, from: AgentShapePhase | null, mix: number) => void;

function makePaint(canvas: HTMLCanvasElement, phase: AgentShapePhase, cols: number): Paint {
  const ctx = canvas.getContext("2d");
  return (t, from, mix) => {
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const ink = getComputedStyle(canvas).color;
    const step = w / cols;
    const rows = Math.max(1, Math.floor(h / step));
    const oy = (h - rows * step) / 2;
    const aspect = w / h;
    const now = FIELDS[phase];
    const was = from ? FIELDS[from] : null;
    ctx.fillStyle = ink;
    for (let j = 0; j < rows; j++) {
      const py = oy + (j + 0.5) * step;
      const y = (py / h) * 2 - 1;
      for (let i = 0; i < cols; i++) {
        const px = (i + 0.5) * step;
        const x = ((px / w) * 2 - 1) * aspect;
        let v = clamp(now(x, y, t));
        if (was && mix < 1) v = v * mix + clamp(was(x, y, t)) * (1 - mix);
        /* A dither, so a soft edge breaks into dots as a print would. */
        const jitter = (((i * 7 + j * 13) % 5) / 5 - 0.4) * 0.12;
        v = clamp(v + jitter * v);
        ctx.globalAlpha = v < 0.05 ? 0.07 : 0.25 + 0.75 * v;
        const r = v < 0.05 ? step * 0.09 : step * (0.12 + 0.3 * Math.sqrt(v));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
}

const COLS = { sm: 14, md: 48, lg: 64 } as const;
const pad2 = (n: number) => String(n).padStart(2, "0");

/** Device's agent status: the phase as a halftone form on a dot-matrix screen, over a tape with the red head. */
export function AgentShapesDeviceBody({ phase, label, step, steps, paused = false, size = "md", className = "" }: AgentShapesProps) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<Paint | null>(null);
  const clock = useRef(AHEAD);
  const fade = useRef<{ from: AgentShapePhase | null; at: number }>({ from: null, at: 0 });
  const prev = useRef<AgentShapePhase | null>(null);
  const [visible, setVisible] = useState(true);
  const running = !paused && !reduced && visible;
  const sentence = label ?? SHAPE_LINES[phase];
  const counted = step !== undefined && steps !== undefined && steps > 0;
  const said = counted ? `${sentence}, step ${step} of ${steps}` : sentence;
  const cols = COLS[size];

  const frame = () => {
    const f = fade.current;
    const mix = f.from ? clamp((clock.current - f.at) / FADE) : 1;
    paint.current?.(reduced ? AHEAD : clock.current, f.from, ease(mix));
    if (f.from && mix >= 1) f.from = null;
  };

  /* A new phase fades in over the old one; the first is there at once. */
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    paint.current = makePaint(c, phase, cols);
    if (prev.current && prev.current !== phase && !reduced) fade.current = { from: prev.current, at: clock.current };
    else fade.current = { from: null, at: 0 };
    prev.current = phase;
    frame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, cols, reduced]);

  /* Redraws at its new size, even while held. */
  useEffect(() => {
    const c = canvas.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => frame());
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Off screen or in a hidden tab, it stops. */
  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState !== "hidden");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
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
    if (!running) return;
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      clock.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      frame();
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  if (size === "sm") {
    return (
      <div ref={root} role="status" aria-label={said} data-body="device" className={"inline-flex min-w-0 items-center gap-2 " + className}>
        <span data-part="screen" aria-hidden="true" className="grid size-7 shrink-0 overflow-hidden rounded-key bg-surface-1 shadow-(--window-rim)">
          <canvas ref={canvas} className="size-full text-fg" />
        </span>
        <span aria-hidden="true" className="truncate text-small font-title text-fg">
          {sentence}
        </span>
      </div>
    );
  }

  const ticks = counted ? Math.max(steps, 2) * 5 : 40;
  const head = counted ? ((Math.min(step, steps) - 0.5) / steps) * 100 : -1;

  return (
    <div ref={root} role="status" aria-label={said} data-body="device" className={"grid w-full min-w-0 gap-4 " + (size === "lg" ? "max-w-176 " : "max-w-130 ") + className}>
      <div data-part="screen" aria-hidden="true" className="relative aspect-[16/7] min-w-0 overflow-hidden rounded-well [background:var(--slab-glass)] shadow-[var(--window-rim),inset_0_0_0_1px_var(--line)]">
        <canvas ref={canvas} className="absolute inset-0 size-full text-fg" />
      </div>
      <div data-part="tape" aria-hidden="true" className="relative h-6 min-w-0 overflow-hidden">
        <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
        <span className="absolute inset-x-3 inset-y-0 flex items-center justify-between">
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <span key={i} className={"w-px bg-fg-subtle " + (i % 5 === 0 ? "h-2.5 opacity-70" : "h-1.5 opacity-35")} />
          ))}
        </span>
        {head >= 0 && (
          <span
            className="absolute inset-y-0 left-3 right-3 transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none"
            style={{ transform: `translateX(${head}%)` }}
          >
            <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-signal" />
          </span>
        )}
      </div>
      <div aria-hidden="true" className="flex min-w-0 items-end justify-between gap-4 px-1">
        <span className="min-w-0 truncate text-body font-title text-fg">{sentence}</span>
        {counted && (
          <span className="shrink-0 text-fg tabular-nums">
            <span className="text-figure">{pad2(step)}</span>
            <span className="text-body text-fg-muted"> / {pad2(steps)}</span>
          </span>
        )}
      </div>
    </div>
  );
}
