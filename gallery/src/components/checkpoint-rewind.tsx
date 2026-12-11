/**
 * CheckpointRewind, a Flat part (skills/litt-md/taste/litt-principles.md, Flat): an agent's turns on one white paper,
 * and a line marked Now that you pull back up through them to undo what came after.
 *
 * - One line per checkpoint: when, its mark, what the agent did (`Edited`, `Ran`, `Created`, `Deleted` and the path or
 *   command), what it changed (`+add −del`, or a test run's result in a word) and when.
 * - The Now line sits under the newest checkpoint. Dragged, it follows the hand 1:1; every turn it passes dims and its
 *   mark turns back a full circle, and the footer counts what undoing them would do, files it would bring back
 *   included. Let go and it springs to the nearest turn. On the keyboard it is a slider: arrows step a turn at a time.
 * - Rewind removes the undone turns and Redo brings them back.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { EditIcon, PlusIcon, TerminalIcon, TrashIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type Checkpoint = {
  /** Stable id. */
  id: string;
  /** What the turn did: changed a file, ran a command, created or deleted a file. */
  kind: "edit" | "run" | "create" | "delete";
  /** The file, or for `run` the command, e.g. "checkout/pay.tsx" or "pnpm test checkout". */
  target: string;
  /** Lines added (0 for `run`). */
  added: number;
  /** Lines removed (0 for `run`). */
  removed: number;
  /** For `run`: the result in a few words, and whether it is good news. */
  result?: { text: string; good: boolean };
  /** When the checkpoint was taken, as shown, e.g. "12:41". */
  at: string;
};

export type CheckpointRewindProps = {
  /** What the session is about. */
  title?: string;
  /** The checkpoints, oldest first. */
  checkpoints?: Checkpoint[];
  /** Fires on Rewind with how many turns, newest first, were undone. */
  onRewind?: (turns: number) => void;
  /** Fires on Redo with how many turns came back. */
  onRedo?: (turns: number) => void;
  className?: string;
};

export const CHECKPOINTS: Checkpoint[] = [
  { id: "c1", kind: "edit", target: "checkout/pay.tsx", added: 12, removed: 3, at: "12:31" },
  { id: "c2", kind: "run", target: "pnpm test checkout", added: 0, removed: 0, result: { text: "2 failed", good: false }, at: "12:33" },
  { id: "c3", kind: "edit", target: "hooks/use-retry.ts", added: 8, removed: 5, at: "12:34" },
  { id: "c4", kind: "create", target: "checkout/retry.spec.ts", added: 41, removed: 0, at: "12:36" },
  { id: "c5", kind: "run", target: "pnpm test checkout", added: 0, removed: 0, result: { text: "Passed", good: true }, at: "12:38" },
  { id: "c6", kind: "edit", target: "lib/db.ts", added: 22, removed: 2, at: "12:40" },
  { id: "c7", kind: "delete", target: "lib/cache.ts", added: 0, removed: 64, at: "12:41" },
];

const ROW = 36;
const VERB = { edit: "Edited", run: "Ran", create: "Created", delete: "Deleted" } as const;
const PRESSABLE =
  "litt-target relative [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** What undoing `turns` would do: lines back and gone, files brought back and files taken away. */
function undoOf(turns: Checkpoint[]) {
  return {
    back: turns.reduce((n, c) => n + c.removed, 0),
    gone: turns.reduce((n, c) => n + c.added, 0),
    restores: turns.filter((c) => c.kind === "delete").map((c) => fileName(c.target)),
    removes: turns.filter((c) => c.kind === "create").map((c) => fileName(c.target)),
  };
}

