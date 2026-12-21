/**
 * Crew (ParallelAgents): a crew of agents, the one that needs you first (skills/matter-ui/taste/anatomies.md, Crew). The
 * loud thing is the agent that needs you. This is the one crew part: AgentStatus folded into it.
 *
 * - One part, two props: `agents` and `onAnswer` (and `className`). An agent that needs you shows its question with Deny and
 *   Allow (`onAnswer`); two or more asking stack, oldest first (the order you pass them), and only the first Allow is
 *   primary. Every other agent folds into one grey line ("Three others working") that opens to quiet rows: a status mark,
 *   the name in ink, what it is doing in grey. With nothing asking, the whole crew is one line ("Four agents working")
 *   that opens to the rows. One agent alone is just its row. Counts are said in words.
 * - No clocks and no elapsed times: a row has no time. When something happened belongs to your history, not the row.
 * - The contract reads the crew once (who asks, who else, the summary line, the focus that follows an answer, the tasks done,
 *   the head's state) into ParallelAgentsBodyProps and renders the body the material picks (byWorld): Depth's paper
 *   (worlds/flat/parallel-agents.tsx), Press's raised card (here), Device's channel strip and Rack's hue-coded modules. Heat and
 *   Plain draw Press's. The bars and the tasks done belong to those worlds: an agent's `progress` feeds them and Depth
 *   leaves it out. Only Depth draws Deny and Allow so far; the other worlds say what an agent asks and wait for a world pass.
 * - Controlled: pass each agent's state and line; it never moves on its own.
 * - Semantics: a group named "Crew". A decision, and an agent that finishes or fails, is said once in a polite status. After
 *   an answer focus goes to the next agent that asks, else to the summary line, so it never drops to the body.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { byWorld, useMaterial } from "@/motion";
import { URGENCY, crewLabel, type AgentAnswer, type CrewRow, type CrewState } from "@/components/agent-crew";
import { ParallelAgentsFlatBody } from "@/worlds/flat/parallel-agents";
import { ParallelAgentsDeviceBody } from "@/worlds/device/parallel-agents";
import { ParallelAgentsRackBody } from "@/worlds/rack/parallel-agents";

/** One agent of the crew: who it is, where it is, what it is doing, and what it asks while it waits. */
export type ParallelAgent = CrewRow & {
  /** How far along, from 0 to 1, for the worlds that draw a bar. Left out, a done agent is full and the rest are empty. */
  progress?: number;
};

export type ParallelAgentsProps = {
  /** The agents, in any order. The ones that ask come first, oldest first (the order you pass them), the rest by urgency. */
  agents: ParallelAgent[];
  /** Called with the agent and the answer by Deny and Allow on an agent that asks. Without it an agent only says what it asks. */
  onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void;
  className?: string;
};

/** The crew read once: who asks, who else, the line that folds the rest, and what a body needs to answer and move focus. */
export type CrewRoster = {
  /** The agents that ask, oldest first. */
  asking: CrewRow[];
  /** Everyone else, most urgent first. */
  others: CrewRow[];
  /** The line that folds the others: "Three others working", or with nothing asking "Four agents working". */
  summary: string;
  /** The polite status's text: the last answer, or an agent that finished or failed. */
  said: string;
  /** The ref for one asking row's element, so focus can follow an answer. */
  rowRef: (name: string) => (el: HTMLElement | null) => void;
  /** The ref for the summary line's button (or a lone agent's row), where focus lands when nothing else asks. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Called by Deny and Allow. */
  answer: (agent: CrewRow, answer: AgentAnswer) => void;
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
  /** Who asks and who else, with the answer and the focus, for the worlds that draw the crew as rows. */
  roster: CrewRoster;
};

const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** A count in words, as far as twelve; past that, the digits. */
export const inWords = (n: number) => WORDS[n] ?? String(n);
const sentence = (n: number) => inWords(n).replace(/^./, (c) => c.toUpperCase());

const STATE_PHRASE: Record<CrewState, string> = { queued: "queued", working: "working", waiting: "asking", done: "done", stopped: "stopped", failed: "didn't finish" };

/** One line that says where a group of agents is, in words: "Three others working", "Four agents, two working, one didn't finish". */
export function crewSummary(rows: CrewRow[], noun: "agents" | "others"): string {
  const n = rows.length;
  const one = noun === "agents" ? "agent" : "other";
  const head = `${sentence(n)} ${n === 1 ? one : noun}`;
  const count = (st: CrewState) => rows.filter((r) => r.state === st).length;
  const same = rows.every((r) => r.state === rows[0]?.state);
  if (n && same) return `${head} ${STATE_PHRASE[rows[0]!.state]}`;
  const parts = (["working", "failed"] as CrewState[]).filter(count).map((st) => `${inWords(count(st))} ${STATE_PHRASE[st]}`);
  if (!parts.length) {
    const st = (["done", "queued", "stopped"] as CrewState[]).find(count);
    if (st) parts.push(`${inWords(count(st))} ${STATE_PHRASE[st]}`);
  }
  return parts.length ? `${head}, ${parts.join(", ")}` : head;
}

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

/** The crew read once: who asks (oldest first), who else (by urgency), the summary line, the answer and the focus that follows it. */
function useCrewRoster(agents: CrewRow[], onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void): CrewRoster {
  const [said, setSaid] = useState("");
  const rows = useRef(new Map<string, HTMLElement>());
  const anchorRef = useRef<HTMLElement | null>(null);
  const focusAfter = useRef(false);
  const seen = useRef<Map<string, CrewState> | null>(null);
  const asking = agents.filter((a) => a.state === "waiting");
  const others = agents.filter((a) => a.state !== "waiting").sort((a, b) => URGENCY.indexOf(a.state) - URGENCY.indexOf(b.state));
  const summary = crewSummary(asking.length ? others : agents, asking.length ? "others" : "agents");

  const answer = (a: CrewRow, ans: AgentAnswer) => {
    setSaid(`${crewLabel(a)}: ${ans === "allow" ? "allowed" : "denied"}`);
    focusAfter.current = true;
    onAnswer?.(a, ans);
  };
  /* An agent that finishes or fails is said once. Nothing is said for the first crew, or for an agent that was already there. */
  useEffect(() => {
    const before = seen.current;
    seen.current = new Map(agents.map((a) => [a.name, a.state]));
    if (!before) return;
    const changed = agents.find((a) => before.has(a.name) && before.get(a.name) !== a.state && (a.state === "done" || a.state === "failed"));
    if (changed) setSaid(`${crewLabel(changed)}: ${changed.state === "done" ? "done" : "didn't finish"}`);
  });
  /* The answered agent leaves the asking stack; focus goes to the next that asks, else to the summary line, never the body. */
  useEffect(() => {
    if (!focusAfter.current) return;
    focusAfter.current = false;
    const next = asking[0] && rows.current.get(asking[0].name);
    (next ?? anchorRef.current)?.focus();
  });
  const rowRef = (name: string) => (el: HTMLElement | null) => {
    if (el) rows.current.set(name, el);
    else rows.current.delete(name);
  };
  return { asking, others, summary, said, rowRef, anchorRef, answer };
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
