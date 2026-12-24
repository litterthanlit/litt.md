/**
 * Tag, Plain's body (proposals/plain.md, Quiet): the word inside one hairline, square, with no fill.
 *
 * - A 1px --line edge and nothing else. A plain tag's word is --fg-muted; a status tag's is --fg, after the shared
 *   status glyph, and the word says the status.
 * - No corner brackets: in Plain those mark what is chosen, and a tag is not a choice.
 * - A removable tag's × sits last and shows when reached for. Static. Forced colors keeps a border.
 */
import { StatusDot } from "@/components/icons";
import type { TagBodyProps } from "@/components/tag";

/** Plain: a hairline box round the word. */
export function TagPlainBody({ status, label, remove, rest, className }: TagBodyProps) {
  return (
    <span
      data-body="plain"
      className={
        "group/tag inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-none px-2 text-caption font-normal " +
        "shadow-[inset_0_0_0_1px_var(--line)] forced-colors:border " +
        (status ? "text-fg " : "text-fg-muted ") +
        className
      }
      {...rest}
    >
      {status && <StatusDot tone={status} />}
      {label}
      {remove}
    </span>
  );
}
