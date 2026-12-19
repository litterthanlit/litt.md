/**
 * WorktreeMerge, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): parallel agent worktrees landing on one
 * branch, on one white paper.
 *
 * - One figure leads (R11): how many worktrees are ready, of all of them, beside the lines they change; once merged,
 *   how many landed.
 * - One 14px line per worktree: a mark (a turning ring while its agent runs, a check once it is ready), its path, its
 *   `+add −del` and how long the agent took. Words and small marks carry the two jewel tones (--success, --danger);
 *   the readiness strip follows the same order as the rows.
 * - A worktree that overlaps the branch opens in place: a two-line diff and the ways to settle it. Pointing at a way
 *   previews the line it would write; choosing it hands the choice to the host, which re-runs the worktree.
 * - Once every worktree is ready, `Hold to merge` fills with ink while the hold pulls the rows together, 1:1 with the
 *   hand. Let go early and they spring apart; hold to the end and they fold into one stacked commit, which opens back
 *   out into its worktrees when pressed.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, GitBranchIcon, StatusDot, WarningIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type WorktreeChoice = {
  /** Stable id handed to `onResolve`, e.g. "rebase". */
  id: string;
  /** The way's name on its pill, e.g. "Rebase". */
  label: string;
  /** The line this way would write, shown as the diff's `+` line while it is previewed. */
  line: string;
};

export type WorktreeOverlap = {
  /** Line number in the file where the worktree and the target branch both changed. */
  line: number;
  /** The target branch's version of the line, shown as the diff's `−` line. */
  base: string;
  /** Ways to settle it, the recommended one first. */
  choices: WorktreeChoice[];
};

export type Worktree = {
  /** Stable id for the worktree. */
  id: string;
  /** The file the worktree's agent changed, e.g. "auth/session.ts". */
  path: string;
  /** Lines added. */
  added: number;
  /** Lines removed. */
  removed: number;
  /** How long the agent has run, in ms. Counts while `running`, holds once it stops. */
  elapsed: number;
  /** `running`: the agent is working. `overlap`: it changed a line the target also changed. `ready`: it can merge. */
  state: "running" | "overlap" | "ready";
  /** Present when `state` is `overlap`. */
  overlap?: WorktreeOverlap;
};

export type WorktreeMergeProps = {
  /** The branch the worktrees land on, e.g. "fix/session-refresh". */
  branch?: string;
  /** Where that branch merges, e.g. "main". */
  target?: string;
  /** The worktrees, in the order their agents started. */
  worktrees?: Worktree[];
  /** The short hash of the merge commit, shown on the folded card. */
  commit?: string;
  /** How long the merge is held, in ms. Default 1400. */
  holdMs?: number;
  /** Fires when a way is chosen for an overlapping worktree. The host re-runs it and reports it back. */
  onResolve?: (worktreeId: string, choiceId: string) => void;
  /** Fires once when the hold completes. */
  onMerge?: () => void;
  className?: string;
};

export const WORKTREES: Worktree[] = [
  { id: "session", path: "auth/session.ts", added: 14, removed: 6, elapsed: 41_000, state: "ready" },
  { id: "pay", path: "checkout/pay.tsx", added: 22, removed: 9, elapsed: 72_000, state: "ready" },
  { id: "spec", path: "checkout.spec.ts", added: 31, removed: 2, elapsed: 28_000, state: "ready" },
];

