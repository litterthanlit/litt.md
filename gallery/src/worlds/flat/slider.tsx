/**
 * The Slider's Flat (Depth) body: a thin recessed glass track (--flat-tube, --flat-tube-well), 8px tall, with Depth blue
 * glass (--flat-tube-fill, --flat-tube-fill-lift) filling it up to a 24px glass bead (--flat-bead, --flat-bead-lift).
 * The blue is a data mark, the part of the range that is taken: it is not the accent, so a form can hold many sliders.
 * The value is not here. It sits in the label's line (the contract's label row), in ink at weight and tabular, with
 * the label in grey; the words for the two ends sit under the track in grey, only when the caller names them.
 *
 * - The root is the bead's height, 24px, with 8px of air above and below so the row keeps the control's 44px; a touch
 *   target grows it to 44px for a finger. The travel's inset is --sl-pad, 12px, the bead's own radius, so the bead's
 *   centre runs from the end of the track to the other. The root sets it and the hand reads it back as its left padding.
 * - Only transforms move: the fill is a pill as wide as the travel plus the bead's radius, moved so its end sits at the
 *   bead, and clipped by the track; the bead rides on the same translate. Held, the bead squeezes a little under the
 *   finger (0.85) on the instant tier; a jump glides on the responsive spring; a drag follows 1:1. The ring for
 *   keyboard focus goes on the bead, since the root is invisible.
 * - It takes the contract the Slider and the RangeSlider resolve (SliderBodyProps): the props, the keys and the hand
 *   are theirs. A range fills the band between its two beads, and its label row says its span.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import type { CSSProperties } from "react";
import type { SliderBodyProps } from "@/components/slider";

/* The root is as tall as the bead, with 8px above and below it so the row keeps the control's 44px, and a touch target
   (matter-target) that grows it to 44px for a finger. It has no face: the track is the recessed thing. */
const rootLook =
  "matter-target group relative my-2 block h-6 min-w-0 w-full cursor-grab touch-pan-y select-none rounded-pill " +
  "[--sl-pad:12px] pl-(--sl-pad) data-held:cursor-grabbing " +
  "data-disabled:cursor-not-allowed";
/* The track: thin, recessed glass, the fill's window, clipping the blue to its round ends. */
const track =
  "pointer-events-none absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-pill " +
  "bg-(image:--flat-tube) shadow-(--flat-tube-well) forced-colors:border forced-colors:bg-none forced-colors:shadow-none";
const capTravel = "pointer-events-none absolute inset-y-0";
/* The fill's rail is as wide as the travel, so its right edge sits at the bead's centre; the fill reaches back to the
   track's start and ends round under the bead. */
const fillTravel = "absolute inset-y-0";
const fillLook =
  "bg-(image:--flat-tube-fill) shadow-(--flat-tube-fill-lift) " +
  "group-data-disabled:bg-none group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_14%,var(--surface-1))] group-data-disabled:shadow-none " +
  "forced-colors:bg-none forced-colors:bg-[Highlight] forced-colors:shadow-none";
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";
const capBox = "absolute top-0 -right-3 size-6 origin-center transition-[scale] duration-(--dur-instant) ease-matter";
const capFace =
  "absolute inset-0 rounded-pill bg-(image:--flat-bead) shadow-(--flat-bead-lift) " +
  "forced-colors:border forced-colors:bg-none forced-colors:bg-[Canvas] forced-colors:shadow-none";
/* One bead rings itself when the root has keyboard focus; on a range the focused bead rings itself (cap.ring). */
const ringOne = " group-has-[:focus-visible]:outline-(length:--focus-width) group-has-[:focus-visible]:outline-offset-(--focus-gap) group-has-[:focus-visible]:outline-focus";
const ringOf = " outline-2 outline-offset-2 outline-focus";
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-2 opacity-0 focus-visible:outline-none";

const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });

/** The Depth body: a thin recessed glass track with blue glass filling it up to a 24px glass bead, for one bead or two. */
export function SliderFlat({ range, caps, fill, glide, held, plateRef, root, thumbs }: SliderBodyProps) {
  return (
    <RadixSlider.Root
      ref={plateRef}
      {...root}
      data-body="flat"
      data-no-drag=""
      data-held={held ? "" : undefined}
      className={rootLook}
    >
      <span aria-hidden="true" className={track}>
        {range ? (
          /* A range: round ends that ride with each bead under the scaled band between them, so the inner seams stay hidden under the beads. */
          <>
            {caps.map((cap, i) => (
              <span key={i} className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
                <span className={"absolute inset-y-0 -right-3 w-6 rounded-pill " + fillLook} />
              </span>
            ))}
            <span className={fillTravel + " origin-left" + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
              <span className={"absolute inset-0 " + fillLook} />
            </span>
          </>
        ) : (
          <span className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
            <span className={"absolute inset-y-0 -left-(--sl-pad) -right-3 rounded-pill " + fillLook} />
          </span>
        )}
      </span>
      {caps.map((cap, i) => (
        <span key={i} aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
          <span className={capBox} style={{ scale: cap.held ? "0.85" : "1" }}>
            <span className={capFace + (range ? (cap.ring ? ringOf : "") : ringOne)} />
          </span>
        </span>
      ))}
      <RadixSlider.Track className={thumbTrack} style={insetX(4)}>
        {thumbs.map(({ key, ...thumb }) => (
          <RadixSlider.Thumb key={key} {...thumb} className={thumbHidden} />
        ))}
      </RadixSlider.Track>
    </RadixSlider.Root>
  );
}
