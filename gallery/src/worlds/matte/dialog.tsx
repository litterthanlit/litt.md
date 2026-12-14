/**
 * Dialog, Matte's body: white paper at the 22px card corner, held by a 0.5px ring, a glow along its top edge and a
 * soft ambient shadow (--matte-modal-shadow), never a border. A dim scrim sits behind it and softens what is under it.
 *
 * - The title is the reading step in the title weight (450), the description and body are 380 in the ink's quieter
 *   greys. The footer is right-aligned, 12px apart: the ink key last (the primary), the white key before it. A destructive
 *   confirm is the one red fill (Button's danger in a data-dialog-footer), and the dialog's words say what it will do:
 *   "Delete Halo site?" with "This permanently deletes the project, its 14 pages and 6 published versions."
 * - Motion: it opens from its opener on 300ms of cubic-bezier(.23, 1, .32, 1), scaling up from 0.97 as it fades in, with
 *   its transform-origin on the button that was pressed (useGrowFrom); the scrim fades with it. The exit takes three
 *   quarters of that. The right-hand sheet slides its travel on the same curve. Reduced motion shows and hides it at once.
 * - Focus, the focus trap, Esc, aria and the phone sheet are dialog.tsx's: this file draws, it does not behave.
 */
import * as RadixDialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import { useTravel } from "@/motion";
import { useMatteMotion } from "@/motion/deal";
import { Button } from "@/components/button";
import { XIcon } from "@/components/icons";
import type { DialogPanelBodyProps, DialogSlotsProps } from "@/components/dialog";

/** A 28% dim with a 3px softening of the page under it, in both themes (--matte-backdrop). */
export const MATTE_SCRIM = "absolute inset-0 bg-(--matte-backdrop) [-webkit-backdrop-filter:blur(3px)] [backdrop-filter:blur(3px)]";

/** The centered panel and the right-hand sheet. */
export function DialogMattePanel({ sheet, grows: _grows, switches: _switches, className, play: _play, children, style, ...rest }: DialogPanelBodyProps) {
  const calm = useMatteMotion();
  const travel = useTravel();
  return (
    <motion.div
      {...rest}
      data-body="matte"
      data-depth-part="dialog"
      data-depth-sheet={sheet ? "right" : undefined}
      data-decision-panel={sheet ? undefined : ""}
      className={
        "relative grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] bg-surface-1 text-fg shadow-(--matte-modal-shadow) forced-colors:border " +
        (sheet
          ? "h-full w-100 max-w-[calc(100%-2rem)] rounded-l-surface rounded-r-none "
          : "max-h-full w-full max-w-100 rounded-surface ") +
        className
      }
      style={{ ...style, gridTemplateAreas: '"head close" "body body" "foot foot"' }}
      initial={sheet ? { opacity: 0, x: travel } : { opacity: 0, scale: calm.grow }}
      animate={{ opacity: 1, x: 0, scale: 1, transition: calm.panelIn }}
      exit={sheet ? { opacity: 0, x: travel / 2, transition: calm.panelOut } : { opacity: 0, scale: calm.grow, transition: calm.panelOut }}
    >
      {children}
    </motion.div>
  );
}

/** Title, description, body, footer and close, each in its grid area of the panel (or of the phone sheet, which is shared). */
export function DialogMatteSlots({ title, description, footer, sheet, compact, hideClose, hasBody, children }: DialogSlotsProps) {
  return (
    <>
      <div className="grid content-start gap-1 pt-6 pr-4 pl-6" style={{ gridArea: "head" }}>
        <RadixDialog.Title data-decision-title="" className="text-reading font-title text-fg text-balance">
          {title}
        </RadixDialog.Title>
        {description && (
          <RadixDialog.Description className="text-body font-normal text-fg-muted">{description}</RadixDialog.Description>
        )}
      </div>

      {hasBody && (
        <div
          data-dialog-body
          className={"min-h-0 overflow-y-auto px-6 pt-4 pb-6 text-body font-normal text-(--matte-text) " + (compact ? "overscroll-contain" : "")}
          style={{ gridArea: "body" }}
        >
          {children}
        </div>
      )}

      {footer && (
        <div
          data-dialog-footer
          className={
            "flex flex-wrap items-center justify-end gap-3 px-6 " +
            (compact ? "pt-2 pb-(--sheet-foot)" : sheet ? "pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]" : "pb-6 " + (hasBody ? "pt-0" : "pt-6"))
          }
          style={{ gridArea: "foot" }}
        >
          {footer}
        </div>
      )}

      {!hideClose && (
        <div className="self-start pt-5 pr-4" style={{ gridArea: "close" }}>
          <RadixDialog.Close asChild>
            <Button
              iconOnly
              size="sm"
              variant="ghost"
              aria-label="Close"
              className="pointer-coarse:-mt-1 pointer-coarse:h-control-md pointer-coarse:w-control-md"
            >
              <XIcon />
            </Button>
          </RadixDialog.Close>
        </div>
      )}
    </>
  );
}