/** Under 60s it reads `41s`, past it `1m 12s`. */
export function formatElapsed(ms: number): string {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

function splitPath(full: string) {
  const i = full.lastIndexOf("/");
  return i === -1 ? { dir: "", name: full } : { dir: full.slice(0, i + 1), name: full.slice(i + 1) };
}

/* A row is 36px; the hold pulls the outer rows most of the way onto the middle one. */
const ROW = 36;
const PULL = 0.72;
const LIT_MS = 160;
const PRESSABLE =
  "matter-target relative [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Flat's merge of parallel agent worktrees into one branch: live rows, an inline overlap, and a hold that folds them. */
export function WorktreeMerge({
  branch = "fix/session-refresh",
  target = "main",
  worktrees = WORKTREES,
  commit = "9c2d4a1",
  holdMs = 1400,
  onResolve,
  onMerge,
  className = "",
}: WorktreeMergeProps) {
  const { reduced } = useMotionDial();
  const responsive = useTransition("responsive");
  const expressive = useTransition("expressive");
  const leave = useExit("responsive");
  const titleId = useId();
  const hintId = useId();

  const overlapping = worktrees.filter((w) => w.state === "overlap");
  const running = worktrees.filter((w) => w.state === "running");
  const ready = worktrees.length > 0 && overlapping.length === 0 && running.length === 0;

  const [merged, setMerged] = useState(false);
  const [fanned, setFanned] = useState(false);
  const [live, setLive] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  /* An overlap opens its row as it arrives; settling it closes the row again. */
  const firstOverlap = overlapping[0]?.id ?? null;
  useEffect(() => {
    setOpenId(firstOverlap);
    if (firstOverlap) {
      const w = worktrees.find((x) => x.id === firstOverlap)!;
      setLive(`${w.path} overlaps ${target} at line ${w.overlap?.line}.`);
    }
    // Only a new overlap opens a row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstOverlap]);

  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current && !merged) setLive(`All ${worktrees.length} worktrees ready to merge.`);
    wasReady.current = ready;
  }, [merged, ready, worktrees.length]);

  /* The hold: 0..1 on a motion value, so the pull and the ink follow the hand without a render per frame. */
  const progress = useMotionValue(0);
  const [holding, setHolding] = useState(false);
  const holdingRef = useRef(false);
  const mergeKey = JSON.stringify([branch, target, commit, worktrees.map((w) => w.id)]);
  const latest = useRef({ ready, mergeKey, onMerge });
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const lit = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof animate> | null>(null);

  const stopLoop = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    last.current = null;
  }, []);

  const cancelPending = useCallback(
    (animateBack: boolean) => {
      stopLoop();
      if (lit.current !== null) {
        window.clearTimeout(lit.current);
        lit.current = null;
      }
      holdingRef.current = false;
      setHolding(false);
      settle.current?.stop();
      if (animateBack && !reduced && progress.get() > 0) settle.current = animate(progress, 0, expressive);
      else progress.set(0);
    },
    [expressive, progress, reduced, stopLoop],
  );

  const complete = useCallback(() => {
    stopLoop();
    holdingRef.current = false;
    setHolding(false);
    if (!latest.current.ready) {
      progress.set(0);
      return;
    }
    const heldKey = latest.current.mergeKey;
    progress.set(1);
    lit.current = window.setTimeout(
      () => {
        lit.current = null;
        if (!latest.current.ready || latest.current.mergeKey !== heldKey) {
          progress.set(0);
          return;
        }
        setMerged(true);
        setFanned(false);
        setLive(`Merged ${worktrees.length} worktrees into ${target} as ${commit}.`);
        latest.current.onMerge?.();
      },
      reduced ? 0 : LIT_MS,
    );
  }, [commit, progress, reduced, stopLoop, target, worktrees.length]);

  const tick = useCallback(
    (now: number) => {
      if (!latest.current.ready || !holdingRef.current) {
        cancelPending(true);
        return;
      }
      const dt = Math.min(64, now - (last.current ?? now));
      last.current = now;
      const next = Math.min(1, progress.get() + dt / holdMs);
      progress.set(next);
      if (next >= 1) complete();
      else raf.current = requestAnimationFrame(tick);
    },
    [cancelPending, complete, holdMs, progress],
  );

  const startHold = useCallback(() => {
    if (!ready || merged || holdingRef.current || lit.current !== null) return;
    if (reduced) {
      complete();
      return;
    }
    settle.current?.stop();
    holdingRef.current = true;
    setHolding(true);
    last.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [complete, merged, ready, reduced, tick]);

  const endHold = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    stopLoop();
    if (progress.get() < 1) {
      setLive("Let go early. Nothing merged.");
      settle.current = animate(progress, 0, expressive);
    }
  }, [expressive, progress, stopLoop]);

  // Cancel before the next animation frame or timeout can act on a different set of worktrees.
  useLayoutEffect(() => {
    const changed = latest.current.mergeKey !== mergeKey;
    latest.current = { ready, mergeKey, onMerge };
    if (changed) {
      setMerged(false);
      setFanned(false);
      setLive("");
      cancelPending(false);
    } else if (!ready && (holdingRef.current || lit.current !== null)) {
      cancelPending(true);
    }
  }, [cancelPending, mergeKey, onMerge, ready]);

  useLayoutEffect(
    () => () => {
      stopLoop();
      settle.current?.stop();
      if (lit.current !== null) window.clearTimeout(lit.current);
    },
    [stopLoop],
  );

  /* The list gives back the height its rows travel, so the pill rises with them. */
  const gather = useTransform(progress, (p) => -(worktrees.length - 1) * ROW * PULL * p);
  const ink = useTransform(progress, (p) => `translateX(${(p - 1) * 100}%)`);
  const inkWords = useTransform(progress, (p) => `translateX(${(1 - p) * 100}%)`);

  const status = merged
    ? { word: "Merged", tone: "text-fg", mark: "success" as const }
    : overlapping.length
      ? { word: `${overlapping.length} ${overlapping.length === 1 ? "overlap" : "overlaps"}`, tone: "text-fg", mark: "danger" as const }
      : running.length
        ? { word: "Agents running", tone: "text-fg" }
        : { word: ready ? "Ready" : "No worktrees", tone: "text-fg" };
  const readyCount = worktrees.length - running.length - overlapping.length;
  const lines = worktrees.reduce((n, w) => n + w.added + w.removed, 0);
  const pillLabel = overlapping.length
    ? "Settle the overlap to merge"
    : running.length
      ? `Waiting on ${running.length} ${running.length === 1 ? "worktree" : "worktrees"}`
      : ready ? "Hold to merge" : "Waiting for worktrees";
  const seconds = (holdMs / 1000).toFixed(1).replace(/\.0$/, "");

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-body="flat"
        data-depth-part="worktree-merge"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-5 text-fg select-none forced-colors:border"
      >
        <header className="flex min-w-0 items-center justify-between gap-3 text-small">
          <h3 id={titleId} className="flex min-w-0 items-center gap-1.5 font-mono font-normal">
            <GitBranchIcon size={13} className="shrink-0 text-fg-muted" aria-hidden="true" />
            <span className="min-w-0 truncate text-fg">{branch}</span>
            <ArrowRightIcon size={12} className="shrink-0 text-fg-subtle" aria-hidden="true" />
            <span className="sr-only">into</span>
            <span className="shrink-0 text-fg-muted">{target}</span>
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1.5">
            {status.mark && <StatusDot tone={status.mark} />}
            <SwapText id={status.word} className={"font-title tabular-nums " + status.tone} reduced={reduced}>
              {status.word}
            </SwapText>
          </span>
        </header>

        <div className="flex min-w-0 items-end justify-between gap-4">
          <div className="grid min-w-0 gap-0.5">
            <span className="text-caption font-normal text-fg-muted">{merged ? "Landed on " + target : "Ready to merge"}</span>
            <SwapText id={merged ? "landed" : `r${readyCount}`} className="text-figure tabular-nums text-fg" reduced={reduced}>
              {merged ? worktrees.length : readyCount}
              <span className="text-small font-normal text-fg-muted">
                {merged ? (worktrees.length === 1 ? " worktree" : " worktrees") : ` of ${worktrees.length}`}
              </span>
            </SwapText>
          </div>
          <div className="grid shrink-0 justify-items-end gap-0.5 text-right">
            <span className="text-caption font-normal text-fg-muted">Lines changed</span>
            <span className="text-small font-title tabular-nums text-fg">{lines}</span>
          </div>
        </div>

        {worktrees.length > 0 && (
          <div data-readiness="" aria-hidden="true">
            {worktrees.map((tree) => <span key={tree.id} data-state={merged ? "ready" : tree.state} />)}
          </div>
        )}

        <div className="relative grid min-w-0 grid-cols-1">
          <AnimatePresence initial={false} mode="popLayout">
            {merged ? (
              <motion.div
                key="commit"
                initial={reduced ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1, transition: expressive }}
                className="grid min-w-0 grid-cols-1"
              >
                <CommitCard
                  commit={commit}
                  branch={branch}
                  count={worktrees.length}
                  fanned={fanned}
                  reduced={reduced}
                  onToggle={() => setFanned((f) => !f)}
                />
                <AnimatePresence initial={false}>
                  {fanned && (
                    <motion.ul
                      key="fan"
                      aria-label="Merged worktrees"
                      exit={reduced ? undefined : { opacity: 0, transition: leave }}
                      className="grid min-w-0 grid-cols-1 pt-1"
                    >
                      {worktrees.map((w, i) => (
                        <motion.li
                          key={w.id}
                          initial={reduced ? false : { y: -(i + 1) * ROW * 0.6, opacity: 0 }}
                          animate={{ y: 0, opacity: 1, transition: { ...expressive, delay: reduced ? 0 : i * 0.04 } }}
                          className="grid min-w-0 grid-cols-1"
                        >
                          <RowLine worktree={{ ...w, state: "ready" }} reduced={reduced} />
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.ul
                key="rows"
                style={{ marginBottom: gather }}
                aria-label="Worktrees"
                exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)", transition: leave }} // matter-allow: the blur swap (Nick, 2026-12-10)
                className="grid min-w-0 grid-cols-1"
              >
                {worktrees.map((w, i) => (
                  <PulledRow key={w.id} index={i} progress={progress}>
                    <WorktreeRow
                      worktree={w}
                      target={target}
                      open={openId === w.id && w.state === "overlap"}
                      onToggle={() => setOpenId((o) => (o === w.id ? null : w.id))}
                      onResolve={(choice) => {
                        setOpenId(null);
                        setLive(`${w.path}: ${choice.label}. Re-running.`);
                        onResolve?.(w.id, choice.id);
                      }}
                      reduced={reduced}
                    />
                  </PulledRow>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        {!merged && (
          <motion.button
            type="button"
            data-part="pill"
            aria-disabled={!ready}
            aria-describedby={hintId}
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === "mouse") return;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* A pointer the browser does not track cannot be captured; the hold still runs. */
              }
              startHold();
            }}
            onPointerUp={endHold}
            onPointerCancel={endHold}
            onLostPointerCapture={endHold}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
              e.preventDefault();
              startHold();
            }}
            onKeyUp={(e) => {
              if (e.key !== " " && e.key !== "Enter") return;
              e.preventDefault();
              endHold();
            }}
            onBlur={endHold}
            animate={reduced ? undefined : { scale: holding ? 0.98 : 1 }}
            transition={responsive}
            className={
              PRESSABLE +
              " h-11 touch-none overflow-hidden rounded-pill bg-block text-small font-title [-webkit-touch-callout:none] " +
              (ready ? "cursor-pointer text-fg" : "cursor-default text-fg-muted")
            }
          >
            <span className="absolute inset-0 grid place-items-center px-4">
              <SwapText id={pillLabel} reduced={reduced}>
                {pillLabel}
              </SwapText>
            </span>
            {/* The ink: slides in from the left under the pill's clip, its words held still. */}
            <motion.span
              aria-hidden="true"
              data-part="mark"
              className="absolute inset-0 overflow-hidden rounded-pill bg-fg text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
              style={{ transform: ink }}
            >
              <motion.span className="absolute inset-0 grid place-items-center px-4" style={{ transform: inkWords }}>
                {pillLabel}
              </motion.span>
            </motion.span>
          </motion.button>
        )}

        <span id={hintId} className="sr-only">
          {!ready
            ? "Every worktree must be ready first."
            : reduced
              ? "Press to merge."
              : `Press and hold for ${seconds} seconds to merge.`}
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {live}
        </span>
      </section>
    </div>
  );
}

