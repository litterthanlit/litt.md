/**
 * Checkpoints, a Flat part with a Device body (worlds/device/checkpoints.tsx) (skills/matter-ui/taste/anatomies.md,
 * Checkpoints): an agent's turns as checkpoints you pull back through to undo what came after. Flat draws the list on the
 * page with a line marked Now to drag up through the turns; Device draws a tape with a HEAD needle, a list of turns and a
 * Rewind key. One contract: the props, the checkpoints and the callbacks are the same in both.
 *
 * - The loud thing is the Now line: an ink line across the list under the newest turn kept, with its "Now" grip. There is
 *   no paper, no header, no big figure and no times.
 * - One 36px row per checkpoint: its mark, the verb in grey (`Edited`, `Ran`, `Created`, `Deleted`), the file or command in
 *   ink mono, and what it changed (`+add` in green and `−del` in red, or a test run's result in a word).
 * - Drag Now up, or use the arrow keys, to preview: it follows the hand 1:1, every turn it passes goes grey and struck
 *   through (never faded), and its mark turns back a full circle. Let go and it springs to the nearest turn. On the
 *   keyboard Now is a slider: arrows step a turn at a time, Home and End go to the ends, Enter rewinds.
 * - The footer says in words what Rewind undoes ("Undoes three turns") and Rewind is the primary. Once rewound the footer
 *   says what was undone and the primary becomes Redo, which brings the turns back.
 * - The `label` names the section and the list. Depth does not draw it; Device uses it as its header.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { Button } from "@/components/button";
import { EditIcon, PlusIcon, StatusDot, TerminalIcon, TrashIcon } from "@/components/icons";
import { byWorld, useExit, useMaterial, useMotionDial, useTransition } from "@/motion";
import { CheckpointsDeviceBody } from "@/worlds/device/checkpoints";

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
};

export type CheckpointsProps = {
  /** The checkpoints, oldest first. */
  checkpoints?: Checkpoint[];
  /** Fires on Rewind with how many turns, newest first, were undone. */
  onRewind?: (turns: number) => void;
  /** Fires on Redo with how many turns came back. */
  onRedo?: (turns: number) => void;
  /** What the session is about, such as "Fix checkout retry". It names the section and the list for assistive tech; Depth does not draw it and Device uses it as its header. */
  label?: string;
  /** Extra classes for the part, such as a width. */
  className?: string;
};

export const CHECKPOINTS: Checkpoint[] = [
  { id: "c1", kind: "edit", target: "checkout/pay.tsx", added: 12, removed: 3 },
  { id: "c2", kind: "run", target: "pnpm test checkout", added: 0, removed: 0, result: { text: "two failed", good: false } },
  { id: "c3", kind: "edit", target: "hooks/use-retry.ts", added: 8, removed: 5 },
  { id: "c4", kind: "create", target: "checkout/retry.spec.ts", added: 41, removed: 0 },
  { id: "c5", kind: "run", target: "pnpm test checkout", added: 0, removed: 0, result: { text: "Passed", good: true } },
  { id: "c6", kind: "edit", target: "lib/db.ts", added: 22, removed: 2 },
  { id: "c7", kind: "delete", target: "lib/cache.ts", added: 0, removed: 64 },
];

export const ROW = 36;
export const VERB = { edit: "Edited", run: "Ran", create: "Created", delete: "Deleted" } as const;
const ONES = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
/** A count of turns in words up to twenty, digits above: "three turns", "one turn", "no turns". */
export const turnsIn = (n: number) => `${Number.isInteger(n) && n >= 0 && n <= 20 ? ONES[n] : n} ${n === 1 ? "turn" : "turns"}`;
export const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** What undoing `turns` would do: files brought back and files taken away. */
function undoOf(turns: Checkpoint[]) {
  return {
    restores: turns.filter((c) => c.kind === "delete").map((c) => fileName(c.target)),
    removes: turns.filter((c) => c.kind === "create").map((c) => fileName(c.target)),
  };
}

/** An agent's checkpoints: Flat pulls Now up through the turns, Device moves a HEAD needle along a tape; then rewind or redo. */
export function Checkpoints(props: CheckpointsProps) {
  const Body = byWorld(useMaterial(), { press: CheckpointsFlatBody, device: CheckpointsDeviceBody });
  return <Body {...props} />;
}

