/**
 * Toast, Heat's body (taste/matter-principles.md, Heat; worlds/heat/dialog.tsx for the frame): one line in a crisp edge,
 * its mark first (done, or failed for an error), the words, then the action. The stack, the clock, the drag and the
 * announcing are toast.tsx's.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";
import { StatusIcon } from "@/components/icons";
import type { ToastBodyProps } from "@/components/toast";
import { HEAT_FRAME } from "@/worlds/heat/dialog";

/** Heat's toast: a one line slab with a status mark. */
export function ToastHeatBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, action, onAction }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  const failed = rootProps["data-toast-kind"] === "error";
  return (
    <motion.div
      {...root}
      data-body="heat"
      data-depth-part="toast"
      className={"matter-glass absolute inset-x-0 rounded-none " + HEAT_FRAME + " " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-11 items-center gap-2.5 py-1.5 pr-1.5 pl-3.5 pointer-coarse:py-0 pointer-coarse:pr-0.5" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          <StatusIcon status={failed ? "failed" : "done"} className={"shrink-0 " + (failed ? "text-danger-mark" : "text-success-mark")} />
          <div ref={wordsRef} className="min-w-0 flex-1">
            <p className="line-clamp-2 text-small font-title text-fg">{message}</p>
          </div>
          {action && (
            <Button size="sm" variant="ghost" keys={action.keys} className="text-fg! pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
