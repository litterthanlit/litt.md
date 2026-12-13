/**
 * AgentOrchestrator: a frameless Device multi-agent parent-to-subagent orchestration deck.
 *
 * - Hairline hierarchy: orchestrator goal and smoked-LCD run clock along the top; a single-tab-stop listbox
 *   (`gap-0`, zero dead space) showing the parent coordinator and branched child subagents connected by crisp 1px
 *   hairlines, with Device's cobalt screen-blue selection bar (`bg-select text-select-ink`); an inline monospace
 *   handoff drawer; and tactile hardware controls (`Approve handoff` / `Pause` / `Resume` / `Spawn`) at the foot.
 * - Colour rule: monochrome surfaces and hairlines, Geist Mono strictly for branch/file targets and handoff notes,
 *   red (`bg-signal`) strictly in running lamps, orange (`bg-accent`) strictly in lamps waiting on operator handoff,
 *   cobalt strictly on the selected row. Every state is also spoken in words.
 * - Sound & R4: completely silent and still at rest. Stepping (`notch`) and steering or spawning (`key-down` /
 *   `key-up`) respond strictly to a real hand and announce once in a polite status region.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type WorkerState = "running" | "waiting" | "done" | "paused";

export type OrchestratorWorker = {
  /** Stable identifier. */
  id: string;
  /** Worker role printed in All Geist (e.g. "Orchestrator", "Builder", "Verifier"). */
  role: string;
  /** Monospace task or file target (e.g. "src/components/patch-gate.tsx"). */
  target: string;
  /** Current execution state. */
  state: WorkerState;
  /** Tabular elapsed time (e.g. "42s", "1m 14s"). */
  elapsed: string;
  /** Context tokens used by this worker in thousands. */
  tokensK: number;
  /** Latest handoff note rendered in Geist Mono when inspected. */
  note: string;
  /** Whether this row is the root coordinator (unindented) or a child subagent. */
  root?: boolean;
};

