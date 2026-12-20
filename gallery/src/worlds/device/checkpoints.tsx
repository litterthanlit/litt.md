/**
 * Checkpoints, the Device body (the Device studies, agent time travel): an agent's turns on a tape with a HEAD needle, a
 * list under it, and a Rewind key. The same contract as Flat's pull-back line: the turns, how many a rewind undoes, Rewind and Redo.
 *
 * - The tape: a hairline ruler with a tick per turn and a signal-red HEAD needle on the newest turn kept. A press on the
 *   tape picks a turn. The needle moves by transform on the instant tier, in steps, never a spring.
 * - The list (`role="listbox"`): a row per turn, in time order: when (mono), what the agent did and its target, and what it
 *   changed (`+12 −3`, or a test run's result in a word). The turn a rewind would land on wears the selection bar
 *   (--select); the turns it would undo are muted and struck through (R12, never faded).
 * - The footer: one figure says how many turns a rewind undoes ("Rewind undoes 2 turns"); the Rewind key is the one
 *   primary (ink on canvas) and, once something is undone, a Redo key brings it all back.
 * - Keys: the list is one tab stop. Up and Down move the pick, Home and End go to the ends, Enter rewinds. A polite status
 *   says what a move or a rewind did. Silent and still at rest (R4).
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";
import { CHECKPOINTS, VERB, plural, type CheckpointsProps } from "@/components/checkpoints";

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border ";

/** Device: a tape with a HEAD needle, the turns as a list, and Rewind and Redo keys. */
export function CheckpointsDeviceBody({ title = "Fix checkout retry", checkpoints = CHECKPOINTS, onRewind, onRedo, className = "" }: CheckpointsProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const { play } = useSound();
  const track = useRef<HTMLDivElement>(null);
  const n = checkpoints.length;

  /* `head` turns are kept; the pick is the turn a rewind would keep through. */
  const [head, setHead] = useState(n);
  const [pick, setPick] = useState(n - 1);
  const [live, setLive] = useState("");

  const undoing = Math.max(0, head - (pick + 1));
  const undone = n - head;
  const at = (i: number) => checkpoints[i];

  const move = (to: number) => {
    const i = Math.min(n - 1, Math.max(0, to));
    setPick(i);
    play("notch");
    const c = at(i);
    const gone = head - (i + 1);
    setLive(c ? `${VERB[c.kind]} ${c.target} at ${c.at}. A rewind would undo ${plural(Math.max(0, gone), "turn")}.` : "");
  };

  const rewind = () => {
    if (!undoing) return;
    play("key-down");
    setHead(pick + 1);
    setLive(`Rewound ${plural(undoing, "turn")}.`);
    onRewind?.(undoing);
  };

  const redo = () => {
    if (!undone) return;
    play("key-down");
    setHead(n);
    setPick(n - 1);
    setLive(`Redid ${plural(undone, "turn")}.`);
    onRedo?.(undone);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") move(pick + 1);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") move(pick - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(n - 1);
    else if (e.key === "Enter") rewind();
    else return;
    e.preventDefault();
  };

  const onTape = (e: PointerEvent<HTMLDivElement>) => {
    const box = track.current?.getBoundingClientRect();
    if (e.button !== 0 || !box?.width) return;
    move(Math.floor(Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width)) * n));
  };

  const pct = (i: number) => (n <= 1 ? 50 : ((i + 0.5) / n) * 100);
  const slide = reduced ? "none" : "transform var(--dur-instant) var(--ease-matter)";

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="min-w-0 truncate text-small font-title text-fg">
          {title}
        </span>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          {undone ? `${plural(undone, "turn")} undone` : `${plural(n, "turn")}`}
        </span>
      </div>

      <div
        ref={track}
        onPointerDown={onTape}
        aria-hidden="true"
        className="relative h-9 w-full min-w-0 cursor-pointer overflow-hidden border-b border-line select-none"
      >
        <div className="absolute inset-x-0 inset-y-0 flex items-center">
          {checkpoints.map((c, i) => (
            <span key={c.id} className="grid h-full flex-1 place-items-center">
              <span className={"w-px " + (i < head ? "h-4 bg-fg-muted" : "h-2.5 bg-fg-subtle opacity-40")} />
            </span>
          ))}
        </div>
        {pick + 1 !== head && (
          <div className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${pct(pick) - 50}%)`, transition: slide }}>
            <span className="absolute inset-y-1 left-1/2 w-[1.5px] -translate-x-1/2 bg-select forced-colors:bg-[Highlight]" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${pct(Math.max(0, head - 1)) - 50}%)`, transition: slide }}>
          <span className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-signal forced-colors:bg-[Highlight]" />
        </div>
      </div>

      <div
        role="listbox"
        tabIndex={0}
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={`${uid}-cp-${at(pick)?.id}`}
        onKeyDown={onKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {checkpoints.map((c, i) => {
          const sel = i === pick;
          const gone = i >= head || i > pick;
          const tone = sel ? "text-select-ink" : gone ? "text-fg-muted line-through" : "text-fg";
          return (
            <div
              key={c.id}
              id={`${uid}-cp-${c.id}`}
              role="option"
              aria-selected={sel}
              onClick={() => move(i)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                (sel ? "bg-select forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "hover:bg-surface-2")
              }
            >
              <span className="flex min-w-0 items-baseline gap-2.5">
                <span className={"shrink-0 font-mono text-caption tabular-nums " + (sel ? "text-select-ink" : "text-fg-subtle")}>{c.at}</span>
                <span className={"min-w-0 truncate text-small " + tone}>
                  <span className={sel ? "" : "text-fg-muted"}>{VERB[c.kind]} </span>
                  <span className="font-mono text-caption">{c.target}</span>
                </span>
              </span>
              <span className={"shrink-0 font-mono text-caption tabular-nums " + (sel ? "text-select-ink" : "text-fg-subtle")}>
                {c.result ? c.result.text : `+${c.added} −${c.removed}`}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-small text-fg-muted tabular-nums">
          Rewind undoes <span className="text-fg">{plural(undoing, "turn")}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {undone > 0 && (
            <button type="button" data-part="key" onClick={redo} className={KEY + "bg-block text-fg hover:bg-(--block-hover)"}>
              Redo
            </button>
          )}
          <button type="button" data-part="key" disabled={!undoing} onClick={rewind} className={KEY + (undoing ? "bg-fg text-canvas" : "bg-surface-2 text-fg-disabled")}>
            Rewind
          </button>
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
