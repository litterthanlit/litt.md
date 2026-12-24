/**
 * Button, Plain's body (proposals/plain.md, Quiet): a word, and the main one held in four corner brackets.
 *
 * - Nothing is filled or boxed. Primary is --fg at the title weight inside four 6px corner marks, the one
 *   framed thing on a screen, so the main action is found without a fill. Secondary and ghost are --fg-muted words
 *   that come to --fg and take a 1px line under the hand. Danger is --danger words that take the same line; in a dialog's
 *   footer the confirm is framed at the title weight. A press thickens the line to 3px (tokens.css), at once.
 * - The brackets are the word's own color (currentColor), drawn as a background, so they move nothing.
 * - The height is the control scale's, so the hit area holds (WCAG 2.5.8), with no side padding: the words line up
 *   with the text around them, and the brackets stand just outside them. An icon alone holds them inside its own square,
 *   so they never cross the frame it sits in.
 * - Disabled is --fg-disabled with no brackets. Focus is the --focus outline.
 * - The contract (props, aria-busy, aria-disabled, sizes, label, spinner) is button.tsx's.
 */
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target group/btn relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none cursor-pointer " +
  "matter-press bg-transparent decoration-1 underline-offset-[0.25em] [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed data-loading:cursor-wait " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus";

/* Four corner marks, each two 1px bars 6px long, in the word's color. */
const brackets =
  "pointer-events-none absolute bg-no-repeat " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:6px_1px,1px_6px,6px_1px,1px_6px,6px_1px,1px_6px,6px_1px,1px_6px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom] " +
  "group-disabled/btn:hidden";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm text-small",
  md: "h-control-md text-body",
  lg: "h-control-lg text-(length:--control-text-lg)",
};

const variants: Record<ButtonVariant, string> = {
  primary: "font-title text-fg forced-colors:border-2",
  secondary: "font-normal text-fg-muted forced-colors:border enabled:hover:text-fg enabled:hover:underline enabled:pointer-coarse:active:text-fg",
  ghost: "font-normal text-fg-muted enabled:hover:text-fg enabled:hover:underline enabled:pointer-coarse:active:text-fg",
  /* status-ok: destructive action. Its red word names what it does, not a state. */
  danger: "font-normal text-danger forced-colors:border enabled:hover:underline in-[[data-dialog-footer]]:font-title",
};

/* The brackets mark the main action alone. A dialog's danger confirm is one. */
const framed: Record<ButtonVariant, string> = { primary: "", secondary: "hidden", ghost: "hidden", danger: "hidden in-[[data-dialog-footer]]:block" };

export function ButtonPlainBody({ variant, size, iconOnly, shapeClass, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <button
      {...root}
      data-body="plain"
      className={[base, sizes[size], variants[variant], "disabled:text-fg-disabled", shapeClass, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      <span aria-hidden="true" className={brackets + (iconOnly ? " inset-1 " : " -inset-x-2.5 inset-y-1.5 ") + framed[variant]} />
      {children}
    </button>
  );
}
