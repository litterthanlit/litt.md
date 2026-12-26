/**
 * Slider, Plain's body (proposals/plain.md): one line across the column. It is ink and 3px up to the value, a hairline
 * after it, and a small ink square stands at the value. The value is a word on the label's line (slider.tsx).
 *
 * - No box, bar or bubble. The hand takes the line anywhere; the square and the ink follow it.
 * - The travel is inset by half the square (--sl-pad, 6px), which the hand reads back as the root's left padding.
 * - Keyboard focus rings the control, or the focused square of a range. Disabled dashes the line and hollows the square.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import type { CSSProperties } from "react";
import type { SliderBodyProps } from "@/components/slider";

const rootLook =
  "rtl:-scale-x-100 group relative block h-control-md w-full min-w-0 cursor-ew-resize touch-pan-y select-none bg-transparent pl-(--sl-pad) [--sl-pad:6px] " +
  "data-disabled:cursor-not-allowed";
const line =
  "pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line-control group-data-disabled:bg-transparent group-data-disabled:border-t group-data-disabled:border-dashed group-data-disabled:border-line-control forced-colors:bg-[CanvasText]";
const inkClip = "pointer-events-none absolute inset-x-0 top-1/2 h-0.75 -translate-y-1/2 overflow-hidden";
const fillLook = "bg-fg group-data-disabled:bg-fg-disabled forced-colors:bg-[Highlight]";
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";
const capTravel = "pointer-events-none absolute inset-y-0";
const square =
  "absolute top-1/2 -right-1.5 size-3 -translate-y-1/2 bg-fg group-data-disabled:border group-data-disabled:border-fg-disabled group-data-disabled:bg-canvas forced-colors:bg-[CanvasText]";
const ring = " outline-(length:--focus-width) outline-offset-(--focus-gap) outline-focus";
const ringOne = " group-has-[:focus-visible]:outline-(length:--focus-width) group-has-[:focus-visible]:outline-offset-(--focus-gap) group-has-[:focus-visible]:outline-focus";

const insetX = (less = 0): CSSProperties => ({ left: `calc(var(--sl-pad) - ${less}px)`, right: `calc(var(--sl-pad) - ${less}px)` });

/** Plain: the line, the ink up to the value and the square at it, for one cap or two. */
export function SliderPlain({ range, caps, fill, glide, held, plateRef, root, thumbs }: SliderBodyProps) {
  return (
    <RadixSlider.Root ref={plateRef} {...root} data-body="plain" data-no-drag="" data-held={held ? "" : undefined} className={rootLook}>
      <span aria-hidden="true" className={line} />
      <span aria-hidden="true" className={inkClip}>
        <span className="absolute inset-y-0" style={insetX()}>
          <span className={"absolute inset-0" + (range ? " origin-left" : "") + (glide ? glides : "")} style={fill}>
            <span className={(range ? "absolute inset-0 " : "absolute inset-y-0 right-0 w-[calc(100%+6px)] ") + fillLook} />
          </span>
        </span>
      </span>
      {caps.map((cap, i) => (
        <span key={i} aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
          <span className={square + (range ? (cap.ring ? ring : "") : ringOne)} />
        </span>
      ))}
      <RadixSlider.Track className="absolute inset-y-0" style={insetX(4)}>
        {thumbs.map(({ key, ...thumb }) => (
          <RadixSlider.Thumb key={key} {...thumb} className="block h-full w-2 opacity-0 focus-visible:outline-none" />
        ))}
      </RadixSlider.Track>
    </RadixSlider.Root>
  );
}
