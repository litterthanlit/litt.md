/**
 * Tooltip, Quiet Flat's body: an ink chip, the way a key is, at the 10px chip corner with no border. The words are white
 * (the ink's own opposite, so they flip in dark mode) at 380 and 12px on a 16px line, 5px by 10px of padding, 240px at
 * most; a shortcut is a keycap of its own on the ink, a step quieter. It waits as tooltip.tsx says (the reference's
 * labels wait 350ms; Matter's hover intent is 200ms, kept so every world waits alike).
 *
 * - It grows from the trigger's side over 180ms of cubic-bezier(.23, 1, .32, 1): from 0.97 and a 3px nudge toward the
 *   trigger, fading in, with its transform-origin on the trigger (Radix's). A tooltip opened by keyboard focus, or
 *   inside the skip window, appears in place. The exit is quicker (135ms). Reduced motion shows and hides it at once.
 */
import { motion } from "motion/react";
import { useCalmMotion } from "@/motion/deal";
import type { TooltipBodyProps } from "@/components/tooltip";

/** The nudge in px: three, toward the trigger, as the reference's tip moves from 3px below to rest. */
const NUDGE = 3;

export function TooltipCalmBody({ side, content, shortcut, instant }: TooltipBodyProps) {
  const calm = useCalmMotion();
  const from = side === "top" ? { y: NUDGE } : side === "bottom" ? { y: -NUDGE } : side === "left" ? { x: NUDGE } : { x: -NUDGE };
  return (
    <motion.div
      data-body="calm"
      data-depth-part="tooltip"
      className="flex max-w-60 origin-(--radix-tooltip-content-transform-origin) items-center gap-2 rounded-[calc(var(--radius-control)-4px)] bg-(--calm-ink) px-2.5 py-1.5 text-caption font-normal text-(--calm-on-ink) shadow-(--calm-ink-shadow) forced-colors:border"
      initial={instant || calm.reduced ? false : { opacity: 0, scale: calm.grow, ...from }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0, transition: calm.menuIn }}
      exit={{ opacity: 0, scale: calm.grow, transition: calm.menuOut }}
    >
      <span className="min-w-0 text-pretty">{content}</span>
      {shortcut && (
        <kbd className="inline-grid h-4 min-w-4 shrink-0 place-items-center rounded-[calc(var(--radius-control)-8px)] bg-[color-mix(in_oklab,var(--calm-on-ink)_16%,transparent)] px-1 font-sans text-caption font-normal leading-none text-(--calm-on-ink)">
          {shortcut}
        </kbd>
      )}
    </motion.div>
  );
}