/** Flat's rewind through an agent's checkpoints: pull Now up through the turns, then rewind or redo. */
export function CheckpointRewind({ title = "Fix checkout retry", checkpoints = CHECKPOINTS, onRewind, onRedo, className = "" }: CheckpointRewindProps) {
  const { reduced } = useMotionDial();
  const responsive = useTransition("responsive");
  const expressive = useTransition("expressive");
  const leave = useExit("responsive");
  const titleId = useId();
  const hintId = useId();

  /* `shown` turns are on the page; the Now line sits under the first `cut` of them. */
  const [shown, setShown] = useState(checkpoints.length);
  const [cut, setCut] = useState(checkpoints.length);
  const [live, setLive] = useState("");
  const [dragging, setDragging] = useState(false);
  const y = useMotionValue(checkpoints.length * ROW);
  const list = useRef<HTMLDivElement | null>(null);
  const footer = useRef<HTMLDivElement | null>(null);
  const settle = useRef<ReturnType<typeof animate> | null>(null);

  const undoing = shown - cut;
  const undone = checkpoints.slice(cut, shown);
  const keep = checkpoints[cut - 1];

  const moveTo = useCallback(
    (to: number, say = true) => {
      settle.current?.stop();
      setCut(to);
      if (reduced) y.set(to * ROW);
      else settle.current = animate(y, to * ROW, expressive);
      if (!say) return;
      const n = shown - to;
      setLive(n === 0 ? "At the latest checkpoint." : `Undo ${plural(n, "turn")}, back to ${to ? checkpoints[to - 1]!.at : "the start"}.`);
    },
    [checkpoints, expressive, reduced, shown, y],
  );

  /* The drag: the line follows the hand 1:1 inside the list, and lands on the nearest turn when it lets go. The window
     listeners are stable wrappers over the latest handlers, so a render mid-drag cannot pull them out from under it. */
  const grab = useRef<{ offset: number; scale: number; top: number } | null>(null);
  const handlers = useRef<{ move: (e: PointerEvent) => void; up: () => void }>({ move: () => {}, up: () => {} });
  handlers.current.move = (e) => {
    const g = grab.current;
    if (!g) return;
    const at = Math.min(shown * ROW, Math.max(0, (e.clientY - g.top) / g.scale - g.offset));
    y.set(at);
    setCut(Math.round(at / ROW));
  };
  handlers.current.up = () => {
    if (!grab.current) return;
    grab.current = null;
    setDragging(false);
    unlisten();
    moveTo(Math.round(y.get() / ROW));
  };
  const onMove = useCallback((e: PointerEvent) => handlers.current.move(e), []);
  const onUp = useCallback(() => handlers.current.up(), []);
  const unlisten = useCallback(() => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  }, [onMove, onUp]);
  useEffect(
    () => () => {
      unlisten();
      settle.current?.stop();
    },
    [unlisten],
  );

  const rewind = () => {
    if (!undoing) return;
    const u = undoOf(undone);
    setShown(cut);
    setLive(`Rewound ${plural(undoing, "turn")}${u.restores.length ? `, ${u.restores.join(" and ")} restored` : ""}.`);
    onRewind?.(undoing);
  };
  const redo = () => {
    const back = checkpoints.length - shown;
    setShown(checkpoints.length);
    moveTo(checkpoints.length, false);
    setLive(`Redid ${plural(back, "turn")}.`);
    onRedo?.(back);
  };

  /* The footer steps up as rewound turns leave; it glides there instead of jumping. */
  const footerY = useMotionValue(0);
  const footerTop = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = footer.current;
    if (!el) return;
    const top = el.offsetTop;
    const before = footerTop.current;
    footerTop.current = top;
    if (before === null || before === top || reduced) return;
    footerY.set(footerY.get() + before - top);
    animate(footerY, 0, responsive);
  }, [shown, footerY, reduced, responsive]);

  const u = undoOf(undone);
  const rewound = shown < checkpoints.length;
  const status = undoing
    ? { id: `back${cut}`, word: `Back to ${keep ? keep.at : "the start"}`, tone: "text-fg" }
    : rewound
      ? { id: "rewound", word: `Rewound to ${keep ? keep.at : "the start"}`, tone: "text-fg" }
      : { id: "latest", word: "Latest", tone: "text-fg-muted" };
  const valueText = undoing ? `Undo ${plural(undoing, "turn")}, back to ${keep ? `${VERB[keep.kind]} ${keep.target} at ${keep.at}` : "the start"}` : "Latest checkpoint";

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-body="flat"
        data-part="paper"
        className="litt-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-5 text-fg select-none forced-colors:border"
      >
        <header className="flex min-w-0 items-baseline justify-between gap-3">
          <h3 id={titleId} className="min-w-0 text-small font-title text-fg">
            {title}
          </h3>
          <Swap id={status.id} className={"shrink-0 text-caption font-title tabular-nums " + status.tone} reduced={reduced}>
            {status.word}
          </Swap>
        </header>

        <div ref={list} className="relative grid min-w-0 grid-cols-1">
          <ol aria-label="Checkpoints" className="grid min-w-0 grid-cols-1">
            <AnimatePresence initial={false} mode="popLayout">
              {checkpoints.slice(0, shown).map((c, i) => (
                <CheckpointLine key={c.id} checkpoint={c} index={i} y={y} undone={i >= cut} reduced={reduced} leave={leave} />
              ))}
            </AnimatePresence>
          </ol>

          {/* Now: an ink line across the list under the last turn kept, its grip over the times between two lines. */}
          <motion.div style={{ y }} className="pointer-events-none absolute inset-x-0 top-0 h-0">
            <span aria-hidden="true" className="absolute top-[-0.75px] right-0 left-0 h-[1.5px] rounded-pill bg-fg forced-colors:bg-[CanvasText]" />
            <span
              role="slider"
              tabIndex={0}
              aria-label="Rewind point"
              aria-valuemin={0}
              aria-valuemax={shown}
              aria-valuenow={undoing}
              aria-valuetext={valueText}
              aria-describedby={hintId}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === "mouse") return;
                const box = list.current!.getBoundingClientRect();
                const scale = box.height / list.current!.offsetHeight || 1;
                settle.current?.stop();
                grab.current = { offset: (e.clientY - box.top) / scale - y.get(), scale, top: box.top };
                setDragging(true);
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
                window.addEventListener("pointercancel", onUp);
              }}
              onKeyDown={(e) => {
                const step: Record<string, number> = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1, PageUp: -3, PageDown: 3 };
                if (e.key in step) moveTo(Math.min(shown, Math.max(0, cut + step[e.key]!)));
                else if (e.key === "Home") moveTo(shown);
                else if (e.key === "End") moveTo(0);
                else if (e.key === "Enter") rewind();
                else return;
                e.preventDefault();
              }}
              className={
                "litt-target [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border" +
                " pointer-events-auto absolute top-0 left-0 inline-flex h-5 -translate-y-1/2 touch-none items-center rounded-pill bg-fg px-2 text-caption font-title text-canvas transition-transform duration-(--dur-instant) ease-litt forced-colors:bg-[CanvasText] forced-colors:text-[Canvas] " +
                (dragging ? "cursor-grabbing scale-105" : "cursor-grab")
              }
            >
              Now
            </span>
          </motion.div>
        </div>

        <motion.div ref={footer} style={{ y: footerY }} className="flex min-w-0 items-center justify-between gap-3">
          <Swap id={undoing ? `u${undoing}` : rewound ? "rewound" : "all"} className="min-w-0 text-caption font-normal text-fg-muted tabular-nums" reduced={reduced} wrap>
            {undoing ? (
              <>
                Undo {plural(undoing, "turn")}
                {(u.back > 0 || u.gone > 0) && (
                  <>
                    {" · "}
                    <span className="text-success">+{u.back}</span> <span className="text-danger">−{u.gone}</span>
                  </>
                )}
                {u.restores.length > 0 && <> · brings back {u.restores.join(", ")}</>}
              </>
            ) : rewound ? (
              <>{plural(checkpoints.length - shown, "turn")} undone</>
            ) : (
              <>{plural(checkpoints.length, "checkpoint")}</>
            )}
          </Swap>
          {rewound && !undoing ? (
            <button
              type="button"
              onClick={redo}
              className={
                PRESSABLE +
                " inline-flex h-9 shrink-0 cursor-pointer items-center rounded-pill bg-block px-4 text-small font-title text-fg transition-transform duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)]"
              }
            >
              Redo
            </button>
          ) : (
            <button
              type="button"
              aria-disabled={!undoing}
              onClick={rewind}
              className={
                PRESSABLE +
                " inline-flex h-9 shrink-0 items-center rounded-pill px-4 text-small font-title transition-[background-color,color,transform] duration-(--dur-instant) ease-litt " +
                (undoing
                  ? "cursor-pointer bg-fg text-canvas motion-safe:active:scale-[var(--press-scale)] forced-colors:bg-[ButtonText] forced-colors:text-[ButtonFace]"
                  : "cursor-default bg-block text-fg-muted")
              }
            >
              Rewind
            </button>
          )}
        </motion.div>

        <span id={hintId} className="sr-only">
          Arrow keys move it a turn at a time; Enter rewinds to it.
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {live}
        </span>
      </section>
    </div>
  );
}

