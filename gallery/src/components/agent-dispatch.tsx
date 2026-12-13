/**
 * AgentDispatch, a Device part (plans/024, Device; taste/matter-principles.md, Device): a four-channel hardware agent
 * monitor and transport console reworked onto Device's clean components-aligned frameless hairline grammar.
 *
 * - Frameless hairlines + recessed LCD: sits directly on the host stage/glass (zero outer heavy bezel or boxed plate),
 *   with a sentence-case All Geist header above a smoked LCD instrument recessed inside a single 4px-inset aluminium
 *   well (`rounded-surface` 8px around `p-1` 4px and `rounded-control` 4px inside—exact concentric geometry), plus a
 *   recessed channel-key well and tactile action footer below.
 * - Colour rule: monochrome surfaces, smoked black glass (`--lcd`) and light ink (`--field-ink`), plus Device's three
 *   signals only where they belong: red (`--signal`) in a `light` lamp for an active or faulted channel, orange
 *   (`--accent`) in a `light` lamp only while a channel waits for your OK, and Device's cobalt screen blue (`--select`,
 *   `--select-ink`) on the selected row of glass. Zero data hues and zero orange fills, borders or text.
 * - Sound (plan 021): keys click (`key-down`, `key-up`) and channel switches tick (`notch`) through `useSound()`,
 *   only under Device and only in answer to a hand.
 * - No motion on load (R4): meters hold their deterministic levels until a hand switches, pauses, resumes or approves
 *   a channel. Every action announces once in a polite status region.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type ChannelStatus = "running" | "waiting" | "paused" | "fault";

export type AgentChannel = {
  /** Stable channel identifier. */
  id: string;
  /** Two-digit channel code, e.g. "01". */
  slot: string;
  /** Short agent role printed on the glass, e.g. "Planner", "Coder". */
  name: string;
  /** Current operational state of the channel. */
  status: ChannelStatus;
  /** One-line task description on the LCD footer. */
  task: string;
  /** Token burst level from 0 to 8 bars on the monochrome LCD meter. */
  level: number;
  /** Elapsed timecode printed in hardware frames at 25 fps, e.g. "00M 14S 08F". */
  timecode: string;
};

export type AgentDispatchProps = {
  /** Header title printed in All Geist. Defaults to "Agent dispatch · 4 ch". */
  label?: string;
  /** Channels displayed in the LCD window and addressed by the hardware keys. */
  channels?: AgentChannel[];
  /** Controlled active channel id. */
  selectedId?: string;
  /** Initial active channel id when uncontrolled. Defaults to "ch2". */
  defaultSelectedId?: string;
  /** Called when the operator selects a channel. */
  onSelectChannel?: (id: string) => void;
  /** Called when the operator toggles hold/resume or approves a waiting channel. */
  onChannelStatusChange?: (id: string, status: ChannelStatus) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_AGENT_CHANNELS: AgentChannel[] = [
  { id: "ch1", slot: "01", name: "Planner", status: "running", task: "Map route graph · 14 files", level: 5, timecode: "00M 42S 11F" },
  { id: "ch2", slot: "02", name: "Coder", status: "waiting", task: "Approve write: src/session.ts", level: 3, timecode: "00M 19S 04F" },
  { id: "ch3", slot: "03", name: "Verifier", status: "paused", task: "Hold before suite run", level: 1, timecode: "00M 08S 22F" },
  { id: "ch4", slot: "04", name: "Indexer", status: "fault", task: "Timeout on AST cache", level: 0, timecode: "00M 31S 17F" },
];

const BARS = 8;

const STATUS_META: Record<ChannelStatus, { word: string; chip: string; glyph: string }> = {
  running: { word: "Running", chip: "RUN", glyph: "●" },
  waiting: { word: "Waiting", chip: "WAIT", glyph: "○" },
  paused: { word: "Paused", chip: "HOLD", glyph: "‖" },
  fault: { word: "Fault", chip: "FAULT", glyph: "■" },
};

const deviceKeyBase =
  "matter-target relative flex h-control-sm min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-control px-2.5 text-caption font-title select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

const deviceKey = deviceKeyBase + " bg-block text-fg shadow-(--key-lift) hover:bg-(--block-hover) forced-colors:border";

/** Recessed hardware lamp: red for REC/Fault, orange only when waiting on your OK, else off. */
function Lamp({ status, inverted = false }: { status: ChannelStatus; inverted?: boolean }) {
  const fill =
    status === "waiting"
      ? "bg-accent"
      : status === "fault" || status === "running"
        ? "bg-signal"
        : inverted
          ? "bg-canvas/35"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-2 shrink-0 rounded-pill shadow-(--lamp-recess) forced-colors:border " + fill}
    />
  );
}

