/**
 * EventTape: a Device event log printed on a strip of tape. Each event is a frame between sprocket holes, read in
 * order left to right, and the tape runs past a fixed red read head: the frame under the head is the one selected,
 * and its command, output and any gate wait under the deck. Arrows advance the tape a frame at a time; the strip
 * moves only when a hand moves it, and not at all under reduced motion. Orange lives only in the lamp of a waiting
 * gate. Silent and still at rest (R4).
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
    target: "skills/matter-ui/assets/tokens.css",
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
    output: ["typecheck: 0 errors", "lint:matter: 543 files clean"],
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

const FRAME_REM = 8;

const HEAD_MARKS = ["top-0", "bottom-0"] as const;

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control text-caption font-title select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const KEY_TONE = {
  quiet: "bg-block text-fg shadow-(--key-lift) hover:bg-(--block-hover)",
  primary: "bg-fg text-canvas shadow-(--key-lift)",
} as const;

const LAMP_TONE: Record<EventTapeStatus, string> = {
  done: "bg-lamp-on",
  running: "bg-signal",
  waiting: "bg-accent",
  failed: "bg-signal",
};

const SPROCKETS = {
  backgroundImage: "repeating-linear-gradient(90deg, var(--slot) 0 6px, transparent 6px 16px)",
  backgroundPosition: "5px 0",
} as const;

function Sprockets() {
  return <span aria-hidden="true" className="block h-1.5 shrink-0" style={SPROCKETS} />;
}

/** A Device event log printed on tape: frames run past a fixed read head, and the frame under it is the one selected. */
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
  const [live, setLive] = useState("");

  const visible = entries.filter((e) => (filter === "all" ? true : e.kind === filter));
  const activeIdx = Math.max(0, visible.findIndex((e) => e.id === selectedId));
  const active = visible[activeIdx];
  const waitingCount = entries.filter((e) => e.status === "waiting").length;

  function selectIndex(nextIdx: number) {
    const item = visible[nextIdx];
    if (!item) return;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.verb} ${item.target}, ${STATUS_WORD[item.status]}.`);
  }

  function step(by: number) {
    const n = visible.length;
    if (n > 0) selectIndex((activeIdx + by + n) % n);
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
    setLive(`Approved ${active.target}.`);
  }

  function toggleExpanded() {
    play("key-down");
    const next = !expanded;
    setExpanded(next);
    setLive(next ? "Showing event output." : "Hid event output.");
  }

  function onTapeKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (visible.length === 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") step(1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") step(-1);
    else if (e.key === "Home") selectIndex(0);
    else if (e.key === "End") selectIndex(visible.length - 1);
    else if (e.key === "Enter" || e.key === " ") toggleExpanded();
    else return;
    e.preventDefault();
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <span id={`${uid}-title`} className="text-small font-title text-fg">
            {title}
          </span>
          <span className="text-caption tabular-nums text-fg-subtle">
            {visible.length} {visible.length === 1 ? "event" : "events"}
            {waitingCount > 0 && ` · ${waitingCount} waiting`}
          </span>
        </div>
        <div
          role="group"
          aria-label="Filter events"
          data-part="well"
          className="grid grid-cols-3 gap-0.5 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
        >
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                data-part="key"
                aria-pressed={on}
                onClick={() => {
                  setFilter(f.id);
                  play("notch");
                  const first = entries.find((e) => f.id === "all" || e.kind === f.id);
                  if (first && f.id !== "all" && active?.kind !== f.id) setSelectedId(first.id);
                  setLive(`Showing ${f.label.toLowerCase()}.`);
                }}
                className={
                  "matter-target relative inline-flex h-6 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 " +
                  "transition-[background-color,box-shadow] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (on ? "bg-block text-fg shadow-(--key-lift) forced-colors:border" : "text-fg-subtle hover:text-fg")
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div data-part="well" className="min-w-0 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border">
        <div data-part="window" className="relative overflow-hidden rounded-control bg-slot shadow-(--slot-shade)">
          <div
            role="listbox"
            tabIndex={0}
            aria-label={label}
            aria-labelledby={`${uid}-title`}
            aria-orientation="horizontal"
            aria-activedescendant={active ? `${uid}-opt-${active.id}` : undefined}
            onKeyDown={onTapeKeyDown}
            className="rounded-control py-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
          >
            {visible.length === 0 ? (
              <p className="px-3 py-6 text-center text-small text-fg-subtle">No events on this tape.</p>
            ) : (
              <div
                data-part="tape"
                className="ml-[50%] flex w-max flex-col gap-1 bg-block py-1 shadow-(--key-lift) transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:border"
                style={{ transform: `translateX(-${(activeIdx + 0.5) * FRAME_REM}rem)` }}
              >
                <Sprockets />
                <div className="flex">
                  {visible.map((entry, idx) => {
                    const selected = active?.id === entry.id;
                    return (
                      <div
                        key={entry.id}
                        id={`${uid}-opt-${entry.id}`}
                        role="option"
                        aria-selected={selected}
                        onClick={() => (selected ? toggleExpanded() : selectIndex(idx))}
                        style={{ width: `${FRAME_REM}rem` }}
                        className={
                          "grid shrink-0 cursor-pointer gap-1 border-r border-line px-2.5 py-1.5 select-none first:border-l " +
                          "transition-colors duration-(--dur-instant) ease-matter " +
                          (selected ? "forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "hover:bg-(--block-hover)")
                        }
                      >
                        <span className="font-mono text-caption tabular-nums text-fg-subtle">
                          {entry.timecode?.slice(0, 7) ?? `#${idx + 1}`}
                        </span>
                        <span className={"truncate text-small " + (selected ? "font-title text-fg" : "text-fg-muted")}>{entry.verb}</span>
                        <span className="flex items-center gap-1.5 text-caption text-fg-muted">
                          <span
                            aria-hidden="true"
                            data-part="light"
                            className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + LAMP_TONE[entry.status]}
                          />
                          <span className={entry.status === "failed" ? "text-danger" : ""}>{STATUS_WORD[entry.status]}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <Sprockets />
              </div>
            )}
          </div>
          {HEAD_MARKS.map((edge) => (
            <span
              key={edge}
              aria-hidden="true"
              className={"pointer-events-none absolute left-1/2 h-5 w-0.5 -translate-x-1/2 bg-signal forced-colors:bg-[CanvasText] " + edge}
            />
          ))}
        </div>
      </div>

      {active && (
        <div className="grid min-w-0 gap-2">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p className="min-w-0 truncate text-small">
              <span className="font-title">{active.verb}</span>{" "}
              <span className="font-mono text-caption text-fg-muted">{active.target}</span>
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-part="key"
                tabIndex={-1}
                aria-label="Previous event"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => step(-1)}
                className={KEY + " " + KEY_TONE.quiet + " w-7 pointer-coarse:w-11"}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                  <path d="M10 3.5 5.5 8l4.5 4.5" />
                </svg>
              </button>
              <button
                type="button"
                data-part="key"
                tabIndex={-1}
                aria-label="Next event"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => step(1)}
                className={KEY + " " + KEY_TONE.quiet + " w-7 pointer-coarse:w-11"}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                  <path d="M6 3.5 10.5 8 6 12.5" />
                </svg>
              </button>
              <button
                type="button"
                data-part="key"
                aria-expanded={expanded}
                onClick={toggleExpanded}
                className={KEY + " " + KEY_TONE.quiet + " min-w-16 px-2.5"}
              >
                {expanded ? "Hide" : "Output"}
              </button>
            </div>
          </div>
          {expanded && active.output && active.output.length > 0 && (
            <div className="grid min-w-0 gap-1 border-l border-line-strong pl-3 font-mono text-caption text-fg-muted">
              {active.output.map((line, i) => (
                <div key={i} className="truncate">
                  {line}
                </div>
              ))}
            </div>
          )}
          {active.status === "waiting" && (
            <div>
              <button type="button" data-part="key" onClick={approveActive} className={KEY + " " + KEY_TONE.primary + " px-2.5"}>
                Approve write
              </button>
            </div>
          )}
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
