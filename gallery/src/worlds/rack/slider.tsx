/**
 * The Slider's Rack body (proposals/rack.md): you paint tiles. A 24px box cut into the panel (--slot), square at every
 * shape as a meter is, filled from the start with square tiles, three of a hue and then the next (--tile-run-mix). The
 * tiles stand still and the value uncovers them, so the same value always shows the same tiles. The cap is an ink bar a
 * little taller than the box; held, it is wider and taller, at once. The hand takes the box anywhere (the hand is the
 * contract's). The value is said in words at the box's end, in the ink and tabular. Keyboard focus rings the box (one
 * cap) or the focused bar (a range). The travel's inset is --sl-pad, 1px, which the hand reads back as the root's left
 * padding. A range says its span in the label row, as in the other worlds.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import type { CSSProperties } from "react";
import type { SliderBodyProps } from "@/components/slider";
import { TILE_RUN } from "@/motion/tiles";

const rootLook =
  "rtl:-scale-x-100 group relative block h-control-md min-w-0 cursor-ew-resize touch-pan-y select-none rounded-none bg-transparent shadow-none " +
  "[--sl-pad:1px] pl-(--sl-pad) " +
  "data-disabled:cursor-not-allowed forced-colors:border";
const box =
  "pointer-events-none absolute top-2.5 h-6 overflow-hidden rounded-none bg-slot group-data-disabled:bg-surface-2 forced-colors:border";
const paint = "absolute inset-0 group-data-disabled:bg-none group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] ";
const glides = " transition-[transform,clip-path] duration-(--dur-responsive) ease-responsive";
const capTravel = "pointer-events-none absolute inset-y-0";
const capLine = "absolute top-2 -right-0.5 h-7 w-1 bg-fg group-data-disabled:bg-fg-disabled group-data-held:top-1 group-data-held:-right-1 group-data-held:h-9 group-data-held:w-2 forced-colors:bg-[CanvasText]";
/* One cap: the box rings itself when the root has keyboard focus; on a range the focused line rings itself (cap.ring). */
const ringOne = " group-has-[:focus-visible]:outline-(length:--focus-width) group-has-[:focus-visible]:outline-offset-(--focus-gap) group-has-[:focus-visible]:outline-focus";
const ringOf = " outline-2 outline-offset-2 outline-focus";
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-2 opacity-0 focus-visible:outline-none";
const valueLook = "min-w-[4ch] text-right text-small font-title tabular-nums text-fg group-data-disabled:text-fg-subtle";

const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });

/** The Rack body: tiles you paint in a box, an ink bar at the value, for one cap or two, the value in words at the end. */
export function SliderRack({ range, caps, glide, held, shown, disabled, plateRef, root, thumbs }: SliderBodyProps) {
  const start = range ? caps[0]!.p : 0;
  const end = caps[caps.length - 1]!.p;
  const slider = (
    <RadixSlider.Root
      ref={plateRef}
      {...root}
      data-body={shown === undefined ? "rack" : undefined}
      data-no-drag=""
      data-held={held ? "" : undefined}
      className={rootLook + (shown === undefined ? " w-full" : " flex-1")}
    >
      <span aria-hidden="true" className={box + (range ? "" : ringOne)} style={insetX(1)}>
        <span className={paint + TILE_RUN.mix + (glide ? glides : "")} style={{ clipPath: `inset(0 ${((1 - end) * 100).toFixed(3)}% 0 ${(start * 100).toFixed(3)}%)` }} />
      </span>
      {caps.map((cap, i) => (
        <span key={i} aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
          <span className={capLine + (range && cap.ring ? ringOf : "")} />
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
    <div data-body="rack" data-disabled={disabled ? "" : undefined} className="group flex items-center gap-3">
      {slider}
      <span aria-hidden="true" className={valueLook}>
        {shown}
      </span>
    </div>
  );
}
