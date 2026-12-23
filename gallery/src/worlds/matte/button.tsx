/**
 * Button, Matte's body: a 14px rounded rectangle, 44px tall, lit from above and held by a 0.5px ring, never a pill.
 * Primary is the ink key, --matte-accent (the ink until data-accent="blue" or "pink" swaps it): two stops lit from above,
 * a ring and an inset top highlight (.matter-lit). Secondary is the white key, the same light a step quieter
 * (.matter-lit-soft). Ghost is words alone. Danger is the white key with red words; in a dialog's footer it is the
 * confirm, the one red fill.
 *
 * - Heights 32, 40 and 48 (--control-sm, -md and -lg); the text sits at the body step in the title weight (450).
 * - A press closes the key's shadow onto the paper (--matte-press-shadow, tokens.css) at once, and it opens again slowly.
 *   Words alone (ghost) have no shadow to close, so they give a little (--press-scale). A disabled or busy button stays put.
 * - A disabled button is a flat quiet fill inside a 1px --line-strong ring, with no shadow. Its words sit between the
 *   muted grey and --fg-disabled: paler than any enabled key's, and still read at 3:1 or better. A disabled ghost is
 *   still words alone, only quieter.
 * - The contract (props, aria-busy, aria-disabled, label, spinner) is button.tsx's. The lit fills are tokens.css's
 *   (.matter-lit, .matter-lit-soft under data-material="matte").
 */
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "matter-press cursor-pointer disabled:cursor-not-allowed data-loading:cursor-wait [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-3.5 text-small",
  md: "h-control-md px-4 text-body",
  lg: "h-control-lg px-6 text-body",
};
const iconSizes: Record<ButtonSize, string> = { sm: "size-control-sm", md: "size-control-md", lg: "size-control-lg" };

const variants: Record<ButtonVariant, string> = {
  primary: "matter-lit forced-colors:border-2 bg-(--matte-accent) text-(--matte-on-accent) hover:brightness-125 enabled:pointer-coarse:active:brightness-125",
  secondary: "matter-lit-soft bg-surface-1 text-fg forced-colors:border hover:brightness-[0.97] enabled:pointer-coarse:active:brightness-[0.97]",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:active:text-fg enabled:active:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)]",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "matter-lit-soft bg-surface-1 text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the button's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:bg-none in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledWords = "disabled:text-[color-mix(in_oklab,var(--fg-muted),var(--fg-disabled)_35%)]";
/* A key lies flat inside its ring. A ghost has no key to lay flat. */
const disabledKey = "disabled:bg-surface-3 disabled:bg-none disabled:shadow-[inset_0_0_0_1px_var(--line-strong)] disabled:inset-shadow-none";

export function ButtonMatteBody({ variant, size, iconOnly, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* Rounded rectangles at every size: an icon-only button is a rounded square, never a circle. */
  const shape = iconOnly ? `${iconSizes[size]} p-0 rounded-control` : `${sizes[size]} rounded-control`;
  return (
    <button
      {...root}
      data-body="matte"
      className={[base, shape, variants[variant], disabledWords, variant === "ghost" ? "" : disabledKey, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {children}
    </button>
  );
}