/** One checkpoint on one line. As the Now line passes it, it dims and its mark turns back a full circle, 1:1. */
function CheckpointLine({
  checkpoint: c,
  index,
  y,
  undone,
  reduced,
  leave,
}: {
  checkpoint: Checkpoint;
  index: number;
  y: MotionValue<number>;
  undone: boolean;
  reduced: boolean;
  leave: ReturnType<typeof useExit>;
}) {
  const passed = useTransform(y, (v) => Math.min(1, Math.max(0, ((index + 1) * ROW - v) / ROW)));
  const opacity = useTransform(passed, (p) => 1 - 0.62 * p);
  const rotate = useTransform(passed, (p) => (reduced ? 0 : -360 * p));
  const Mark = { edit: EditIcon, run: TerminalIcon, create: PlusIcon, delete: TrashIcon }[c.kind];
  return (
    <motion.li
      style={{ opacity }}
      exit={reduced ? undefined : { opacity: 0, y: -6, transition: leave }}
      className="flex h-9 min-w-0 items-center gap-2.5 text-caption font-normal"
    >
      <span className="w-10 shrink-0 text-fg-muted tabular-nums">{c.at}</span>
      <motion.span aria-hidden="true" style={{ rotate }} className="grid size-3.5 shrink-0 place-items-center text-fg-muted">
        <Mark size={12} />
      </motion.span>
      <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
        <span className="shrink-0 text-fg-muted">{VERB[c.kind]}</span>
        <span className="min-w-0 truncate font-mono text-fg">{c.target}</span>
      </span>
      {undone && <span className="sr-only">, to be undone</span>}
      <span className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
        {c.result ? (
          <span className={"font-sans font-title " + (c.result.good ? "text-success" : "text-danger")}>{c.result.text}</span>
        ) : (
          <>
            {c.added > 0 && <span className="text-success">+{c.added}</span>}
            {c.removed > 0 && <span className="text-danger">−{c.removed}</span>}
          </>
        )}
      </span>
    </motion.li>
  );
}

/** Words that change cross on a small blur spring. */
function Swap({ id, reduced, className = "", wrap = false, children }: { id: string; reduced: boolean; className?: string; wrap?: boolean; children: ReactNode }) {
  const enter = useTransition("responsive");
  const leave = useExit("instant");
  return (
    <span className={"relative inline-grid " + className}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={id}
          initial={reduced ? false : { opacity: 0, y: 4, filter: "blur(2px)" }} // litt-allow: the blur swap (Nick, 2026-12-10)
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: enter }} // litt-allow: the blur swap (Nick, 2026-12-10)
          exit={reduced ? undefined : { opacity: 0, y: -4, filter: "blur(2px)", transition: leave }} // litt-allow: the blur swap (Nick, 2026-12-10)
          className={wrap ? "min-w-0" : "whitespace-nowrap"}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
