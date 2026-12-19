/**
 * CrewStatus, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat, Color and Motion; v1.25): how one agent
 * of a crew says where it is, in words, with a small wave of squares in its own hue while it works. It is the atom of
 * Flat's agent parts (CrewRun, CrewSwarm, CrewApproval, CrewContext, CrewChanges, CrewComposer), which share its hues
 * and its rolling figure.
 *
 * - An agent is data (R7): a crew gives each agent one hue, sky, violet, bubblegum then amber, and the agent keeps it
 *   on its avatar, its bar, its files and its share of the context. A hue is never on chrome, a button or the pop.
 * - The word carries the state (R5), in ink (Queued and Stopped muted), and a small mark beside it shows it (SKILL.md,
 *   Status): an empty ring for Queued, the wave for Working, an amber triangle for Needs you, a green check for Done, a
 *   square for Stopped and a red cross for Didn't finish. Colour is in the mark, never the words.
 * - Work you can watch (R14): only while the state is working, three 3px squares in the agent's hue swell one after
 *   another beside the word. Any other state has no wave, so a quiet screen is still. Reduced motion shows the word
 *   alone.
 * - CrewFigure is the one large figure a crew part holds (`text-figure-lg`, tabular). When its value changes, the new
 *   value rises in on the expressive spring (Flat's 0.28), the one bounce in the part. A value that changes again within
 *   0.6s swaps in place, so a figure fed many times a second never reads blank mid-roll.
 * - Semantics: the status is plain text. The wave is aria-hidden, so a screen reader hears the word alone.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { CheckCircleIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { AGENTS, AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";

/** A crew agent's hue, from Flat's data hues. Give a crew's agents sky, violet, bubblegum then amber, in that order. */
export type CrewHue = "sky" | "violet" | "bubblegum" | "amber";

/** Where a crew agent is. Only working is live. */
export type CrewState = "queued" | "working" | "waiting" | "done" | "stopped" | "failed";

/** One agent of a crew: its name, optional Depth agent id, and the hue it keeps across every part. */
export type CrewAgent = {
  /** Role shown beside the mark’s name, for example "Builder". A matching agent name appears just once. */
  name: string;
  hue: CrewHue;
  /** Optional Depth AgentMark id; defaults from its name or hue. */
  agent?: AgentId;
};

const HUE_AGENT: Record<CrewHue, AgentId> = {
  sky: "crocus",
  violet: "oriel",
  bubblegum: "equinox",
  amber: "dawn",
};

/** Maps a crew hue to a distinct Depth AgentMark id. */
export const hueToAgent = (hue: CrewHue): AgentId => HUE_AGENT[hue];

/** Resolves a CrewAgent to its Depth AgentMark id. */
export function crewAgentId(agent: CrewAgent): AgentId {
  if (agent.agent) return agent.agent;
  const byName = AGENTS.find((a) => a.id === agent.name.toLowerCase());
  return byName ? byName.id : HUE_AGENT[agent.hue];
}

/** Use the same identity as the mark, including for crews that only supply a hue. */
export function crewLabel(agent: CrewAgent): string {
  const id = crewAgentId(agent);
  const { name } = AGENTS.find((a) => a.id === id)!;
  const role = agent.name.trim();
  return !role || role.toLowerCase() === id ? name : `${name} · ${role}`;
}

/** Maps a CrewState to the matching AgentMark state. */
export function crewToMarkState(state: CrewState): AgentMarkState {
  if (state === "working") return "working";
  if (state === "waiting") return "waiting";
  if (state === "done") return "done";
  if (state === "failed") return "sorry";
  return "idle";
}

/** The hue's fill, for an avatar, a bar, a square or a mark. */
export const HUE_FILL: Record<CrewHue, string> = {
  sky: "bg-data-sky",
  violet: "bg-data-violet",
  bubblegum: "bg-data-bubblegum",
  amber: "bg-data-amber",
};

/** The hue as a 22% tint under ink words, for a step or a chip that carries text. */
export const HUE_TINT: Record<CrewHue, string> = {
  sky: "bg-[color-mix(in_oklab,var(--data-sky)_22%,transparent)]",
  violet: "bg-[color-mix(in_oklab,var(--data-violet)_22%,transparent)]",
  bubblegum: "bg-[color-mix(in_oklab,var(--data-bubblegum)_22%,transparent)]",
  amber: "bg-[color-mix(in_oklab,var(--data-amber)_22%,transparent)]",
};

/** The hue's words, for a name or a path set in the agent's own color. */
export const HUE_TEXT: Record<CrewHue, string> = {
  sky: "text-data-sky-text",
  violet: "text-data-violet-text",
  bubblegum: "text-data-bubblegum-text",
  amber: "text-data-amber-text",
};

