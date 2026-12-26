/**
 * Crew (ParallelAgents), Heat's body (taste/anatomies.md, Crew; proposals/heat.md): the calm crew on a square Heat slab,
 * banded at the top with the hazard stripes the composer and the table wear.
 *
 * - What needs you goes first, with no fill: the agent's mark, its question and its own Deny and Allow. Two or more asking
 *   stack, split by a hairline, and only the first Allow is primary.
 * - The others fold into one grey line that opens to quiet rows, ruled by 1px lines. One agent alone is its row.
 * - No bars, no figure, no head. Square corners, and the fold opens on the frame.
 * - The contract (who asks, the summary line, the focus and the status) stays in parallel-agents.tsx.
 */
import { useId, useState } from "react";
import { Button, Spinner } from "@/components/button";
import { CheckCircleIcon, ChevronRightIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

const STRIPES = "[background-image:repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)]";

/* The state's mark: an empty ring, an amber triangle, a check, a square, a cross. */
function StateMark({ state }: { state: CrewState }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "done") return <CheckCircleIcon size={14} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={14} aria-hidden="true" className={cls + "text-danger-mark"} />;
  if (state === "stopped") return <StopIcon size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  return <StatusIcon status="pending" size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
}

function QuietRow({ agent }: { agent: CrewRow }) {
  return (
    <li data-state={agent.state} className="grid min-h-9 min-w-0 grid-cols-[1.375rem_auto_minmax(0,1fr)] items-center gap-x-2.5 px-4 not-first:border-t not-first:border-line">
      <span aria-hidden="true" className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
        {agent.state === "working" ? <Spinner size={14} /> : <StateMark state={agent.state} />}
      </span>
      <span className="min-w-0 truncate text-body">
        {crewLabel(agent)}
        <span className="sr-only">, {STATE_WORD[agent.state]}</span>
      </span>
      <span className="min-w-0 truncate ps-2 text-small text-fg-muted">{agent.line}</span>
    </li>
  );
}

/** Heat: what needs you on a square striped slab, the rest folded into one grey line. */
export function ParallelAgentsHeatBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const alone = asking.length === 0 && others.length === 1;
  const fold = others.length > 0 && !alone;
  return (
    <div role="group" aria-label="Crew" data-body="heat" className={"grid w-full max-w-md min-w-0 rounded-none border border-line-strong bg-canvas text-fg forced-colors:border " + className}>
      <div aria-hidden="true" className={"h-2 border-b border-line bg-surface-1 " + STRIPES} />

      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className="grid min-w-0 gap-3 px-4 py-3 outline-none not-first:border-t not-first:border-line"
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
            <div className="flex justify-end gap-2">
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
        <ul ref={(el) => void (anchorRef.current = el)} tabIndex={-1} aria-label="Agents" className="m-0 grid list-none p-0 py-1.5 outline-none">
          <QuietRow agent={others[0]!} />
        </ul>
      )}

      {fold && (
        <div className={"grid min-w-0 " + (asking.length ? "border-t border-line" : "")}>
          <button
            ref={(el) => void (anchorRef.current = el)}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-10 min-w-0 cursor-pointer items-center gap-2.5 rounded-none px-4 text-left text-small text-fg-muted matter-press hover:bg-surface-1 hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus pointer-coarse:min-h-11"
          >
            <span className="grid w-5.5 shrink-0 place-items-center">
              <ChevronRightIcon size={12} aria-hidden="true" className={open ? "rotate-90" : ""} />
            </span>
            {summary}
          </button>
          <ul id={listId} aria-label="Agents" hidden={!open} className="m-0 list-none border-t border-line p-0">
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
