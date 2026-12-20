/**
 * ParallelAgents: a crew of agents, the one that needs you first (skills/matter-ui/taste/anatomies.md, Crew). The loud
 * thing is the agent that needs you.
 *
 * - Sorted by urgency. The agent that needs you shows its question with Deny and Allow inline (`onAnswer`); every other
 *   agent is a quiet row: status icon, name, what it is doing, the time.
 * - The contract reads the crew once (the roster by urgency, who is working, the tasks done, the head's state) into
 *   ParallelAgentsBodyProps and renders the body the material picks (byWorld): Depth's roster, Press's raised card (here),
 *   Device's channel strip and Rack's hue-coded modules. Heat and Plain draw Press's. The bars and the tasks done belong
 *   to those worlds: an agent's `progress` feeds them and Depth leaves it out.
 * - Controlled: pass each agent's state, line and time; it never moves on its own.
 * - Semantics: a group named "Crew"; the agents are a list; in the bar worlds each bar is a progressbar named by its
 *   agent and the tasks done is said once each time it changes, in a polite status.
 */
import { byWorld, useMaterial } from "@/motion";
import { crewLabel, type AgentAnswer, type CrewRow, type CrewState } from "@/components/agent-crew";
import { useCrewRoster } from "@/components/agent-status";
import { ParallelAgentsFlatBody } from "@/worlds/flat/parallel-agents";
import { ParallelAgentsDeviceBody } from "@/worlds/device/parallel-agents";
import { ParallelAgentsRackBody } from "@/worlds/rack/parallel-agents";

/** One agent of the crew: who it is, where it is, what it is doing, for how long, and what it asks while it waits. */
export type ParallelAgent = CrewRow & {
  /** How far along, from 0 to 1, for the worlds that draw a bar. Left out, a done agent is full and the rest are empty. */
  progress?: number;
};

export type ParallelAgentsProps = {
  /** The agents. Sorted by urgency for you, so pass them in any order. */
  agents: ParallelAgent[];
  /** Called with the agent and the answer by Deny and Allow on the row that needs you. Without it the row only says what it asks. */
  onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void;
  className?: string;
};

/** What a world's body gets: the agents with their progress read, the crew's state, and the roster. */
export type ParallelAgentsBodyProps = {
  className?: string;
  /** The agents in the order they were passed, each with its progress. */
  agents: (ParallelAgent & { progress: number })[];
  /** Tasks done so far. */
  done: number;
  /** Tasks in all. */
  total: number;
  /** The agents at work. */
  working: ParallelAgent[];
  /** The head's state, from the agents'. */
  head: CrewState;
  /** The polite status for the bar worlds: tasks done. */
  said: string;
  /** The roster by urgency with its answer and focus, for the worlds that draw the crew as rows. */
  roster: ReturnType<typeof useCrewRoster>;
};

/** A crew of agents, the one that needs you first, with its question and Deny and Allow inline. */
export function ParallelAgents({ agents: given, onAnswer, className = "" }: ParallelAgentsProps) {
  const roster = useCrewRoster(given, onAnswer);
  const agents = given.map((m) => ({ ...m, progress: m.progress ?? (m.state === "done" ? 1 : 0) }));
  const working = agents.filter((m) => m.state === "working");
  const done = agents.filter((m) => m.state === "done").length;
  const head: CrewState = working.length ? "working" : done === agents.length && agents.length > 0 ? "done" : agents.some((m) => m.state === "waiting") ? "waiting" : "queued";
  const Body = byWorld(useMaterial(), { press: ParallelAgentsPressBody, flat: ParallelAgentsFlatBody, device: ParallelAgentsDeviceBody, rack: ParallelAgentsRackBody });
  return <Body className={className} agents={agents} done={done} total={agents.length} working={working} head={head} said={`${done} of ${agents.length} tasks done`} roster={roster} />;
}

/** Press: a raised card, a row per agent with a bar, and the tasks done in the footer. */
function ParallelAgentsPressBody({ agents, done, total, head, said, className = "" }: ParallelAgentsBodyProps) {
  return (
    <div role="group" aria-label="Crew" data-body="press" className={"matter-raised grid w-full max-w-md min-w-0 gap-1 py-2 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 px-4 pt-2 pb-1">
        <span className="min-w-0 truncate text-body font-title">Crew</span>
        <span className="shrink-0 text-small text-fg-muted">{STATE_WORD[head]}</span>
      </div>
      <ul className="m-0 list-none p-0">
        {agents.map((m) => (
          <li key={m.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5 border-line px-4 py-2.5 not-first:border-t">
            <span className="grid min-w-0 text-body">
              <span className="font-title">{crewLabel(m)}</span>
              {m.line && <span className="text-small text-fg-muted">{m.line}</span>}
            </span>
            <span className="text-small text-fg-muted">{STATE_WORD[m.state]}</span>
            <span
              role="progressbar"
              aria-label={crewLabel(m)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(m.progress * 100)}
              className="col-span-2 h-1.5 overflow-hidden rounded-pill bg-cut forced-colors:border"
            >
              <span className="block h-full origin-left rounded-pill bg-fg forced-colors:bg-[CanvasText]" style={{ transform: `scaleX(${Math.max(0, Math.min(1, m.progress))})` }} />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 border-t border-line px-4 pt-3 pb-2">
        <span className="text-body text-fg-muted tabular-nums">
          {done} of {total} tasks done
        </span>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}

const STATE_WORD: Record<CrewState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };
