/**
 * CrewRun, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): one agent's run on a white paper,
 * worn in the agent's hue. The task and the agent's status, the time it has been at it as the one large figure, the
 * phases it passes through, and each step as it lands.
 *
 * - Colour is light (v1.25): while it works its paper glows in the agent's hue, and amber while it waits on you.
 * - Paper on the grey ground (`matter-paper bg-surface-1 rounded-surface`). The head is the task at the label weight and
 *   a CrewStatus, with the wave in the agent's hue while it works.
 * - The figure is the time you pass (`elapsed`, whole seconds), drawn by CrewFigure: each new second rolls in on the
 *   expressive spring, the one bounce in the part. The part keeps no clock of its own, so it never moves unless you
 *   move it (R4).
 * - The phases are pills: passed ones the grey bubble with a check in success's color, the current one filled with the
 *   agent's hue, later ones muted. A change is a color change on the instant tier.
 * - The steps are a list. A new step rises in on the responsive spring, no bounce, with its detail beside it in the
 *   muted ink ("212 lines", "+12 −3").
 * - One action that applies: Stop while it works, Run again otherwise, a quiet grey block. Escape stops a working run.
 * - Semantics: a group named by the task. The steps are a list; the state is said in a polite status when it changes.
 *   The ticking figure is aria-hidden.
 */
import { Button } from "@/components/button";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { CrewAvatar, CrewFigure, CrewStatus, crewLabel, crewToMarkState, HUE_TINT, type CrewAgent, type CrewState } from "@/components/crew-status";

export type CrewStep = {
  /** A stable key for the step. */
  id: string;
  /** What it did, in words: "Read checkout/pay.tsx". */
  text: ReactNode;
  /** The detail beside it, in the muted ink: "212 lines". */
  detail?: ReactNode;
};

export type CrewRunProps = {
  /** The task, as asked: "Fix checkout retry". It names the card. */
  task: string;
  /** The agent doing it. Its hue fills the current phase and its wave. */
  agent: CrewAgent;
  /** Where the run is. */
  state: CrewState;
  /** Seconds it has been at it. Pass a whole number each second while it works. */
  elapsed: number;
  /** The phases it passes through, in order: ["Plan", "Read", "Edit", "Test"]. */
  phases: string[];
  /** The phase it is in, by index. Past the last one, every phase reads as passed. */
  phase: number;
  /** What it has done so far, oldest first. */
  steps: CrewStep[];
  /** Called by Stop and by Escape while it works. */
  onStop?: () => void;
  /** Called by Run again. */
  onRun?: () => void;
  className?: string;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-none stroke-success stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/** One agent's run on a white paper, in the agent's hue: the time, the phases and each step as it lands. A Flat part. */
export function CrewRun({ task, agent, state, elapsed, phases, phase, steps, onStop, onRun, className = "" }: CrewRunProps) {
  const { reduced } = useMotionDial();
  const rise = useTransition("responsive");
  const working = state === "working";
  const [said, setSaid] = useState("");
  const last = useRef(state);
  useEffect(() => {
    if (last.current === state) return;
    last.current = state;
    setSaid(`${task}: ${state === "working" ? "working" : state === "done" ? "done" : state === "failed" ? "didn't finish" : state}`);
  }, [state, task]);

  return (
    <div
      role="group"
      aria-label={task}
      data-part="paper" data-depth-part="crew-run"
      data-state={state}
      data-lit={working ? agent.hue : state === "waiting" ? "ask" : undefined}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !working) return;
        e.preventDefault();
        e.stopPropagation();
        onStop?.();
      }}
      className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <CrewAvatar agent={agent} size={22} state={crewToMarkState(state)} />
          <span className="grid min-w-0">
            <span className="text-body font-label">{crewLabel(agent)}</span>
            <span className="text-small text-fg-muted">{task}</span>
          </span>
        </span>
        <CrewStatus state={state} hue={agent.hue} />
      </div>

      <div aria-hidden="true">
        <CrewFigure value={clock(elapsed)} unit="elapsed" />
      </div>

      <ol aria-label="Phases" className="m-0 flex list-none flex-wrap gap-1 p-0">
        {phases.map((name, i) => {
          const passed = i < phase;
          const here = i === phase && state !== "done";
          return (
            <li
              key={name}
              aria-current={here ? "step" : undefined}
              className={
                "inline-flex h-7 items-center gap-1.5 rounded-pill px-3 text-small font-label transition-colors duration-(--dur-instant) ease-matter " +
                (here ? HUE_TINT[agent.hue] + " text-fg forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : passed || state === "done" ? "bg-block text-fg" : "bg-block text-fg-muted")
              }
            >
              {(passed || state === "done") && <Check />}
              {name}
            </li>
          );
        })}
      </ol>

      <ul aria-label="Steps" className="m-0 grid min-h-28 list-none content-start gap-0.5 p-0">
        <AnimatePresence initial={false}>
          {steps.map((s) => (
            <motion.li
              key={s.id}
              initial={reduced ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={rise}
              className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-2 py-1 text-body"
            >
              <Check />
              <span className="min-w-0 truncate">{s.text}</span>
              {s.detail && <span className="text-small whitespace-nowrap tabular-nums text-fg-muted">{s.detail}</span>}
            </motion.li>
          ))}
        </AnimatePresence>
        {steps.length === 0 && <li className="py-1 text-body text-fg-muted">Not started yet</li>}
      </ul>

      <div className="flex justify-end">
        <Button size="sm" variant="secondary" type="button" aria-keyshortcuts={working ? "Escape" : undefined} onClick={() => (working ? onStop?.() : onRun?.())}>
          {working ? "Stop" : state === "queued" ? "Run" : "Run again"}
        </Button>
      </div>

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
