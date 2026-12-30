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
 * - The contract reads the crew once (who asks, who else, the summary line, the focus that follows an answer) into
 *   ParallelAgentsBodyProps and renders the body the material picks (byWorld): Depth's paper
 *   (worlds/flat/parallel-agents.tsx), Heat's slab, Plain's ruled document, and CalmCrew (here) as Press's raised card,
 *   straight on Device's body and as Rack's one outlined panel. No world draws a bar, a figure or a head.
 * - Press, Device and Rack show Deny and Allow only when there is an `onAnswer` to call; without one an agent that asks
 *   says its question (or its line).
 * - Controlled: pass each agent's state and line; it never moves on its own.
 * - Semantics: a group named "Crew". A decision, and an agent that finishes or fails, is said once in a polite status. After
 *   an answer focus goes to the next agent that asks, else to the summary line, so it never drops to the body.
 */
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { byWorld, useMaterial } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import { Button } from "@/components/button";
import { CheckCircleIcon, ChevronRightIcon, StatusIcon, StopIcon, XCircleIcon } from "@/components/icons";
import { AgentMark } from "@/components/agent-mark";
import { STATE_WORD, URGENCY, crewAgentId, crewLabel, type AgentAnswer, type CrewAgent, type CrewRow, type CrewState } from "@/components/agent-crew";
import { ParallelAgentsFlatBody } from "@/worlds/flat/parallel-agents";
import { ParallelAgentsMatteBody } from "@/worlds/matte/parallel-agents";
import { ParallelAgentsDeviceBody } from "@/worlds/device/parallel-agents";
import { ParallelAgentsRackBody } from "@/worlds/rack/parallel-agents";
import { ParallelAgentsHeatBody } from "@/worlds/heat/parallel-agents";
import { ParallelAgentsPlainBody } from "@/worlds/plain/parallel-agents";

/** One agent of the crew: who it is, where it is, what it is doing, and what it asks while it waits. */
export type ParallelAgent = CrewRow;

/** A crew agent's own mark, small, beside its words in another part. */
export function CrewMark({ agent, size, className }: { agent: CrewAgent; size: number; className?: string }) {
  return <AgentMark agent={crewAgentId(agent)} size={size} decorative className={className} />;
}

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
  /** Whether the caller takes answers (`onAnswer`). */
  answerable: boolean;
  /** Called by Deny and Allow. */
  answer: (agent: CrewRow, answer: AgentAnswer) => void;
};

/** What a world's body gets: the roster, and the caller's classes. */
export type ParallelAgentsBodyProps = {
  className?: string;
  /** Who asks and who else, with the answer and the focus. */
  roster: CrewRoster;
};

const STATE_PHRASE: Record<CrewState, string> = { queued: "queued", working: "working", waiting: "asking", done: "done", stopped: "stopped", failed: "didn't finish" };

/** One line that says where a group of agents is, in words: "Three others working", "Four agents, two working, one didn't finish". */
export function crewSummary(rows: CrewRow[], noun: "agents" | "others"): string {
  const n = rows.length;
  const one = noun === "agents" ? "agent" : "other";
  const head = `${sentence(inWords(n))} ${n === 1 ? one : noun}`;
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
export function ParallelAgents({ agents, onAnswer, className = "" }: ParallelAgentsProps) {
  const roster = useCrewRoster(agents, onAnswer);
  const Body = byWorld(useMaterial(), { press: ParallelAgentsPressBody, flat: ParallelAgentsFlatBody, matte: ParallelAgentsMatteBody, device: ParallelAgentsDeviceBody, rack: ParallelAgentsRackBody, heat: ParallelAgentsHeatBody, plain: ParallelAgentsPlainBody });
  return <Body className={className} roster={roster} />;
}

/** The crew read once: who asks (oldest first), who else (by urgency), the summary line, the answer and the focus that follows it. */
function useCrewRoster(agents: CrewRow[], onAnswer?: (agent: CrewRow, answer: AgentAnswer) => void): CrewRoster {
  const [said, setSaid] = useState("");
  const rows = useRef(new Map<string, HTMLElement>());
  const anchorRef = useRef<HTMLElement | null>(null);
  const focusAfter = useRef<string | null>(null);
  const left = useRef<HTMLElement | undefined>(undefined);
  const seen = useRef<Map<string, CrewState> | null>(null);
  const asking = agents.filter((a) => a.state === "waiting");
  const others = agents.filter((a) => a.state !== "waiting").sort((a, b) => URGENCY.indexOf(a.state) - URGENCY.indexOf(b.state));
  const summary = crewSummary(asking.length ? others : agents, asking.length ? "others" : "agents");

  const answer = (a: CrewRow, ans: AgentAnswer) => {
    setSaid(`${crewLabel(a)}: ${ans === "allow" ? "allowed" : "denied"}`);
    focusAfter.current = a.name;
    left.current = rows.current.get(a.name);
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
    /* A caller may take a while to move the agent on: wait for it, or the focus would go to a row about to leave. */
    if (focusAfter.current === null || asking.some((a) => a.name === focusAfter.current)) return;
    focusAfter.current = null;
    /* You may have gone on to something else meanwhile: then your focus is left alone. */
    const on = document.activeElement;
    if (on && on !== document.body && !left.current?.contains(on)) return;
    const next = asking[0] && rows.current.get(asking[0].name);
    (next ?? anchorRef.current)?.focus();
  });
  const rowRef = (name: string) => (el: HTMLElement | null) => {
    if (el) rows.current.set(name, el);
    else rows.current.delete(name);
  };
  return { asking, others, summary, said, rowRef, anchorRef, answerable: Boolean(onAnswer), answer };
}

