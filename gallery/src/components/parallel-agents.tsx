/**
 * ParallelAgents: one task fanned out to several agents, then brought back together
 * (skills/matter-ui/taste/anatomies.md, Swarm). The loud thing is how many tasks are done.
 *
 * - A row per agent: who it is, what it is doing, its state in a word and how far along it is. The figure is the tasks done,
 *   "of" the total. Merging the work back is the last stage, not another part: once every agent is done the footer offers
 *   Merge (when `onMerge` is passed), and after it says "Merged".
 * - The contract resolves the swarm once (who is working, whether all are done, the head's state, the polite status) into
 *   ParallelAgentsBodyProps and renders the body the material picks (byWorld): Depth's paper, Press's raised card (here),
 *   Device's channel strip and Rack's hue-coded modules. Heat and Plain draw Press's.
 * - Controlled: pass each agent's state, line and progress; it never moves on its own.
 * - Semantics: a group named by the title; the agents are a list; each bar is a progressbar named by its agent. The figure
 *   is said once each time it changes, in a polite status.
 */
import type { ReactNode } from "react";
import { byWorld, useMaterial } from "@/motion";
import { Button } from "@/components/button";
import { crewLabel, type CrewAgent, type CrewState } from "@/components/agent-crew";
import { ParallelAgentsFlatBody } from "@/worlds/flat/parallel-agents";
import { ParallelAgentsDeviceBody } from "@/worlds/device/parallel-agents";
import { ParallelAgentsRackBody } from "@/worlds/rack/parallel-agents";

/** One agent in the swarm: who it is, where it is, what it is doing and how far along. */
export type ParallelAgent = CrewAgent & {
  /** Where it is. */
  state: CrewState;
  /** What it is doing, or did, in words: "Reading the Stripe docs". */
  line?: string;
  /** How far along, from 0 to 1. */
  progress: number;
};

export type ParallelAgentsProps = {
  /** The swarm's name in the head. Default "Swarm". */
  title?: string;
  /** The agents, in the order they started. */
  agents: ParallelAgent[];
  /** Tasks done so far. */
  done: number;
  /** Tasks in all. */
  total: number;
  /** Called by Merge, the last stage, once every agent is done. Leave it out and there is no Merge. */
  onMerge?: () => void;
  /** Whether the work has been merged back: Merge gives way to the word. */
  merged?: boolean;
  className?: string;
};

/** What a world's body gets: the props, and the swarm read once. */
export type ParallelAgentsBodyProps = Omit<ParallelAgentsProps, "title"> & {
  title: string;
  /** The agents at work. */
  working: ParallelAgent[];
  /** Every agent is done. */
  allDone: boolean;
  /** The head's state, from the agents'. */
  head: CrewState;
  /** The head's words when they are more than the state's: "2 working", "All done". */
  headWords?: string;
  /** The polite status: tasks done. */
  said: string;
  /** The Merge button or the word "Merged", ready for the footer, in the world's own button. */
  mergeSlot: ReactNode;
};

/** One task fanned out to several agents, then brought back together. */
export function ParallelAgents(props: ParallelAgentsProps) {
  const { title = "Swarm", agents, done, total, onMerge, merged } = props;
  const working = agents.filter((m) => m.state === "working");
  const allDone = agents.length > 0 && agents.every((m) => m.state === "done");
  const head: CrewState = working.length ? "working" : allDone ? "done" : agents.some((m) => m.state === "waiting") ? "waiting" : "queued";
  const headWords = working.length ? `${working.length} working` : allDone ? "All done" : undefined;
  const mergeSlot = merged ? (
    <span className="text-small text-fg-muted">Merged</span>
  ) : onMerge ? (
    <Button size="sm" variant="primary" type="button" disabled={!allDone} onClick={onMerge}>
      Merge
    </Button>
  ) : null;
  const Body = byWorld(useMaterial(), { press: ParallelAgentsPressBody, flat: ParallelAgentsFlatBody, device: ParallelAgentsDeviceBody, rack: ParallelAgentsRackBody });
  return <Body {...props} title={title} working={working} allDone={allDone} head={head} headWords={headWords} said={`${done} of ${total} tasks done`} mergeSlot={mergeSlot} />;
}

/** Press: a raised card, a row per agent with a bar, and the tasks done in the footer. */
function ParallelAgentsPressBody({ title, agents, done, total, head, headWords, said, mergeSlot, className = "" }: ParallelAgentsBodyProps) {
  return (
    <div role="group" aria-label={title} data-body="press" className={"matter-raised grid w-full max-w-md min-w-0 gap-1 py-2 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 px-4 pt-2 pb-1">
        <span className="min-w-0 truncate text-body font-title">{title}</span>
        <span className="shrink-0 text-small text-fg-muted">{headWords ?? (head === "waiting" ? "Needs you" : "Queued")}</span>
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
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 pt-3 pb-2">
        <span className="text-body text-fg-muted tabular-nums">
          {done} of {total} tasks done
        </span>
        {mergeSlot}
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}

const STATE_WORD: Record<CrewState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };
