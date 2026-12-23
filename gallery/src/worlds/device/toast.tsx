/**
 * Toast, Device's body (skills/matter-ui/taste/anatomies.md, Toast): a small plate of the body with a lift, the way a
 * recorder says what just happened. The words sit straight on it at the reading size. One key at the right
 * runs the action (its key hint inside it) and goes down 1px as every Device key does. No title, no close key and no timer.
 * The stack, the clock, the drag and the announcing are toast.tsx's.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";
import type { ToastBodyProps } from "@/components/toast";

/** Device's toast: a plate with its words and an action key. */
export function ToastDeviceBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, action, onAction }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <motion.div
      {...root}
      data-body="device"
      data-depth-part="toast"
      className={"matter-glass absolute inset-x-0 rounded-surface p-1.5 forced-colors:border " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-12 items-center gap-2" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden px-2 py-1.5">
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
