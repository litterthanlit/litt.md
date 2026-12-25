/**
 * Crew (ParallelAgents), Plain's body (proposals/plain.md): the calm crew as a document. Black words on white paper, 1px
 * rules, a link for the fold, and no motion.
 *
 * - What needs you goes first: the agent's mark, its question and its own Deny and Allow. Two or more asking stack, split
 *   by a rule, and only the first Allow is primary.
 * - The others fold into one underlined line that opens to ruled rows. One agent alone is its row.
 * - No card, no bars, no figure, no head, no transitions.
 * - The contract (who asks, the summary line, the focus and the status) stays in parallel-agents.tsx.
 */
import { useId, useState } from "react";
import { Button } from "@/components/button";
import { CheckCircleIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

/* The state's mark: an empty ring, an amber triangle, a check, a square, a cross. */
function StateMark({ state }: { state: CrewState }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "done") return <CheckCircleIcon size={14} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={14} aria-hidden="true" className={cls + "text-danger-mark"} />;
  if (state === "stopped") return <StopIcon size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  return <StatusIcon status="pending" size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
}

/* The state's still mark: Plain draws no spinner, so a working agent is a filled square of ink. */
function Mark({ agent }: { agent: CrewRow }) {
  if (agent.state === "working") return <span aria-hidden="true" className="size-2 bg-fg forced-colors:bg-[CanvasText]" />;
  return <StateMark state={agent.state} />;
}

function QuietRow({ agent }: { agent: CrewRow }) {
  return (
    <li data-state={agent.state} className="grid min-w-0 grid-cols-[1.375rem_auto_minmax(0,1fr)] items-center gap-x-2.5 border-b border-line py-2 text-small">
      <span aria-hidden="true" className="grid place-items-center">
        <Mark agent={agent} />
      </span>
      <span className="min-w-0 truncate">
        {crewLabel(agent)}
        <span className="sr-only">, {STATE_WORD[agent.state]}</span>
      </span>
      <span className="min-w-0 truncate ps-2 text-fg-muted">{agent.line}</span>
    </li>
  );
}

/** Plain: what needs you, then one link to the rest, ruled apart. */
export function ParallelAgentsPlainBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const alone = asking.length === 0 && others.length === 1;
  const fold = others.length > 0 && !alone;
  return (
    <div role="group" aria-label="Crew" data-body="plain" className={"grid w-full max-w-md min-w-0 border-t border-line text-fg " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className="grid min-w-0 gap-3 border-b border-line py-3 outline-none"
        >
          <div className="grid min-w-0 grid-cols-[1.375rem_minmax(0,1fr)] items-start gap-x-2.5">
            <span className="grid h-6 place-items-center">
              <AgentMark agent={crewAgentId(a)} size={22} decorative />
            </span>
            <span id={`${listId}-ask-${i}`} className="min-w-0 text-body">
              <span className="font-title">{crewLabel(a)}</span> {a.question}
              <span className="sr-only">, {STATE_WORD.waiting}</span>
            </span>
          </div>
          {answerable && (
            <div className="me-2 flex justify-end gap-5">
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

      {alone && (
        <ul ref={(el) => void (anchorRef.current = el)} tabIndex={-1} aria-label="Agents" className="m-0 grid list-none p-0 outline-none">
          <QuietRow agent={others[0]!} />
        </ul>
      )}

      {fold && (
        <div className="grid min-w-0">
          <button
            ref={(el) => void (anchorRef.current = el)}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((v) => !v)}
            className={
              "matter-target relative inline-flex min-h-10 cursor-pointer items-center justify-self-start bg-transparent p-0 text-small text-accent-text underline underline-offset-2 pointer-coarse:min-h-11 " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            }
          >
            {summary}
          </button>
          <ul id={listId} aria-label="Agents" hidden={!open} className="m-0 list-none border-t border-line p-0">
            {others.map((a) => (
              <QuietRow key={a.name} agent={a} />
            ))}
          </ul>
          {!open && <div aria-hidden="true" className="border-b border-line" />}
        </div>
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
