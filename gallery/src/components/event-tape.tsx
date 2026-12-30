/**
 * EventTape: a Device event log printed on a strip of tape. Each event is a frame between sprocket holes, read in
 * order left to right, and the tape runs past a fixed red read head: the frame under the head is the one selected,
 * and what it is doing is said under the deck, where a waiting write is approved. A frame's state is the shared status
 * mark and its word; there are no clock times. The scope control and the keys are Device's own. Arrows advance the
 * tape a frame at a time; the strip slides under a pointer, and is there at once for a key or under reduced motion. Silent and
 * still at rest (R4).
 */
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { lastInput, useDevice } from "@/motion";
import { useSound } from "@/motion/sound";
import { Button } from "./button";
import { ChevronLeftIcon, ChevronRightIcon, StatusIcon, WarningIcon } from "./icons";
import { Segmented } from "./segmented";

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
  /** Operational state, shown as its mark and word. */
  status: EventTapeStatus;
  /** Lines added and removed by a write, such as "+38 −11". */
  diff?: string;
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
  /** Start with the selected event's output shown. A waiting gate shows its Approve key instead. */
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
    output: ["414 tokens verified in light and dark blocks", "contrast: 1,770 pairs pass"],
  },
  {
    id: "e2",
    kind: "file",
    verb: "Edited",
    target: "gallery/src/components/command-menu.tsx",
    status: "done",
    output: ["+ rounded-well bg-surface-1 px-3", "+ borderless ghost Cancel on touch"],
  },
  {
    id: "e3",
    kind: "gate",
    verb: "Gate",
    target: "write gallery/src/worlds/device/button.tsx",
    status: "waiting",
    diff: "+38 −11",
    output: ["Pending operator approval on CH 02", "Diff: +38 -11 lines across 1 file"],
  },
  {
    id: "e4",
    kind: "run",
    verb: "Ran",
    target: "npm run verify",
    status: "running",
    output: ["typecheck: 0 errors", "lint:matter: 543 files clean"],
  },
  {
    id: "e5",
    kind: "run",
    verb: "Ran",
    target: "node scripts/corners.mjs",
    status: "failed",
    output: ["1 of 649 runs: radius 11.2px inside 8.0px", "Fixed in commit 6c95432"],
  },
];

type FilterKey = "all" | "run" | "gate";

const FILTERS: { value: FilterKey; label: string }[] = [
  { value: "all", label: "All" },
  { value: "run", label: "Runs" },
  { value: "gate", label: "Gates" },
];

const STATUS_WORD: Record<EventTapeStatus, string> = {
  done: "Done",
  running: "Running",
  waiting: "Waiting",
  failed: "Failed",
};

const FRAME_REM = 7.2;

const HEAD_MARKS = ["top-0", "bottom-0"] as const;

/** What the selected event is doing, after its verb. */
const SAYS: Record<EventTapeStatus, string> = {
  done: "finished",
  running: "is still running",
  waiting: "waits for you to approve a write",
  failed: "failed",
};

function Mark({ status }: { status: EventTapeStatus }) {
  const forced = " shrink-0 forced-colors:text-[CanvasText]";
  if (status === "waiting") return <WarningIcon size={14} className={"text-warning-mark" + forced} />;
  return <StatusIcon size={14} status={status} className={(status === "done" ? "text-done-mark" : status === "running" ? "text-now-mark" : "text-danger-mark") + forced} />;
}

const SPROCKETS = {
  backgroundImage: "repeating-linear-gradient(90deg, var(--slot) 0 6px, transparent 6px 16px)",
  backgroundPosition: "5px 0",
} as const;

function Sprockets() {
  return <span aria-hidden="true" className="block h-1.5 shrink-0" style={SPROCKETS} />;
}

