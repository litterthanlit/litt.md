/**
 * Slide to confirm, Matte's body: the Slider's white slab in its tray (tokens.css, .matter-tray and .matter-slab), at a
 * fixed width, with the words on the track beside it. Nothing is coloured and nothing else is drawn. Confirmed, the
 * slab rests at the end with a check and the words say Done. The words wrap and the tray grows with them, so large text
 * is never cut off. The drag, the keys and the thresholds are confirm.tsx's.
 */
import { motion } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/** Matte: a slab slid along a tray to the end. */
export function ConfirmMatteBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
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
      <motion.span
        aria-hidden="true"
        className={
          "pointer-events-none grid min-w-0 place-items-center py-1 text-center text-small font-title text-balance [grid-area:1/1] " +
          (done ? "pe-[88px] ps-2 " : "pe-2 ps-[96px] ") +
          (disabled ? "text-fg-subtle" : "text-fg")
        }
        style={{ opacity: done ? 1 : words }}
      >
        <span dir="auto" className="max-w-full min-w-0 break-words">
          {done ? confirmedLabel : label}
        </span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "matter-slab relative grid w-[88px] touch-none place-items-center justify-self-start self-stretch [grid-area:1/1] [-webkit-tap-highlight-color:transparent] " +
          /* The grip line sits on the side the slab is pushed toward. */
          "rtl:after:right-auto! rtl:after:left-[11px]! " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
          (disabled ? "cursor-not-allowed text-fg-disabled" : done ? "cursor-default text-fg after:hidden" : "cursor-grab text-fg active:cursor-grabbing")
        }
      >
        {done ? glyph : null}
      </motion.button>
      {tail}
    </div>
  );
}
