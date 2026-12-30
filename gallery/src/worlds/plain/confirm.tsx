/**
 * Slide to confirm, Plain's body: a black disc on a pale pill, with the sentence above it.
 *
 * - The pill fills with ink behind the disc as it is dragged. The sentence never sits under the hand, so it never fades.
 *   Confirmed, it says so and the disc holds a check.
 * - The pill is 32px tall and the disc fills its height (44px to a finger).
 * - Disabled: the disc is hollow and the sentence grey. The drag, the keys and the hold are confirm.tsx's.
 */
import { ArrowRightIcon } from "@/components/icons";
import { motion, useTransform } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/** Plain: the sentence, the pill and the disc. */
export function ConfirmPlainBody({ label, confirmedLabel, done, disabled, track, box, band, glyph, thumb, tail }: ConfirmBodyProps) {
  /* The ink is a whole pill slid in behind the disc, so its end stays round. */
  const slid = useTransform(band, (v) => `${(Math.min(v, 1) - 1) * 100}%`);
  return (
    <div data-body="plain" className="w-full">
      <span aria-hidden="true" className={"block text-body font-title " + (disabled ? "text-fg-muted" : "text-fg")}>
        {done ? confirmedLabel : label}
      </span>
      <div ref={box} data-no-drag="" className={"relative mt-2 flex w-full items-center rounded-pill bg-(--shape) select-none forced-colors:border " + track + " h-8!"}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-pill rtl:-scale-x-100">
          {!disabled && <motion.span className="absolute inset-0 rounded-pill bg-fg forced-colors:bg-[Highlight]" style={{ x: slid }} />}
        </span>
        <motion.button
          {...thumb}
          className={
            "matter-target relative grid size-8 shrink-0 touch-none place-items-center rounded-pill [-webkit-tap-highlight-color:transparent] " +
            "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
            (disabled ? "cursor-not-allowed disabled:border disabled:border-fg-disabled bg-canvas text-fg-disabled" : "bg-fg text-canvas " + (done ? "cursor-default" : "cursor-grab active:cursor-grabbing"))
          }
        >
          {done ? glyph : <ArrowRightIcon className="size-4 rtl:-scale-x-100" />}
        </motion.button>
      </div>
      {tail}
    </div>
  );
}
