/**
 * AgentStatus, the Depth body (skills/matter-ui/taste/anatomies.md, Crew): where each agent of a crew is, sorted by urgency.
 * The loud thing is the agent that needs you.
 *
 * - Paper on the grey ground. The agent that needs you is the one lifted row (R13): a soft warning fill with its corner nested in the paper (the surface radius less the 8px inset),
 *   no border, its question beside the name (the only semibold name) and Deny and Allow inline, Allow the one primary.
 * - Every other agent is a quiet row: its glyph (the agent's colour is the mark, never text), the name in ink at regular
 *   weight, the activity in grey, the time in grey tabular, and a status icon: a spinner while it works, a tinted check
 *   when done, an empty ring when queued, a square when stopped, a red cross when it didn't finish. The state word leaves
 *   the screen because the icon says it (R5) but stays as text for a screen reader.
 *
 * CrewStateWord and CrewFigure live here as the Depth atoms that the swarm and the run draw with.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { CheckCircleIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { Button, Spinner } from "@/components/button";
import { AgentMark, type AgentMarkState } from "@/components/agent-mark";
import { HUE_FILL, STATE_WORD, crewAgentId, crewLabel, type CrewAgent, type CrewHue, type CrewState } from "@/components/agent-crew";
import type { AgentStatusBodyProps } from "@/components/agent-status";

/* The Depth atoms: the crew parts that draw in Depth (the swarm, the run, the approval) share these marks. */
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

/** The icon that says a state: a spinner while it works, else its mark. The word stays as text for a screen reader. */
export function CrewStateIcon({ state }: { state: CrewState }): ReactNode {
  if (state === "working") return <Spinner size={14} />;
  return <CrewStateMark state={state} />;
}

const TONE: Record<CrewState, string> = {
  queued: "text-fg-muted",
  working: "text-fg",
  waiting: "text-fg",
  done: "text-fg",
  stopped: "text-fg-muted",
  failed: "text-fg",
};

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

export type CrewStateWordProps = {
  /** Where the agent is. The wave runs only while it is working. */
  state: CrewState;
  /** The agent's hue, for the wave. Default sky. */
  hue?: CrewHue;
  /** Words to say in place of the state's own ("3 working", "All done"). The state still sets the mark and the wave. */
  children?: ReactNode;
  className?: string;
};

/** A crew agent's state in words, with a wave of squares in its hue while it works. */
export function CrewStateWord({ state, hue = "sky", children, className = "" }: CrewStateWordProps) {
  return (
    <span data-state={state} className={"inline-flex items-center gap-2 text-small font-label whitespace-nowrap " + TONE[state] + " " + className}>
      {state === "working" ? <Wave hue={hue} /> : <CrewStateMark state={state} />}
      {children ?? STATE_WORD[state]}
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

/** Depth: a crew's roster by urgency on one white paper; the agent that needs you is one lifted row with its question and Deny and Allow. */
export function AgentStatusFlatBody(props: AgentStatusBodyProps) {
  return <CrewRosterFlat data-depth-part="agent-status" {...props} />;
}

/** The roster Depth draws for every part that lists a crew (AgentStatus, ParallelAgents); the caller's `data-depth-part` names the part on the root. */
export function CrewRosterFlat({ className, rows, labelId, said, rowRef, answer, ...root }: AgentStatusBodyProps & { "data-depth-part": string; "data-body"?: string }) {
  return (
    <div {...root} data-body="flat" data-part="paper" className={"matter-paper w-full max-w-md min-w-0 rounded-surface bg-surface-1 p-2 text-fg forced-colors:border " + className}>
      <span id={labelId} className="sr-only">
        Crew
      </span>
      <ul aria-labelledby={labelId} className="m-0 grid list-none gap-0.5 p-0">
        {rows.map((a) => {
          const asking = a.state === "waiting";
          return (
            <li
              key={a.name}
              ref={rowRef(a.name)}
              tabIndex={-1}
              data-state={a.state}
              {...(asking ? { "data-answer": "" } : {})}
              className={"min-w-0 outline-none " + (asking ? "grid gap-2 rounded-[calc(var(--radius-surface)-8px)] bg-warning-fill px-3 py-2.5" : "")}
            >
              <div className={"grid min-w-0 items-center gap-x-2.5 " + (asking ? "grid-cols-[1.375rem_minmax(0,1fr)_auto]" : "min-h-9 grid-cols-[1.375rem_auto_minmax(0,1fr)_auto_1rem] px-3")}>
                <CrewAvatar agent={a} size={22} />
                {asking ? (
                  <>
                    <span className="min-w-0 text-body">
                      <span className="font-label">{crewLabel(a)}</span> <span className="text-fg-muted">{a.question}</span>
                    </span>
                    <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
                    <span className="sr-only">Needs you</span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 truncate text-body">{crewLabel(a)}</span>
                    <span className="min-w-0 truncate text-body text-fg-muted">{a.line}</span>
                    <span className="font-mono text-small tabular-nums whitespace-nowrap text-fg-muted">{a.time}</span>
                    <span className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
                      <CrewStateIcon state={a.state} />
                    </span>
                    <span className="sr-only">{STATE_WORD[a.state]}</span>
                  </>
                )}
              </div>
              {asking && (
                <div role="group" aria-label={`${crewLabel(a)}: ${a.question ?? "needs you"}`} className="-me-2 -mb-1.5 flex justify-end gap-2">
                  <Button size="sm" variant="secondary" type="button" onClick={() => answer(a, "deny")}>
                    Deny
                  </Button>
                  <Button size="sm" variant="primary" type="button" onClick={() => answer(a, "allow")}>
                    Allow
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
