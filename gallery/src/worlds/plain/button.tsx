/**
 * Button, Plain's body: one black shape, one pale one, and otherwise words.
 *
 * - The main action is a black pill with white words. There is one on a view, and it is as wide as its words.
 * - A quiet action that stands alone is a word on the pale pill, so it is seen to press. Beside a main action, or with
 *   a sign in front of it, it is only its word: the black pill or the sign already says that this line is pressed.
 * - Nothing is underlined and nothing has an edge. The hand brings a quiet word to the ink and the pale pill one step
 *   darker; a press fades the button while it is held (tokens.css), at once.
 * - Words with no shape have no side padding, so they start at the column's edge like any other line of words, and
 *   stand 28px from the next.
 * - A submit button with no icon of its own takes a check.
 * - Disabled keeps its shape and drops the weight. Focus is the --focus outline.
 * - Danger is --danger words on the pale pill: the red names what it does.
 * - Forced colors drop every fill, so there each one but the ghost takes an edge, the main one's 2px.
 * - The contract (props, aria-busy, aria-disabled, sizes, label, spinner) is button.tsx's.
 */
import { CheckIcon } from "@/components/icons";
import type { ButtonBodyProps, ButtonSize, ButtonVariant } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center gap-control whitespace-nowrap select-none cursor-pointer " +
  "matter-press rounded-pill font-title [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed disabled:font-normal disabled:text-fg-disabled data-loading:cursor-wait " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  /* Words side by side stand 28px apart where their row gives 12: with no box, space is what parts them. The space is
     after the word, so one that wraps to a new line starts at its edge. */
  "[&:has(+[data-body=plain][data-variant])]:me-4";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm text-small",
  md: "h-control-md text-body",
  lg: "h-control-lg text-(length:--control-text-lg)",
};

/* A quiet word stands on the pale pill when nothing else says it presses: no sign, and no main action beside it. A sign
   that is not showing yet, as Add to cart's check, does not count. */
const alone =
  "[&:not(:has(svg:not([aria-hidden=true]_*,[data-loading]_*)),:has(~[data-lead]),[data-lead]~*)]:bg-(--shape) " +
  "[&:not(:has(svg:not([aria-hidden=true]_*,[data-loading]_*)),:has(~[data-lead]),[data-lead]~*)]:px-4 " +
  "[&:not(:has(svg:not([aria-hidden=true]_*,[data-loading]_*)),:has(~[data-lead]),[data-lead]~*)]:text-fg " +
  "[@media(hover:hover)_and_(pointer:fine)]:[&:not(:has(svg:not([aria-hidden=true]_*,[data-loading]_*)),:has(~[data-lead]),[data-lead]~*):enabled:hover]:bg-(--shape-held) " +
  "[&:not(:has(svg:not([aria-hidden=true]_*,[data-loading]_*)),:has(~[data-lead]),[data-lead]~*):disabled]:text-fg-disabled";

/* Forced colors only: the edge stands in for the shape. */
const edge = "forced-colors:border ";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-fg text-canvas enabled:hover:bg-[color-mix(in_oklab,var(--fg),var(--canvas)_18%)] disabled:bg-(--shape) forced-colors:border-2",
  secondary: edge + "text-fg-muted enabled:hover:text-fg " + alone,
  ghost: "text-fg-muted enabled:hover:text-fg",
  /* status-ok: destructive action. Its red word names what it does, not a state. */
  danger: edge + "bg-(--shape) text-danger enabled:hover:bg-(--shape-held)",
};

/* A quiet action a caller stretches beside the main one: always on the shape. */
const SECOND = edge + "bg-(--shape) text-fg enabled:hover:bg-(--shape-held)";

/* What stands on a shape has room at its sides, a sign alone the same room all round. */
const room: Record<ButtonSize, string> = { sm: "px-3.5", md: "px-4", lg: "px-5" };

/* Two things a caller asks for do not hold here. A pull sideways lines a padded word up with the text, and these have
   no padding. A stretch across the column would make the one black shape a slab, so a button is as wide as its words. */
const flush = (className: string) => className.replace(/(^|\s)(?:[\w-]+:)*(?:-m[lrxse]-[\w.-]+|w-full)(?=\s|$)/g, "$1");

/* A form lays its parts out in a column that stretches them. */
const hug = "[.grid>&]:justify-self-start [.flex-col:not(.items-center,.items-end)>&]:self-start [.grid.justify-items-center>&]:justify-self-center";

export function ButtonPlainBody({ variant, size, iconOnly, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* The sign a form's Save takes. A submit with an icon of its own keeps only that one. */
  const check = variant === "primary" && root.type === "submit" && !iconOnly;
  const lead = variant === "primary" || variant === "danger";
  /* A second way to do the same thing, as Continue with GitHub is: asked to be as wide as the first, it takes the shape. */
  const second = variant === "secondary" && /(^|\s)w-full(\s|$)/.test(className);
  return (
    <button
      {...root}
      data-body="plain"
      data-lead={lead ? "" : undefined}
      className={[base, iconOnly ? "justify-center" + (lead ? " aspect-square" : "") : lead ? "justify-center " + room[size] : second ? room[size] : variant === "ghost" ? "" : "forced-colors:px-3", sizes[size], iconOnly ? "" : hug, second ? SECOND : variants[variant], check ? "[&:has(span>svg)>svg:first-child]:hidden" : "", flush(className)].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {check && <CheckIcon className="size-4 shrink-0" />}
      {children}
    </button>
  );
}