/** Flat's order for a crew: the first agent is sky, the second violet, then bubblegum and amber. */
export const CREW_ORDER: CrewHue[] = ["sky", "violet", "bubblegum", "amber"];

const WORD: Record<CrewState, string> = {
  queued: "Queued",
  working: "Working",
  waiting: "Needs you",
  done: "Done",
  stopped: "Stopped",
  failed: "Didn't finish",
};

const TONE: Record<CrewState, string> = {
  queued: "text-fg-muted",
  working: "text-fg",
  waiting: "text-fg",
  done: "text-fg",
  stopped: "text-fg-muted",
  failed: "text-fg",
};

/** The state's mark: an empty ring, an amber triangle, a green check, a square, a red cross. Working has the wave instead. */
export function CrewStateMark({ state, size = 14 }: { state: CrewState; size?: number }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "queued") return <StatusIcon status="pending" size={size} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  if (state === "waiting") return <WarningIcon size={size} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "done") return <CheckCircleIcon size={size} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={size} aria-hidden="true" className={cls + "text-danger-mark"} />;
  if (state === "stopped") return <StopIcon size={size} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  return null;
}

/**
 * The wave of squares: three squares in the hue, swelling one after another while the work runs. One frame loop writes
 * each square's transform (React never re-renders for a frame); it lives only while the wave is mounted.
 */
function Wave({ hue }: { hue: CrewHue }) {
  const { reduced } = useMotionDial();
  const squares = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (reduced) return;
    let id = requestAnimationFrame(function tick(now) {
      squares.current.forEach((el, i) => {
        const phase = (now / 1000 - i * 0.12) % 1;
        const swell = Math.max(0, Math.sin(phase * Math.PI * 2));
        if (el) el.style.transform = `scaleY(${(1 + 2.3 * swell).toFixed(3)})`;
      });
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [reduced]);
  if (reduced) return null;
  return (
    <span aria-hidden="true" className="inline-flex h-2.5 items-end gap-0.5">
      {[0, 1, 2].map((i) => (
        <i
          key={i}
          ref={(el) => {
            squares.current[i] = el;
          }}
          className={"block size-[3px] origin-bottom forced-colors:bg-[CanvasText] " + HUE_FILL[hue]}
        />
      ))}
    </span>
  );
}

export type CrewStatusProps = {
  /** Where the agent is. The wave runs only while it is working. */
  state: CrewState;
  /** The agent's hue, for the wave. Default sky. */
  hue?: CrewHue;
  /** Words to say in place of the state's own ("3 working", "All done"). The state still sets the mark and the wave. */
  children?: ReactNode;
  className?: string;
};

/** A crew agent's state in words, with a wave of squares in its hue while it works. A Flat part. */
export function CrewStatus({ state, hue = "sky", children, className = "" }: CrewStatusProps) {
  return (
    <span data-state={state} data-depth-part="crew-status" className={"inline-flex items-center gap-2 text-small font-label whitespace-nowrap " + TONE[state] + " " + className}>
      {state === "working" ? <Wave hue={hue} /> : <CrewStateMark state={state} />}
      {children ?? WORD[state]}
    </span>
  );
}

export type CrewFigureProps = {
  /** The figure as it should read: "0:09", "78%", "4". A change rolls the new value in. */
  value: string;
  /** Muted words after it: "elapsed", "used", "of 6". */
  unit?: ReactNode;
  className?: string;
};

/** The one large figure in a crew part. A new value rises in on the expressive spring; one that changes faster than that swaps in place. */
export function CrewFigure({ value, unit, className = "" }: CrewFigureProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  /* A value that changes again within 0.6s swaps in place: a roll cut short every few frames reads as a blank. */
  const last = useRef({ value, at: 0, roll: false });
  if (last.current.value !== value) {
    const now = performance.now();
    last.current = { value, at: now, roll: now - last.current.at > 600 };
  }
  return (
    <span className={"flex min-w-0 items-baseline gap-2 " + className}>
      <span className="inline-grid overflow-hidden text-figure-lg tabular-nums">
        <motion.span key={value} initial={reduced || !last.current.roll ? false : { y: "0.35em", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={arrive}>
          {value}
        </motion.span>
      </span>
      {unit && <span className="text-small text-fg-muted">{unit}</span>}
    </span>
  );
}

/** An agent's mark: its Depth AgentMark glyph in its traditional Japanese colour. */
export function CrewAvatar({
  agent,
  size = 28,
  state = "idle",
  className = "",
}: {
  agent: CrewAgent;
  size?: number;
  state?: AgentMarkState;
  className?: string;
}) {
  return <AgentMark agent={crewAgentId(agent)} size={size} state={state} decorative className={className} />;
}