/** A Device event log printed on tape: frames run past a fixed read head, and the frame under it is the one selected. The tape can be pulled by hand, a frame at a time. */
export function EventTape({
  title = "Event tape",
  entries: initialEntries = DEFAULT_EVENT_TAPE,
  defaultSelectedId = "e3",
  defaultExpanded = false,
  onApprove,
  label = "Event log",
  className = "",
}: EventTapeProps) {
  const uid = useId();
  const { play } = useSound();
  const { coarse } = useDevice();
  const size = coarse ? "md" : "sm";
  const tape = useRef<HTMLDivElement>(null);

  const [entries, setEntries] = useState<EventTapeEntry[]>(initialEntries);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState(defaultSelectedId);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [live, setLive] = useState("");

  const visible = entries.filter((e) => (filter === "all" ? true : e.kind === filter));
  const activeIdx = Math.max(0, visible.findIndex((e) => e.id === selectedId));
  /* A hand on the tape: where it was taken, and the frame under the head then. It ratchets a frame at a time. */
  const pull = useRef<{ x: number; idx: number; frame: number; moved: boolean } | null>(null);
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
      output: [...(active.output ?? []), "Operator approved · write committed"],
    };
    setEntries((prev) => prev.map((e) => (e.id === active.id ? updated : e)));
    onApprove?.(updated);
    /* The key leaves with the gate, so focus goes back to the tape. */
    tape.current?.focus();
    setLive(`Approved ${active.target}.`);
  }

  function toggleExpanded() {
    /* A waiting gate has its Approve key under the deck and no output to show. */
    if (!active?.output?.length || active.status === "waiting") return;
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
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-body text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="m-0 min-w-0">
          <span className="font-title">
            {title}
          </span>
          <span className="ms-2 tabular-nums text-fg-muted">
            {visible.length} {visible.length === 1 ? "event" : "events"}
            {waitingCount > 0 && ` · ${waitingCount} waiting`}
          </span>
        </p>
        <Segmented
          label="Filter events"
          options={FILTERS}
          value={filter}
          onValueChange={(v) => {
            setFilter(v);
            const first = entries.find((e) => v === "all" || e.kind === v);
            if (first && v !== "all" && active?.kind !== v) setSelectedId(first.id);
            setLive(`Showing ${FILTERS.find((f) => f.value === v)!.label.toLowerCase()}.`);
          }}
        />
      </div>

      <div className="min-w-0">
        <div data-part="window" className="relative overflow-hidden rounded-control bg-slot shadow-(--slot-shade) forced-colors:border">
          <div
            ref={tape}
            role="listbox"
            tabIndex={0}
            aria-label={label}
            aria-orientation="horizontal"
            aria-activedescendant={active ? `${uid}-opt-${active.id}` : undefined}
            onKeyDown={onTapeKeyDown}
            onPointerDown={(e) => {
              const frame = e.currentTarget.querySelector<HTMLElement>('[role="option"]')?.offsetWidth;
              if (e.button === 0 && frame) pull.current = { x: e.clientX, idx: activeIdx, frame, moved: false };
            }}
            onPointerMove={(e) => {
              const p = pull.current;
              if (!p) return;
              if (e.buttons === 0) return void (pull.current = null);
              const by = e.clientX - p.x;
              if (!p.moved && Math.abs(by) < 6) return;
              if (!p.moved) e.currentTarget.setPointerCapture(e.pointerId);
              p.moved = true;
              const to = Math.max(0, Math.min(visible.length - 1, p.idx - Math.round(by / p.frame)));
              if (to !== activeIdx) selectIndex(to);
            }}
            onPointerUp={() => {
              /* Kept until the click that follows, so letting go of a pulled tape does not pick the frame under it. */
              if (!pull.current?.moved) pull.current = null;
              else setTimeout(() => (pull.current = null));
            }}
            onPointerCancel={() => (pull.current = null)}
            className="cursor-grab touch-pan-y select-none rounded-control py-2 active:cursor-grabbing focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
          >
            {visible.length === 0 ? (
              <p className="m-0 px-3 py-6 text-center text-fg-muted">No events on this tape.</p>
            ) : (
              <div
                data-part="tape"
                className={
                  "ml-[50%] flex w-max flex-col gap-1 bg-block py-1 shadow-(--key-lift) forced-colors:border " +
                  (lastInput() === "keyboard" ? "" : "transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none")
                }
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
                        onClick={() => {
                          if (pull.current?.moved) return;
                          if (selected) toggleExpanded();
                          else selectIndex(idx);
                        }}
                        style={{ width: `${FRAME_REM}rem` }}
                        className={
                          "grid shrink-0 cursor-pointer gap-1.5 border-r border-line px-2.5 py-2 text-small select-none first:border-l " +
                          "matter-press " +
                          (selected ? "forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "hover:bg-(--block-hover)")
                        }
                      >
                        <span className={"truncate " + (selected ? "font-title text-fg" : "text-fg-muted")}>{entry.verb}</span>
                        <span className="flex items-center gap-1.5 text-fg-muted">
                          <Mark status={entry.status} />
                          {STATUS_WORD[entry.status]}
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
        <div className="grid min-w-0 gap-2 pt-1">
          <div className="flex min-w-0 items-center justify-between gap-4">
            <p className="m-0 min-w-0">
              <span className="font-title">{active.verb}</span> <span className="text-fg-muted">{SAYS[active.status]}</span>
            </p>
            <div className="flex shrink-0 gap-2">
              {[
                { name: "Previous event", by: -1, icon: <ChevronLeftIcon /> },
                { name: "Next event", by: 1, icon: <ChevronRightIcon /> },
              ].map((k) => (
                <Button key={k.name} size={size} icon={k.icon} aria-label={k.name} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => step(k.by)} />
              ))}
            </div>
          </div>
          <p className="m-0 min-w-0 font-mono text-small wrap-anywhere text-fg-muted">
            {active.status === "waiting" ? active.target.replace(/^write /, "") : active.target}
            {active.diff && <span className="ms-3 whitespace-nowrap text-fg">{active.diff}</span>}
          </p>
          {active.status === "waiting" ? (
            <div className="pt-2">
              <Button size={size} variant="primary" onClick={approveActive}>
                Approve write
              </Button>
            </div>
          ) : (
            active.output &&
            active.output.length > 0 && (
              <>
                <div className="pt-2">
                  <Button size={size} aria-expanded={expanded} onClick={toggleExpanded}>
                    {expanded ? "Hide output" : "Output"}
                  </Button>
                </div>
                {expanded && (
                  <div className="grid min-w-0 gap-1 border-t border-line-strong pt-3 font-mono text-small text-fg-muted">
                    {active.output.map((line, i) => (
                      <div key={i} className="min-w-0 wrap-anywhere">
                        {line}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )
          )}
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
