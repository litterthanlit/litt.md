/**
 * Button, Matte's body: a 14px rounded rectangle, 40px tall, lit from above and held by a 0.5px ring, never a pill.
 * Primary is the ink key, --matte-accent (the ink until data-accent="blue" or "pink" swaps it): two stops lit from above,
 * a ring and an inset top highlight (.matter-lit). Secondary is the white key, the same light a step quieter
 * (.matter-lit-soft). Ghost is words alone. Danger is the white key with red words; in a dialog's footer it is the
 * confirm, the one red fill.
 *
 * - Heights 32, 40 and 48 (--control-sm, -md and -lg); the text sits at the body step in the title weight (450).
 * - A press shrinks the key to --press-scale (0.97) on the instant tier (160ms); a disabled or busy button stays put,
 *   and reduced motion sets the scale to 1.
 * - A disabled button is a quiet fill with --fg-disabled words and no shadow.
 * - The contract (props, aria-busy, aria-disabled, label, spinner) is button.tsx's. The lit fills are tokens.css's
 *   (.matter-lit, .matter-lit-soft under data-material="matte").
 */
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "cursor-pointer transition-[background-color,color,translate,scale] duration-(--dur-instant) ease-matter " +
  "[-webkit-tap-highlight-color:transparent] enabled:not-data-loading:active:scale-[var(--press-scale)] " +
  "active:translate-y-(--press-depth) disabled:cursor-not-allowed disabled:active:translate-y-0 " +
  "data-loading:cursor-wait data-loading:active:translate-y-0 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-3.5 text-small",
  md: "h-control-md px-4 text-body",
  lg: "h-control-lg px-6 text-body",
};
const iconSizes: Record<ButtonSize, string> = { sm: "size-control-sm", md: "size-control-md", lg: "size-control-lg" };

const variants: Record<ButtonVariant, string> = {
  primary: "matter-lit forced-colors:border-2 bg-(--matte-accent) text-(--matte-on-accent) hover:brightness-125 enabled:pointer-coarse:active:brightness-125",
  secondary: "matter-lit-soft bg-surface-1 text-fg forced-colors:border hover:brightness-[0.97] enabled:pointer-coarse:active:brightness-[0.97]",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:pointer-coarse:active:text-fg",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "matter-lit-soft bg-surface-1 text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the button's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledLook = "disabled:bg-surface-3 disabled:bg-none disabled:text-fg-disabled disabled:shadow-none disabled:inset-shadow-none";

export function ButtonMatteBody({ variant, size, iconOnly, blockClass, className, fun, children, spinner, loading, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* Rounded rectangles at every size: an icon-only button is a rounded square, never a circle. */
  const shape = iconOnly ? `${iconSizes[size]} p-0 rounded-control` : `${sizes[size]} rounded-control`;
  return (
    <button
      {...root}
      data-body="matte"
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
