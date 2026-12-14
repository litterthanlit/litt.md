/**
 * AgentShapes, a Flat part with a Device body (worlds/device/agent-shapes.tsx, the Visualizer's dot-matrix screen)
 * (skills/matter-ui/taste/matter-principles.md, Flat; the Flat studies, Agent shapes): one
 * pure 2D geometric Flat mark that follows an agent's run, on a white paper with the step in words and how far along
 * it is.
 *
 * - The paper: white on the grey ground (`matter-paper bg-surface-1 rounded-surface`, no outline and nothing cast). In
 *   it, the mark large, the step as one sentence (the one large thing in words, so no figure competes), and, when
 *   `step` and `steps` are given, how far along as short ink pills with "3 of 8" beside them.
 * - Eight pure 2D Flat marks built strictly from solid pills, circles and rounded squares in Flat's two tones (`--fg`
 *   ink and `--block` grey — zero 3D cubes, zero hairlines, zero shaded faces):
 *   thinking (four radial pills around an ink core), searching (three pill scan tracks with sweeping ink bars),
 *   organizing (2x2 rounded tiles stepping clockwise), reasoning (two opposing pill/circle balance bars),
 *   planning (solid morphing ink form over a grey tile), building (three flat rounded bricks stacking in 2D),
 *   running (four rounded tiles parting and snapping home), writing (three streaming prose pills extending left to right).
 * - Motion: one requestAnimationFrame loop per part writes attributes and transforms on the elements it already has
 *   (React never re-renders for a frame), and sweeps a band of ink across the sentence. It runs only while `paused`
 *   is false, the part is on screen and the tab is visible, which an app ties to its run; paused, it holds the frame
 *   it is on. Every mark starts 1.2s in, so a paused one looks mid-work. It is a status, so it never runs on its own:
 *   it runs while you say the work does (R4).
 * - A new phase: the mark grows in from 82% on the expressive spring (Flat's 0.28) and the sentence rises 4px into
 *   place on the responsive tier; the old mark is gone at once, so one thing moves at a time.
 * - Under reduced motion nothing moves: each mark holds its frame and the sentence stands in the ink.
 * - Semantics: role="status" named by the sentence, so a change is read once; the mark, the sentence and the pills
 *   are aria-hidden, and "3 of 8" is part of the name when there are steps.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { AgentShapesDeviceBody } from "@/worlds/device/agent-shapes";

export type AgentShapePhase = "thinking" | "searching" | "organizing" | "reasoning" | "planning" | "building" | "running" | "writing";

/** The phases in the order an agent usually passes through them. */
export const AGENT_SHAPE_PHASES: AgentShapePhase[] = ["thinking", "searching", "organizing", "reasoning", "planning", "building", "running", "writing"];

/** Each phase's own word, for a picker or a log. */
export const SHAPE_WORDS: Record<AgentShapePhase, string> = {
  thinking: "Thinking",
  searching: "Searching",
  organizing: "Organizing",
  reasoning: "Reasoning",
  planning: "Planning",
  building: "Building",
  running: "Running",
  writing: "Writing",
};

/** Each phase's sentence, used when `label` is left out. */
export const SHAPE_LINES: Record<AgentShapePhase, string> = {
  thinking: "Thinking it through",
  searching: "Searching your sources",
  organizing: "Organizing the results",
  reasoning: "Weighing the approaches",
  planning: "Planning the changes",
  building: "Building the project",
  running: "Running the tests",
  writing: "Drafting the answer",
};

export type AgentShapesProps = {
  /** What the agent is doing, which picks the mark. */
  phase: AgentShapePhase;
  /** The step in one sentence ("Searching 12 sources"), in place of the phase's own. It names the status too. */
  label?: string;
  /** Which step the run is on, from 1. With `steps`, it draws how far along it is. */
  step?: number;
  /** How many steps the run has. */
  steps?: number;
  /** Holds the frame it is on. Tie it to your run, so it moves only while the work does. */
  paused?: boolean;
  /** sm fits inline inside a toolbar or popover (a 28px mark in one row); md fits a card (76px); lg stands alone (120px). */
  size?: "sm" | "md" | "lg";
  className?: string;
};

/* ----------------------------------------------------------------- time and easing */

/** How far into its run a mark starts, in seconds, so it never paints at rest. */
const AHEAD = 1.2;

