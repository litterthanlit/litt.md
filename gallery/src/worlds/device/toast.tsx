/**
 * Toast, Device's body (skills/matter-ui/taste/anatomies.md, Toast): one strip of smoked glass, the way a recorder's screen
 * says what just happened. The words sit on the LCD in the field's ink at the reading size, one line. One key at the right
 * runs the action (its key hint inside it) and goes down 1px as every Device key does. No title, no close key and no timer.
 * The stack, the clock, the drag and the announcing are toast.tsx's.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";
import type { ToastBodyProps } from "@/components/toast";

/** Device's toast: an LCD strip with one line of words and an action key. */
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
          <div data-part="lcd" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-control [background:var(--lcd)] px-3 py-1.5 text-field-ink shadow-(--lcd-edge)">
            <div ref={wordsRef} className="min-w-0 flex-1">
              <p className="line-clamp-2 text-small font-title text-field-ink">{message}</p>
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