/** A row the hold pulls up under the first one: `index` rows down, it travels that far times the pull, 1:1 with the hand. */
function PulledRow({ index, progress, children }: { index: number; progress: MotionValue<number>; children: ReactNode }) {
  const y = useTransform(progress, (p) => -index * ROW * PULL * p);
  const scale = useTransform(progress, (p) => 1 - index * 0.03 * p);
  const opacity = useTransform(progress, (p) => 1 - Math.min(1, index) * 0.7 * p);
  return (
    <motion.li style={{ y, scale, opacity, zIndex: 10 - index }} className="relative grid min-w-0 grid-cols-1" data-index={index}>
      {children}
    </motion.li>
  );
}

function WorktreeRow({
  worktree,
  target,
  open,
  onToggle,
  onResolve,
  reduced,
}: {
  worktree: Worktree;
  target: string;
  open: boolean;
  onToggle: () => void;
  onResolve: (choice: WorktreeChoice) => void;
  reduced: boolean;
}) {
  const responsive = useTransition("responsive");
  const leave = useExit("responsive");
  const panelId = useId();
  const overlap = worktree.state === "overlap" ? worktree.overlap : undefined;

  if (!overlap) return <RowLine worktree={worktree} reduced={reduced} />;

  return (
    <div
      className={
        "-mx-2 grid w-[calc(100%+1rem)] min-w-0 grid-cols-1 rounded-[calc(var(--radius-surface)-4px)] transition-[background-color] duration-(--dur-instant) ease-matter " +
        (open ? "bg-block" : "")
      }
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={
          PRESSABLE +
          " grid min-w-0 cursor-pointer grid-cols-1 rounded-pill px-2 text-left transition-[background-color] duration-(--dur-instant) ease-matter " +
          (open ? "" : "hover:bg-block")
        }
      >
        <RowLine worktree={worktree} reduced={reduced} trailing={<ChevronRightIcon size={12} className={"transition-transform duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "")} />} />
      </button>
      <AnimatePresence initial={false} mode="popLayout">
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: responsive }}
            exit={reduced ? undefined : { opacity: 0, transition: leave }}
          >
            <OverlapPanel overlap={overlap} target={target} onResolve={onResolve} reduced={reduced} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The two-line diff and the ways to settle it. Pointing at a way previews its line in place of the `+` line. */
function OverlapPanel({
  overlap,
  target,
  onResolve,
  reduced,
}: {
  overlap: WorktreeOverlap;
  target: string;
  onResolve: (choice: WorktreeChoice) => void;
  reduced: boolean;
}) {
  const [preview, setPreview] = useState(overlap.choices[0]!.id);
  const shown = overlap.choices.find((c) => c.id === preview) ?? overlap.choices[0]!;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 px-2 pb-2">
      <div data-file-detail="" role="group" aria-label={`Line ${overlap.line}`} className="grid min-w-0 grid-cols-1 gap-0.5 font-mono text-small font-normal">
        <p className="flex min-w-0 items-baseline gap-2">
          {/* status-ok: diff count */}
          <span aria-hidden="true" className="w-2 shrink-0 text-danger">−</span>
          <span className="sr-only">{target} has: </span>
          <span className="min-w-0 break-words text-fg-muted">{overlap.base}</span>
        </p>
        <p className="flex min-w-0 items-baseline gap-2">
          {/* status-ok: diff count */}
          <span aria-hidden="true" className="w-2 shrink-0 text-success">+</span>
          <span className="sr-only">{shown.label} writes: </span>
          <SwapText id={shown.id} reduced={reduced} block className="min-w-0 break-words text-fg">
            {shown.line}
          </SwapText>
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5" onPointerLeave={() => setPreview(overlap.choices[0]!.id)}>
        {overlap.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            data-preview={preview === c.id || undefined}
            onPointerEnter={() => setPreview(c.id)}
            onFocus={() => setPreview(c.id)}
            onClick={() => onResolve(c)}
            className={
              PRESSABLE +
              " inline-flex h-8 cursor-pointer items-center rounded-pill px-3 text-small font-title transition-[background-color,color,transform] duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] " +
              (preview === c.id ? "bg-surface-1 text-fg" : "text-fg-muted hover:text-fg")
            }
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One worktree on one line: mark, path, its counts and its time (or the overlap, in words). */
function RowLine({ worktree: w, reduced, trailing }: { worktree: Worktree; reduced: boolean; trailing?: ReactNode }) {
  const { dir, name } = splitPath(w.path);
  const word = w.state === "running" ? "Running" : w.state === "overlap" ? "Overlap" : "Ready";
  return (
    <span className="flex h-9 min-w-0 items-center gap-2.5 text-small font-normal">
      <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center">
        <SwapMark state={w.state} reduced={reduced} />
      </span>
      <span data-branch="" className="flex min-w-0 flex-1 items-baseline font-mono">
        {dir && <span className="hidden min-w-0 truncate text-fg-muted @xs:inline">{dir}</span>}
        <span className="min-w-0 truncate text-fg">{name}</span>
      </span>
      <span className="sr-only">, {word}</span>
      {w.state === "overlap" ? (
        <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-title text-fg" aria-hidden="true">
            <StatusDot tone="danger" />
            Overlap
          </span>
          <span data-file-detail="" className="font-mono text-fg-muted">L{w.overlap?.line}</span>
        </span>
      ) : (
        <span data-file-detail="" className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
          {/* status-ok: diff count */}
          <SwapText id={`a${w.added}`} reduced={reduced} className="text-success">
            +{w.added}
          </SwapText>
          {/* status-ok: diff count */}
          <SwapText id={`d${w.removed}`} reduced={reduced} className="text-danger">
            −{w.removed}
          </SwapText>
          <span data-elapsed="" className="w-14 text-right text-fg-muted">{formatElapsed(w.elapsed)}</span>
        </span>
      )}
      {trailing && (
        <span aria-hidden="true" className="grid size-3 shrink-0 place-items-center text-fg-muted">
          {trailing}
        </span>
      )}
    </span>
  );
}

/** The mark swaps on a small blur spring: the ring while the agent runs, a check, or the overlap's warning. */
function SwapMark({ state, reduced }: { state: Worktree["state"]; reduced: boolean }) {
  const enter = useTransition("expressive");
  const leave = useExit("instant");
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={state}
        initial={reduced ? false : { opacity: 0, scale: 0.5, filter: "blur(3px)" }} // matter-allow: the blur swap (Nick, 2026-12-10)
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: enter }} // matter-allow: the blur swap (Nick, 2026-12-10)
        exit={reduced ? undefined : { opacity: 0, scale: 0.6, filter: "blur(3px)", transition: leave }} // matter-allow: the blur swap (Nick, 2026-12-10)
        className="grid place-items-center"
      >
        {state === "running" ? (
          <svg width={12} height={12} viewBox="0 0 12 12" fill="none" className="animate-spin text-fg-muted motion-reduce:animate-none" /* matter-allow: the loading spinner */>
            <circle cx="6" cy="6" r="4.75" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
            <path d="M6 1.25a4.75 4.75 0 0 1 4.75 4.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        ) : state === "overlap" ? (
          <WarningIcon size={12} className="text-danger-mark" />
        ) : (
          <CheckIcon size={13} className="text-success-mark" />
        )}
      </motion.span>
    </AnimatePresence>
  );
}

/** Words that change cross on a small blur spring: the old ones lift away as the new ones settle in. */
function SwapText({
  id,
  reduced,
  className = "",
  block = false,
  children,
}: {
  id: string;
  reduced: boolean;
  className?: string;
  block?: boolean;
  children: ReactNode;
}) {
  const enter = useTransition("responsive");
  const leave = useExit("instant");
  return (
    <span className={"relative inline-grid " + (block ? "min-w-0 " : "") + className}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={id}
          initial={reduced ? false : { opacity: 0, y: 4, filter: "blur(2px)" }} // matter-allow: the blur swap (Nick, 2026-12-10)
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: enter }} // matter-allow: the blur swap (Nick, 2026-12-10)
          exit={reduced ? undefined : { opacity: 0, y: -4, filter: "blur(2px)", transition: leave }} // matter-allow: the blur swap (Nick, 2026-12-10)
          className={block ? "min-w-0 break-words" : "whitespace-nowrap"}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The folded merge: one line on the grey bubble with two layers peeking under it, one per worktree past the first. */
function CommitCard({
  commit,
  branch,
  count,
  fanned,
  reduced,
  onToggle,
}: {
  commit: string;
  branch: string;
  count: number;
  fanned: boolean;
  reduced: boolean;
  onToggle: () => void;
}) {
  const responsive = useTransition("responsive");
  const [hover, setHover] = useState(false);
  const peek = fanned ? 0 : hover ? 4 : 2;
  return (
    <div className="relative grid min-w-0 grid-cols-1 pb-1">
      {[2, 1].map((layer) => (
        <motion.span
          key={layer}
          aria-hidden="true"
          initial={reduced ? false : { y: 0 }}
          animate={{ y: peek * layer, transition: responsive }}
          className={
            "absolute inset-x-0 top-0 bottom-1 rounded-[calc(var(--radius-surface)-4px)] " +
            (layer === 1 ? "bg-[color-mix(in_oklab,var(--block),var(--fg)_7%)]" : "bg-[color-mix(in_oklab,var(--block),var(--fg)_4%)]")
          }
          style={{ marginInline: layer * 6 }}
        />
      ))}
      <button
        type="button"
        aria-expanded={fanned}
        onClick={onToggle}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        className={
          PRESSABLE +
          " flex h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-4px)] bg-block px-3 text-left text-small font-normal transition-transform duration-(--dur-instant) ease-matter motion-safe:active:scale-[0.99]"
        }
      >
        <CheckIcon size={13} className="shrink-0 text-success-mark" aria-hidden="true" />
        <span data-commit="" className="shrink-0 font-mono text-fg">{commit}</span>
        <span className="min-w-0 flex-1 truncate text-fg-muted">Merge {branch}</span>
        <span className="shrink-0 text-fg-muted tabular-nums">
          {count} {count === 1 ? "worktree" : "worktrees"}
        </span>
        <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 text-fg-muted transition-transform duration-(--dur-instant) ease-matter " + (fanned ? "rotate-90" : "")} />
      </button>
    </div>
  );
}
