/**
 * Button, Rack's body (proposals/rack.md): a flat key, a plain fill with its word on it. Nothing casts, glows, sinks or
 * is outlined.
 *
 * - Square at the control radius, with the label at the title weight. Secondary is a key in grey (--block). Primary is
 *   the yellow fill with ink words, the one lit key in a view (R6). Ghost is words alone, with no fill until the hand is
 *   over it. Danger is the grey key with its words in --danger; in a dialog's footer it is the confirm, the one red fill.
 * - A press turns the key to ink with yellow words, on the frame (tokens.css), and the label stays where it is. Loading
 *   keeps the label mounted at opacity 0 behind the spinner, so the width holds, and does not answer a press.
 * - The spinner is one square come apart into four that change places. With reduced motion the four stand still.
 * - A disabled button lies flat: --surface-2 with --fg-disabled words.
 * - Forced colors: a real border.
 * - The contract (props, aria-busy, aria-disabled, sizes, label, spinner) is button.tsx's. This file only says what the
 *   key is made of. Fun mode has no sink here, since a Rack key does not move.
 */
import type { ButtonBodyProps, ButtonVariant } from "@/components/button";
import { useTileBeat } from "@/motion/tiles";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "cursor-pointer matter-press " +
  "[-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed data-loading:cursor-wait " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-fg hover:bg-accent-hover forced-colors:border" +
    " enabled:not-data-loading:active:bg-accent-hover",
  secondary:
    "bg-block text-fg hover:bg-(--block-hover) forced-colors:border" +
    " enabled:not-data-loading:active:bg-(--block-hover)",
  ghost:
    "bg-transparent text-fg-muted shadow-none hover:text-fg hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
    "enabled:not-data-loading:active:text-fg enabled:not-data-loading:active:bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "bg-block text-danger hover:bg-(--block-hover) forced-colors:border" +
    " enabled:not-data-loading:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the key's, so they win its ties (hover, press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:not-data-loading:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_18%)]",
};

/* A ghost has no key at rest, so disabled it grows none: a box there would sit out of its column. */
const disabledGhost = "disabled:text-fg-disabled";
const disabledLook = "disabled:bg-surface-2 disabled:text-fg-disabled forced-colors:border";

export function ButtonRackBody({ variant, iconOnly, sizeClass, shapeClass, className, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  const face = iconOnly && variant === "ghost"
    ? "bg-transparent text-fg-muted enabled:hover:bg-block enabled:hover:text-fg"
    : variants[variant];
  return (
    <button
      {...root}
      data-body="rack"
      className={[base, sizeClass, face, variant === "ghost" ? disabledGhost : disabledLook, shapeClass, className].join(" ")}
      style={style}
    >
      {children}
    </button>
  );
}

const SPOTS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

/** Rack's spinner, in the colour of the words it stands with: one square come apart into four that change places. */
export function SpinnerRackBody({ size }: { size: number }) {
  const beat = useTileBeat(true, 200);
  return (
    <svg data-body="rack" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
      {[1, 0.6, 0.35, 0.6].map((opacity, i) => {
        const [x, y] = SPOTS[(i + beat) % 4]!;
        return <rect key={i} width={7} height={7} opacity={opacity} className="transition-transform duration-150 ease-[steps(3,end)] motion-reduce:transition-none" style={{ transform: `translate(${1 + x * 7}px, ${1 + y * 7}px)` }} />;
      })}
    </svg>
  );
}
