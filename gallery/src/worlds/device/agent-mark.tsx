/**
 * AgentMark, the Device body (after the components repo's Visualizer, Nick, 2026-12-07: "post them on a screen like the
 * visualizer"): the agent's mark drawn as a halftone form on a small dot-matrix screen.
 *
 * - The screen (`data-part="screen"`): a pale glass, square, with a faint grid of unlit dots over its whole face. The state
 *   lights dots in the ink, each dot's size the form's density there, so a ring, a sweep or a stack reads as halftone. On
 *   the Silver finish the glass sits in a black bezel (--window-rim). The agent is named by the accessible label, not
 *   by colour: Device has no agent hues.
 * - Eight forms: thinking a ring that breathes, searching a band that sweeps a faint field, organizing four tiles that
 *   step round, reasoning two masses in orbit, planning a form that keeps changing its outline, building three bars that
 *   stack, running a wave that travels, writing lines that fill from the left. `working` draws the running wave. Idle,
 *   waiting, done and sorry hold one still frame (thinking, organizing, writing, reasoning).
 * - Motion: one frame loop draws the screen while the state is a live one (thinking, working or a phase), the part is on
 *   screen and the tab is visible; a new state fades its form in over the old one. It runs while the work does, never on
 *   its own (R4). Under reduced motion it draws one still frame and nothing fades.
 * - Semantics: `role="img"` named by the agent and the state; `decorative` hides it when the agent is named beside it.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionDial } from "@/motion";
import { AGENTS, AGENT_STATE_WORDS, type AgentMarkProps, type AgentMarkState } from "@/components/agent-mark";

/** A form the screen can draw: the eight phases an agent passes through. */
type AgentShapePhase = "thinking" | "searching" | "organizing" | "reasoning" | "planning" | "building" | "running" | "writing";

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

/** The form each state draws, and whether it moves. A state with no form of its own holds one still frame. */
const FORM: Record<AgentMarkState, AgentShapePhase> = {
  idle: "thinking",
  thinking: "thinking",
  working: "running",
  waiting: "organizing",
  done: "writing",
  sorry: "reasoning",
  searching: "searching",
  organizing: "organizing",
  reasoning: "reasoning",
  planning: "planning",
  building: "building",
  running: "running",
  writing: "writing",
};
const STILL = new Set<AgentMarkState>(["idle", "waiting", "done", "sorry"]);

/** Device's agent mark: the state as a halftone form on a small dot-matrix screen. */
export function AgentMarkDeviceBody({ agent, size = 36, state = "idle", decorative = false, className = "" }: AgentMarkProps) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<Paint | null>(null);
  const clock = useRef(AHEAD);
  const fade = useRef<{ from: AgentShapePhase | null; at: number }>({ from: null, at: 0 });
  const prev = useRef<AgentShapePhase | null>(null);
  const [visible, setVisible] = useState(true);
  const live = !STILL.has(state);
  const running = live && !reduced && visible;
  const form = FORM[state];
  const px = Math.max(16, Math.min(112, Math.round(size)));
  const cols = Math.max(8, Math.round(px / 3));
  const info = AGENTS.find((a) => a.id === agent) ?? AGENTS[0];
  const name = state === "idle" ? info.name : `${info.name}, ${AGENT_STATE_WORDS[state]}`;

  const frame = () => {
    const f = fade.current;
    const mix = f.from ? clamp((clock.current - f.at) / FADE) : 1;
    paint.current?.(reduced || !live ? AHEAD : clock.current, f.from, ease(mix));
    if (f.from && mix >= 1) f.from = null;
  };

  /* A new form fades in over the old one; the first is there at once. */
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    paint.current = makePaint(c, form, cols);
    if (prev.current && prev.current !== form && !reduced) fade.current = { from: prev.current, at: clock.current };
    else fade.current = { from: null, at: 0 };
    prev.current = form;
    frame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, cols, reduced, live]);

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

  return (
    <span
      ref={root}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? "true" : undefined}
      data-body="device"
      data-part="screen"
      data-agent={info.id}
      data-state={state}
      style={{ width: px, height: px }}
      className={"relative inline-grid shrink-0 overflow-hidden rounded-key [background:var(--slab-glass)] shadow-[var(--window-rim),inset_0_0_0_1px_var(--line)] select-none " + className}
    >
      <canvas ref={canvas} aria-hidden="true" className="size-full text-fg" />
    </span>
  );
}
