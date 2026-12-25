/**
 * Tag, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a sharp square telemetry badge.
 *
 * - Square corners (`rounded-none`), zero cast, crisp 1px edges.
 * - Status tags sit in a flat dark cell (`bg-block border border-line`) with a 4px square status indicator bar before
 *   the word (color never carries state alone).
 * - A plain tag sits flat in `--surface-2`, with no border. A removable tag's × sits last and shows when reached for.
 * - Forced colors keeps borders on every chip.
 */
import type { TagBodyProps, TagStatus } from "@/components/tag";

const STATUS: Record<TagStatus, { text: string; bar: string }> = {
  success: { text: "text-fg", bar: "bg-success-mark" },
  info: { text: "text-fg", bar: "bg-info-mark" },
  warning: { text: "text-fg", bar: "bg-warning-mark" },
  danger: { text: "text-fg", bar: "bg-danger-mark" },
  neutral: { text: "text-fg-muted", bar: "bg-fg-subtle" },
};

const PLAIN = "bg-surface-2 text-fg-muted";

/** Heat: a sharp square telemetry chip. */
export function TagHeatBody({ status, label, remove, rest, className }: TagBodyProps) {
  const statusLook = status ? STATUS[status] : null;
  const look = statusLook ? "border border-line bg-block " + statusLook.text : PLAIN;
  return (
    <span
      data-body="heat"
      className={"group/tag inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 rounded-none whitespace-nowrap px-2 text-caption font-title forced-colors:border " + look + " " + className}
      {...rest}
    >
      {statusLook && <span aria-hidden="true" className={"size-1.5 shrink-0 forced-colors:bg-[CanvasText] " + statusLook.bar} />}
      {label}
      {remove}
    </span>
  );
}
