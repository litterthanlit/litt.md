/**
 * Slide to confirm, the Flat (Depth) body: a clear bead. The track is the Slider's deep glass tube, 56px tall, and the
 * thumb is its bead (data-lens), 68px, standing just proud of the tube and filled with the blue. Slid, lit blue fills
 * the glass behind the bead and the words are read straight through: dark on the empty tube, white on the blue and the
 * bead, never faded. The arrow leaves as soon as the bead is moving, so it never sits on a word. Let go early and the
 * bead slides back. Confirmed, it stays at the end with a check and the words say Done. Disabled, the bead is flat grey.
 * The drag, the keys and the thresholds are confirm.tsx's.
 */
import { motion, useTransform, type MotionStyle } from "motion/react";
import { ArrowRightIcon } from "@/components/icons";
import type { ConfirmBodyProps } from "@/components/confirm";

/* The words, set once and drawn twice: in ink on the tube, and in white wherever the blue has reached. */
const said = "pointer-events-none absolute inset-0 grid place-items-center px-16 text-center text-small font-title";
/* The passed part runs to the bead's middle, 28px short of the thumb's far edge; the white words run 33px past that,
   to the bead's own edge. --b is the thumb's far edge as a share of the track. */
const passed = "[transform:translateX(calc((var(--b)-1)*100%-28px))] rtl:[transform:translateX(calc((1-var(--b))*100%+28px))]";
const lit = "[transform:translateX(calc((var(--b)-1)*100%+5px))] rtl:[transform:translateX(calc((1-var(--b))*100%-5px))]";
const held = "[transform:translateX(calc((1-var(--b))*100%-5px))] rtl:[transform:translateX(calc((var(--b)-1)*100%+5px))]";

/** Depth: a deep glass tube, a blue bead, and words you read through it. */
export function ConfirmFlatBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
  const arrow = useTransform(words, (w) => Math.max(0, Math.min(1, (w - 0.8) / 0.2)));
  const text = done ? confirmedLabel : label;
  const off = disabled && !done;
  return (
    <div
      ref={box}
      data-body="flat"
      data-depth-part="confirm"
      data-no-drag=""
      className={"relative isolate my-1.5 flex w-full items-center rounded-pill select-none " + track + " h-14!"}
    >
      <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ "--b": band } as MotionStyle}>
        <span className="absolute inset-0 overflow-hidden rounded-pill bg-(image:--flat-channel) shadow-(--flat-channel-well) forced-colors:border">
          {/* The ink words lie under the light, which covers them where the white ones begin. */}
          <span className={said + " " + (off ? "text-fg-subtle" : "text-fg")}>
            <span className="max-w-full min-w-0 truncate">{text}</span>
          </span>
          {!off && <span className={"absolute inset-0 bg-(image:--flat-light) shadow-(--flat-light-edge) forced-colors:bg-none forced-colors:bg-[Highlight] " + passed} />}
        </span>
        {!off && (
          <span className={"absolute inset-0 z-10 overflow-hidden " + lit}>
            <span className={"absolute inset-0 " + held}>
              <span className={said + " text-(color:--flat-glass-primary-ink) forced-colors:text-[HighlightText]"}>
                <span className="max-w-full min-w-0 truncate">{text}</span>
              </span>
            </span>
          </span>
        )}
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative aspect-square h-full shrink-0 touch-none rounded-pill [-webkit-tap-highlight-color:transparent] " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-8 focus-visible:outline-focus " +
          (disabled ? "cursor-not-allowed" : done ? "cursor-default" : "cursor-grab active:cursor-grabbing")
        }
      >
        <span data-lens={off ? "off" : "lit"} className="absolute -inset-1.5 grid place-items-center rounded-pill text-(color:--flat-glass-primary-ink)">
          {done ? glyph : (
            <motion.span style={{ opacity: arrow }} className="grid rtl:-scale-x-100">
              <ArrowRightIcon size={24} aria-hidden="true" />
            </motion.span>
          )}
        </span>
      </motion.button>
      {tail}
    </div>
  );
}
