/**
 * Compare, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): scrub a tactile ink handle across two frames
 * on one white paper.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, p-3, no edge and nothing cast) holding
 *   a concentric rounded stage (calc(var(--radius-surface) - 12px)).
 * - Two layered frames: `before` sits on the left, `after` on the right, revealed by a GPU-composited clip-path driven
 *   from one MotionValue so dragging tracks 1:1 and clicking, arrow keys or controlled sweeps glide on Flat's responsive
 *   spring. Under reduced motion every move lands at once.
 * - Quiet corner pills name each side and step out of the way before the divider reaches them, so the handle never collides
 *   with a label.
 * - Native slider semantics on the handle (role="slider", 0 to 100): arrows move 5%, PageUp/PageDown 10%, Home/End jump
 *   to the ends, double-click centers at 50%.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

export type CompareAspect = "16/10" | "16/9" | "4/3" | "2/1";

export type CompareProps = {
  /** Left side of the comparison (the earlier state, draft or raw frame). */
  before: ReactNode;
  /** Right side of the comparison (the finished state, render or graded frame). */
  after: ReactNode;
  /** Short name shown in the top-left corner pill and read to assistive tech. Default "Before". */
  beforeLabel?: string;
  /** Short name shown in the top-right corner pill and read to assistive tech. Default "After". */
  afterLabel?: string;
  /** Controlled divider position as a percentage from 0 to 100. */
  value?: number;
  /** Starting divider position from 0 to 100. Default 50. */
  defaultValue?: number;
  /** Fires when the person moves the divider. */
  onValueChange?: (value: number) => void;
  /** Frame aspect ratio. Default "16/10". */
  aspect?: CompareAspect;
  /** Accessible name for the slider control. Default "Compare before and after". */
  label?: string;
  className?: string;
};

const ASPECT: Record<CompareAspect, string> = {
  "16/10": "aspect-[16/10]",
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "2/1": "aspect-[2/1]",
};

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Flat's before/after compare: one white paper, two layered frames, and a scrubbable ink handle. */
export function Compare({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  value: controlled,
  defaultValue = 50,
  onValueChange,
  aspect = "16/10",
  label = "Compare before and after",
  className = "",
}: CompareProps) {
  const { reduced } = useMotionDial();
  const glide = useTransition("responsive");
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const [pressed, setPressed] = useState(false);

  const [own, setOwn] = useState(() => clamp(defaultValue));
  const pct = clamp(controlled ?? own);

  /* Drive clip-path and handle position off one MotionValue so drags track 1:1 with zero lag while clicks,
     keyboard steps and controlled sweeps glide on Flat's responsive transition. */
  const pos = useMotionValue(pct);
  const clipBefore = useTransform(pos, (v) => `inset(0 ${(100 - v).toFixed(3)}% 0 0)`);
  const leftPct = useTransform(pos, (v) => `${v.toFixed(3)}%`);
  const beforePillOpacity = useTransform(pos, [10, 22], [0, 1]);
  const afterPillOpacity = useTransform(pos, [78, 90], [1, 0]);

  const moveTo = (v: number, instant: boolean) => {
    animRef.current?.stop();
    if (instant || reduced) {
      pos.jump(v);
    } else {
      animRef.current = animate(pos, v, glide);
    }
  };

  useEffect(() => {
    if (dragging.current) return;
    moveTo(pct, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pct, reduced]);

  useEffect(() => () => animRef.current?.stop(), []);

  const commit = (next: number, instant = false) => {
    const v = Math.round(clamp(next) * 10) / 10;
    if (controlled === undefined) setOwn(v);
    onValueChange?.(v);
    moveTo(v, instant);
  };

  const pctFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return pct;
    return clamp(((clientX - rect.left) / rect.width) * 100);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    setPressed(true);
    const next = pctFromClientX(e.clientX);
    /* Clicking away from the handle glides to the spot; subsequent moves track 1:1. */
    commit(next, Math.abs(next - pct) < 6);
    handleRef.current?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    commit(pctFromClientX(e.clientX), true);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    dragging.current = false;
    setPressed(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 5;
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = pct - step;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = pct + step;
    else if (e.key === "PageDown") next = pct - 10;
    else if (e.key === "PageUp") next = pct + 10;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    else return;
    e.preventDefault();
    commit(next, false);
  };

  const regionId = useId();
  const rounded = Math.round(pct);

  return (
    <div data-depth-part="compare" className={"@container w-full max-w-xl min-w-0 " + className}>
      <div
        role="group"
        aria-labelledby={regionId}
        data-part="paper"
        className="matter-paper rounded-surface bg-surface-1 p-3 text-fg select-none forced-colors:border"
      >
        <span id={regionId} className="sr-only">
          {label}
        </span>
        <div
          ref={stageRef}
          data-compare-stage=""
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={() => commit(50, false)}
          className={
            "relative w-full touch-pan-y cursor-ew-resize overflow-hidden rounded-[calc(var(--radius-surface)-12px)] bg-block [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] " +
            ASPECT[aspect]
          }
        >
          {/* After layer fills the stage underneath. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {after}
          </div>

          {/* Before layer sits above and reveals up to the divider via clip-path. */}
          <motion.div aria-hidden="true" style={{ clipPath: clipBefore }} className="pointer-events-none absolute inset-0">
            {before}
          </motion.div>

          {/* Quiet corner labels that step out of the way before the divider arrives. */}
          {beforeLabel && (
            <motion.span
              aria-hidden="true"
              style={{ opacity: beforePillOpacity }}
              className="pointer-events-none absolute top-2.5 left-2.5 rounded-pill bg-surface-1 px-2.5 py-1 text-caption font-label text-fg shadow-float"
            >
              {beforeLabel}
            </motion.span>
          )}
          {afterLabel && (
            <motion.span
              aria-hidden="true"
              style={{ opacity: afterPillOpacity }}
              className="pointer-events-none absolute top-2.5 right-2.5 rounded-pill bg-surface-1 px-2.5 py-1 text-caption font-label text-fg shadow-float"
            >
              {afterLabel}
            </motion.span>
          )}

          {/* Crisp seam and tactile ink handle. */}
          <motion.div style={{ left: leftPct }} className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2">
            <div className="mx-auto h-full w-0.5 bg-surface-1 shadow-float" />
            <div
              ref={handleRef}
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={rounded}
              aria-valuetext={`${rounded}% ${beforeLabel}, ${100 - rounded}% ${afterLabel}`}
              onKeyDown={onKeyDown}
              data-part="pill"
              className={
                "matter-target pointer-events-auto absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-pill bg-fg text-canvas shadow-float " +
                "transition-transform duration-(--dur-instant) ease-matter @sm:size-10 " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                (pressed ? "motion-safe:scale-[var(--press-scale)]" : "")
              }
            >
              <span aria-hidden="true" className="flex items-center -space-x-1">
                <ChevronLeftIcon size={13} />
                <ChevronRightIcon size={13} />
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