/** Where one world's calm crew differs: its surface and its spacing. */
export type CalmCrewSkin = {
  /** The surface: Press's raised card, nothing on Device, Rack's outlined panel. */
  box: string;
  /** The padding of one asking agent. */
  ask: string;
  /** The hairline over the fold, when an agent asks above it. */
  rule: string;
  /** The fold's padding. */
  fold: string;
  /** The padding of one quiet row. */
  row: string;
  /** A world that shows its states: the text colour of the working mark, and the asking agent's mark drawn waiting. Without it, grey and at rest. */
  now?: string;
};

/* A queued ring, a half disc at work, a green check, a square, a red cross. Still: nothing here moves at rest. */
function CalmMark({ state, world, now }: { state: CrewState; world?: string; now?: string }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  /* Press marks a crew as it marks a plan's steps: the same green disc and blue half. */
  if (world === "device" && (state === "done" || state === "failed"))
    return <StatusIcon status={state} size={14} aria-hidden="true" className={cls + (state === "done" ? "text-done-mark" : "text-danger-mark")} />;
  if (world === "press" && (state === "done" || state === "working"))
    return <StatusIcon status={state === "done" ? "done" : "running"} size={14} aria-hidden="true" className={cls + (state === "done" ? "text-done-mark" : "text-now-mark")} />;
  if (state === "done") return <CheckCircleIcon size={14} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={14} aria-hidden="true" className={cls + "text-danger-mark"} />;
  if (state === "stopped") return <StopIcon size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  return <StatusIcon status={state === "working" ? "running" : "pending"} size={14} aria-hidden="true" className={cls + ((state === "working" && now) || "text-fg-subtle")} />;
}

/* The mark, the name in ink and what it is doing in grey at the far end, on its own line when the two do not fit. */
function CalmRow({ agent, className, world, now }: { agent: CrewRow; className: string; world?: string; now?: string }) {
  return (
    <li data-state={agent.state} className={"grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-2.5 " + className}>
      <span aria-hidden="true" className="grid h-6 place-items-center">
        <CalmMark state={agent.state} world={world} now={now} />
      </span>
      <span className="flex min-h-6 min-w-0 flex-wrap items-center justify-between gap-x-3">
        <span className="min-w-0 text-body wrap-anywhere">
          {crewLabel(agent)}
          <span className="sr-only">, {STATE_WORD[agent.state]}</span>
        </span>
        <span className="min-w-0 text-small text-fg-muted wrap-anywhere">{agent.line}</span>
      </span>
    </li>
  );
}

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** The calm crew Press, Device and Rack share: what needs you first, the rest folded into one grey line. */
export function CalmCrew({ world, skin, roster, className = "" }: ParallelAgentsBodyProps & { world: "press" | "device" | "rack"; skin: CalmCrewSkin }) {
  const { asking, others, summary, said, rowRef, anchorRef, answerable, answer } = roster;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const alone = asking.length === 0 && others.length === 1;
  const fold = others.length > 0 && !alone;
  return (
    <div role="group" aria-label="Crew" data-body={world} className={"grid w-full max-w-md min-w-0 text-fg " + skin.box + " " + className}>
      {asking.map((a, i) => (
        <div
          role="group"
          key={a.name}
          ref={rowRef(a.name)}
          tabIndex={-1}
          data-state="waiting"
          data-answer=""
          aria-labelledby={`${listId}-ask-${i}`}
          className={"grid min-w-0 gap-4 not-first:border-t not-first:border-line " + FOCUS + " " + skin.ask}
        >
          <div className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-2.5">
            <span className="grid h-6 place-items-center">
              <AgentMark agent={crewAgentId(a)} size={24} state={skin.now ? "waiting" : "idle"} decorative />
            </span>
            <span id={`${listId}-ask-${i}`} className="min-w-0 text-body wrap-anywhere">
              <span className="font-title">{crewLabel(a)}</span> {a.question ?? a.line}
              <span className="sr-only">, {STATE_WORD.waiting}</span>
            </span>
          </div>
          {answerable && (
            <div className="flex flex-wrap justify-end gap-2">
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
        <ul ref={(el) => void (anchorRef.current = el)} tabIndex={-1} aria-label="Agents" className={"m-0 grid list-none p-0 pt-3 " + FOCUS}>
          <CalmRow agent={others[0]!} now={skin.now} className={skin.row} world={world} />
        </ul>
      )}

      {fold && (
        <div className={"grid min-w-0 " + (asking.length ? skin.rule : "")}>
          <button
            ref={(el) => void (anchorRef.current = el)}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((v) => !v)}
            className={"flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-control text-start text-small text-fg-muted matter-press hover:text-fg " + FOCUS + " " + skin.fold}
          >
            <span className="grid w-6 shrink-0 place-items-center">
              <ChevronRightIcon size={12} aria-hidden="true" className={open ? "rotate-90" : ""} />
            </span>
            <span className="min-w-0">{summary}</span>
          </button>
          <ul id={listId} aria-label="Agents" hidden={!open} className="m-0 list-none p-0">
            {others.map((a) => (
              <CalmRow key={a.name} agent={a} now={skin.now} className={skin.row} world={world} />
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

/* The card's lift is a shadow, which forced colours drop, so the edge is drawn there. */
const PRESS: CalmCrewSkin = { box: "matter-raised forced-colors:border", ask: "p-4", rule: "border-t border-line", fold: "px-4 py-3", row: "px-4 pb-3" };

/** Press: the calm crew on a raised card. */
function ParallelAgentsPressBody(props: ParallelAgentsBodyProps) {
  return <CalmCrew {...props} world="press" skin={PRESS} />;
}
