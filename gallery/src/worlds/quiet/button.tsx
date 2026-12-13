/**
 * Button, Quiet's body (proposals/worlds.md, Bodies): a rounded rectangle lit from above, never a pill. Primary is the
 * ink, a gradient from #3a3a3a to #0b0b0b (in dark, the ink turned over: light to a quiet grey) with an inset top
 * highlight and a short drop shadow (.matter-lit). Secondary is white, lit the same way a step quieter (.matter-lit-quiet):
 * white to #f4f4f4, a hairline ring at 6% ink and a short shadow. Ghost is words alone. Danger is the secondary with red
 * words; in a dialog's footer it is the confirm, the one red fill.
 *
 * - The default height is 52px at a 16px radius (the control radius under Quiet), the text at the 17px body step, an
 *   icon and a word ("+ Add money", "Transfer") set in a row. Small is 44, large 56.
 * - A press shrinks the button to --press-scale (0.97 under Quiet) on the instant tier; a disabled or busy button stays
 *   put, and reduced motion sets the scale to 1.
 * - A disabled button is a quiet grey fill with --fg-disabled words and no shadow.
 * - The contract (props, aria-busy, aria-disabled, label, spinner) is button.tsx's. This file only says what the
 *   button is made of; the lit fills are tokens.css's (.matter-lit, .matter-lit-quiet under data-material="quiet").
 */
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "cursor-pointer transition-[background-color,color,translate,scale] duration-(--dur-instant) ease-matter " +
  "[-webkit-tap-highlight-color:transparent] enabled:not-data-loading:active:scale-[var(--press-scale)] " +
  "active:translate-y-(--press-depth) disabled:cursor-not-allowed disabled:active:translate-y-0 " +
  "data-loading:cursor-wait data-loading:active:translate-y-0 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* 52px is the default height, 44 for a small one, 56 for a large one; the side padding is 24px at the default. */
const sizes: Record<ButtonSize, string> = {
  sm: "h-control-md px-5 text-small",
  md: "h-13 px-6 text-body",
  lg: "h-control-lg px-7 text-body",
};
const iconSizes: Record<ButtonSize, string> = { sm: "size-control-md", md: "size-13", lg: "size-control-lg" };

const variants: Record<ButtonVariant, string> = {
  primary: "matter-lit bg-fg text-canvas hover:brightness-125 enabled:pointer-coarse:active:brightness-125",
  secondary: "matter-lit-quiet bg-surface-1 text-fg forced-colors:border hover:brightness-[0.97] enabled:pointer-coarse:active:brightness-[0.97]",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:pointer-coarse:active:text-fg",
  danger:
    "matter-lit-quiet bg-surface-1 text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the button's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledLook = "disabled:bg-surface-3 disabled:bg-none disabled:text-fg-disabled disabled:shadow-none disabled:inset-shadow-none";

export function ButtonQuietBody({ variant, size, iconOnly, blockClass, className, fun, children, spinner, loading, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* Rounded rectangles at every size: an icon-only button is a rounded square, never a circle. */
  const shape = iconOnly ? `${iconSizes[size]} p-0 rounded-control` : `${sizes[size]} rounded-control`;
  return (
    <button
      {...root}
      data-body="quiet"
      className={[base, shape, variants[variant], disabledLook, blockClass, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {children}
      {loading && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          {spinner}
        </span>
      )}
    </button>
  );
}