/** A CSS cubic-bezier, solved for x by Newton's method then bisection. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  const slope = (a: number, b: number, t: number) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = slope(x1, x2, t);
      if (Math.abs(d) < 1e-6) break;
      t -= (at(x1, x2, t) - x) / d;
    }
    if (t < 0 || t > 1 || Math.abs(at(x1, x2, t) - x) > 1e-4) {
      let lo = 0;
      let hi = 1;
      t = x;
      for (let i = 0; i < 24; i++) {
        if (at(x1, x2, t) < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return at(y1, y2, t);
  };
}
const EASE_IO = bezier(0.77, 0, 0.175, 1);

/** Where a looping animation of `ms` is at time `t` (seconds), shifted on by `shift` of a loop, from 0 to 1. */
const cycle = (t: number, ms: number, shift = 0) => ((((t * 1000) / ms + shift) % 1) + 1) % 1;

/** Keyframes: stops of [at, ...values], eased within each interval as CSS does. */
function keys(p: number, stops: number[][], ease = EASE_IO): number[] {
  let i = 0;
  while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
  const [a, ...from] = stops[i];
  const [b, ...to] = stops[i + 1];
  const k = b === a ? 1 : ease(Math.min(1, Math.max(0, (p - a) / (b - a))));
  return from.map((v, j) => v + (to[j] - v) * k);
}

/* ----------------------------------------------------------------- pure 2D Flat shapes */

const NS = "http://www.w3.org/2000/svg";
/** Draws the mark at a time in seconds. */
type Draw = (t: number) => void;
type Build = (host: HTMLElement) => Draw;

const INK = "var(--fg)";
const BLOCK = "var(--block)";

function svgIn(host: HTMLElement): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg") as SVGSVGElement;
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("fill", "none");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "size-full overflow-visible");
  host.replaceChildren(svg);
  return svg;
}

function el(parent: Element, tag: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(NS, tag) as SVGElement;
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent.appendChild(e);
  return e;
}

const set = (e: Element, name: string, value: string) => {
  if (e.getAttribute(name) !== value) e.setAttribute(name, value);
};

