/**
 * Heat's frame for what opens, and its Dialog (taste/matter-principles.md, Heat). Command menu, Calendar, Combobox,
 * Dialog, Popover and Toast share it: the page's own ground inside one crisp edge, no cast and no blur, Heat's stripe
 * along the top, and four corner brackets on the row or day in hand. A dialog also wears the instruments' outer
 * corners, on a softer edge.
 */
import { motion } from "motion/react";
import type { DialogPanelBodyProps } from "@/components/dialog";

/* Eight gradients in the text's colour: two 2px arms at each corner. */
const MARKS =
  "bg-no-repeat [background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom] ";

/** 8px brackets, for the row or cell in hand: put them on an absolute box and give it a text colour. */
export const HEAT_BRACKETS = MARKS + "[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px]";

/** The instruments' outer corners, 16px, just outside a frame. Its parent must be positioned and not clip. */
export function HeatCorners() {
  return (
    <span
      aria-hidden="true"
      className={"pointer-events-none absolute -inset-2 text-fg " + MARKS + "[background-size:16px_2px,2px_16px,16px_2px,2px_16px,16px_2px,2px_16px,16px_2px,2px_16px]"}
    />
  );
}

/* A matter-glass surface made Heat's, but for its edge. */
const HEAT_GROUND =
  "[--glass-bg:var(--canvas)]! [--glass-shadow:0_0_0_0_transparent]! [--highlight:0_0_0_0_transparent]! [--glass-blur:0px]! forced-colors:border";

/** A matter-glass surface made Heat's: opaque, one edge in ink, nothing cast. */
export const HEAT_FRAME = "[--glass-border:var(--fg)]! " + HEAT_GROUND;

/** The glide's highlight as Heat's chosen row: a lit cell in brackets. For a panel whose list uses useGlide. */
export const HEAT_LIT =
  "[&_[data-ring]]:rounded-none! [&_[data-ring]]:bg-block [&_[data-ring]]:shadow-none! [&_[data-ring]]:text-accent-text [&_[data-ring]]:bg-no-repeat " +
  "[&_[data-ring]]:[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[&_[data-ring]]:[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "[&_[data-ring]]:[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom] " +
  "[&_[data-active]]:font-title [&_[data-active]]:text-fg";

/** Heat's stripe along a frame's top edge. `bordered`: the frame draws a real border, so the stripe starts inside it already. */
export function HeatEdge({ bordered = false }: { bordered?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={(bordered ? "inset-x-0 top-0 " : "inset-x-px top-px ") + "pointer-events-none absolute z-10 h-2 border-b border-line bg-surface-1 [background-image:repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)]"}
    />
  );
}

/** Heat's dialog panel. A drawer keeps the edge and the stripe; only the centred one has room for the corners. */
export function DialogHeatPanel({ sheet, grows: _grows, switches: _switches, className, play, children, style, ...rest }: DialogPanelBodyProps) {
  return (
    <motion.div
      {...rest}
      data-body="heat"
      data-depth-part="dialog"
      data-depth-sheet={sheet ? "right" : undefined}
      data-decision-panel={sheet ? undefined : ""}
      className={
        "matter-glass grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] rounded-none pt-1 " +
        HEAT_GROUND +
        /* The centred panel has the corners to mark it, so its edge is the quiet one. */
        (sheet ? " h-full w-[400px] max-w-[calc(100%-2rem)] px-px [--glass-border:var(--fg)]! " : " max-h-full w-full max-w-[480px] [--glass-border:var(--line-strong)]! ") +
        className
      }
      style={{ ...style, gridTemplateAreas: '"head close" "body body" "foot foot"' }}
      {...play}
    >
      <HeatEdge />
      {!sheet && <HeatCorners />}
      {children}
    </motion.div>
  );
}
