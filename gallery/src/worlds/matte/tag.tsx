/**
 * Tag, Matte's body: a status is a grey chip with a 6px dot in the status's colour and the word in the ink (R5: the
 * word says it, the dot only sits beside it); a plain label is the same chip without a dot. A category takes its hue as a
 * 22% tint with the hue's text step, 28px tall at a 10px corner (a chip, never a pill). Forced colors drops fills, so a
 * chip keeps a border and the dot takes the text color.
 */
import type { TagBodyProps, TagHue, TagStatus } from "@/components/tag";

const DOT: Record<TagStatus, string> = {
  success: "bg-success-mark",
  warning: "bg-warning-mark",
  danger: "bg-danger-mark",
  neutral: "bg-fg-muted",
};
const HUE: Record<TagHue, string> = {
  blue: "bg-data-blue-tint text-data-blue-text",
  amber: "bg-data-amber-tint text-data-amber-text",
  teal: "bg-data-teal-tint text-data-teal-text",
  violet: "bg-data-violet-tint text-data-violet-text",
  rose: "bg-data-rose-tint text-data-rose-text",
  sky: "bg-data-sky-tint text-data-sky-text",
  bubblegum: "bg-data-bubblegum-tint text-data-bubblegum-text",
  sun: "bg-data-sun-tint text-data-sun-text",
};

/** Matte: a chip with a dot and the word for a status, a chip for a label, a tint for a category. */
export function TagMatteBody({ status, hue, raised, label, rest, className }: TagBodyProps) {
  const shape = hue
    ? "px-3 font-normal " + HUE[hue]
    : status
      ? "gap-2 px-3 font-title bg-surface-3 text-fg"
      : "px-3 font-normal " + (raised ? "bg-surface-1 text-fg" : "bg-surface-3 text-fg-muted");
  return (
    <span
      data-body="matte"
      className={"inline-flex h-7 max-w-full shrink-0 items-center whitespace-nowrap rounded-[calc(var(--radius-control)-4px)] text-small forced-colors:border " + shape + " " + className}
      {...rest}
    >
      {status && !hue && (
        <span aria-hidden="true" data-status-mark="" className={"size-1.5 shrink-0 rounded-pill forced-colors:[forced-color-adjust:none] forced-colors:bg-[CanvasText] " + DOT[status]} />
      )}
      {label}
    </span>
  );
}
