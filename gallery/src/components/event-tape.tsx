/**
 * EventTape: a frameless Device chronological command & agent event log modeled on litterthanlit/components.
 *
 * - Hairline architecture: top strip with All Geist title and quiet kind filters (`All`, `Runs`, `Gates`), a
 *   keyboard-navigable listbox wearing Device's cobalt screen-blue selection bar (`bg-select text-select-ink`),
 *   an expandable Geist Mono receipt tray parted by 1px hairlines, and sculpted `↑ ↓ ↵` micro-keycaps beside a
 *   compact smoked-LCD live status pill.
 * - Typography & color discipline: All Geist for verbs, filters, statuses, and counts; Geist Mono strictly for
 *   command strings, paths, and log output. Orange (`bg-accent`) lives strictly in the tiny waiting signal lamp;
 *   red (`bg-signal`) strictly in running/fault lamps; every state is also spoken in words.
 * - Sound & R4: completely silent and still at rest. Every arrow press, row pick, filter change, and gate approval
 *   triggers Device's `notch` / `key-down` Web Audio detents only in response to a hand.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type EventTapeStatus = "done" | "running" | "waiting" | "failed";
export type EventTapeKind = "run" | "gate" | "file";

export type EventTapeEntry = {
  /** Stable identifier. */
  id: string;
  /** Event category used by the inline filter strip. */
  kind: EventTapeKind;
  /** Short sentence-case verb in All Geist (e.g. "Ran", "Edited", "Gate"). */
  verb: string;
  /** Command, file path, or tool target rendered in Geist Mono. */
  target: string;
  /** Operational state (shown in words AND tiny recessed hardware lamp). */
  status: EventTapeStatus;
  /** Tabular duration or timestamp (e.g. "1.4s", "Now"). */
  duration?: string;
  /** Frame timecode shown inside the expanded receipt (e.g. "00M 19S 04F"). */
  timecode?: string;
  /** Optional monospace output lines revealed when inspecting the event. */
  output?: string[];
};

