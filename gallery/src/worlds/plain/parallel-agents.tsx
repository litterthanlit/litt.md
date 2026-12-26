/**
 * Crew (ParallelAgents), Plain's body (proposals/plain.md): the calm crew as a document.
 *
 * - What needs you goes first: the agent's mark and its question, large, with Allow and Deny under it, each a sign and a
 *   word. Two or more asking stack, and only the first Allow is in the ink.
 * - The others fold under one grey line with a chevron; they open to rows of mark, name, role and what it is doing. One
 *   agent alone is its row.
 * - No card, rules, bars or figure, and no motion. Space parts it.
 * - The contract (who asks, the summary line, the focus and the status) stays in parallel-agents.tsx.
 */
import { useId, useState } from "react";
import { Button } from "@/components/button";
import { CheckIcon, ChevronDownIcon, StatusIcon, StopIcon, WarningIcon, XIcon } from "@/components/icons";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

/* The state's still mark. Plain draws no spinner, so working is the half ring, in the "now" colour. */
function Mark({ agent }: { agent: CrewRow }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  const { state } = agent;
  if (state === "waiting") return <WarningIcon size={16} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "stopped") return <StopIcon size={16} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  const status = state === "done" ? "done" : state === "failed" ? "failed" : state === "working" ? "running" : "pending";
  const tone = state === "done" ? "text-done-mark" : state === "failed" ? "text-danger-mark" : state === "working" ? "text-now-mark" : "text-fg-subtle";
  return <StatusIcon status={status} size={16} aria-hidden="true" className={cls + tone} />;
}

/* The name in the ink, the role in grey. */
function Who({ agent }: { agent: CrewRow }) {
  const [name, ...role] = crewLabel(agent).split(" · ");
  return (
    <>
      <span className="text-fg">{name}</span>
      {role.length > 0 && <span className="text-fg-muted"> {role.join(" · ")}</span>}
    </>
  );
}

function QuietRow({ agent }: { agent: CrewRow }) {
  return (
    <li data-state={agent.state} className="grid min-h-11 min-w-0 grid-cols-[1.5rem_auto_minmax(0,1fr)] items-center gap-x-3 text-small">
      <span aria-hidden="true" className="grid place-items-center">
        <Mark agent={agent} />
      </span>
      <span className="min-w-0 truncate">
        <Who agent={agent} />
        <span className="sr-only">, {STATE_WORD[agent.state]}</span>
      </span>
      <span className="min-w-0 truncate justify-self-end ps-2 text-fg-muted">{agent.line}</span>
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
    <div role="group" aria-label="Crew" data-body="plain" className={"grid w-full max-w-md min-w-0 gap-6 text-fg " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className="grid min-w-0 gap-1 outline-none"
        >
          <div className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-3">
            <span className="grid h-7 place-items-center">
              <AgentMark agent={crewAgentId(a)} size={24} decorative />
            </span>
            <span id={`${listId}-ask-${i}`} className="min-w-0 text-h4 font-title">
              <Who agent={a} /> {a.question}
              <span className="sr-only">, {STATE_WORD.waiting}</span>
            </span>
          </div>
          {answerable && (
            <div className="flex flex-wrap gap-x-7 ps-9">
              <Button size="md" variant={i === 0 ? "primary" : "secondary"} type="button" icon={<CheckIcon />} aria-label={`Allow ${crewLabel(a)}`} onClick={() => answer(a, "allow")}>
                Allow
              </Button>
              <Button size="md" variant="secondary" type="button" icon={<XIcon />} aria-label={`Deny ${crewLabel(a)}`} onClick={() => answer(a, "deny")}>
                Deny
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
              "matter-target group/fold relative inline-flex min-h-10 cursor-pointer items-center gap-2 justify-self-start bg-transparent p-0 text-small font-title text-fg-muted hover:text-fg pointer-coarse:min-h-11 " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            }
          >
            {summary}
            <ChevronDownIcon className="group-aria-expanded/fold:rotate-180" />
          </button>
          <ul id={listId} aria-label="Agents" hidden={!open} className="m-0 list-none p-0">
            {others.map((a) => (
              <QuietRow key={a.name} agent={a} />
            ))}
          </ul>
        </div>
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
