/**
 * Crew (ParallelAgents), the Rack body (skills/matter-ui/taste/anatomies.md, Crew): every agent is four tiles with shapes of
 * its own, and they change places while it works. Done, it is one tile with its own shape; stopped, it is grey.
 *
 * - Agents are the only thing in Rack that wears shapes, so a face is never mistaken for data.
 * - What needs you goes first, with its question and its own Deny and Allow, and its tiles stand still while it waits.
 *   Only the first Allow is primary.
 * - The others are rows under a hairline. More than five fold into one line.
 * - The words say every state, so a face can be missed.
 */
import { useId, useState } from "react";
import { AGENTS, type AgentId } from "@/components/agent-mark";
import { STATE_WORD, crewAgentId, crewLabel, type CrewRow, type CrewState } from "@/components/agent-crew";
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";
import { TileFace, type TileSelf } from "@/motion/tiles";

const FOLD_OVER = 5;

const SELF: Record<AgentId, TileSelf> = {
  equinox: { hues: ["pink", "orange", "yellow"], shapes: ["colon", "saw", "ring", "square"] },
  oriel: { hues: ["blue", "mint", "lilac"], shapes: ["slash", "quarter", "colon", "stairs"] },
  vesper: { hues: ["green", "yellow", "blue"], shapes: ["bars", "half", "ring", "play"] },
  crocus: { hues: ["lilac", "pink", "mint"], shapes: ["half", "stairs", "saw", "bars"] },
  dawn: { hues: ["orange", "blue", "pink"], shapes: ["play", "slash", "quarter", "plus"] },
  rill: { hues: ["mint", "orange", "blue"], shapes: ["next", "plus", "half", "ring"] },
  admiral: { hues: ["yellow", "green", "lilac"], shapes: ["stairs", "bars", "slash", "saw"] },
  moss: { hues: ["blue", "green", "orange"], shapes: ["plus", "square", "next", "quarter"] },
};
const FACE: Record<CrewState, "still" | "working" | "done" | "failed" | "off"> = { queued: "still", waiting: "still", working: "working", done: "done", failed: "failed", stopped: "off" };

/** The name in ink at weight and the role in grey. */
function Who({ agent }: { agent: CrewRow }) {
  const { name } = AGENTS.find((a) => a.id === crewAgentId(agent))!;
  const role = crewLabel(agent).slice(name.length).replace(/^\s*·\s*/, " ");
  return (
    <span className="block min-w-0 text-body wrap-anywhere">
      <span className="font-title">{name}</span>
      {role && <span className="text-fg-muted">{role}</span>}
    </span>
  );
}

/** What it is doing, led by the state when the line alone would not say it went wrong. */
function words({ state, line }: CrewRow): string {
  if (!line) return STATE_WORD[state];
  return state === "failed" ? `${STATE_WORD[state]}. ${line}` : line;
}

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** Rack: what needs you, then everyone, each with a face of four tiles. */
export function ParallelAgentsRackBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const id = useId();
  const [open, setOpen] = useState(false);
  const fold = others.length > FOLD_OVER;
  return (
    <div role="group" aria-label="Crew" data-body="rack" className={"grid w-full max-w-md min-w-0 rounded-panel bg-surface-1 px-4 py-1 text-fg forced-colors:border " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${id}-ask-${i}`}
          className={"flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-3 py-3.5 not-first:border-t not-first:border-line " + FOCUS}
        >
          <div id={`${id}-ask-${i}`} className="flex min-w-48 flex-1 items-center gap-3.5">
            <TileFace self={SELF[crewAgentId(a)]} state="still" />
            <span className="min-w-0">
              <Who agent={a} />
              <span className="block text-small wrap-anywhere">
                {a.question ?? a.line ?? STATE_WORD.waiting}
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
        <div className={"grid min-w-0 " + (asking.length ? "border-t border-line" : "")}>
          {fold && (
            <button
              ref={(el) => void (anchorRef.current = el)}
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen((v) => !v)}
              className={"flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-control text-start text-small text-fg-muted matter-press hover:text-fg " + FOCUS}
            >
              <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 " + (open ? "rotate-90" : "")} />
              <span className="min-w-0">{summary}</span>
            </button>
          )}
          <ul id={id} ref={fold ? undefined : (el) => void (anchorRef.current = el)} tabIndex={fold ? undefined : -1} hidden={fold && !open} aria-label="Agents" className={"m-0 list-none p-0 " + FOCUS}>
            {others.map((a) => (
              <li key={a.name} data-state={a.state} className="flex min-w-0 items-center gap-3.5 py-3.5 not-first:border-t not-first:border-line">
                <TileFace self={SELF[crewAgentId(a)]} state={FACE[a.state]} />
                <span className="min-w-0">
                  <Who agent={a} />
                  <span className="block min-w-0 text-small text-fg-muted wrap-anywhere">
                    {words(a)}
                    <span className="sr-only">, {STATE_WORD[a.state]}</span>
                  </span>
                </span>
              </li>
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
