/**
 * Button, Plain's body (proposals/plain.md): only words.
 *
 * - No box, no fill, no side padding. What can be pressed is a word at the title weight, with its sign in front of it
 *   or, where it has none, over a thin line. The main action is in the ink, the others in grey. So what presses is
 *   told from a caption at rest, on a phone too, without colour.
 * - Wider than its word, as a full-width one, it starts at the column's edge like any other line of words.
 * - Beside another button it stands 16px further off, so two words never read as one line.
 * - A submit button with no icon of its own takes a check.
 * - The line is grey under a quiet word and ink, 2px, under a main one. The hand brings a quiet word to the ink, and a
 *   press thickens the line to 3px (tokens.css), at once.
 * - Disabled drops the weight and the line, and is --fg-disabled. Focus is the --focus outline.
 * - Danger is --danger words: the red names what it does.
 * - Forced colors leave no weight or grey to tell a button by, so there each one but the ghost takes an edge, the main
 *   one's 2px.
 * - The contract (props, aria-busy, aria-disabled, sizes, label, spinner) is button.tsx's.
 */
import { CheckIcon } from "@/components/icons";
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center gap-control whitespace-nowrap select-none cursor-pointer " +
  "matter-press bg-transparent font-title underline-offset-[0.4em] [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed disabled:font-normal disabled:text-fg-disabled disabled:no-underline data-loading:cursor-wait " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus " +
  /* Words side by side stand 28px apart where their row gives 12: with no box, space is what parts them. The space is
     after the word, so one that wraps to a new line starts at its edge. */
  "[&:has(+[data-body=plain][data-variant])]:me-4";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm text-small",
  md: "h-control-md text-body",
  lg: "h-control-lg text-(length:--control-text-lg)",
};

/* A word with no sign keeps its line. A sign that is not showing yet, as Add to cart's check, does not count. */
const bare = "[&:not(:has(svg:not([aria-hidden=true]_*)))]:underline";

/* Forced colors only: the edge stands in for the line. */
const edge = "forced-colors:border forced-colors:no-underline! ";

const variants: Record<ButtonVariant, string> = {
  primary: "text-fg decoration-2 forced-colors:border-2 forced-colors:no-underline! " + bare,
  secondary: edge + "text-fg-muted decoration-(--underline) decoration-1 enabled:hover:text-fg enabled:hover:underline " + bare,
  ghost: "text-fg-muted decoration-(--underline) decoration-1 enabled:hover:text-fg enabled:hover:underline " + bare,
  /* status-ok: destructive action. Its red word names what it does, not a state. */
  danger: edge + "text-danger decoration-1 enabled:hover:underline " + bare,
};

/* A caller pulls a padded button sideways to line its word up with the text. These have no padding, so the pull would
   hang the word out of the column. */
const flush = (className: string) => className.replace(/(^|\s)(?:[\w-]+:)*-m[lrxse]-[\w.-]+(?=\s|$)/g, "$1");

export function ButtonPlainBody({ variant, size, iconOnly, shapeClass, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* The sign a form's Save takes. A submit with an icon of its own keeps only that one. */
  const check = variant === "primary" && root.type === "submit" && !iconOnly;
  return (
    <button
      {...root}
      data-body="plain"
      className={[base, iconOnly ? "justify-center" : variant === "ghost" ? "" : "forced-colors:px-3", sizes[size], variants[variant], check ? "no-underline! [&:has(span>svg)>svg:first-child]:hidden" : "", shapeClass, flush(className)].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {check && <CheckIcon className="size-4 shrink-0" />}
      {children}
    </button>
  );
}
