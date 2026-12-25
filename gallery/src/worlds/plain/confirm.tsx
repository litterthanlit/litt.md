/**
 * Slide to confirm, Plain's body (proposals/plain.md): the sentence above, one line under it. The ink runs along the
 * line as the square is dragged to the mark at its end.
 *
 * - The sentence never sits under the hand, so it never fades. Confirmed, it says so and the square holds a check.
 * - The line is a hairline, the passed part 3px ink, the square 24px of ink (44px to a finger).
 * - Disabled: the line is dashed and the square hollow. The drag, the keys and the hold are confirm.tsx's.
 */
import { motion } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/** Plain: the sentence, the line, the square and the end mark. */
export function ConfirmPlainBody({ label, confirmedLabel, done, disabled, track, box, band, glyph, thumb, tail }: ConfirmBodyProps) {
  return (
    <div data-body="plain" className="w-full">
      <span aria-hidden="true" className={"block text-body font-title " + (disabled ? "text-fg-muted" : "text-fg")}>
        {done ? confirmedLabel : label}
      </span>
      <div ref={box} data-no-drag="" className={"relative flex w-full items-center select-none " + track}>
        <span aria-hidden="true" className={"pointer-events-none absolute inset-x-0 top-1/2 border-t " + (disabled ? "border-dashed border-line-control" : "border-line-control")} />
        <motion.span
          aria-hidden="true"
          className={"pointer-events-none absolute top-1/2 left-0 -mt-px h-0.75 w-full origin-left rtl:origin-right forced-colors:bg-[Highlight] " + (disabled ? "bg-fg-disabled" : "bg-fg")}
          style={{ scaleX: band }}
        />
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 end-0 h-3 w-px -translate-y-1/2 bg-line-control forced-colors:bg-[CanvasText]" />
        <motion.button
          {...thumb}
          className={
            "matter-target relative grid size-6 shrink-0 touch-none place-items-center [-webkit-tap-highlight-color:transparent] " +
            "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
            (disabled ? "cursor-not-allowed disabled:border disabled:border-fg-disabled bg-canvas text-fg-disabled" : "bg-fg text-canvas " + (done ? "cursor-default" : "cursor-grab active:cursor-grabbing"))
          }
        >
          {done ? glyph : null}
        </motion.button>
      </div>
      {tail}
    </div>
  );
}
