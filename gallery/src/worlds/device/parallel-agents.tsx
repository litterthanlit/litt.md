/**
 * ParallelAgents, the Device body: a frameless multi-agent console. Hairlines, a listbox of the agents wearing Device's
 * cobalt selection bar, and a smoked-LCD readout with the tasks done and the Merge key.
 *
 * - Frameless hairlines: the swarm's name and its state along the top; a single-tab-stop listbox (`gap-0`) with a lamp, the
 *   agent's name, what it is doing and how far along; the LCD and keys at the foot.
 * - Colour rule: monochrome surfaces and hairlines, cobalt strictly on the selected row, orange strictly in the lamp of an agent
 *   waiting on you, red strictly in a running lamp. Every state is also spoken in words.
 * - Sound and R4: still and silent at rest. Stepping (`notch`) answers a real hand and says it once in a polite status.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";
import { crewLabel, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

const WORD: Record<CrewState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };
const CHIP: Record<CrewState, string> = { queued: "WAIT", working: "RUN", waiting: "ASK", done: "DONE", stopped: "HOLD", failed: "FAULT" };
const LAMP: Record<CrewState, string> = { queued: "bg-lamp-off", working: "bg-signal", waiting: "bg-accent", done: "bg-lamp-on", stopped: "bg-lamp-off", failed: "bg-signal" };

/** Device: a listbox of agents under hairlines, and an LCD with the tasks done beside the Merge key. */
export function ParallelAgentsDeviceBody({ title, agents, done, total, head, said, mergeSlot, className = "" }: ParallelAgentsBodyProps) {
  const uid = useId();
  const { play } = useSound();
  const [selectedId, setSelectedId] = useState(agents[0]?.name ?? "");
  const [live, setLive] = useState("");
  const activeIdx = Math.max(0, agents.findIndex((a) => a.name === selectedId));
  const active = agents[activeIdx];

  const select = (i: number) => {
    if (!agents.length) return;
    const a = agents[(i + agents.length) % agents.length]!;
    setSelectedId(a.name);
    play("notch");
    setLive(`${crewLabel(a)}, ${WORD[a.state]}, ${Math.round(a.progress * 100)}%.`);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === "ArrowDown" ? activeIdx + 1 : e.key === "ArrowUp" ? activeIdx - 1 : e.key === "Home" ? 0 : e.key === "End" ? agents.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    select(to);
  };

  return (
    <div role="group" aria-label={title} data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="truncate text-small font-title">
          {title}
        </span>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{WORD[head]}</span>
      </div>

      <div
        role="listbox"
        tabIndex={0}
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-a-${active.name}` : undefined}
        onKeyDown={onKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {agents.map((a, i) => {
          const selected = a === active;
          return (
            <div
              key={a.name}
              id={`${uid}-a-${a.name}`}
              role="option"
              aria-selected={selected}
              onClick={() => select(i)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 transition-colors duration-(--dur-instant) ease-matter " +
                (selected ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "text-fg hover:bg-surface-2")
              }
            >
              <span aria-hidden="true" data-part="light" className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + LAMP[a.state]} />
              <span className={"shrink-0 text-caption " + (selected ? "font-title" : "")}>{crewLabel(a)}</span>
              <span className={"min-w-0 flex-1 truncate font-mono text-caption " + (selected ? "text-select-ink" : "text-fg-muted")}>{a.line}</span>
              <span className={"shrink-0 font-mono text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                {WORD[a.state]} {Math.round(a.progress * 100)}%
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex items-center gap-1.5">{mergeSlot}</div>
        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          {done} / {total} · {CHIP[head]}
        </span>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {live || said}
      </span>
    </div>
  );
}
