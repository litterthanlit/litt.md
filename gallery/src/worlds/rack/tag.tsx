/**
 * Tag, the Rack body (proposals/rack.md): a small key, 24px tall and square at the control radius.
 *
 * - A plain tag is a grey key (--surface-3) with its word in --fg-muted, no outline.
 * - A status tag is a flat outlined key: --block inside a 1px line of --line-control, a 6px square in the status's mark colour and the word
 *   in --fg. The word says the status, so colour never carries it alone.
 * - A removable tag's × sits last on the key and always shows, so no key holds an empty tail for one.
 * - Nothing moves, and it takes no focus. Forced colors drops shadows, so every key keeps a border.
 */
import type { TagBodyProps, TagStatus } from "@/components/tag";

const MARK: Record<TagStatus, string> = {
  success: "bg-success-mark",
  info: "bg-info-mark",
  warning: "bg-warning-mark",
  danger: "bg-danger-mark",
  neutral: "bg-fg-subtle",
};

const PLAIN = "rounded-control bg-surface-3 text-fg-muted";
const OUTLINED = "rounded-control bg-block shadow-[inset_0_0_0_1px_var(--line-control)] ";

/** Rack: a small key. */
export function TagRackBody({ status, label, remove, rest, className }: TagBodyProps) {
  const look = status ? OUTLINED + "gap-1.5 text-fg" : PLAIN;
  return (
    <span
      data-body="rack"
      className={"group/tag inline-flex h-6 max-w-full shrink-0 items-center whitespace-nowrap px-2 text-caption forced-colors:border [&_button]:opacity-100 " + look + " " + className}
      {...rest}
    >
      {status && <span aria-hidden="true" data-status-mark="" className={"size-1.5 shrink-0 forced-colors:bg-[CanvasText] " + MARK[status]} />}
      {label}
      {remove}
    </span>
  );
}
