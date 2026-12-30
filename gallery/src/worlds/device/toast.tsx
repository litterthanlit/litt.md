/**
 * Toast, Device's body (skills/matter-ui/taste/anatomies.md, Toast): a receipt. A slip of the body comes up out of a
 * slot, says what just happened, and goes back in. The words sit straight on it at the reading size, after the status
 * mark when there is one. One key at the right runs the action (its key hint inside it). No title and no close key.
 *
 * - The thin line along a slip with an action is the time left to press it: a small light that runs down with the
 *   toast's clock and stops when the clock does. Errors have no clock and no line. Reduced motion draws no line.
 * - The slot is one, at the edge the stack is docked to, whatever the number of slips.
 * - The stack, the clock, the drag, the announcing and the keys are toast.tsx's.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Button } from "@/components/button";
import { StatusIcon, WarningIcon } from "@/components/icons";
import type { ToastBodyProps, ToastFrameProps } from "@/components/toast";

/** The slot, and the box the slips are cut off at, so one comes out of it and goes back in. */
export function ToastDeviceFrame({ top, shown, children }: ToastFrameProps) {
  return (
    <>
      {/* Cut off at the slot's middle line only: the other three sides keep their shadow. */}
      <div className={"absolute inset-x-2.5 " + (top ? "top-[3px] bottom-0 [clip-path:inset(0_-100vw_-100vh)]" : "top-0 bottom-[3px] [clip-path:inset(-100vh_-100vw_0)]")}>{children}</div>
      <span
        aria-hidden="true"
        data-part="slot"
        data-body="device"
        className={
          "pointer-events-none absolute inset-x-0 h-1.75 rounded-pill bg-slot shadow-(--slot-shade) transition-opacity duration-(--dur-instant) ease-matter forced-colors:border " +
          (top ? "top-0 " : "bottom-0 ") +
          (shown ? "opacity-100" : "opacity-0")
        }
      />
    </>
  );
}

/* The status mark and its colour: a shape each, so the colour is never alone. */
function Mark({ of }: { of: NonNullable<ToastBodyProps["mark"]> }) {
  if (of === "needs-you") return <WarningIcon aria-hidden="true" className="shrink-0 text-warning-mark" />;
  const [status, ink] = ({ done: ["done", "text-done-mark"], working: ["running", "text-now-mark"], failed: ["failed", "text-danger-mark"] } as const)[of];
  return <StatusIcon status={status} aria-hidden="true" className={"shrink-0 " + ink} />;
}

/* The time left, as a line that shortens. It is a clock and not a transition, so it runs as long as the toast's own. */
function Left({ life, idle, top }: { life: number; idle: boolean; top: boolean }) {
  const line = useRef<HTMLSpanElement>(null);
  const run = useRef<Animation | null>(null);
  useEffect(() => {
    run.current = line.current?.animate?.([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: life, easing: "linear", fill: "forwards" }) ?? null;
    return () => run.current?.cancel();
  }, [life]);
  useEffect(() => {
    if (idle) run.current?.pause();
    else run.current?.play();
  }, [idle, life]);
  return (
    <span
      ref={line}
      aria-hidden="true"
      data-part="light"
      className={"pointer-events-none absolute inset-x-3.5 h-0.5 origin-left rounded-pill bg-accent motion-reduce:hidden forced-colors:bg-[Highlight] " + (top ? "bottom-0" : "top-0")}
    />
  );
}

/** Device's toast: a slip with its words and an action key. */
export function ToastDeviceBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, mark, action, onAction, front, top = false, life, idle = false }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  /* The front slip is still in the slot, so its end there is cut square. */
  const shape = front ? (top ? "rounded-t-none rounded-b-surface" : "rounded-t-surface rounded-b-none") : "rounded-surface";
  return (
    <motion.div
      {...root}
      data-body="device"
      data-depth-part="toast"
      className={"matter-glass absolute inset-x-0 px-1.5 forced-colors:border " + shape + " " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {action && life !== undefined && showContent && <Left life={life} idle={idle} top={top} />}
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-18 items-center gap-2 py-2" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden px-2 py-1.5">
            {mark && <Mark of={mark} />}
            <div ref={wordsRef} className="min-w-0 flex-1">
              <p className="line-clamp-2 text-small font-title text-fg">{message}</p>
            </div>
          </div>
          {action && (
            <Button size="sm" variant="secondary" keys={action.keys} className="pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
