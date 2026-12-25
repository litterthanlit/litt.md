/**
 * Toast, Matte's body (skills/matter-ui/taste/anatomies.md, Toast): a card of white paper at the 22px corner on the
 * floating shadow (a 0.5px ring, a glow along its top edge, a soft fall), never an ink pill. What happened is one line
 * of words in the title weight, after a mark that says what happened when it has one, and one action, the ink key at its smallest, with its key hint inside. No title, no close
 * button and no timer bar.
 * - Enters and leaves on 180ms of cubic-bezier(.23, 1, .32, 1), scaling from 0.97 as it fades. The stack, the clock,
 *   the drag and the announcing are toast.tsx's.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";
import { StatusIcon, WarningIcon } from "@/components/icons";
import type { ToastBodyProps } from "@/components/toast";

/* The mark for what happened: one set with the rest of Matte, a shape each, so the colour is never alone. */
function Mark({ of }: { of: NonNullable<ToastBodyProps["mark"]> }) {
  if (of === "needs-you") return <WarningIcon aria-hidden="true" className="shrink-0 text-warning-mark" />;
  const [status, ink] = ({ done: ["done", "text-done-mark"], working: ["running", "text-now-mark"], failed: ["failed", "text-danger-mark"] } as const)[of];
  return <StatusIcon status={status} aria-hidden="true" className={"shrink-0 " + ink} />;
}

export function ToastMatteBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, mark, action, onAction }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <motion.div
      {...root}
      data-body="matte"
      data-depth-part="toast"
      className={"absolute inset-x-0 rounded-surface bg-surface-1 text-fg shadow-(--matte-pop-shadow) forced-colors:border " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {/* The card clips to its corners, and a folded toast cut to the front's height hides the rest. The shadow lives on the root, so it is never cut. */}
      <div className="relative h-full overflow-hidden rounded-surface">
        <motion.div ref={contentRef} className="flex min-h-18 items-center gap-3 py-3 pr-4 pl-6" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          {mark && <Mark of={mark} />}
          <div ref={wordsRef} className="min-w-0 flex-1">
            <p className="line-clamp-2 text-body font-title text-fg">{message}</p>
          </div>
          {action && (
            <Button size="sm" variant="primary" keys={action.keys} className="pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
