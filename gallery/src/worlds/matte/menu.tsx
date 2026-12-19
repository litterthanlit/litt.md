/**
 * Menu, Matte's body: a panel of white paper at the 18px popover corner, held by a 0.5px ring with a glow along its
 * top edge and a soft fall of shadow (--matte-pop-shadow), no border and no glass. A submenu is the same paper.
 *
 * - Rows are 42px tall (--matte-h-row), 32 when the menu is `dense` (--control-sm), at the 14px control corner, concentric
 *   inside the panel's 4px inset. 14px words at 380 in the quiet ink, the ink itself under the hand or the keys, on one
 *   grey well that glides between rows (--matte-well, never blue, no ring; the words and the glide say which row). A touch
 *   fills the row on press.
 * - Icons sit in a 16px cell in --matte-icon, a filled grey, and take the red of a destructive row. A hint at the end of a
 *   row is 12px grey words. A destructive row is red words (--danger), the one place red is a row's own colour.
 * - A separator is a 1px hairline (--line) inset 8px, not a gap. A group label is a 13px grey sentence, never capitals.
 * - Opens from its trigger on 180ms of cubic-bezier(.23, 1, .32, 1), scaling up from 0.97 with its transform-origin on
 *   the trigger (Radix's) while it fades, and closes in three quarters of that. Reduced motion shows it at once.
 * - Roles, focus by modality, typeahead, the submenus and the phone's drill-down are menu.tsx's.
 */
import { motion } from "motion/react";
import type { MenuLook, MenuPanelBodyProps } from "@/components/menu";

/** The grey well under the row in hand: the glide's one highlight, drawn as paper's own shade, with no blue ring. */
const WELL = "[&>[data-ring]]:rounded-control [&>[data-ring]]:bg-surface-3! [&>[data-ring]]:shadow-none! forced-colors:[&>[data-ring]]:bg-[Highlight]!";

export const MENU_CALM_LOOK: MenuLook = {
  row:
    "group/row relative flex h-(--matte-h-row) w-full scroll-my-1 cursor-pointer select-none items-center gap-3 rounded-control px-3 text-body font-normal outline-none " +
    "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
    "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled pointer-coarse:active:bg-surface-3 " +
    "forced-colors:data-[highlighted]:[forced-color-adjust:none] forced-colors:data-[highlighted]:text-[HighlightText] forced-colors:data-[highlighted]:**:text-[HighlightText]",
  tone: "text-(--matte-text) data-[highlighted]:text-fg pointer-coarse:active:text-fg",
  toneDanger: "text-(--matte-text) data-[highlighted]:text-fg before:pointer-events-none before:absolute before:top-1/2 before:left-1 before:size-1.5 before:-translate-y-1/2 before:rounded-pill before:bg-danger-mark",
  labelRow: "flex h-8 items-end px-3 pb-1 text-small font-normal text-fg-muted",
  separator: "mx-2 my-1 h-px bg-line",
  cell: "grid size-4 shrink-0 place-items-center text-(--matte-icon) group-data-[disabled]/row:text-fg-disabled",
  cellDanger: "text-danger!",
  shortcut: "ml-auto shrink-0 pl-4 text-caption font-normal tabular-nums text-fg-muted pointer-coarse:hidden",
  indicator: "grid size-4 shrink-0 place-items-center opacity-0 transition-opacity duration-(--dur-instant) ease-matter data-[state=checked]:opacity-100",
  clip: "rounded-[calc(var(--radius-surface)-4px)]",
  ring: WELL,
};

export function MenuMattePanel({ sub: _sub, drilling: _drilling, frame, children, ...rest }: MenuPanelBodyProps) {
  return (
    <motion.div
      {...rest}
      data-body="matte"
      data-depth-part="menu"
      className={"rounded-[calc(var(--radius-surface)-4px)] bg-surface-1 text-fg shadow-(--matte-pop-shadow) forced-colors:border " + WELL + " " + frame}
    >
      {children}
    </motion.div>
  );
}