const SHAPES: Record<AgentShapePhase, Build> = {
  // Four solid rounded pills breathing around a crisp ink core, turning gently.
  thinking(host) {
    const svg = svgIn(host);
    const spin = el(svg, "g", {});
    const pills = [0, 90, 180, 270].map((deg, i) => {
      const arm = el(spin, "g", { transform: `rotate(${deg} 16 16)` });
      return el(arm, "rect", {
        x: 13.75,
        y: 2,
        width: 4.5,
        height: 8.5,
        rx: 2.25,
        fill: i === 0 ? INK : BLOCK,
      });
    });
    el(svg, "circle", { cx: 16, cy: 16, r: 3.5, fill: INK });
    return (t) => {
      set(spin, "transform", `rotate(${(cycle(t, 7200) * 360).toFixed(2)} 16 16)`);
      pills.forEach((pill, i) => {
        const [h, y] = keys(cycle(t, 1600, i / 4), [
          [0, 6.2, 4.3],
          [0.5, 9.6, 1.4],
          [1, 6.2, 4.3],
        ]);
        set(pill, "height", h.toFixed(2));
        set(pill, "y", y.toFixed(2));
      });
    };
  },

  // Three horizontal grey pill tracks with bold ink pills sweeping across in turn.
  searching(host) {
    const svg = svgIn(host);
    const rows = [5, 13.5, 22];
    const bars = rows.map((y, i) => {
      el(svg, "rect", { x: 2.5, y, width: 27, height: 5, rx: 2.5, fill: BLOCK });
      const w = i === 1 ? 13 : 10;
      return {
        w,
        maxX: 29.5 - w,
        el: el(svg, "rect", { x: 2.5, y, width: w, height: 5, rx: 2.5, fill: INK }),
      };
    });
    return (t) => {
      bars.forEach((bar, i) => {
        const [u] = keys(cycle(t, 1900, i * 0.28), [
          [0, 0],
          [0.5, 1],
          [1, 0],
        ]);
        const x = 2.5 + (bar.maxX - 2.5) * u;
        set(bar.el, "x", x.toFixed(2));
      });
    };
  },

  // Four solid 2x2 rounded squares stepping cleanly clockwise — pure 2D flat sorting.
  organizing(host) {
    const svg = svgIn(host);
    const slots = [
      [4, 4],
      [17.5, 4],
      [17.5, 17.5],
      [4, 17.5],
    ];
    const tiles = slots.map(([x, y], i) =>
      el(svg, "rect", { x, y, width: 10.5, height: 10.5, rx: 3, fill: i === 0 ? INK : BLOCK }),
    );
    const STEP_STOPS = [
      [0, 0],
      [0.14, 0],
      [0.25, 1],
      [0.39, 1],
      [0.5, 2],
      [0.64, 2],
      [0.75, 3],
      [0.89, 3],
      [1, 4],
    ];
    return (t) => {
      const [pos] = keys(cycle(t, 3600), STEP_STOPS);
      tiles.forEach((tile, i) => {
        const at = (i + pos) % 4;
        const a = Math.floor(at);
        const b = (a + 1) % 4;
        const f = at - a;
        const x = slots[a][0] + (slots[b][0] - slots[a][0]) * f;
        const y = slots[a][1] + (slots[b][1] - slots[a][1]) * f;
        set(tile, "x", x.toFixed(2));
        set(tile, "y", y.toFixed(2));
      });
    };
  },

  // Two opposing pill-and-circle rows trading width cleanly like weighing two options.
  reasoning(host) {
    const svg = svgIn(host);
    const topBar = el(svg, "rect", { x: 2.5, y: 6.5, width: 17, height: 7.5, rx: 3.75, fill: INK });
    const topDot = el(svg, "circle", { cx: 25.75, cy: 10.25, r: 3.75, fill: BLOCK });
    const botDot = el(svg, "circle", { cx: 6.25, cy: 21.75, r: 3.75, fill: INK });
    const botBar = el(svg, "rect", { x: 12.5, y: 18, width: 17, height: 7.5, rx: 3.75, fill: BLOCK });
    return (t) => {
      const [u] = keys(cycle(t, 2200), [
        [0, 0],
        [0.5, 1],
        [1, 0],
      ]);
      const topW = 10 + 9.5 * u;
      const botW = 19.5 - 9.5 * u;
      set(topBar, "width", topW.toFixed(2));
      set(topDot, "cx", (2.5 + topW + 6.25).toFixed(2));
      set(botBar, "width", botW.toFixed(2));
      set(botBar, "x", (29.5 - botW).toFixed(2));
      set(botDot, "cx", (29.5 - botW - 6.25).toFixed(2));
    };
  },

  // Solid 2D Flat form morphing cleanly between circle and rounded square over a quiet grey tile.
  planning(host) {
    const svg = svgIn(host);
    const back = el(svg, "rect", { x: 4, y: 4, width: 24, height: 24, rx: 6, fill: BLOCK });
    const front = el(svg, "rect", { x: 9, y: 9, width: 14, height: 14, rx: 7, fill: INK });
    const MORPH = [
      [0, 0.5, 0, 1],
      [0.25, 0.24, 90, 0.92],
      [0.5, 0.2, 180, 0.86],
      [0.75, 0.24, 270, 0.92],
      [1, 0.5, 360, 1],
    ];
    return (t) => {
      const [r1, deg1, s1] = keys(cycle(t, 3000, 0.15), MORPH);
      const [r2, deg2, s2] = keys(cycle(t, 3000), MORPH);
      set(back, "rx", (r1 * 24).toFixed(2));
      set(back, "transform", `rotate(${deg1.toFixed(2)} 16 16) translate(16 16) scale(${s1.toFixed(3)}) translate(-16 -16)`);
      set(front, "rx", (r2 * 14).toFixed(2));
      set(front, "transform", `rotate(${(-deg2).toFixed(2)} 16 16) translate(16 16) scale(${s2.toFixed(3)}) translate(-16 -16)`);
    };
  },

  // Three bold 2D flat bricks dropping onto one stack, holding solid, then lifting cleanly.
  building(host) {
    const svg = svgIn(host);
    const rows = [
      { y: 21.5, fill: BLOCK, start: 0.0 },
      { y: 13.5, fill: BLOCK, start: 0.16 },
      { y: 5.5, fill: INK, start: 0.32 },
    ];
    const bricks = rows.map((row) => ({
      ...row,
      el: el(svg, "rect", { x: 4.5, y: row.y, width: 23, height: 6, rx: 3, fill: row.fill }),
    }));
    return (t) => {
      bricks.forEach((b) => {
        const [lift, scaleX, op] = keys(cycle(t, 2800, 1 - b.start), [
          [0, 3.8, 0.86, 0.45],
          [0.24, 0, 1, 1],
          [0.72, 0, 1, 1],
          [0.9, 3.8, 0.86, 0.45],
          [1, 3.8, 0.86, 0.45],
        ]);
        set(
          b.el,
          "transform",
          `translate(16 ${(b.y + 3 - lift).toFixed(2)}) scale(${scaleX.toFixed(3)} 1) translate(-16 ${(-b.y - 3).toFixed(2)})`,
        );
        set(b.el, "opacity", op.toFixed(2));
      });
    };
  },

  // Four solid 2x2 tiles parting crisply toward the corners and snapping home in turn.
  running(host) {
    const svg = svgIn(host);
    const tile = 9.5;
    const at = [5.25, 17.25];
    const TILES = [
      { x: at[0], y: at[0], fx: -1, fy: -1, turn: 0 },
      { x: at[1], y: at[0], fx: 1, fy: -1, turn: 1 },
      { x: at[1], y: at[1], fx: 1, fy: 1, turn: 2 },
      { x: at[0], y: at[1], fx: -1, fy: 1, turn: 3 },
    ];
    const rects = TILES.map((d, i) => ({
      d,
      r: el(svg, "rect", { x: d.x, y: d.y, width: tile, height: tile, rx: 3, fill: i === 2 ? INK : BLOCK }),
    }));
    const ASSEMBLE = [
      [0, 0, 1],
      [0.24, 0, 1],
      [0.54, 1, 0.82],
      [0.66, 1, 0.82],
      [1, 0, 1],
    ];
    return (t) => {
      for (const { d, r } of rects) {
        const [out, s] = keys(cycle(t, 2000, d.turn / 4), ASSEMBLE);
        const cx = d.x + tile / 2 + d.fx * 2.4 * out;
        const cy = d.y + tile / 2 + d.fy * 2.4 * out;
        set(
          r,
          "transform",
          `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${s.toFixed(3)}) translate(${(-d.x - tile / 2).toFixed(2)} ${(-d.y - tile / 2).toFixed(2)})`,
        );
      }
    };
  },

  // Three left-aligned prose pills extending left to right, with the active line in full ink.
  writing(host) {
    const svg = svgIn(host);
    const specs = [
      { y: 5.5, maxW: 25, fill: BLOCK, shift: 0 },
      { y: 13.5, maxW: 21, fill: BLOCK, shift: 0.16 },
      { y: 21.5, maxW: 16, fill: INK, shift: 0.32 },
    ];
    const lines = specs.map((s) => ({
      ...s,
      el: el(svg, "rect", { x: 3.5, y: s.y, width: s.maxW, height: 5, rx: 2.5, fill: s.fill }),
    }));
    return (t) => {
      lines.forEach((ln) => {
        const [u] = keys(cycle(t, 2200, 1 - ln.shift), [
          [0, 0.28],
          [0.45, 1],
          [0.78, 1],
          [1, 0.28],
        ]);
        set(ln.el, "width", (ln.maxW * u).toFixed(2));
      });
    };
  },
};

