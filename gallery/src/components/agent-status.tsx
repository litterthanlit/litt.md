/**
 * AgentStatus: where each agent is, one row each, sorted by urgency (skills/matter-ui/taste/anatomies.md, Crew). The loud
 * thing is the agent that needs you. A loader is the working state of a row, not a part of its own.
 *
 * - Sorted: needs you, didn't finish, working, done, queued, stopped. Each row keeps its place in the DOM by name.
 * - The agent that needs you is the one lifted row (a soft warning fill, not a frame) with its question beside the name
 *   and Deny and Allow inline, Allow the one primary.
 * - Every other agent is a quiet row: its glyph, the name in ink, what it is doing in grey, the time in grey tabular and
 *   a status icon: a spinner (or the world's working mark) while it works, a tinted check when done, an empty ring when
 *   queued, a square when stopped, a red cross when it did not finish. The state word leaves the screen because the icon
 *   says it (R5) but stays as text for a screen reader.
 * - One agent is a row, and a row that is working is a loader: pass a single agent in the state "working".
 * - A decision is announced in a polite status. Focus moves to the row that was answered, so it never drops to the body.
 * - Depth, worlds/flat/agent-status.tsx: the roster on one white paper. Press, here: the rows in a recessed tray. Device,
 *   worlds/device/agent-status.tsx: hairline rows, the working mark a row of lamps with a playhead on an LCD cell.
 *   Plain, Rack and Heat draw Press's in their own tokens.
 * - One contract, three bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the urgency sort, the
 *   answer and the focus. It resolves them once into AgentStatusBodyProps and renders the body the material picks (byWorld).
 * - Semantics: a list named "Crew"; the lifted row is a group named for its question.
 */
import { useEffect, useId, useRef, useState } from "react";
import { byWorld, useMaterial } from "@/motion";
import { CheckCircleIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { Button, Spinner } from "@/components/button";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, URGENCY, crewAgentId, crewLabel, type AgentAnswer, type CrewRow, type CrewState } from "@/components/agent-crew";
import { AgentStatusDeviceBody } from "@/worlds/device/agent-status";
import { AgentStatusFlatBody } from "@/worlds/flat/agent-status";

export type AgentStatusProps = {
  /** The agents. Sorted by urgency for you, so pass them in any order. One agent is a single row; one that is working is a loader. */
  agents: CrewRow[];
  /** Called with the agent and the answer by Deny and Allow on the row that needs you. */
  onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void;
  className?: string;
};

/** What a body gets from the contract: the rows in order and the handlers. A body adds its look and its data-body. */
export type AgentStatusBodyProps = {
  className: string;
  /** The agents, most urgent first. */
  rows: CrewRow[];
  /** The id of the list's visually hidden name. */
  labelId: string;
  /** The polite status's text. */
  said: string;
  /** The ref for one row's <li>, so focus can follow an answer. */
  rowRef: (name: string) => (el: HTMLLIElement | null) => void;
  /** Called by Deny and Allow. */
  answer: (row: CrewRow, answer: AgentAnswer) => void;
};

/** The roster read once: the agents by urgency, the answer and the focus that follows it. Shared by every part that lists a crew. */
export function useCrewRoster(agents: CrewRow[], onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void) {
  const [said, setSaid] = useState("");
  const rows = useRef(new Map<string, HTMLLIElement>());
  const focusAfter = useRef<string | null>(null);
  const labelId = useId();
  const sorted = [...agents].sort((a, b) => URGENCY.indexOf(a.state) - URGENCY.indexOf(b.state));

  const answer = (a: CrewRow, ans: AgentAnswer) => {
    setSaid(`${crewLabel(a)}: ${ans === "allow" ? "allowed" : "denied"}`);
    focusAfter.current = a.name;
    onAnswer?.(a, ans);
  };
  /* The answered row may re-sort or swap its buttons for a quiet row; focus follows it so it never drops to the body. */
  useEffect(() => {
    if (!focusAfter.current) return;
    rows.current.get(focusAfter.current)?.focus();
    focusAfter.current = null;
  });
  const rowRef = (name: string) => (el: HTMLLIElement | null) => {
    if (el) rows.current.set(name, el);
    else rows.current.delete(name);
  };
  return { rows: sorted, labelId, said, rowRef, answer };
}

/** A crew's roster by urgency: the agent that needs you is one lifted row with its question and Deny and Allow; the rest are quiet rows. */
export function AgentStatus({ agents, onAnswer, className = "" }: AgentStatusProps) {
  const Body = byWorld(useMaterial(), { press: AgentStatusPressBody, flat: AgentStatusFlatBody, device: AgentStatusDeviceBody });
  return <Body className={className} {...useCrewRoster(agents, onAnswer)} />;
}

/** The state's mark in Press: a spinner while it works, else a ring, a triangle, a check, a square or a cross. */
function PressMark({ state }: { state: CrewState }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "working") return <Spinner size={14} />;
  if (state === "queued") return <StatusIcon status="pending" size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "done") return <CheckCircleIcon size={14} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={14} aria-hidden="true" className={cls + "text-danger-mark"} />;
  return <StopIcon size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
}

/* Press, the instrument: the rows rest in a tray cut into the ground; the one that needs you is the lifted row. */
function AgentStatusPressBody({ className, rows, labelId, said, rowRef, answer }: AgentStatusBodyProps) {
  return (
    <div data-body="press" data-part="tray" className={"w-full max-w-md min-w-0 rounded-surface bg-tray p-2 text-fg shadow-(--tray-shade) forced-colors:border " + className}>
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
                <AgentMark agent={crewAgentId(a)} size={22} decorative />
                {asking ? (
                  <>
                    <span className="min-w-0 text-body">
                      <span className="font-label">{crewLabel(a)}</span> <span className="text-fg-muted">{a.question}</span>
                    </span>
                    <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
                    <span className="sr-only">{STATE_WORD.waiting}</span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 truncate text-body">{crewLabel(a)}</span>
                    <span className="min-w-0 truncate text-body text-fg-muted">{a.line}</span>
                    <span className="text-small tabular-nums whitespace-nowrap text-fg-muted">{a.time}</span>
                    <span className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
                      <PressMark state={a.state} />
                    </span>
                    <span className="sr-only">{STATE_WORD[a.state]}</span>
                  </>
                )}
              </div>
              {asking && (
                <div role="group" aria-label={`${crewLabel(a)}: ${a.question ?? "needs you"}`} className="flex justify-end gap-2">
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
