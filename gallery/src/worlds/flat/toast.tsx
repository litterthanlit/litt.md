/**
 * Toast, the Depth body (skills/matter-ui/taste/anatomies.md, Toast): what happened, in one line, on frosted glass that
 * floats over the page. The words are ink. The one action, usually Undo, is a ghost button with its key ("⌘Z") in grey
 * inside it. No title, no close button and no timer bar: it leaves by itself, by Esc, or by a swipe on touch.
 * The stack, the clock, the drag and the announcing are toast.tsx's.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";
import type { ToastBodyProps } from "@/components/toast";

/** Depth: one line of ink on floating glass, and a ghost action with its key. */
export function ToastFlatBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, action, onAction }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <motion.div
      {...root}
      data-body="flat"
      data-depth-part="toast"
      className={"matter-glass absolute inset-x-0 rounded-surface forced-colors:border " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {/* A folded toast cut to the front's height hides the rest here: clipping the glass itself would cut its shadow. */}
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-14 items-center gap-3 py-2 pr-2 pl-4" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          <div ref={wordsRef} className="min-w-0 flex-1">
            <p className="line-clamp-2 text-body text-fg">{message}</p>
          </div>
          {action && (
            <Button size="sm" variant="ghost" keys={action.keys} className="pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