/* ----------------------------------------------------------------- AgentShapes */

const GLYPH = { sm: 28, md: 76, lg: 120 } as const;

/** One pure 2D Flat geometric mark following an agent's run, with the step in words and how far along it is. A Flat part. */
/** The agent's phase as a mark: Flat's pure 2D marks on paper, or under Device the Visualizer's dot-matrix screen. */
export function AgentShapes(props: AgentShapesProps) {
  const Body = byWorld(useMaterial(), { press: AgentShapesFlatBody, device: AgentShapesDeviceBody });
  return <Body {...props} />;
}

function AgentShapesFlatBody({ phase, label, step, steps, paused = false, size = "md", className = "" }: AgentShapesProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const settle = useTransition("responsive");
  const root = useRef<HTMLDivElement>(null);
  const glyph = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const draw = useRef<Draw | null>(null);
  const clock = useRef(AHEAD);
  const seen = useRef(false);
  const [visible, setVisible] = useState(true);
  const running = !paused && !reduced && visible;
  const sentence = label ?? SHAPE_LINES[phase];
  const counted = step !== undefined && steps !== undefined && steps > 0;
  const said = counted ? `${sentence}, step ${step} of ${steps}` : sentence;
  const px = GLYPH[size];

  /* Builds the phase's mark and draws its first frame, already mid-work, before it paints. */
  useLayoutEffect(() => {
    const host = glyph.current;
    if (!host) return;
    const d = SHAPES[phase](host);
    d(clock.current);
    draw.current = d;
    return () => {
      draw.current = null;
    };
  }, [phase, px]);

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

  /* One loop: the mark, and a band of ink across the sentence. */
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      clock.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw.current?.(clock.current);
      if (line.current) line.current.style.backgroundPosition = `${(100 - cycle(clock.current, 2000) * 200).toFixed(2)}% 0`;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);

  /* The first phase is there at once; every later one arrives. */
  const fresh = seen.current && !reduced;
  useEffect(() => {
    seen.current = true;
  }, []);

  const sweepTextClass = reduced
    ? " text-fg"
    : " bg-[linear-gradient(90deg,var(--fg-muted)_0%,var(--fg-muted)_40%,var(--fg)_50%,var(--fg-muted)_60%,var(--fg-muted)_100%)] bg-size-[200%_100%] bg-clip-text text-transparent [background-position:100%_0] forced-colors:bg-none forced-colors:text-[CanvasText]";

  if (size === "sm") {
    return (
      <div
        ref={root}
        role="status"
        aria-label={said} data-depth-part="agent-shapes" data-phase={phase} data-size={size}
        className={
          "matter-paper flex w-full min-w-0 items-center gap-3 rounded-[calc(var(--radius-surface)-8px)] bg-surface-1 px-3 py-2 text-fg select-none forced-colors:border " +
          className
        }
      >
        <motion.span
          key={phase}
          ref={glyph}
          aria-hidden="true"
          initial={fresh ? { scale: 0.86, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={arrive}
          className="relative block shrink-0 forced-colors:[forced-color-adjust:none]"
          style={{ width: px, height: px }}
        />
        <motion.span
          key={sentence}
          ref={line}
          aria-hidden="true"
          initial={fresh ? { y: 2, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={settle}
          className={"block min-w-0 flex-1 truncate text-small font-title" + sweepTextClass}
        >
          {sentence}
        </motion.span>
        {counted && (
          <span aria-hidden="true" className="flex shrink-0 items-center gap-2">
            <span className="grid w-14 gap-0.5" style={{ gridTemplateColumns: `repeat(${steps}, minmax(0, 1fr))` }}>
              {Array.from({ length: steps }, (_, i) => (
                <span key={i} className="h-1 overflow-hidden rounded-pill bg-block forced-colors:border">
                  <span
                    className={
                      "block h-full origin-left rounded-pill bg-fg transition-transform duration-(--dur-responsive) ease-responsive forced-colors:bg-[CanvasText] " +
                      (i < step ? "scale-x-100" : "scale-x-0")
                    }
                  />
                </span>
              ))}
            </span>
            <span className="text-small whitespace-nowrap text-fg-muted tabular-nums">
              {step} of {steps}
            </span>
          </span>
        )}
      </div>
    );
  }

  const lg = size === "lg";
  return (
    <div
      ref={root}
      role="status"
      aria-label={said} data-depth-part="agent-shapes" data-phase={phase} data-size={size}
      className={
        "matter-paper grid w-full min-w-0 grid-cols-1 justify-items-center rounded-surface bg-surface-1 text-fg select-none forced-colors:border " +
        (lg ? "max-w-lg gap-4 px-6 pt-8 pb-6 sm:px-8 sm:pt-9" : "max-w-xs gap-3.5 px-5 pt-5 pb-4.5") +
        " " +
        className
      }
    >
      <motion.span
        key={phase}
        ref={glyph}
        aria-hidden="true"
        initial={fresh ? { scale: 0.82, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={arrive}
        className="relative block shrink-0 forced-colors:[forced-color-adjust:none]"
        style={{ width: px, height: px }}
      />
      <motion.span
        key={sentence}
        ref={line}
        aria-hidden="true"
        initial={fresh ? { y: 4, opacity: 0 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={settle}
        className={"block max-w-full truncate " + (lg ? "text-figure" : "text-body font-label") + sweepTextClass}
      >
        {sentence}
      </motion.span>
      {counted && (
        <span aria-hidden="true" className={"grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 " + (lg ? "max-w-xs" : "")}>
          <span className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps}, minmax(0, 1fr))` }}>
            {Array.from({ length: steps }, (_, i) => (
              <span key={i} className="h-1.5 overflow-hidden rounded-pill bg-block forced-colors:border">
                <span
                  className={
                    "block h-full origin-left rounded-pill bg-fg transition-transform duration-(--dur-responsive) ease-responsive forced-colors:bg-[CanvasText] " +
                    (i < step ? "scale-x-100" : "scale-x-0")
                  }
                />
              </span>
            ))}
          </span>
          <span className="text-small whitespace-nowrap text-fg-muted tabular-nums">
            {step} of {steps}
          </span>
        </span>
      )}
    </div>
  );
}
