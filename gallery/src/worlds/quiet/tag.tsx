/**
 * Tag, the Quiet body (proposals/worlds.md, Bodies): a status is a pale pill, the status's hue at about 18% as its fill,
 * with a dot in the hue and the word in ink ("Open"): a hue's text step on its own tint over glass falls under 4.5:1. The
 * word says the status (R5); the colour only sits beside it. The neutral status takes the accent, so a plain "Open" or
 * "Pending" reads as the one live thing. A plain label is a grey chip and a category takes its hue's tint, 28px tall at a 10px corner (a chip, never a pill). Forced
 * colors drops fills, so a chip keeps a border and the dot takes the text color.
 */
import type { TagBodyProps, TagHue, TagStatus } from "@/components/tag";

/** The status's pill: 18% of its hue as the fill, the word in ink. */
const PILL: Record<TagStatus, string> = {
  success: "bg-[color-mix(in_oklab,var(--success)_18%,transparent)] text-fg",
  warning: "bg-[color-mix(in_oklab,var(--warning)_18%,transparent)] text-fg",
  danger: "bg-[color-mix(in_oklab,var(--danger)_18%,transparent)] text-fg",
  neutral: "bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-fg",
};
const DOT: Record<TagStatus, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-accent",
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

/** Quiet: a pale pill with a dot and the word for a status, a chip for a label or a category. */
export function TagQuietBody({ status, hue, raised, label, rest, className }: TagBodyProps) {
  const shape = hue
    ? "px-3 font-normal " + HUE[hue]
    : status
      ? "gap-2 px-3 font-title " + PILL[status]
      : "px-3 font-normal " + (raised ? "bg-surface-1 text-fg" : "bg-surface-3 text-fg-muted");
  return (
    <span
      data-body="quiet"
      className={"inline-flex h-7 max-w-full shrink-0 items-center whitespace-nowrap rounded-control text-small forced-colors:border " + shape + " " + className}
      {...rest}
    >
      {status && !hue && (
        <span aria-hidden="true" data-status-mark="" className={"size-1.5 shrink-0 rounded-pill forced-colors:[forced-color-adjust:none] forced-colors:bg-[CanvasText] " + DOT[status]} />
      )}
      {label}
    </span>
  );
}