function CheckpointsFlatBody({ checkpoints = CHECKPOINTS, onRewind, onRedo, label = "Checkpoints", className = "" }: CheckpointsProps) {
  const { reduced } = useMotionDial();
  const responsive = useTransition("responsive");
  const expressive = useTransition("expressive");
  const leave = useExit("responsive");
  const labelId = useId();
  const hintId = useId();

  /* `shown` turns are on the page; the Now line sits under the first `cut` of them. */
  const [rawShown, setShown] = useState(checkpoints.length);
  const [rawCut, setCut] = useState(checkpoints.length);
  const [live, setLive] = useState("");
  const [dragging, setDragging] = useState(false);
  const y = useMotionValue(checkpoints.length * ROW);
  const list = useRef<HTMLDivElement | null>(null);
  const footer = useRef<HTMLDivElement | null>(null);
  const grip = useRef<HTMLSpanElement | null>(null);
  const settle = useRef<ReturnType<typeof animate> | null>(null);

  const shown = Math.min(rawShown, checkpoints.length);
  const cut = Math.min(rawCut, shown);
  const undoing = shown - cut;
  const undone = checkpoints.slice(cut, shown);
  const keep = cut > 0 ? checkpoints[cut - 1] : undefined;

  const moveTo = useCallback(
    (to: number, say = true) => {
      // Redo restores the full list in this render. The old visible length is no longer its limit.
      const clamped = Math.max(0, Math.min(checkpoints.length, to));
      settle.current?.stop();
      setCut(clamped);
      if (reduced) y.set(clamped * ROW);
      else settle.current = animate(y, clamped * ROW, expressive);
      if (!say) return;
      const n = shown - clamped;
      const landed = clamped > 0 ? checkpoints[clamped - 1] : undefined;
      setLive(n === 0 ? "At the latest checkpoint." : `Undoes ${turnsIn(n)}, back to ${landed ? `${VERB[landed.kind]} ${landed.target}` : "the start"}.`);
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

  /* Reconcile selected checkpoint by stable ID, clamp indices and reset drag position whenever history changes. */
  const prevHistory = useRef<{ ids: string[]; shown: number; cutId: string | null }>({
    ids: checkpoints.map((c) => c.id),
    shown: checkpoints.length,
    cutId: checkpoints.at(-1)?.id ?? null,
  });
  useLayoutEffect(() => {
    const prev = prevHistory.current;
    const ids = checkpoints.map((c) => c.id);
    const sameList = ids.length === prev.ids.length && ids.every((id, i) => id === prev.ids[i]);
    if (sameList) {
      prev.shown = shown;
      prev.cutId = cut > 0 ? checkpoints[cut - 1]?.id ?? null : null;
      return;
    }
    if (grab.current) {
      grab.current = null;
      setDragging(false);
      unlisten();
    }
    settle.current?.stop();
    // Follow the tip while live. A preview or a rewind stays anchored to the last turn kept.
    const wasLive = prev.shown === prev.ids.length;
    const visibleId = prev.ids[prev.shown - 1];
    const visibleAt = visibleId === undefined ? -1 : ids.indexOf(visibleId);
    const nextShown = wasLive || (prev.shown > 0 && visibleAt < 0) ? ids.length : visibleAt + 1;
    const keptAt = prev.cutId === null ? -1 : ids.indexOf(prev.cutId);
    const atTip = wasLive && prev.cutId === (visibleId ?? null);
    const nextCut = atTip || (prev.cutId !== null && keptAt < 0) ? nextShown : Math.min(keptAt + 1, nextShown);
    setShown(nextShown);
    setCut(nextCut);
    y.set(nextCut * ROW);
    prevHistory.current = {
      ids,
      shown: nextShown,
      cutId: nextCut > 0 ? checkpoints[nextCut - 1]?.id ?? null : null,
    };
  }, [checkpoints, cut, shown, unlisten, y]);

  const rewind = () => {
    if (!undoing) return;
    const u = undoOf(undone);
    setShown(cut);
    setLive(`Rewound ${turnsIn(undoing)}${u.restores.length ? `, ${u.restores.join(" and ")} restored` : ""}.`);
    onRewind?.(undoing);
  };
  const redo = () => {
    const back = checkpoints.length - shown;
    setShown(checkpoints.length);
    moveTo(checkpoints.length, false);
    setLive(`Redid ${turnsIn(back)}.`);
    /* Redo takes the footer with it, so focus goes to the Now line first and a keyboard is never dropped on the page. */
    grip.current?.focus({ preventScroll: true });
    onRedo?.(back);
  };

  /* The footer steps up as rewound turns leave; it glides there instead of jumping. */
  const footerY = useMotionValue(0);
  const footerTop = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = footer.current;
    if (!el) {
      /* No footer at rest: it arrives where it is, with no glide. */
      footerTop.current = null;
      return;
    }
    const top = el.offsetTop;
    const before = footerTop.current;
    footerTop.current = top;
    if (before === null || before === top || reduced) return;
    footerY.set(footerY.get() + before - top);
    animate(footerY, 0, responsive);
  }, [shown, footerY, reduced, responsive]);

  const rewound = shown < checkpoints.length;
  const valueText = undoing ? `Undoes ${turnsIn(undoing)}, back to ${keep ? `${VERB[keep.kind]} ${keep.target}` : "the start"}` : "Latest checkpoint";
  const foot = undoing ? `Undoes ${turnsIn(undoing)}` : `Rewound ${turnsIn(checkpoints.length - shown)}`;

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={labelId}
        data-body="flat"
        data-depth-part="checkpoints"
        className="grid grid-cols-1 gap-3 text-fg select-none"
      >
        <h3 id={labelId} className="sr-only">
          {label}
        </h3>

        <div ref={list} className="relative grid min-w-0 grid-cols-1">
          <ol aria-labelledby={labelId} className="grid min-w-0 grid-cols-1">
            <AnimatePresence initial={false} mode="popLayout">
              {checkpoints.slice(0, shown).map((c, i) => (
                <CheckpointLine key={c.id} checkpoint={c} index={i} y={y} undone={i >= cut} answer={(undoing > 0 || rewound) && i === cut - 1} reduced={reduced} leave={leave} />
              ))}
            </AnimatePresence>
          </ol>

          {/* Now: an ink line across the list under the last turn kept, its grip over the rows between two lines. */}
          <motion.div style={{ y }} data-rewind-line="" className="pointer-events-none absolute inset-x-0 top-0 h-0">
            <span aria-hidden="true" className="absolute top-[-0.75px] right-0 left-0 h-[1.5px] rounded-pill bg-fg forced-colors:bg-[CanvasText]" />
            <span
              ref={grip}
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
                "matter-target [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border" +
                " pointer-events-auto absolute top-0 left-0 inline-flex h-5 -translate-y-1/2 touch-none items-center rounded-pill bg-fg px-2 text-caption font-title text-canvas transition-transform duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText] forced-colors:text-[Canvas] " +
                (dragging ? "cursor-grabbing scale-105" : "cursor-grab")
              }
            >
              Now
            </span>
          </motion.div>
        </div>

        {/* At rest the part is the list and the Now line. The footer shows once Now has moved back, and after a rewind. */}
        {(undoing > 0 || rewound) && (
          <motion.div ref={footer} style={{ y: footerY }} className="flex min-w-0 items-center justify-between gap-3">
            <span className="min-w-0 text-small font-normal text-fg-muted">{foot}</span>
            {rewound && !undoing ? (
              <Button variant="primary" onClick={redo}>
                Redo
              </Button>
            ) : (
              <Button variant="primary" onClick={rewind}>
                Rewind
              </Button>
            )}
          </motion.div>
        )}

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