/** Frameless Device four-channel multi-agent hardware console: hairline header, recessed smoked LCD, channel well, and tactile keys. */
export function AgentDispatch({
  label = "Agent dispatch · 4 ch",
  channels: initialChannels = DEFAULT_AGENT_CHANNELS,
  selectedId: selectedProp,
  defaultSelectedId = "ch2",
  onSelectChannel,
  onChannelStatusChange,
  className = "",
}: AgentDispatchProps) {
  const titleId = useId();
  const { play } = useSound();
  const [channels, setChannels] = useState<AgentChannel[]>(initialChannels);
  const [innerId, setInnerId] = useState(defaultSelectedId);
  const [live, setLive] = useState("");

  const activeId = selectedProp ?? innerId;
  const active = channels.find((c) => c.id === activeId) ?? channels[0]!;
  const activeMeta = STATUS_META[active.status];
  const runningCount = channels.filter((c) => c.status === "running").length;
  const waitingCount = channels.filter((c) => c.status === "waiting").length;

  function selectChannel(ch: AgentChannel) {
    if (selectedProp === undefined) setInnerId(ch.id);
    onSelectChannel?.(ch.id);
    play("notch");
    setLive(`Channel ${ch.slot} ${ch.name} (${STATUS_META[ch.status].word}): ${ch.task}.`);
  }

  function updateStatus(id: string, nextStatus: ChannelStatus, nextLevel: number, nextTask?: string) {
    const ch = channels.find((c) => c.id === id);
    if (!ch) return;
    setChannels((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: nextStatus, level: nextLevel, task: nextTask ?? c.task } : c,
      ),
    );
    onChannelStatusChange?.(id, nextStatus);
    setLive(`Channel ${ch.slot} ${ch.name}: ${STATUS_META[nextStatus].word}.`);
  }

  function onChannelKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const at = channels.findIndex((c) => c.id === active.id);
    const n = channels.length;
    if (n === 0) return;
    const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const to = fwd ? (at + 1) % n : back ? (at - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const target = channels[to]!;
    if (target.id !== active.id) selectChannel(target);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  }

  function toggleHold() {
    if (active.status === "running") {
      updateStatus(active.id, "paused", 1);
    } else if (active.status === "paused") {
      updateStatus(active.id, "running", 6);
    } else if (active.status === "fault") {
      updateStatus(active.id, "running", 5, "Re-indexed AST cache");
    } else if (active.status === "waiting") {
      updateStatus(active.id, "paused", 1);
    }
  }

  function approveOrRetry() {
    if (active.status === "waiting") {
      updateStatus(active.id, "running", 7, "Writing src/session.ts");
    } else if (active.status === "fault") {
      updateStatus(active.id, "running", 5, "Retrying AST cache");
    } else if (active.status === "paused") {
      updateStatus(active.id, "running", 6);
    } else {
      updateStatus(active.id, "waiting", 3, "Ready for next approval");
    }
  }

  const primaryActionLabel =
    active.status === "waiting"
      ? "Approve"
      : active.status === "fault"
        ? "Retry"
        : active.status === "paused"
          ? "Resume"
          : "Request OK";

  const secondaryActionLabel = active.status === "running" ? "Hold" : "Reset";

  return (
    <div
      data-body="device"
      className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}
    >
      {/* Clean hairline header in All Geist */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
        <span id={titleId} className="text-small font-title text-fg">
          {label}
        </span>
        <span className="text-caption font-normal tabular-nums text-fg-subtle">
          {runningCount} run · {waitingCount} wait
        </span>
      </div>

      {/* Recessed aluminium well holding smoked LCD glass (no thick black bezel) */}
      <div
        data-part="well"
        className="rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
      >
        <div
          data-part="lcd"
          className="grid gap-2.5 rounded-control bg-field p-3 text-field-ink shadow-(--lcd-edge)"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          {/* LCD top bar: hardware chip + selected channel + frame timecode */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-field-line pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                data-part="chip"
                className="inline-flex shrink-0 items-center gap-1 rounded-control bg-chip px-1.5 py-0.5 text-caption font-label text-chip-ink forced-colors:border"
              >
                <span aria-hidden="true">{activeMeta.glyph}</span>
                <span>{activeMeta.chip}</span>
              </span>
              <span className="truncate text-caption font-title text-field-ink">
                CH {active.slot} · {active.name}
              </span>
            </div>
            <span className="shrink-0 font-mono text-caption font-normal tabular-nums text-lcd-dim">
              {active.timecode}
            </span>
          </div>

          {/* 4-channel readout list on glass; active channel highlighted in Device's cobalt selection blue */}
          <div className="grid gap-1" role="list" aria-labelledby={titleId}>
            {channels.map((ch) => {
              const selected = ch.id === active.id;
              const meta = STATUS_META[ch.status];
              return (
                <div
                  key={ch.id}
                  role="listitem"
                  aria-current={selected ? "true" : undefined}
                  className={
                    "flex min-w-0 items-center justify-between gap-2 rounded-control px-2 py-1 text-caption " +
                    (selected
                      ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                      : "text-field-ink")
                  }
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={"shrink-0 font-normal tabular-nums " + (selected ? "text-select-ink" : "opacity-80")}>
                      {ch.slot}
                    </span>
                    <span className="truncate font-title">{ch.name}</span>
                    <span className={"shrink-0 font-normal " + (selected ? "text-select-ink" : "text-lcd-dim")}>
                      ({meta.word})
                    </span>
                  </div>

                  {/* 8-bar monochrome LCD token-burst meter */}
                  <div aria-hidden="true" className="flex shrink-0 items-center gap-0.5">
                    {Array.from({ length: BARS }, (_, idx) => {
                      const lit = idx < ch.level;
                      return (
                        <span
                          key={idx}
                          className="block h-2.5 w-1 rounded-none"
                          style={{
                            backgroundColor: lit
                              ? selected
                                ? "var(--select-ink)"
                                : "var(--field-ink)"
                              : selected
                                ? "color-mix(in oklab, var(--select-ink) 28%, transparent)"
                                : "color-mix(in oklab, var(--field-ink) 16%, transparent)",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected channel task line */}
          <div className="flex min-w-0 items-center justify-between gap-2 border-t border-field-line pt-2 text-caption">
            <span className={"truncate font-mono font-normal " + (active.status === "fault" ? "text-danger" : "text-lcd-dim")}>
              {active.task}
            </span>
          </div>
        </div>
      </div>

      {/* Recessed well holding channel selector keys (1 roving tab stop) */}
      <div
        role="radiogroup"
        aria-label="Select agent channel"
        onKeyDown={onChannelKeyDown}
        data-part="well"
        className="grid grid-cols-2 gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) sm:grid-cols-4 forced-colors:border"
      >
        {channels.map((ch) => {
          const selected = ch.id === active.id;
          return (
            <button
              key={ch.id}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              data-part="key"
              onClick={() => selectChannel(ch)}
              className={
                deviceKeyBase +
                (selected
                  ? " bg-surface-2 text-fg shadow-(--block-press) [transform:translateY(var(--press-depth))] forced-colors:border-2"
                  : " bg-block text-fg shadow-(--key-lift) hover:bg-(--block-hover) forced-colors:border")
              }
            >
              <Lamp status={ch.status} />
              <span className="truncate tabular-nums">CH {ch.slot}</span>
            </button>
          );
        })}
      </div>

      {/* Tactile steering keys parted by a quiet hairline */}
      <div className="grid grid-cols-2 gap-2 border-t border-line pt-2.5">
        <button
          type="button"
          data-part="key"
          onPointerDown={(e) => {
            if (e.button === 0) play("key-down");
          }}
          onPointerUp={(e) => {
            if (e.button === 0) play("key-up");
          }}
          onClick={approveOrRetry}
          className={deviceKeyBase + " bg-fg text-canvas shadow-(--key-lift) forced-colors:border"}
        >
          <Lamp status={active.status} inverted />
          <span className="truncate">{primaryActionLabel}</span>
        </button>

        <button
          type="button"
          data-part="key"
          onPointerDown={(e) => {
            if (e.button === 0) play("key-down");
          }}
          onPointerUp={(e) => {
            if (e.button === 0) play("key-up");
          }}
          onClick={toggleHold}
          className={deviceKey}
        >
          <span className="truncate">{secondaryActionLabel}</span>
        </button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
