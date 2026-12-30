/**
 * Slide to confirm, the Rack body (proposals/rack.md): a black panel with one yellow tile in it. Nothing slides for show;
 * the tile goes where the hand takes it, one to one, and that is all that moves.
 *
 * - The words sit on the panel in pale ink and fade by the tile's position. The part the tile has passed fills with
 *   square tiles, three of a hue and then the next (--tile-run-mix), which stand still while the hand uncovers them.
 * - The yellow tile is the action, 48 wide and 4px in from the panel, with a chevron. Held, it turns to pale.
 * - Confirmed, the whole panel is green with the words and the check in dark ink.
 * - A disabled track lies flat on --surface-2 with --fg-disabled words.
 * - Forced colors: real borders, and Highlight for the passed part.
 * - The drag, the keys, the thresholds and the typing path are confirm.tsx's.
 */
import { motion, useTransform } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";
import { TILE_RUN } from "@/motion/tiles";

/** Rack, the black panel, the yellow tile and the tiles it has uncovered. */
/** The held button's fill: square tiles it uncovers, with dark words on them, and one green tile when it is done. */
export const HOLD_RACK = {
  band: "bg-transparent text-[var(--tile-ink)]",
  done: "bg-[var(--tile-green-1)] text-[var(--tile-ink)]",
  run: "bg-[image:var(--tile-run-mix)] bg-[length:auto_100%] forced-colors:bg-none",
};

export function ConfirmRackBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
  const passed = useTransform(band, (v) => `inset(0 ${(1 - v) * 100}% 0 0)`);
  return (
    <div
      ref={box}
      data-body="rack"
      data-no-drag=""
      className={
        "relative isolate flex w-full items-center overflow-hidden rounded-control p-1 select-none forced-colors:border " +
        (done ? "bg-[var(--tile-green-1)] " : disabled ? "bg-surface-2 " : "bg-[var(--tile-screen)] ") +
        track
      }
    >
      {!done && !disabled && (
        <motion.span aria-hidden="true" className="pointer-events-none absolute inset-1 rtl:-scale-x-100" style={{ clipPath: passed }}>
          <span className={TILE_RUN.mix} />
        </motion.span>
      )}
      <motion.span
        aria-hidden="true"
        className={"pointer-events-none absolute inset-0 grid place-items-center px-14 text-center text-small font-title " + (done ? "text-[var(--tile-ink)]" : disabled ? "text-fg-subtle" : "text-[var(--tile-pale)]")}
        style={{ opacity: done ? 1 : words }}
      >
        <span className="max-w-full min-w-0 truncate">{done ? confirmedLabel : label}</span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative grid h-full w-12 shrink-0 touch-none place-items-center rounded-none [-webkit-tap-highlight-color:transparent] " +
          "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-[var(--tile-ink)] forced-colors:border " +
          (disabled
            ? "cursor-not-allowed bg-surface-3 text-fg-disabled"
            : done
              ? "cursor-default bg-transparent text-[var(--tile-ink)]"
              : "cursor-grab bg-accent text-accent-fg active:cursor-grabbing")
        }
      >
        {glyph}
      </motion.button>
      {tail}
    </div>
  );
}
