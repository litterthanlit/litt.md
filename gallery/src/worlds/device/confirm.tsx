/**
 * Slide to confirm, the Device body (proposals/worlds.md, Bodies; material.md, 8): a latch key pushed along a well to an
 * end stop, uncovering a light as it goes.
 *
 * - A key (--block, --key-lift: its face, a dark rim and a 2px skirt) in a well (--tray, --tray-shade), the key as tall
 *   as the well less its 2px lip, so its corners are the well's less those 2px and the two stay concentric. The
 *   chevron, or the check once it has latched, is on its face.
 * - The light: an orange line runs along the floor of the well from the start to the middle of the key (`data-part="light"`),
 *   so the key leaves it behind as it is pushed, as the Switch's key does. The words in the well fade before the line
 *   reaches them. Confirmed, the line goes out, and a green lamp stands beside the confirmed words, which say it too.
 * - The hand: press and the key sinks the whole --press-depth (2px) onto its skirt; it keeps that sink while it is
 *   dragged, and follows the finger 1:1 along the well. Confirmed, it stays latched down at the stop, sunk. A disabled
 *   key lies flat with a hairline, and the words stay.
 * - Let go short and the key goes home on the responsive spring (the contract's drive) and takes its line with it.
 *   Reduced motion puts it home at once. Fun mode's throw and pop come through the contract and leave the rest as it is.
 * - Forced colors drops shadows and fills, so the well and the key get real borders and the light is a system highlight.
 */
import type { CSSProperties } from "react";
import { motion, useTransform } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";

const ring = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The key sinks and its shade changes on the instant tier. Its place along the well is the contract's. */
const sink: CSSProperties = {
  transitionProperty: "translate, background-color, box-shadow",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: "var(--ease-out)",
};

const keyBase =
  "relative grid aspect-square h-full shrink-0 touch-none place-items-center rounded-[calc(var(--radius-control)-2px)] [-webkit-tap-highlight-color:transparent] " +
  ring +
  " forced-colors:border";
const keyUp = "cursor-grab bg-block text-fg shadow-(--key-lift) active:translate-y-(--press-sink) active:cursor-grabbing active:shadow-(--block-press)";
const keyLatched = "cursor-default translate-y-(--press-depth) bg-block text-fg shadow-(--block-press)";
const keyDisabled = "cursor-not-allowed bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]";

/* The words run between the key's two ends: the key (the well's height less its 4px lip) and a 2px gap. */
const wordsSize = { md: "inset-x-11.5 pointer-coarse:inset-x-14", lg: "inset-x-14" };

/** Device, the latch key: a key pushed along a well to a stop, leaving its light behind it. */
export function ConfirmDeviceBody({ label, confirmedLabel, done, disabled, size, track, box, progress, glyph, thumb, tail }: ConfirmBodyProps) {
  /* The words are gone before the light reaches them. */
  const words = useTransform(progress, (p) => Math.max(0, 1 - p * 3.2));
  return (
    <div
      ref={box}
      data-body="device"
      data-no-drag=""
      className={"relative isolate flex w-full items-center overflow-hidden rounded-control bg-tray p-0.5 shadow-(--tray-shade) select-none forced-colors:border " + track}
    >
      {/* The light: from the middle of the key at the start to its middle at the stop, so only a scale changes. */}
      <motion.span
        aria-hidden="true"
        data-part="light"
        className={
          "pointer-events-none absolute top-1/2 -z-1 h-1 -translate-y-1/2 origin-left rtl:origin-right rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] transition-opacity duration-(--dur-instant) ease-matter forced-colors:bg-[Highlight] " +
          (size === "lg" ? "inset-x-6.5 " : "inset-x-5.5 pointer-coarse:inset-x-6.5 ") +
          (done || disabled ? "opacity-0" : "")
        }
        style={{ scaleX: progress }}
      />
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-y-1.5 flex items-center justify-center px-5 text-caption font-title " +
          wordsSize[size]
        }
      >
        <motion.span className={"flex min-w-0 items-center gap-2 " + (done ? "text-fg" : "text-fg-muted")} style={{ opacity: done ? 1 : words }}>
          {done && <span data-part="light" className="size-1.5 shrink-0 rounded-pill bg-done-mark forced-colors:bg-[Highlight]" />}
          <span className="truncate">{done ? confirmedLabel : label}</span>
        </motion.span>
      </span>
      <motion.button
        {...thumb}
        style={{ ...thumb.style, ...sink }}
        className={keyBase + " " + (disabled ? keyDisabled : done ? keyLatched : keyUp)}
      >
        {glyph}
      </motion.button>
      {tail}
    </div>
  );
}
