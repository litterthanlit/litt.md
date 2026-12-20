/**
 * CheckpointRail: a frameless Device time-travel snapshot tape and rollback rail for agent sessions.
 *
 * - Hairline snapshot tape: clickable ruler strip at the top with bold detents at every checkpoint and a knife-thin
 *   signal-red HEAD needle positioned strictly via `transform: translateX(...)` inside a clipped track.
 * - Snapshot listbox (`gap-0`, zero dead space): keyboard-navigable rows wearing Device's cobalt screen-blue
 *   selection bar (`bg-select text-select-ink`), tabular Geist Mono step hashes, All Geist titles, and diff counts.
 * - Direct rollback & branching: tactile `Restore` key moves the red HEAD needle to the chosen snapshot; `Fork`
 *   creates a new branch indicator cleanly on the smoked-LCD readout. Silent and still at rest (R4).
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";

export type SessionCheckpoint = {
  /** Stable identifier. */
  id: string;
  /** Short step code (e.g. "01", "04"). */
  step: string;
  /** Short commit/snapshot hash rendered in Geist Mono. */
  hash: string;
  /** Human-readable snapshot label in All Geist. */
  label: string;
  /** Tabular diff delta (e.g. "+54 -12"). */
  delta: string;
  /** Monospace timestamp (e.g. "15:42"). */
  time: string;
  /** One-line Geist Mono summary of what changed at this checkpoint. */
  detail: string;
};

