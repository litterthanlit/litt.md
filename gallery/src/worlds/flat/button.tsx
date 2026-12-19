/**
 * Depth's buttons are the glass: pills with a top-to-bottom sheen, an inner top highlight, a darker lower lip and a soft lift
 * (depth-actions.css, the glass tokens). The primary is the one blue sheen; secondary and danger take the neutral glass.
 * Quiet (ghost) buttons take no fill.
 * Disabled and busy buttons stay still. Reduced motion keeps the pressed shading.
 */
import type { ButtonBodyProps, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "cursor-pointer transition-[background-color,color,translate,scale] duration-(--dur-instant) ease-matter " +
  "[-webkit-tap-highlight-color:transparent] enabled:not-data-loading:active:scale-[var(--press-scale)] " +
  "active:translate-y-(--press-depth) disabled:cursor-not-allowed disabled:active:translate-y-0 " +
  "data-loading:cursor-wait data-loading:active:translate-y-0 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const variants: Record<ButtonVariant, string> = {
  primary:
    "forced-colors:border-2 enabled:bg-(--flat-action) enabled:text-(color:--flat-action-fg) enabled:hover:bg-(--flat-action-hover) " +
    "enabled:pointer-coarse:active:bg-(--flat-action-hover) " +
    "in-[[data-accent]]:enabled:bg-accent in-[[data-accent]]:enabled:text-accent-fg in-[[data-accent]]:enabled:hover:bg-accent-hover",
  secondary: "bg-block text-fg forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover)",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:pointer-coarse:active:text-fg",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "bg-block text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the pill's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledLook = "disabled:bg-surface-3 disabled:text-fg-disabled disabled:shadow-none disabled:inset-shadow-none";

export function ButtonFlatBody({ variant, iconOnly, sizeClass, shapeClass, blockClass, className, fun, children, spinner, loading, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* The glass is drawn in depth-actions.css from the glass tokens, so a press is only the 0.96 scale and a lighter lift. */
  const flatShape = iconOnly ? shapeClass.replace("rounded-control", "rounded-pill") : "rounded-pill";
  return (
    <button
      {...root}
      data-body="flat"
      data-depth-part="button"
      data-variant={variant}
      data-icon-only={iconOnly || undefined}
      className={[base, sizeClass, variants[variant], disabledLook, flatShape, blockClass, className].join(" ")}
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
