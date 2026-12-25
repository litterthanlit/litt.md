/**
 * Tag, the Depth body (taste/anatomies.md, Tag): the word in grey on a soft tint, in a pill 24px tall, with no border,
 * no shadow and nothing raised. A status tag is the same pill with a small circle in the status's colour before the
 * word: the colour sits only on the circle, and the word says the status (R5). A removable tag's × sits last and shows
 * when reached for. Forced colors drops fills, so the pill keeps a border and the circle takes the text color.
 */
import type { TagBodyProps, TagStatus } from "@/components/tag";

/** The status's circle: 8px, round, in the status's colour; the neutral one in the quiet ink. */
const MARK: Record<TagStatus, string> = {
  success: "bg-success-mark",
  info: "bg-info-mark",
  warning: "bg-warning-mark",
  danger: "bg-danger-mark",
  neutral: "bg-fg-subtle",
};

/** Depth: grey words on a soft tint, a circle beside the word for a status. */
export function TagFlatBody({ status, label, remove, rest, className }: TagBodyProps) {
  return (
    <span
      data-body="flat"
      data-tag=""
      className={
        "group/tag inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control px-2.5 text-caption font-normal text-fg-muted " +
        "bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] forced-colors:border " +
        className
      }
      {...rest}
    >
      {status && (
        <span aria-hidden="true" data-status-mark="" className={"size-2 shrink-0 rounded-pill forced-colors:[forced-color-adjust:none] forced-colors:bg-[CanvasText] " + MARK[status]} />
      )}
      {label}
      {remove}
    </span>
  );
}
