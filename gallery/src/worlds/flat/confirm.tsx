/**
 * Slide to confirm, the Flat body (proposals/worlds.md, Bodies; proposals/flat-pill.md): ink on paper. A grey pill
 * (the segmented control's well, so it shows on paper and on grey; no frame, nothing cast) and a plain ink circle (--fg) with nothing on it, no chevron. The words sit in the
 * pill in ink and fade by the circle's position; the part it has passed is not drawn. Let go early and the circle slides
 * back. Confirmed, the circle stays at the end with a check and the words say Done, on the same grey pill: nothing was
 * deleted, so there is nothing to warn about. A disabled circle is a flat --surface-3 on --surface-2. The drag, the keys and the
 * thresholds are confirm.tsx's.
 */
import { motion } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/** Flat, the pill: a grey pill, an ink circle that slides in it, and ink words. */
export function ConfirmFlatBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
  const ink = disabled && !done ? "text-fg-subtle" : "text-fg"; // disabled words stay fg-subtle: they still say what it would do
  return (
    <div
      ref={box}
      data-body="flat"
      data-depth-part="confirm"
      data-no-drag=""
      className={
        "relative isolate flex w-full items-center overflow-hidden rounded-pill p-1 transition-colors duration-(--dur-instant) ease-matter select-none forced-colors:border " +
        (disabled && !done ? "bg-surface-2 " : "bg-(--flat-study-filters) ") +
        track
      }
    >
      {/* The passed part: not drawn. Ink on paper has no fill to show how far it went, the circle says it; the span stays so the children keep their order. */}
      <motion.span aria-hidden="true" className="hidden" style={{ scaleX: band }} />
      <motion.span
        aria-hidden="true"
        className={"pointer-events-none absolute inset-0 grid place-items-center px-12 text-center text-small font-title " + ink}
        style={{ opacity: done ? 1 : words }}
      >
        <span className="max-w-full min-w-0 truncate">{done ? confirmedLabel : label}</span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative grid aspect-square h-full shrink-0 touch-none place-items-center rounded-pill [-webkit-tap-highlight-color:transparent] " +
          "transition-colors duration-(--dur-instant) ease-matter " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
          (disabled ? "cursor-not-allowed bg-surface-3 text-fg-disabled" : "bg-fg text-canvas " + (done ? "cursor-default" : "cursor-grab active:cursor-grabbing"))
        }
      >
        {done ? glyph : null}
      </motion.button>
      {tail}
    </div>
  );
}
