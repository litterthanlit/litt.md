import { motion } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

/**
 * Confirm's body in Plain: a plate with a slot cut into it, in Plain's square tokens. The words are in the slot's floor,
 * the part the cap has passed is a step darker, and a small stop at the end is what the cap comes to rest against.
 */
export function ConfirmPlainBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
  /* The words sit in the slot's floor, a step darker than the plate, so they take the full ink to keep 4.5:1 there;
     disabled, the slot is surface-3 and the words stay fg-subtle, as a disabled Slider's end words do. */
  const ink = disabled && !done ? "text-fg-subtle" : "text-fg";
  const grip = "w-px " + (disabled ? "bg-line" : "bg-cap-grip");
  return (
    <div
      ref={box}
      data-body="plain"
      data-no-drag=""
      className={
        "relative isolate flex w-full items-center rounded-control px-4 py-1 select-none forced-colors:border " +
        (disabled ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] " : "bg-block shadow-(--plate-lift) ") +
        track
      }
    >
      {/* The slot, cut into the plate. Its floor holds the part the cap has passed: a full-width band scaled from the start edge, so only a transform changes. */}
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-2 overflow-hidden rounded-[calc(var(--radius-control)-8px)] forced-colors:border " +
          (disabled ? "bg-surface-3" : "bg-slot shadow-(--slot-shade)")
        }
      >
        <motion.span
          className={"absolute inset-y-0 left-2 w-[calc(100%-1rem)] origin-left rtl:origin-right " + (disabled ? "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]" : "bg-slot-fill shadow-(--slot-fill-shade) forced-colors:bg-[Highlight]")}
          style={{ scaleX: band }}
        />
        {/* The end stop: a small raised block the cap comes to rest against. */}
        <span className={"absolute inset-y-1 end-0.5 w-1 rounded-pill " + (disabled ? "bg-surface-2" : "bg-block shadow-(--block-lift)")} />
      </span>
      <motion.span
        aria-hidden="true"
        className={"pointer-events-none absolute inset-2 grid place-items-center ps-16 pe-10 text-center text-small " + ink}
        style={{ opacity: done ? 1 : words }}
      >
        <span className="max-w-full min-w-0 truncate">{done ? confirmedLabel : label}</span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative grid h-full w-12 shrink-0 touch-none place-items-center rounded-[calc(var(--radius-control)-4px)] [-webkit-tap-highlight-color:transparent] " +
          "transition-[translate,background-color] duration-(--dur-instant) ease-matter " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
          (disabled
            ? "cursor-not-allowed bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
            : "bg-cap text-fg shadow-(--cap-lift) " + (done ? "cursor-default" : "cursor-grab active:translate-y-(--press-sink) active:cursor-grabbing active:bg-cap-held active:shadow-(--cap-press)"))
        }
      >
        {done ? (
          glyph
        ) : (
          <span aria-hidden="true" className="flex h-4 items-stretch gap-1">
            <span className={grip} />
            <span className={grip} />
            <span className={grip} />
          </span>
        )}
      </motion.button>
      {tail}
    </div>
  );
}
