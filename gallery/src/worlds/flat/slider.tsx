/**
 * The Slider's Flat (Depth) body: a 28px clear glass tube (--flat-tube, --flat-tube-well) with Depth blue glass
 * (--flat-tube-fill, --flat-tube-fill-lift) inside it, a stationary top shine (--flat-tube-shine) running across the
 * whole tube over both the blue and empty parts, and a 24px glass bead (--flat-bead, --flat-bead-lift) riding at the
 * fill's end. Held, the bead squeezes a little under the finger (0.85) on the instant tier; a jump glides on the
 * responsive spring. Short upright marks under the track mark steps, and home's is taller. The value is said in words
 * at the end of the track, in the ink at the title weight.
 *
 * - The root is the glass tube, 28px tall with 8px of air above and below, so the row keeps the control's 44px; a touch
 *   target grows it to 44px for a finger. The travel's inset is --sl-pad, 14px, the tube's own radius, so the bead's
 *   centre runs from the centre of one round end to the centre of the other. The root sets it and the hand reads it
 *   back as its left padding.
 * - Only transforms move: the fill is a pill as wide as the travel plus its two ends, moved so its end sits at the
 *   bead, and clipped by the tube; the bead rides on the same translate. The top shine never moves—it belongs to the
 *   tube, not the value. A jump glides on the responsive spring; a drag follows 1:1. The ring for keyboard focus goes
 *   on the bead, since the root is invisible.
 * - It takes the contract the Slider and the RangeSlider resolve (SliderBodyProps): the props, the keys and the hand
 *   are theirs. A range fills the band between its two beads, and its label row says its span.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import type { CSSProperties } from "react";
import type { SliderBodyProps } from "@/components/slider";

/* The root is the 28px glass tube, with 8px above and below it so the row keeps the control's 44px, and a touch
   target (matter-target) that grows it to 44px for a finger. */
const rootLook =
  "matter-target group relative my-2 block h-7 min-w-0 cursor-grab touch-pan-y select-none rounded-pill " +
  "bg-(image:--flat-tube) shadow-(--flat-tube-well) " +
  "[--sl-pad:14px] pl-(--sl-pad) data-held:cursor-grabbing " +
  "data-disabled:cursor-not-allowed forced-colors:border forced-colors:bg-none forced-colors:shadow-none";
/* The tube's interior window: the track's own shape, clipping the blue fill and top shine to its round ends. */
const track = "pointer-events-none absolute inset-0 overflow-hidden rounded-pill";
/* One stationary highlight running along the top of the whole glass tube, above the fill and below the bead. */
const shine =
  "pointer-events-none absolute inset-x-2 top-[3px] h-[9px] rounded-pill bg-(image:--flat-tube-shine) forced-colors:hidden";
const capTravel = "pointer-events-none absolute inset-y-0";
/* The fill's rail is as wide as the travel, so its right edge sits at the bead's centre; the fill reaches the tube's
   radius past it, round, and far enough back to cover the start. */
const fillTravel = "absolute inset-y-0";
const fillLook =
  "bg-(image:--flat-tube-fill) shadow-(--flat-tube-fill-lift) " +
  "group-data-disabled:bg-none group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_14%,var(--surface-1))] group-data-disabled:shadow-none " +
  "forced-colors:bg-none forced-colors:bg-[Highlight] forced-colors:shadow-none";
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";
const capBox = "absolute top-0.5 -right-3 size-6 origin-center transition-[scale] duration-(--dur-instant) ease-matter";
const capFace =
  "absolute inset-0 rounded-pill bg-(image:--flat-bead) shadow-(--flat-bead-lift) " +
  "forced-colors:border forced-colors:bg-none forced-colors:bg-[Canvas] forced-colors:shadow-none";
/* One bead rings itself when the root has keyboard focus; on a range the focused bead rings itself (cap.ring). */
const ringOne = " group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-2 group-has-[:focus-visible]:outline-focus";
const ringOf = " outline-2 outline-offset-2 outline-focus";
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-2 opacity-0 focus-visible:outline-none";
/* The value in words: the ink, tabular, a fixed width so the track does not breathe as it changes. */
const valueLook = "min-w-[4ch] text-right text-small font-title tabular-nums text-fg group-data-disabled:text-fg-subtle";

const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });

/** The Depth body: a 28px glass tube with blue glass fill, a stationary top shine, and 24px glass beads, with the value in words at the track's end. */
export function SliderFlat({ range, caps, fill, notches, glide, held, shown, disabled, plateRef, root, thumbs }: SliderBodyProps) {
  const slider = (
    <RadixSlider.Root
      ref={plateRef}
      {...root}
      data-body={shown === undefined ? "flat" : undefined}
      data-no-drag=""
      data-held={held ? "" : undefined}
      className={rootLook + (shown === undefined ? " w-full" : " flex-1")}
    >
      <span aria-hidden="true" className={track}>
        {range ? (
          /* A range: round ends that ride with each bead under the scaled band between them, so the inner seams stay hidden under the beads. */
          <>
            {caps.map((cap, i) => (
              <span key={i} className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
                <span className={"absolute inset-y-0 -right-3.5 w-7 rounded-pill " + fillLook} />
              </span>
            ))}
            <span className={fillTravel + " origin-left" + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
              <span className={"absolute inset-0 " + fillLook} />
            </span>
          </>
        ) : (
          <span className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
            <span className={"absolute inset-y-0 -right-3.5 w-[calc(100%+1.75rem)] rounded-pill " + fillLook} />
          </span>
        )}
        <span aria-hidden="true" className={shine} />
      </span>
      {notches.map((n) => (
        <span
          key={n.p}
          aria-hidden="true"
          className={
            "pointer-events-none absolute top-full mt-0.5 w-0.5 -translate-x-1/2 rounded-pill group-data-disabled:hidden forced-colors:bg-[CanvasText] " +
            (n.home ? "h-2 bg-fg" : "h-1.5 bg-fg-subtle")
          }
          style={{ left: `calc(${inset()} + (100% - 2 * ${inset()}) * ${n.p.toFixed(4)})` }}
        />
      ))}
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
  if (shown === undefined) return slider;
  return (
    <div data-body="flat" data-disabled={disabled ? "" : undefined} className="group flex items-center gap-3">
      {slider}
      <span aria-hidden="true" className={valueLook}>
        {shown}
      </span>
    </div>
  );
}