export type AgentOrchestratorProps = {
  /** Goal title shown in the top hairline bar. Defaults to "Ship Device agentic kit". */
  goal?: string;
  /** Initial coordinator and subagent workers. */
  workers?: OrchestratorWorker[];
  /** Show the inline handoff note for the selected worker. Defaults to true. */
  showNote?: boolean;
  /** Called whenever the worker list updates (pause, resume, approve, or spawn). */
  onWorkersChange?: (workers: OrchestratorWorker[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_ORCHESTRATOR_WORKERS: OrchestratorWorker[] = [
  {
    id: "root",
    role: "Orchestrator",
    target: "device-agentic-wave-2",
    state: "running",
    elapsed: "1m 42s",
    tokensK: 14.2,
    note: "Coordinating 3 parallel subagents; waiting on Reviewer handoff.",
    root: true,
  },
  {
    id: "w-research",
    role: "Researcher",
    target: "skills/matter-ui/assets/tokens.css",
    state: "done",
    elapsed: "18s",
    tokensK: 21.6,
    note: "Verified 414 Device tokens and concentric radius rules.",
  },
  {
    id: "w-builder",
    role: "Builder",
    target: "gallery/src/components/schedule-deck.tsx",
    state: "running",
    elapsed: "54s",
    tokensK: 38.4,
    note: "Writing 7-column calendar grid and cron run controls.",
  },
  {
    id: "w-reviewer",
    role: "Reviewer",
    target: "gallery/src/components/patch-gate.tsx",
    state: "waiting",
    elapsed: "31s",
    tokensK: 19.8,
    note: "Awaiting operator OK before merging patch-gate.tsx into main.",
  },
];

const SPAWN_POOL: OrchestratorWorker[] = [
  {
    id: "w-verifier",
    role: "Verifier",
    target: "gallery/scripts/corners.mjs",
    state: "running",
    elapsed: "0s",
    tokensK: 4.1,
    note: "Queued concentric corner and 320px reflow checks.",
  },
  {
    id: "w-auditor",
    role: "A11y auditor",
    target: "gallery/scripts/a11y.mjs",
    state: "running",
    elapsed: "0s",
    tokensK: 3.8,
    note: "Scanning WCAG AA contrast across light and dark blocks.",
  },
];

const STATE_WORD: Record<WorkerState, string> = {
  running: "Running",
  waiting: "Waiting",
  done: "Done",
  paused: "Paused",
};

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function WorkerLamp({ state, selected = false, onDark = false }: { state: WorkerState; selected?: boolean; onDark?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : state === "waiting"
      ? "bg-accent"
      : state === "running"
        ? "bg-signal"
        : state === "done"
          ? onDark
            ? "bg-field-ink/65"
            : "bg-lamp-on"
          : onDark
            ? "bg-field-ink/25"
            : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device multi-agent orchestrator tree with hairline branches, cobalt selection, live steering, and smoked-LCD readout. */
export function AgentOrchestrator({
  goal = "Ship Device agentic kit",
  workers: initialWorkers = DEFAULT_ORCHESTRATOR_WORKERS,
  showNote = true,
  onWorkersChange,
  className = "",
}: AgentOrchestratorProps) {
  const uid = useId();
  const { play } = useSound();

  const [workers, setWorkers] = useState<OrchestratorWorker[]>(initialWorkers);
  const [selectedId, setSelectedId] = useState<string>(initialWorkers[3]?.id ?? initialWorkers[0]?.id ?? "");
  const [spawnCursor, setSpawnCursor] = useState(0);
  const [live, setLive] = useState("");

  const activeIdx = Math.max(0, workers.findIndex((w) => w.id === selectedId));
  const active = workers[activeIdx] ?? workers[0]!;
  const runningCount = workers.filter((w) => w.state === "running").length;
  const waitingCount = workers.filter((w) => w.state === "waiting").length;

  function selectIdx(nextIdx: number) {
    if (workers.length === 0) return;
    const clamped = Math.min(workers.length - 1, Math.max(0, nextIdx));
    const item = workers[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.role}, ${STATE_WORD[item.state]}: ${item.target}.`);
  }

  function updateWorker(id: string, patch: Partial<OrchestratorWorker>, announcement: string) {
    const next = workers.map((w) => (w.id === id ? { ...w, ...patch } : w));
    setWorkers(next);
    onWorkersChange?.(next);
    setLive(announcement);
  }

  function handlePrimaryAction() {
    play("key-down");
    if (active.state === "waiting") {
      updateWorker(
        active.id,
        { state: "done", note: "Handoff approved and merged cleanly." },
        `Approved handoff for ${active.role}.`,
      );
    } else if (active.state === "running") {
      updateWorker(
        active.id,
        { state: "paused", note: "Paused by operator at current checkpoint." },
        `Paused ${active.role}.`,
      );
    } else if (active.state === "paused") {
      updateWorker(
        active.id,
        { state: "running", note: "Resumed active execution." },
        `Resumed ${active.role}.`,
      );
    } else {
      updateWorker(
        active.id,
        { state: "running", note: "Re-running verification sweep." },
        `Re-ran ${active.role}.`,
      );
    }
  }

  function spawnSubagent() {
    const template = SPAWN_POOL[spawnCursor % SPAWN_POOL.length]!;
    const uniqueId = `${template.id}-${spawnCursor + 1}`;
    const spawned: OrchestratorWorker = {
      ...template,
      id: uniqueId,
      role: spawnCursor >= SPAWN_POOL.length ? `${template.role} ${spawnCursor + 1}` : template.role,
    };
    const next = [...workers, spawned];
    setWorkers(next);
    setSelectedId(spawned.id);
    setSpawnCursor((c) => c + 1);
    onWorkersChange?.(next);
    play("key-down");
    setLive(`Spawned subagent ${spawned.role}.`);
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (workers.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % workers.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + workers.length) % workers.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(workers.length - 1);
    }
  }

  const primaryLabel =
    active.state === "waiting"
      ? "Approve handoff"
      : active.state === "running"
        ? "Pause"
        : active.state === "paused"
          ? "Resume"
          : "Re-run";

  const overallState: WorkerState = waitingCount > 0 ? "waiting" : runningCount > 0 ? "running" : "done";

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: orchestrator goal + smoked-LCD run summary */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <WorkerLamp state={overallState} />
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {goal}
          </span>
        </div>
        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <WorkerLamp state={overallState} onDark />
          <span>
            {runningCount} RUN · {waitingCount} WAIT
          </span>
        </span>
      </div>

      {/* Parent-to-subagent listbox with crisp 1px hairline branches and zero dead space */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Orchestrator workers"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-w-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {workers.map((worker, idx) => {
          const selected = worker.id === active?.id;
          return (
            <div
              key={worker.id}
              id={`${uid}-w-${worker.id}`}
              role="option"
              aria-selected={selected}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                (selected
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <div className="flex min-w-0 items-center gap-2">
                {!worker.root && (
                  <span
                    aria-hidden="true"
                    className={"ml-1.5 inline-flex h-4 w-3 shrink-0 items-center border-l " + (selected ? "border-select-ink/45" : "border-line-strong")}
                  >
                    <span className={"block h-px w-2 " + (selected ? "bg-select-ink/45" : "bg-line-strong")} />
                  </span>
                )}
                <WorkerLamp state={worker.state} selected={selected} />
                <span className={"shrink-0 text-small font-title " + (selected ? "text-select-ink" : "text-fg")}>
                  {worker.role}
                </span>
                <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "text-select-ink" : "text-fg-muted")}>
                  {worker.target}
                </span>
              </div>
              <span className={"shrink-0 text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                {STATE_WORD[worker.state]} · {worker.elapsed}
              </span>
            </div>
          );
        })}
      </div>

      {/* Inline selected worker handoff note */}
      {showNote && active && (
        <div className="grid min-w-0 gap-1.5 border-t border-line pt-2.5">
          <div className="flex min-w-0 items-baseline justify-between gap-2">
            <span className="text-caption font-title text-fg">
              {active.role} · {STATE_WORD[active.state]}
            </span>
            <span className="font-mono text-caption tabular-nums text-fg-subtle">{active.tokensK.toFixed(1)}k tok</span>
          </div>
          <p className="truncate rounded-control border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-caption text-fg-muted">
            {active.note}
          </p>
        </div>
      )}

      {/* Footer hairline: step micro-keycaps + primary steering + Spawn */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Previous worker"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((activeIdx - 1 + workers.length) % Math.max(1, workers.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
            </svg>
          </button>
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Next worker"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((activeIdx + 1) % Math.max(1, workers.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
            </svg>
          </button>

          <button
            type="button"
            data-part="key"
            onClick={handlePrimaryAction}
            className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
          >
            {active.state === "waiting" && (
              <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-accent forced-colors:border" />
            )}
            <span>{primaryLabel}</span>
          </button>

          <button type="button" data-part="key" onClick={spawnSubagent} className={MICRO_KEY + " px-2.5"}>
            + Spawn
          </button>
        </div>

        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          {workers.length} {workers.length === 1 ? "worker" : "workers"}
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
