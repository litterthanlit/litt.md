/**
 * Crew (ParallelAgents), the Depth body (skills/matter-ui/taste/anatomies.md, Crew): a crew by urgency on one white paper.
 * The loud thing is the agent that needs you.
 *
 * - What needs you goes first, on the paper itself with no fill: the agent's mark, its question (the name at the label
 *   weight) and its own Deny and Allow. Two or more asking stack, oldest first, split by a hairline, and only the first
 *   Allow is primary. A Deny or Allow says whose it is ("Deny Equinox").
 * - The others fold into one grey line under a hairline ("Three others working") that opens to quiet rows: a status mark,
 *   the name in ink, what it is doing in grey. No times. With nothing asking, the whole crew is that one line ("Four agents
 *   working"). One agent alone is its row, with nothing to open.
 * - No bars, no figure, no head: how far along an agent is stays with the other worlds.
 * - Semantics: a group named "Crew". The fold is a button with `aria-expanded` controlling the rows. Each asking agent is
 *   a group named for its question. A decision, and an agent that finishes or fails, is said in a polite status; focus
 *   goes to the next agent that asks, else to the fold.
 *
 * The Depth marks that other crew parts draw with (CrewAvatar, CrewStateIcon, CrewStateMark) live here too.
 */
import { useId, useState, type ReactNode } from "react";
import { CheckCircleIcon, ChevronRightIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { Button, Spinner } from "@/components/button";
import { AgentMark, type AgentMarkState } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewAgent, type CrewRow, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

/** The state's mark: an empty ring, an amber triangle, a green check, a square, a red cross. Working has the spinner instead. */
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
export function CrewAvatar({ agent, size = 28, state = "idle", className = "" }: { agent: CrewAgent; size?: number; state?: AgentMarkState; className?: string }) {
  return <AgentMark agent={crewAgentId(agent)} size={size} state={state} decorative className={className} />;
}

/** The icon that says a state: a spinner while it works, else its mark. The word stays as text for a screen reader. */
export function CrewStateIcon({ state }: { state: CrewState }): ReactNode {
  if (state === "working") return <Spinner size={14} />;
  return <CrewStateMark state={state} />;
}

/** One quiet row: the mark, the name in ink and what it is doing in grey. */
function QuietRow({ agent, Mark }: { agent: CrewRow; Mark: (props: { state: CrewState }) => ReactNode }) {
  return (
    <li data-state={agent.state} className="grid min-h-8 min-w-0 grid-cols-[1.375rem_auto_minmax(0,1fr)] items-center gap-x-2.5">
      <span aria-hidden="true" className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
        <Mark state={agent.state} />
      </span>
      <span className="min-w-0 truncate text-body">
        {crewLabel(agent)}
        <span className="sr-only">, {STATE_WORD[agent.state]}</span>
      </span>
      <span className="min-w-0 truncate ps-2 text-body text-fg-muted">{agent.line}</span>
    </li>
  );
}

/** What another world that shares this body may change. Depth changes nothing. */
export type CrewSkin = {
  /** The mark for each state. Without one a working agent has the spinner and the rest Depth's marks. */
  Mark?: (props: { state: CrewState }) => ReactNode;
  /** Extra classes on the first agent that asks. */
  answer?: string;
  /** Where Deny and Allow end. Without it they run 8px past the words. */
  buttons?: string;
  /** Whether an agent that asks also says what its answer touches, in one grey line. */
  touches?: boolean;
};

const DEPTH: CrewSkin = {};

/** Depth: what needs you on the paper, the rest folded into one grey line. */
export function ParallelAgentsFlatBody({ roster, className = "", skin = DEPTH, "data-body": as }: ParallelAgentsBodyProps & { skin?: CrewSkin; "data-body"?: "matte" }) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const alone = asking.length === 0 && others.length === 1;
  const fold = others.length > 0 && !alone;
  const Mark = skin.Mark ?? CrewStateIcon;
  return (
    <div role="group" aria-label="Crew" data-body="flat" {...(as && { "data-body": as })} data-depth-part="parallel-agents" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className={"grid min-w-0 gap-2 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus not-first:mt-3 not-first:rounded-t-none not-first:border-t not-first:border-line not-first:pt-3" + (i === 0 && skin.answer ? " " + skin.answer : "")}
        >
          <div className="grid min-w-0 grid-cols-[1.375rem_minmax(0,1fr)] items-start gap-x-2.5">
            <span className="grid h-6 place-items-center">
              <CrewAvatar agent={a} size={22} />
            </span>
            <span id={`${listId}-ask-${i}`} className="min-w-0 text-body">
              <span className="font-label">{crewLabel(a)}</span> {a.question}
              <span className="sr-only">, {STATE_WORD.waiting}</span>
              {skin.touches && a.touches && <span id={`${listId}-touches-${i}`} className="block text-small text-fg-muted">{a.touches}</span>}
            </span>
          </div>
          {answerable && (
            <div className={"flex justify-end gap-2 " + (skin.buttons ?? "-me-2")}>
              <Button size="sm" variant="secondary" type="button" aria-label={`Deny ${crewLabel(a)}`} aria-describedby={skin.touches && a.touches ? `${listId}-touches-${i}` : undefined} onClick={() => answer(a, "deny")}>
                Deny
              </Button>
              <Button size="sm" variant={i === 0 ? "primary" : "secondary"} type="button" aria-label={`Allow ${crewLabel(a)}`} aria-describedby={skin.touches && a.touches ? `${listId}-touches-${i}` : undefined} onClick={() => answer(a, "allow")}>
                Allow
              </Button>
            </div>
          )}
        </div>
      ))}

      {alone && (
        <ul ref={(el) => void (anchorRef.current = el)} tabIndex={-1} aria-label="Agents" className="m-0 grid list-none rounded-control p-0 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">
          <QuietRow agent={others[0]!} Mark={Mark} />
        </ul>
      )}

      {fold && (
        <div className={"grid min-w-0 " + (asking.length ? "mt-3 border-t border-line pt-1.5" : "")}>
          <button
            ref={(el) => void (anchorRef.current = el)}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((v) => !v)}
            className="group/trigger -ms-1 inline-flex min-h-8 pointer-coarse:min-h-11 cursor-pointer items-center gap-1.5 justify-self-start rounded-control px-1 text-small text-fg-muted matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus "
          >
            <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-responsive) ease-responsive " + (open ? "rotate-90" : "")} />
            {summary}
          </button>
          <div className={"grid transition-[grid-template-rows] duration-(--dur-responsive) ease-responsive " + (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]") /* matter-allow: R14 0fr to 1fr disclosure */}>
            <div className="overflow-hidden">
              <ul id={listId} aria-label="Agents" inert={!open} className="m-0 grid list-none gap-0.5 p-0 pt-1">
                {others.map((a) => (
                  <QuietRow key={a.name} agent={a} Mark={Mark} />
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
