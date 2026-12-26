/**
 * Crew (ParallelAgents), the Matte body: what needs you on the paper with its own Deny and Allow, and
 * the others folded into one grey line that opens to quiet rows. No times, no bars.
 *
 * - One set of marks, the same as every Matte part: a green check, a blue half disc while it works, a yellow triangle
 *   when it needs you, a red cross, an empty ring while it waits its turn and a dashed one when stopped.
 * - The first agent that asks sits on a pale yellow tint, the one tinted row (R13). The others that ask do not.
 * - Under its question, one grey line says what the answer touches (`touches`): "Halo site, for everyone".
 */
import { useId, useState } from "react";
import { ChevronRightIcon, StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import { Button } from "@/components/button";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

const MARK: Record<Exclude<CrewState, "waiting">, { status: StepStatus; tone: string }> = {
  queued: { status: "pending", tone: "text-fg-subtle" },
  working: { status: "running", tone: "text-now-mark" },
  done: { status: "done", tone: "text-done-mark" },
  failed: { status: "failed", tone: "text-danger-mark" },
  stopped: { status: "skipped", tone: "text-fg-subtle" },
};

/** Matte's mark for where an agent stands. */
export function MatteCrewMark({ state }: { state: CrewState }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  return <StatusIcon status={MARK[state].status} size={14} aria-hidden="true" className={cls + MARK[state].tone} />;
}

/* The tint sits behind the row and past it by 8px, so nothing in the row moves. */
const ASKING = "relative isolate before:absolute before:-inset-2 before:-z-10 before:rounded-control before:bg-warning-fill";

/** One quiet row: the mark, the name in ink and what it is doing in grey. */
function QuietRow({ agent }: { agent: CrewRow }) {
  return (
    <li data-state={agent.state} className="grid min-h-8 min-w-0 grid-cols-[1.375rem_auto_minmax(0,1fr)] items-center gap-x-2.5">
      <span aria-hidden="true" className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
        <MatteCrewMark state={agent.state} />
      </span>
      <span className="min-w-0 truncate text-body">
        {crewLabel(agent)}
        <span className="sr-only">, {STATE_WORD[agent.state]}</span>
      </span>
      <span className="min-w-0 truncate ps-2 text-body text-fg-muted">{agent.line}</span>
    </li>
  );
}

/** Matte: what needs you on the paper, the rest folded into one grey line. */
export function ParallelAgentsMatteBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const alone = asking.length === 0 && others.length === 1;
  const fold = others.length > 0 && !alone;
  return (
    <div role="group" aria-label="Crew" data-body="matte" data-depth-part="parallel-agents" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className={"grid min-w-0 gap-2 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus not-first:mt-3 not-first:rounded-t-none not-first:border-t not-first:border-line not-first:pt-3" + (i === 0 ? " " + ASKING : "")}
        >
          <div className="grid min-w-0 grid-cols-[1.375rem_minmax(0,1fr)] items-start gap-x-2.5">
            <span className="grid h-6 place-items-center">
              <AgentMark agent={crewAgentId(a)} size={22} decorative />
            </span>
            <span id={`${listId}-ask-${i}`} className="min-w-0 text-body">
              <span className="font-label">{crewLabel(a)}</span> {a.question}
              <span className="sr-only">, {STATE_WORD.waiting}</span>
              {a.touches && <span id={`${listId}-touches-${i}`} className="block text-small text-fg-muted">{a.touches}</span>}
            </span>
          </div>
          {answerable && (
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" type="button" aria-label={`Deny ${crewLabel(a)}`} aria-describedby={a.touches ? `${listId}-touches-${i}` : undefined} onClick={() => answer(a, "deny")}>
                Deny
              </Button>
              <Button size="sm" variant={i === 0 ? "primary" : "secondary"} type="button" aria-label={`Allow ${crewLabel(a)}`} aria-describedby={a.touches ? `${listId}-touches-${i}` : undefined} onClick={() => answer(a, "allow")}>
                Allow
              </Button>
            </div>
          )}
        </div>
      ))}

      {alone && (
        <ul ref={(el) => void (anchorRef.current = el)} tabIndex={-1} aria-label="Agents" className="m-0 grid list-none rounded-control p-0 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">
          <QuietRow agent={others[0]!} />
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
                  <QuietRow key={a.name} agent={a} />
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
