/**
 * Checkpoints, the Device body (the Device studies, agent time travel): an agent's turns on a tape with a HEAD needle, a
 * list under it, and a Rewind key. The same contract as Flat's pull-back line: the turns, how many a rewind undoes, Rewind and Redo.
 *
 * - The tape: a ruler cut into the body, five ticks a turn, and a signal-red HEAD needle on the newest turn kept. Press or
 *   drag on the tape to pick a turn: the ticks up to the pick turn ink and the ones beside the hand stand up. The needle
 *   moves by transform on the instant tier, in steps, never a spring.
 * - The list (`role="listbox"`): a row per turn, in order: what the agent did and its target, and what it
 *   changed (`+12 −3`, or a test run's result in a word). The turn a rewind would land on wears the selection bar
 *   (--select); the turns it would undo are muted and struck through (R12, never faded).
 * - The footer: one figure says how many turns a rewind undoes ("Undoes two turns"); the Rewind key is the one
 *   primary (ink on canvas) and, once something is undone, a Redo key brings it all back.
 * - Keys: the list is one tab stop. Up and Down move the pick, Home and End go to the ends, Enter rewinds. A polite status
 *   says what a move or a rewind did. Silent and still at rest (R4).
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { lastInput, useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";
import { CHECKPOINTS, VERB, turnsIn, type CheckpointsProps } from "@/components/checkpoints";

const TICKS = 5;

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "matter-press " +
  "active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border ";

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Device: a tape with a HEAD needle, the turns as a list, and Rewind and Redo keys. */
export function CheckpointsDeviceBody({ checkpoints = CHECKPOINTS, onRewind, onRedo, label = "Checkpoints", className = "" }: CheckpointsProps) {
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

  const list = useRef<HTMLDivElement>(null);

  const move = (to: number) => {
    const i = Math.min(n - 1, Math.max(0, to));
    setPick(i);
    play("notch");
    const c = at(i);
    const gone = head - (i + 1);
    setLive(c ? `${VERB[c.kind]} ${c.target}. A rewind would undo ${turnsIn(Math.max(0, gone))}.` : "");
  };

  const rewind = () => {
    if (!undoing) return;
    play("key-down");
    setHead(pick + 1);
    /* Rewind goes disabled under the hand, and Redo leaves: the turns take the focus. */
    list.current?.focus({ preventScroll: true });
    setLive(`Rewound ${turnsIn(undoing)}.`);
    onRewind?.(undoing);
  };

  const redo = () => {
    if (!undone) return;
    play("key-down");
    setHead(n);
    list.current?.focus({ preventScroll: true });
    setPick(n - 1);
    setLive(`Redid ${turnsIn(undone)}.`);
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

  /* The hand on the tape: where it is (in turns, for the ticks beside it) and whether it is dragging. */
  const [hand, setHand] = useState<number | null>(null);
  const held = useRef(false);
  const onTape = (e: PointerEvent<HTMLDivElement>) => {
    const box = track.current?.getBoundingClientRect();
    if (!box?.width) return;
    const x = Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width)) * n;
    setHand(x);
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      held.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const i = Math.floor(x);
    if (held.current && (i !== pick || e.type === "pointerdown")) move(i);
  };
  const letGo = () => {
    held.current = false;
  };

  const pct = (i: number) => (n <= 1 ? 50 : ((i + 0.5) / n) * 100);
  const slide = reduced || lastInput() === "keyboard" ? "none" : "transform var(--dur-instant) var(--ease-matter)";

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="min-w-0 truncate text-small font-title text-fg">
          {label}
        </span>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          {sentence(undone ? `${turnsIn(undone)} undone` : turnsIn(n))}
        </span>
      </div>

      <div
        ref={track}
        data-part="well"
        onPointerDown={onTape}
        onPointerMove={onTape}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onPointerLeave={() => !held.current && setHand(null)}
        aria-hidden="true"
        className="relative h-11 w-full min-w-0 cursor-pointer touch-pan-y overflow-hidden rounded-control bg-tray shadow-(--tray-shade) select-none forced-colors:border"
      >
        {/* A ruler: five ticks a turn, the middle one tall. Ticks up to the pick are ink, and the ones beside a hand stand up. */}
        <div className="absolute inset-0 flex items-center">
          {Array.from({ length: n * TICKS }, (_, i) => {
            const x = (i + 0.5) / TICKS;
            const major = i % TICKS === 2;
            const near = hand === null ? 0 : Math.max(0, 1 - Math.abs(x - hand) / 0.6);
            return (
              <span key={i} className="grid h-full flex-1 place-items-center">
                <span
                  className={
                    "w-px transition-[scale] duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:bg-[CanvasText] " +
                    (major ? "h-4 " : "h-2 ") +
                    (x <= pick + 0.5 ? "bg-fg" : "bg-[color-mix(in_oklab,var(--fg)_28%,transparent)]")
                  }
                  style={{ scale: `1 ${1 + near * 0.9}` }}
                />
              </span>
            );
          })}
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
        ref={list}
        role="listbox"
        tabIndex={0}
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={`${uid}-cp-${at(pick)?.id}`}
        onKeyDown={onKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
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
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "matter-press " +
                (sel ? "bg-select forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]" : "hover:bg-surface-2")
              }
            >
              <span className="flex min-w-0 items-baseline gap-2.5">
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
          Undoes <span className="text-fg">{turnsIn(undoing)}</span>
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
