/**
 * Tag, Plain's body (proposals/plain.md): the word, with no box. A status tag is its mark and its word in --fg; a plain
 * tag is a --fg-muted word. A removable tag's × sits last. Static.
 */
import { StatusDot } from "@/components/icons";
import type { TagBodyProps } from "@/components/tag";

/** Plain: the word, after its mark where it names a state. */
export function TagPlainBody({ status, label, remove, rest, className }: TagBodyProps) {
  return (
    <span
      data-body="plain"
      className={
        "group/tag inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap text-caption font-normal " +
        /* The × is always there to press: hidden, it left a blank tail after the word. */
        "[&>button]:-ms-1 [&>button]:opacity-100 " +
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