export type EventTapeProps = {
  /** Header title printed in All Geist. Defaults to "Event tape". */
  title?: string;
  /** Ordered chronological event entries. */
  entries?: EventTapeEntry[];
  /** Initial selected event id when uncontrolled. */
  defaultSelectedId?: string;
  /** Start with the inline receipt pane expanded for the active row. Defaults to true. */
  defaultExpanded?: boolean;
  /** Called when the user approves a waiting gate event. */
  onApprove?: (entry: EventTapeEntry) => void;
  /** Accessible name for the event listbox. Defaults to "Event log". */
  label?: string;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_EVENT_TAPE: EventTapeEntry[] = [
  {
    id: "e1",
    kind: "file",
    verb: "Read",
    target: "skills/litt-md/assets/tokens.css",
    status: "done",
    duration: "0.2s",
    timecode: "00M 04S 12F",
    output: ["414 tokens verified in light and dark blocks", "contrast: 1,770 pairs pass"],
  },
  {
    id: "e2",
    kind: "file",
    verb: "Edited",
    target: "gallery/src/components/command-menu.tsx",
    status: "done",
    duration: "0.6s",
    timecode: "00M 11S 02F",
    output: ["+ rounded-control bg-surface-1 px-3", "+ borderless ghost Cancel on touch"],
  },
  {
    id: "e3",
    kind: "gate",
    verb: "Gate",
    target: "write gallery/src/worlds/device/button.tsx",
    status: "waiting",
    duration: "Waiting",
    timecode: "00M 19S 04F",
    output: ["Pending operator approval on CH 02", "Diff: +38 -11 lines across 1 file"],
  },
  {
    id: "e4",
    kind: "run",
    verb: "Ran",
    target: "npm run verify",
    status: "running",
    duration: "4.1s",
    timecode: "00M 23S 18F",
    output: ["typecheck: 0 errors", "lint:litt: 543 files clean"],
  },
  {
    id: "e5",
    kind: "run",
    verb: "Ran",
    target: "node scripts/corners.mjs",
    status: "failed",
    duration: "0.9s",
    timecode: "00M 28S 09F",
    output: ["1 of 649 runs: radius 11.2px inside 8.0px", "Fixed in commit 6c95432"],
  },
];

type FilterKey = "all" | "run" | "gate";

const FILTERS: { id: FilterKey; label: string }[] = [
  { id: "all", label: "All" },
  { id: "run", label: "Runs" },
  { id: "gate", label: "Gates" },
];

const STATUS_WORD: Record<EventTapeStatus, string> = {
  done: "Done",
  running: "Running",
  waiting: "Waiting",
  failed: "Failed",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function EventLamp({ status, selected }: { status: EventTapeStatus; selected: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : status === "waiting"
      ? "bg-accent"
      : status === "running" || status === "failed"
        ? "bg-signal"
        : "bg-lamp-on";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device chronological command & agent event log with cobalt keyboard selection and smoked-LCD status pill. */
export function EventTape({
  title = "Event tape",
  entries: initialEntries = DEFAULT_EVENT_TAPE,
  defaultSelectedId = "e3",
  defaultExpanded = true,
  onApprove,
  label = "Event log",
  className = "",
}: EventTapeProps) {
  const uid = useId();
  const { play } = useSound();

  const [entries, setEntries] = useState<EventTapeEntry[]>(initialEntries);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState(defaultSelectedId);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [live, setLive] = useState("");

  const visible = entries.filter((e) => (filter === "all" ? true : e.kind === filter));
  const activeIdx = Math.max(0, visible.findIndex((e) => e.id === selectedId));
  const active = visible[activeIdx] ?? visible[0];
  const waitingCount = entries.filter((e) => e.status === "waiting").length;

  function selectIndex(nextIdx: number) {
    if (visible.length === 0) return;
    const clamped = Math.min(visible.length - 1, Math.max(0, nextIdx));
    const item = visible[clamped]!;
    setSelectedId(item.id);
    setStatusNote(null);
    play("notch");
    setLive(`${item.verb} ${item.target}, ${STATUS_WORD[item.status]}.`);
  }

  function approveActive() {
    if (!active || active.status !== "waiting") return;
    play("key-down");
    const updated: EventTapeEntry = {
      ...active,
      status: "done",
      duration: "Approved",
      output: [...(active.output ?? []), "Operator approved · write committed"],
    };
    setEntries((prev) => prev.map((e) => (e.id === active.id ? updated : e)));
    onApprove?.(updated);
    setStatusNote(`Approved · ${active.verb}`);
    setLive(`Approved ${active.target}.`);
  }

  function toggleExpanded() {
    play("key-down");
    setExpanded((e) => {
      const next = !e;
      setLive(next ? "Showing event output." : "Hid event output.");
      return next;
    });
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIndex((activeIdx + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIndex((activeIdx - 1 + visible.length) % visible.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIndex(visible.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleExpanded();
    }
  }

  const lcdSummary =
    statusNote ??
    (waitingCount > 0
      ? `${visible.length} events · ${waitingCount} wait`
      : `${visible.length} ${visible.length === 1 ? "event" : "events"}`);

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-2.5 text-fg " + className}>
      {/* Top hairline bar: title + quiet kind filters */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="text-small font-title text-fg">
          {title}
        </span>
        <div role="tablist" aria-label="Filter events" className="inline-flex items-center gap-1">
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setFilter(f.id);
                  play("notch");
                  setLive(`Showing ${f.label.toLowerCase()} events.`);
                }}
                className={
                  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (on ? "bg-fg text-canvas" : "text-fg-subtle hover:bg-surface-2 hover:text-fg")
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Keyboard-navigable event listbox with cobalt screen-blue selection bar */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-opt-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {visible.length === 0 ? (
          <p className="px-2 py-4 text-small text-fg-subtle">No matching events.</p>
        ) : (
          visible.map((entry, idx) => {
            const selected = active?.id === entry.id;
            return (
              <div
                key={entry.id}
                id={`${uid}-opt-${entry.id}`}
                role="option"
                aria-selected={selected}
                onClick={() => {
                  if (selected) toggleExpanded();
                  else selectIndex(idx);
                }}
                className={
                  "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt " +
                  (selected
                    ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                    : "text-fg hover:bg-surface-2")
                }
              >
                <div className="flex min-w-0 items-center gap-2">
                  <EventLamp status={entry.status} selected={selected} />
                  <span className={"shrink-0 text-small " + (selected ? "font-title text-select-ink" : "font-title text-fg")}>
                    {entry.verb}
                  </span>
                  <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "text-select-ink" : "text-fg-muted")}>
                    {entry.target}
                  </span>
                </div>
                <span
                  className={
                    "shrink-0 text-caption tabular-nums " +
                    (selected ? "text-select-ink" : entry.status === "failed" ? "text-danger" : "text-fg-subtle")
                  }
                >
                  {entry.duration ?? STATUS_WORD[entry.status]}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Inline receipt pane for the active event */}
      {expanded && active && (
        <div className="grid min-w-0 gap-2 border-t border-line pt-2.5">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="text-caption font-title text-fg">
              {active.verb} · {STATUS_WORD[active.status]}
            </span>
            {active.timecode && (
              <span className="font-mono text-caption tabular-nums text-fg-subtle">{active.timecode}</span>
            )}
          </div>
          {active.output && active.output.length > 0 && (
            <div className="grid min-w-0 gap-1 rounded-control border border-line bg-surface-1 px-2.5 py-2 font-mono text-caption text-fg-muted">
              {active.output.map((line, i) => (
                <div key={i} className="truncate">
                  {line}
                </div>
              ))}
            </div>
          )}
          {active.status === "waiting" && (
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                data-part="key"
                onClick={approveActive}
                className="litt-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas select-none pointer-coarse:h-11 transition-transform duration-(--dur-instant) ease-litt active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
              >
                Approve write
              </button>
            </div>
          )}
        </div>
      )}

      {/* Footer hairline: micro-keycaps + compact smoked-LCD status pill */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Previous event"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIndex((activeIdx - 1 + visible.length) % Math.max(1, visible.length))}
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
            aria-label="Next event"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIndex((activeIdx + 1) % Math.max(1, visible.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
            </svg>
          </button>
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label={expanded ? "Hide output" : "Inspect output"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleExpanded}
            className={MICRO_KEY + " min-w-14 px-2.5"}
          >
            {expanded ? "hide" : "inspect"}
          </button>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (waitingCount > 0 ? "bg-accent" : "bg-field-ink/50")
            }
          />
          <span>{lcdSummary}</span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
