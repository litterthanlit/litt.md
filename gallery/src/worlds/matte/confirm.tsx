/**
 * Slide to confirm, Matte's body: the Slider's white slab in its tray (tokens.css, .matter-tray and .matter-slab), at a
 * fixed width, with the words on the track beside it. The words stay at full strength the whole way and the slab passes
 * under them, so it never covers what you are about to do. Nothing is coloured and nothing else is drawn, except on a
 * slide that deletes (`danger`): the slab is the red and pulls it across the track, and the words over it turn white.
 * Confirmed, the slab rests at the end with a check and the words say Done. The words wrap and the tray grows with them, so large text
 * is never cut off. The drag, the keys and the thresholds are confirm.tsx's.
 */
import { motion, useTransform } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/** Matte: a slab slid along a tray to the end. */
export function ConfirmMatteBody({ label, confirmedLabel, done, disabled, danger, track, box, band, glyph, thumb, tail }: ConfirmBodyProps) {
  const red = danger && !disabled;
  /* The red's edge is the slab's far edge: the layer slides out from the start and its words slide back by as much, so
     they stand still while the red passes under them. Only transforms change. */
  const out = useTransform(band, (v) => `${(Math.min(1, v) - 1) * 100}%`);
  const back = useTransform(band, (v) => `${(1 - Math.min(1, v)) * 100}%`);
  /* The one place the words stand, the same for the ink copy and the white one over it. */
  const place =
    "grid min-w-0 place-items-center py-1 text-center text-small font-title text-balance " +
    (done ? "pe-[88px] ps-2 " : "pe-2 ps-[96px] ");
  const said = (
    <span dir="auto" className="max-w-full min-w-0 break-words">
      {done ? confirmedLabel : label}
    </span>
  );
  return (
    <div
      ref={box}
      data-body="matte"
      data-no-drag=""
      data-disabled={disabled || undefined}
      className={
        "matter-tray relative isolate grid w-full rounded-control p-[3px] select-none forced-colors:border " +
        track +
        " h-auto! min-h-control-md pointer-coarse:min-h-control-lg"
      }
    >
      {/* The passed part is not drawn; the span stays so the children keep their order. */}
      <motion.span aria-hidden="true" className="hidden" style={{ scaleX: band }} />
      {/* Over the slab, so it passes under the words. A slide that deletes draws its own white copy up there. */}
      <span
        aria-hidden="true"
        className={"pointer-events-none [grid-area:1/1] " + (red ? "" : "z-10 ") + place + (disabled ? "text-fg-subtle" : "text-fg")}
      >
        {said}
      </span>
      {red && (
        <>
          {/* The red behind the slab. Mirrored right to left, with the words mirrored back. */}
          <span aria-hidden="true" data-fill="" className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-[calc(var(--radius-control)-2px)] rtl:-scale-x-100">
            <motion.span className="absolute inset-0 rounded-[calc(var(--radius-control)-2px)] bg-danger forced-colors:bg-[Highlight]" style={{ x: out }} />
          </span>
          <span aria-hidden="true" data-fill-words="" className="pointer-events-none absolute inset-[3px] z-10 overflow-hidden rtl:-scale-x-100">
            <motion.span className="absolute inset-0 overflow-hidden" style={{ x: out }}>
              <motion.span className="absolute inset-0 grid" style={{ x: back }}>
                <span className={"text-danger-fg rtl:-scale-x-100 forced-colors:forced-color-adjust-none forced-colors:text-[HighlightText] " + place}>{said}</span>
              </motion.span>
            </motion.span>
          </span>
        </>
      )}
      <motion.button
        {...thumb}
        className={
          "matter-slab relative grid w-[88px] touch-none place-items-center justify-self-start self-stretch [grid-area:1/1] [-webkit-tap-highlight-color:transparent] " +
          /* The grip line sits on the side the slab is pushed toward, and goes while it is held so it never strikes through a letter. */
          "active:after:hidden rtl:after:right-auto! rtl:after:left-[11px]! " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
          (red ? "bg-danger! shadow-none! after:bg-danger-fg! forced-colors:forced-color-adjust-none forced-colors:bg-[Highlight]! forced-colors:after:bg-[HighlightText]! " : "") +
          (disabled ? "cursor-not-allowed text-fg-disabled" : (done ? "cursor-default after:hidden " : "cursor-grab active:cursor-grabbing ") + (red ? "text-danger-fg" : "text-fg"))
        }
      >
        {done ? glyph : null}
      </motion.button>
      {tail}
    </div>
  );
}