export type CheckpointRailProps = {
  /** Active branch name printed in the top bar. Defaults to "device-agentic-kit". */
  branch?: string;
  /** Chronological snapshots along the tape. */
  checkpoints?: SessionCheckpoint[];
  /** Initial HEAD checkpoint id. Defaults to "cp4". */
  defaultHeadId?: string;
  /** Called whenever the operator restores a checkpoint. */
  onRestore?: (checkpoint: SessionCheckpoint) => void;
  /** Called whenever the operator forks a branch from the selected checkpoint. */
  onFork?: (checkpoint: SessionCheckpoint, newBranch: string) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_CHECKPOINTS: SessionCheckpoint[] = [
  { id: "cp1", step: "01", hash: "7fc3fca", label: "Baseline clean main", delta: "0 files", time: "14:40", detail: "Clean checkout off origin/main" },
  { id: "cp2", step: "02", hash: "b4b14e4", label: "Add waveform & click wheel", delta: "+486 -12", time: "15:04", detail: "Added AudioPlayer, ClickWheel, EventTape" },
  { id: "cp3", step: "03", hash: "128aaec", label: "Add patch gate & tool permissions", delta: "+612 -8", time: "15:45", detail: "Added PatchGate, ContextMeter, ToolPermissions, PromptDeck" },
  { id: "cp4", step: "04", hash: "78a5d0f", label: "Verify corners & reflow", delta: "+14 -4", time: "15:52", detail: "Zero gaps, zero overflow across 320px and 390px" },
];

const TICKS = 36;

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Frameless Device time-travel snapshot tape with signal-red HEAD needle, cobalt snapshot list, and Restore / Fork keys. */
export function CheckpointRail({
  branch: initialBranch = "device-agentic-kit",
  checkpoints = DEFAULT_CHECKPOINTS,
  defaultHeadId = "cp4",
  onRestore,
  onFork,
  className = "",
}: CheckpointRailProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const { play } = useSound();

  const [branch, setBranch] = useState(initialBranch);
  const [headId, setHeadId] = useState(defaultHeadId);
  const [selectedId, setSelectedId] = useState(checkpoints[2]?.id ?? checkpoints[0]?.id ?? "");
  const [forkCount, setForkCount] = useState(0);
  const [live, setLive] = useState("");

  const trackRef = useRef<HTMLDivElement>(null);
  const count = Math.max(1, checkpoints.length);
  const headIdx = Math.max(0, checkpoints.findIndex((c) => c.id === headId));
  const selectedIdx = Math.max(0, checkpoints.findIndex((c) => c.id === selectedId));
  const selected = checkpoints[selectedIdx] ?? checkpoints[0]!;
  const head = checkpoints[headIdx] ?? checkpoints[0]!;
  const isAtHead = selected.id === head.id;

  const headPct = count <= 1 ? 0.5 : (headIdx + 0.5) / count;
  const selPct = count <= 1 ? 0.5 : (selectedIdx + 0.5) / count;

  function selectIdx(nextIdx: number) {
    const clamped = Math.min(count - 1, Math.max(0, nextIdx));
    const item = checkpoints[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`Checkpoint ${item.step}: ${item.label}, ${item.delta}.`);
  }

  function onTapePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(0.999, Math.max(0, (e.clientX - rect.left) / rect.width));
    selectIdx(Math.floor(pct * count));
  }

  function restoreSelected() {
    play("key-down");
    setHeadId(selected.id);
    onRestore?.(selected);
    setLive(`Restored HEAD to checkpoint ${selected.step}: ${selected.label}.`);
  }

  function forkSelected() {
    play("key-down");
    const nextN = forkCount + 1;
    const nextBranch = `fork-${selected.step}-${nextN}`;
    setForkCount(nextN);
    setBranch(nextBranch);
    setHeadId(selected.id);
    onFork?.(selected, nextBranch);
    setLive(`Forked branch ${nextBranch} from checkpoint ${selected.step}.`);
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      selectIdx((selectedIdx + 1) % count);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      selectIdx((selectedIdx - 1 + count) % count);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(count - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: branch name + smoked-LCD HEAD readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-signal forced-colors:border" />
          <span id={`${uid}-title`} className="truncate font-mono text-caption font-title text-fg">
            {branch}
          </span>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-signal forced-colors:border" />
          <span>
            HEAD · #{head.step}
          </span>
        </span>
      </div>

      {/* Interactive hairline snapshot tape with transform-driven red HEAD needle */}
      <div
        ref={trackRef}
        onPointerDown={onTapePointerDown}
        aria-hidden="true"
        className="relative h-10 w-full min-w-0 cursor-pointer overflow-hidden border-b border-line select-none"
      >
        <svg viewBox={`0 0 ${TICKS * 8} 40`} preserveAspectRatio="none" className="h-full w-full">
          {Array.from({ length: TICKS }, (_, i) => {
            const major = i % 9 === 4;
            const h = major ? 12 : 6;
            const pastHead = i / (TICKS - 1) <= headPct;
            return (
              <line
                key={i}
                x1={i * 8 + 4}
                x2={i * 8 + 4}
                y1={20 - h}
                y2={20 + h}
                stroke="currentColor"
                strokeWidth={major ? 1.5 : 1}
                strokeLinecap="round"
                className={pastHead ? "text-fg-muted" : "text-fg-subtle opacity-30"}
              />
            );
          })}
        </svg>

        {/* Cobalt selection marker when previewing a non-HEAD checkpoint */}
        {!isAtHead && (
          <div
            className="pointer-events-none absolute inset-y-1 right-0 left-0"
            style={{
              transform: `translateX(${(selPct * 100).toFixed(3)}%)`,
              transition: reduced ? "none" : "transform var(--dur-instant) var(--ease-matter)",
            }}
          >
            <span className="absolute inset-y-0 left-0 w-[1.5px] -translate-x-1/2 bg-select forced-colors:bg-[Highlight]" />
          </div>
        )}

        {/* Signal-red HEAD needle */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 left-0"
          style={{
            transform: `translateX(${(headPct * 100).toFixed(3)}%)`,
            transition: reduced ? "none" : "transform var(--dur-instant) var(--ease-matter)",
          }}
        >
          <span className="absolute inset-y-0 left-0 w-[1.5px] -translate-x-1/2 bg-signal forced-colors:bg-[Highlight]">
            <span className="absolute top-0 -left-[2.25px] size-1.5 rounded-pill bg-signal forced-colors:bg-[Highlight]" />
          </span>
        </div>
      </div>

      {/* Snapshot listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Session checkpoints"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={selected ? `${uid}-cp-${selected.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {checkpoints.map((cp, idx) => {
          const isSel = cp.id === selected.id;
          const isHead = cp.id === head.id;
          return (
            <div
              key={cp.id}
              id={`${uid}-cp-${cp.id}`}
              role="option"
              aria-selected={isSel}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                (isSel
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  data-part="light"
                  className={
                    "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
                    (isSel ? "bg-select-ink" : isHead ? "bg-signal" : "bg-lamp-off")
                  }
                />
                <span className={"shrink-0 font-mono text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                  #{cp.step}
                </span>
                <span className={"min-w-0 truncate text-small " + (isSel ? "font-title text-select-ink" : "text-fg")}>
                  {cp.label}
                </span>
              </div>
              <span className={"shrink-0 font-mono text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                {isHead ? "HEAD" : cp.delta}
              </span>
            </div>
          );
        })}
      </div>

      {/* Selected snapshot monospace detail */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 rounded-well border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-caption text-fg-muted">
        <span className="min-w-0 truncate">{selected.detail}</span>
        <span className="shrink-0 tabular-nums text-fg-subtle">
          {selected.hash} · {selected.time}
        </span>
      </div>

      {/* Footer hairline: step micro-keycaps + Restore & Fork hardware keys */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Older checkpoint"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((selectedIdx - 1 + count) % count)}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M12.5 8h-9M7 4.5 3.5 8 7 11.5" />
            </svg>
          </button>
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Newer checkpoint"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((selectedIdx + 1) % count)}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
            </svg>
          </button>

          <button
            type="button"
            data-part="key"
            disabled={isAtHead}
            onClick={restoreSelected}
            className={
              "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
              "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
              "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
              "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
              (isAtHead ? "bg-surface-2 text-fg-disabled" : "bg-fg text-canvas")
            }
          >
            {isAtHead ? "At HEAD" : `Restore #${selected.step}`}
          </button>

          <button type="button" data-part="key" onClick={forkSelected} className={MICRO_KEY + " px-2.5"}>
            Fork
          </button>
        </div>

        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          {selected.step} / {String(count).padStart(2, "0")}
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
