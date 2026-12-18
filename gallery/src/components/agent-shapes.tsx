/**
 * AgentShapes, a Depth part with a Device body (worlds/device/agent-shapes.tsx, the Visualizer's dot-matrix screen)
 * (skills/matter-ui/taste/matter-principles.md, Flat): an agent's current phase shown with Depth's AgentMark on white
 * paper, with the step in words and how far along it is.
 *
 * - Under Depth, each phase pairs with its AgentMark (or an explicit `agent` prop) in its traditional Japanese colour,
 *   switching between idle, thinking and working as the run moves.
 * - Under Device, AgentShapesDeviceBody renders the dot-matrix halftone screen unchanged.
 * - A new phase: the mark grows in from 82% on the expressive spring (Flat's 0.28) and the sentence rises 4px into
 *   place on the responsive tier.
 * - Under reduced motion nothing moves: the mark holds still and the sentence stands in the ink.
 * - Semantics: role="status" named by the sentence, so a change is read once; the mark, the sentence and the pills
 *   are aria-hidden, and "3 of 8" is part of the name when there are steps.
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";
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

const PHASE_AGENT: Record<AgentShapePhase, AgentId> = {
  thinking: "vesper",
  searching: "crocus",
  organizing: "oriel",
  reasoning: "admiral",
  planning: "dawn",
  building: "rill",
  running: "moss",
  writing: "equinox",
};

export type AgentShapesProps = {
  /** What the agent is doing, which picks the mark and sentence. */
  phase: AgentShapePhase;
  /** Optional Depth AgentMark id to show across every phase; defaults from `phase`. */
  agent?: "vesper" | "oriel" | "rill" | "admiral" | "crocus" | "moss" | "dawn" | "equinox";
  /** The step in one sentence ("Searching 12 sources"), in place of the phase's own. It names the status too. */
  label?: string;
  /** Which step the run is on, from 1. With `steps`, it draws how far along it is. */
  step?: number;
  /** How many steps the run has. */
  steps?: number;
  /** Holds the mark at idle. Tie it to your run, so it moves only while the work does. */
  paused?: boolean;
  /** sm fits inline inside a toolbar or popover (a 28px mark in one row); md fits a card (64px); lg stands alone (96px). */
  size?: "sm" | "md" | "lg";
  className?: string;
};

const GLYPH = { sm: 28, md: 64, lg: 96 } as const;
const cycle = (t: number, ms: number) => ((((t * 1000) / ms) % 1) + 1) % 1;

/** The agent's phase as a mark: Depth's AgentMark on paper, or under Device the Visualizer's dot-matrix screen. */
export function AgentShapes(props: AgentShapesProps) {
  const Body = byWorld(useMaterial(), { press: AgentShapesFlatBody, device: AgentShapesDeviceBody });
  return <Body {...props} />;
}

function AgentShapesFlatBody({ phase, agent, label, step, steps, paused = false, size = "md", className = "" }: AgentShapesProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const settle = useTransition("responsive");
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const clock = useRef(1.2);
  const seen = useRef(false);
  const [visible, setVisible] = useState(true);
  const running = !paused && !reduced && visible;
  const sentence = label ?? SHAPE_LINES[phase];
  const counted = step !== undefined && steps !== undefined && steps > 0;
  const said = counted ? `${sentence}, step ${step} of ${steps}` : sentence;
  const px = GLYPH[size];
  const markAgent = agent ?? PHASE_AGENT[phase];
  const markState: AgentMarkState = paused
    ? "idle"
    : phase === "thinking" || phase === "reasoning" || phase === "planning"
      ? "thinking"
      : "working";

  /* Off screen or in a hidden tab, the text sweep stops. */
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
      if (line.current) line.current.style.backgroundPosition = `${(100 - cycle(clock.current, 2000) * 200).toFixed(2)}% 0`;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);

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
        aria-label={said}
        data-depth-part="agent-shapes"
        data-phase={phase}
        data-size={size}
        className={
          "matter-paper flex w-full min-w-0 items-center gap-3 rounded-[calc(var(--radius-surface)-8px)] bg-surface-1 px-3 py-2 text-fg select-none forced-colors:border " +
          className
        }
      >
        <motion.span
          key={`${phase}-${markAgent}`}
          aria-hidden="true"
          initial={fresh ? { scale: 0.86, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={arrive}
          className="relative grid shrink-0 place-items-center"
        >
          <AgentMark agent={markAgent} size={px} state={markState} decorative />
        </motion.span>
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
      aria-label={said}
      data-depth-part="agent-shapes"
      data-phase={phase}
      data-size={size}
      className={
        "matter-paper grid w-full min-w-0 grid-cols-1 justify-items-center rounded-surface bg-surface-1 text-fg select-none forced-colors:border " +
        (lg ? "max-w-lg gap-4 px-6 pt-8 pb-6 sm:px-8 sm:pt-9" : "max-w-xs gap-3.5 px-5 pt-5 pb-4.5") +
        " " +
        className
      }
    >
      <motion.span
        key={`${phase}-${markAgent}`}
        aria-hidden="true"
        initial={fresh ? { scale: 0.82, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={arrive}
        className="relative grid shrink-0 place-items-center"
      >
        <AgentMark agent={markAgent} size={px} state={markState} decorative />
      </motion.span>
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
