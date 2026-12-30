/**
 * Switch, the Rack body (proposals/rack.md): two square places and one tile that hops between them.
 *
 * - 48 by 24. Off, the box is grey and an ink tile stands at the start with "Off" beside it. On, the box is black, the
 *   tile is yellow at the other end, and "On" stands where it was. Yellow fills the one primary action and a switch that
 *   is on, never text.
 * - The tile's place, its fill and the word all change, so color is never the only signal; aria-checked says the state,
 *   and the word is aria-hidden.
 * - The hop is three hard steps; with reduced motion the tile is simply there. A drag across it flips it by the side it
 *   ends on (--sw-travel is the tile's hop).
 * - Disabled, it lies flat: --surface-2 with --fg-disabled words and tile.
 * - Forced colors: a real border, and Highlight for the tile when on.
 */
import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { SwitchBodyProps } from "@/components/switch";
import { TILE_HOP } from "@/motion/tiles";

const focusRing = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The box is the button. The row's label is stretched over the whole row, so the key sits above it (z-1). */
const key =
  "[--sw-travel:24px] " +
  "peer relative z-1 mt-1 inline-flex h-6 w-12 shrink-0 cursor-pointer touch-pan-y self-start rounded-none " +
  "text-caption font-title leading-none select-none " +
  "matter-press " +
  "disabled:cursor-not-allowed forced-colors:border " +
  focusRing;

/* Off, on and disabled, each one string, so no two fills meet on the element. */
const off = "bg-slot text-fg-muted enabled:hover:bg-(--block-hover)";
const lit = "bg-[var(--tile-screen)] text-[var(--tile-pale)] forced-colors:border-[CanvasText] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";
const flat = "bg-surface-2 text-fg-disabled";

const word = "grid w-6 shrink-0 place-items-center";

/** Rack, the hopping tile: ink when off, yellow when on, with the word in the place it left. */
export function SwitchRackBody({ shown, disabled, words, root: rootProps, className }: SwitchBodyProps) {
  const look = disabled ? flat : shown ? lit : off;
  return (
    <SwitchPrimitive.Root {...rootProps} data-body="rack" className={key + " " + look + " " + className}>
      <span
        aria-hidden="true"
        className={
          "absolute top-0 left-0 size-6 forced-color-adjust-none " + TILE_HOP + " " +
          (shown ? "translate-x-6 " : "") +
          (disabled ? "bg-fg-disabled forced-colors:bg-[GrayText]" : shown ? "bg-accent forced-colors:bg-[HighlightText] forced-colors:outline forced-colors:outline-[CanvasText]" : "bg-fg forced-colors:bg-[CanvasText]")
        }
      />
      <span aria-hidden="true" className={word + (shown ? "" : " invisible")}>{words[1]}</span>
      <span aria-hidden="true" className={word + (shown ? " invisible" : "")}>{words[0]}</span>
    </SwitchPrimitive.Root>
  );
}
