/**
 * Crew (ParallelAgents), the Depth body (skills/matter-ui/taste/anatomies.md, Crew): a crew by urgency on one white paper.
 * The loud thing is the agent that needs you.
 *
 * - Every agent keeps its own mark, and the mark says where it is: it moves while it works, carries a small green check
 *   when done and a yellow ring when it needs you. The words say it too.
 * - What needs you goes first, on the paper itself with no fill: the question in ink and its own Deny and Allow. Two or
 *   more asking stack, oldest first, split by a hairline, and only the first Allow is primary. A Deny or Allow says whose
 *   it is ("Deny Equinox").
 * - The others are quiet rows under a hairline. Only when more than five others are there do they fold into one grey line.
 * - No bars, no figure, no head, no times.
 * - Semantics: a group named "Crew". The others are a list named "Agents". Each asking agent is a group named for its
 *   question. A decision, and an agent that finishes or fails, is said in a polite status; focus goes to the next agent
 *   that asks, else to the list (or to the fold).
 *
 * The mark a Depth Run draws with (CrewFace) lives here too.
 */
import { useId, useState } from "react";
import { ChevronRightIcon, StatusIcon, StopIcon } from "@/components/icons";
import { Button } from "@/components/button";
import { AGENTS, AgentMark, type AgentId } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow, type CrewState, type CrewAgent } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

/** How many others are listed in full; with more, they fold into one line. */
const FOLD_OVER = 5;

/** An agent's own mark in a 38px place, playing where it is, with a check, a cross or a square at its corner once it has ended. */
export function CrewFace({ agent, state, size = 28 }: { agent: AgentId; state: CrewState; size?: number }) {
  return (
    <span aria-hidden="true" className="relative grid size-9.5 shrink-0 place-items-center">
      <AgentMark agent={agent} size={size} state={state === "working" || state === "waiting" ? state : "idle"} decorative />
      {(state === "done" || state === "failed" || state === "stopped") && (
        <span data-crew-badge="" className="absolute right-0 bottom-0.5 grid place-items-center rounded-pill bg-surface-1 p-px">
          {state === "stopped" ? (
            <StopIcon size={13} className="text-fg-subtle forced-colors:text-[CanvasText]" />
          ) : (
            <StatusIcon status={state} size={14} className={(state === "done" ? "text-done-mark" : "text-danger-mark") + " forced-colors:text-[CanvasText]"} />
          )}
        </span>
      )}
    </span>
  );
}

/** A crew agent's own mark, small, beside its words in another part. */
export function CrewMark({ agent, size, className }: { agent: CrewAgent; size: number; className?: string }) {
  return <AgentMark agent={crewAgentId(agent)} size={size} decorative className={className} />;
}

/** The name in ink and the role in grey. */
function Who({ agent, strong = false }: { agent: CrewRow; strong?: boolean }) {
  const { name } = AGENTS.find((a) => a.id === crewAgentId(agent))!;
  const role = crewLabel(agent).slice(name.length);
  return (
    <span className="block min-w-0 text-body wrap-anywhere">
      <span className={strong ? "font-title" : "font-label"}>{name}</span>
      {role && <span className="text-fg-muted">{role}</span>}
    </span>
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the grey line says: the agent's own words, led by the state when an agent did not finish or was stopped. */
function words({ state, line }: CrewRow): string {
  if (!line) return STATE_WORD[state];
  return state === "failed" || (state === "stopped" && line !== "Denied") ? `${STATE_WORD[state]} · ${line}` : line;
}

function Row({ agent }: { agent: CrewRow }) {
  return (
    <li data-state={agent.state} className="flex min-h-10.5 min-w-0 items-center gap-3">
      <CrewFace agent={crewAgentId(agent)} state={agent.state} />
      <span className="min-w-0">
        <Who agent={agent} />
        <span className="block min-w-0 text-body text-fg-muted wrap-anywhere">
          {words(agent)}
          <span className="sr-only">, {STATE_WORD[agent.state]}</span>
        </span>
      </span>
    </li>
  );
}

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** Depth: what needs you on the paper, then everyone by their own mark. */
export function ParallelAgentsFlatBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const fold = others.length > FOLD_OVER;
  const list = (
    <ul
      id={listId}
      ref={fold ? undefined : (el) => void (anchorRef.current = el)}
      tabIndex={fold ? undefined : -1}
      inert={fold && !open}
      aria-label="Agents"
      className={"m-0 grid list-none gap-2 rounded-control p-0 " + (fold ? "pt-1" : FOCUS)}
    >
      {others.map((a) => (
        <Row key={a.name} agent={a} />
      ))}
    </ul>
  );
  return (
    <div role="group" aria-label="Crew" data-body="flat" data-depth-part="parallel-agents" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className={"flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 rounded-control not-first:mt-3 not-first:border-t not-first:border-line not-first:pt-3 " + FOCUS}
        >
          <div id={`${listId}-ask-${i}`} className="flex min-w-48 flex-1 items-center gap-3">
            <CrewFace agent={crewAgentId(a)} state="waiting" />
            <span className="min-w-0">
              <Who agent={a} strong />
              <span className="block text-body wrap-anywhere">
                {capital(a.question ?? a.line ?? STATE_WORD.waiting)}
                <span className="sr-only">, {STATE_WORD.waiting}</span>
              </span>
            </span>
          </div>
          {answerable && (
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" type="button" aria-label={`Deny ${crewLabel(a)}`} onClick={() => answer(a, "deny")}>
                Deny
              </Button>
              <Button size="sm" variant={i === 0 ? "primary" : "secondary"} type="button" aria-label={`Allow ${crewLabel(a)}`} onClick={() => answer(a, "allow")}>
                Allow
              </Button>
            </div>
          )}
        </div>
      ))}

      {others.length > 0 && (
        <div className={"grid min-w-0 " + (asking.length ? "mt-3.5 border-t border-line pt-3" : "")}>
          {fold ? (
            <>
              <button
                ref={(el) => void (anchorRef.current = el)}
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => setOpen((v) => !v)}
                className={"-ms-1 inline-flex min-h-8 pointer-coarse:min-h-11 cursor-pointer items-center gap-1.5 justify-self-start rounded-control px-1 text-small text-fg-muted matter-press hover:text-fg " + FOCUS}
              >
                <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-responsive) ease-responsive " + (open ? "rotate-90" : "")} />
                {summary}
              </button>
              <div className={"grid transition-[grid-template-rows] duration-(--dur-responsive) ease-responsive " + (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]") /* matter-allow: R14 0fr to 1fr disclosure */}>
                <div className="overflow-hidden">{list}</div>
              </div>
            </>
          ) : (
            list
          )}
        </div>
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
