/**
 * Toast, Quiet Flat's body: a card of white paper at the 22px corner on the floating shadow (a 0.5px ring, a glow along
 * its top edge, a soft fall), never an ink pill. One line of words in the title weight (450), a grey line of detail
 * under it when there is one, and one action, the ink key at its smallest.
 *
 * - The clock is a hairline: 1px along the bottom of the card, 35% of the ink, that drains from the left over the whole
 *   wait and stops while the clock is held (hover, focus, a finger, a hidden tab), the way the clock stops. A toast
 *   that stays until dismissed (an error, one with an action and no duration) has no hairline: nothing is running out.
 *   Under reduced motion it is not drawn at all, since a line that never drains would lie about the time.
 * - Close is a 24px round button in the corner that appears on hover and on focus (always on a touch screen, where
 *   there is no hover). It stays a real, focusable button and keeps its label.
 * - A status (success, error) is a 6px dot in the status colour beside its word, "Done" or "Failed", above the
 *   words, never a coloured card or coloured words (R5). The word is read with the title.
 * - Enters and leaves on 180ms of cubic-bezier(.23, 1, .32, 1), scaling from 0.97 as it fades. The stack, the clock,
 *   the drag and the announcing are toast.tsx's.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useMotionDial } from "@/motion";
import { Button } from "@/components/button";
import { XIcon } from "@/components/icons";
import type { ToastBodyProps, ToastTone } from "@/components/toast";

/** The word that goes with a status dot. */
const WORD: Record<Exclude<ToastTone, "neutral">, string> = { success: "Done", error: "Failed" };
const DOT: Record<Exclude<ToastTone, "neutral">, string> = { success: "bg-success", error: "bg-danger" };

/** The hairline: it drains from full to nothing over `ms`, and holds while `idle`. */
function Drain({ ms, idle }: { ms: number; idle: boolean }) {
  const line = useRef<HTMLSpanElement>(null);
  const run = useRef<Animation | null>(null);
  useEffect(() => {
    const el = line.current;
    if (!el || typeof el.animate !== "function") return;
    const a = el.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: ms, easing: "linear", fill: "both" });
    run.current = a;
    return () => {
      a.cancel();
      run.current = null;
    };
  }, [ms]);
  useEffect(() => {
    const a = run.current;
    if (!a) return;
    if (idle) a.pause();
    else a.play();
  }, [idle, ms]);
  return <span ref={line} aria-hidden="true" data-toast-clock="" className="absolute inset-x-0 bottom-0 h-px origin-left bg-[color-mix(in_oklab,var(--fg)_35%,transparent)] forced-colors:bg-[CanvasText]" />;
}

export function ToastCalmBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, tone, title, description, action, onAction, onDismiss, clock }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  const { reduced } = useMotionDial();
  return (
    <motion.div
      {...root}
      data-body="calm"
      data-depth-part="toast"
      data-tone={tone}
      className={"group/toast absolute inset-x-0 rounded-surface bg-surface-1 text-fg shadow-(--calm-pop-shadow) forced-colors:border " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {/* The card clips the clock to its corners, and a folded toast cut to the front's height hides the rest. The shadow lives on the root, so it is never cut. */}
      <div className="relative h-full overflow-hidden rounded-surface">
        <motion.div
          ref={contentRef}
          className="flex min-h-18 items-center gap-3 py-3 pr-7 pl-6"
          initial={false}
          animate={{ opacity: showContent ? 1 : 0, transition: move }}
        >
          <div ref={wordsRef} className="min-w-0 flex-1">
            {tone !== "neutral" && (
              <p className="flex items-center gap-2 text-caption font-normal text-fg-muted">
                <span aria-hidden="true" className={"size-1.5 shrink-0 rounded-pill forced-colors:bg-[CanvasText] " + DOT[tone]} />
                {WORD[tone]}
              </p>
            )}
            <p className="line-clamp-2 text-body font-title text-fg">{title}</p>
            {description && <p className="line-clamp-4 text-small font-normal text-fg-muted">{description}</p>}
          </div>
          {action && (
            <Button size="sm" variant="primary" className="pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          className={
            "matter-target absolute top-1.5 right-1.5 grid size-6 cursor-pointer place-items-center rounded-pill bg-surface-1 text-fg-muted " +
            "opacity-0 transition-[opacity,color] duration-(--dur-instant) ease-matter hover:text-fg " +
            "group-hover/toast:opacity-100 group-focus-within/toast:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 " +
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        >
          <XIcon size={12} />
        </button>
        {clock.ms !== null && !reduced && <Drain ms={clock.ms} idle={clock.idle} />}
      </div>
    </motion.div>
  );
}