/** One checkpoint on one line. As the Now line passes it, its mark turns back a full circle, 1:1, and once past it
    the line turns muted and struck through: still readable, at 4.5:1 or better (R12). The answer is the part's one
    tinted line (R13): the turn a rewind would land on. */
function CheckpointLine({
  checkpoint: c,
  index,
  y,
  undone,
  answer,
  reduced,
  leave,
}: {
  checkpoint: Checkpoint;
  index: number;
  y: MotionValue<number>;
  undone: boolean;
  answer: boolean;
  reduced: boolean;
  leave: ReturnType<typeof useExit>;
}) {
  const passed = useTransform(y, (v) => Math.min(1, Math.max(0, ((index + 1) * ROW - v) / ROW)));
  const rotate = useTransform(passed, (p) => (reduced ? 0 : -360 * p));
  const Mark = { edit: EditIcon, run: TerminalIcon, create: PlusIcon, delete: TrashIcon }[c.kind];
  const ink = undone ? "text-fg-muted" : "text-fg";
  return (
    <motion.li
      exit={reduced ? undefined : { opacity: 0, y: -6, transition: leave }}
      {...(answer ? { "data-answer": "" } : {})}
      className={
        "flex h-9 min-w-0 items-center gap-2.5 text-small font-normal"
      }
    >
      <motion.span aria-hidden="true" style={{ rotate }} className="grid size-3.5 shrink-0 place-items-center text-fg-muted">
        <Mark size={13} />
      </motion.span>
      <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
        <span className="sr-only @sm:not-sr-only @sm:shrink-0 @sm:text-fg-muted">{VERB[c.kind]}</span>
        <span data-file-detail="" className={"min-w-0 truncate font-mono transition-colors duration-(--dur-instant) ease-matter " + ink + (undone ? " line-through" : "")}>{c.target}</span>
      </span>
      {undone && <span className="sr-only">, to be undone</span>}
      {answer && <span className="sr-only">, rewinds to here</span>}
      <span data-file-detail="" className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
        {c.result ? (
          <span className={"inline-flex items-center gap-1.5 font-sans font-title " + (undone ? "text-fg-muted" : "text-fg")}>
            {!undone && <StatusDot tone={c.result.good ? "success" : "danger"} />}
            {c.result.text}
          </span>
        ) : (
          <>
            {/* status-ok: diff count */}
            {c.added > 0 && <span className={undone ? "text-fg-muted" : "text-success"}>+{c.added}</span>}
            {/* status-ok: diff count */}
            {c.removed > 0 && <span className={undone ? "text-fg-muted" : "text-danger"}>−{c.removed}</span>}
          </>
        )}
      </span>
    </motion.li>
  );
}
