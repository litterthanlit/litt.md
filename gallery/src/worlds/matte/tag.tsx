/**
 * Tag, Matte's body: a status is a grey chip with its 14px mark, one of the set every Matte part uses (green check, red
 * cross, yellow triangle, blue dot for what is under way, empty ring), and the word in the ink (R5: the word says it, the mark only sits beside it); a
 * plain label is the same chip without a mark, 28px tall at a 10px corner
 * (a chip, never a pill). The grey is the ink at 6%, so a chip
 * stays a chip on white paper and on Matte's grey ground alike. A removable tag's × sits last and shows when reached for. Forced colors drops fills, so a
 * chip keeps a border and the mark takes the text color.
 */
import { StatusDot, StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import type { TagBodyProps, TagStatus } from "@/components/tag";
import type { ReactNode } from "react";

const MARK: Record<Exclude<TagStatus, "warning" | "info">, { status: StepStatus; tone: string }> = {
  success: { status: "done", tone: "text-done-mark" },
  danger: { status: "failed", tone: "text-danger-mark" },
  neutral: { status: "pending", tone: "text-fg-subtle" },
};
/** Matte: a chip with a dot and the word for a status, a chip for a label. */
export function TagMatteBody({ status, label, remove, rest, className }: TagBodyProps) {
  const shape = (status ? "gap-2 px-3 font-title text-fg" : "px-3 font-normal text-fg-muted") + " bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";
  return (
    <span
      data-body="matte"
      className={"group/tag inline-flex h-7 max-w-full shrink-0 items-center whitespace-nowrap rounded-[calc(var(--radius-control)-4px)] text-small forced-colors:border " + shape + " " + className}
      {...rest}
    >
      {status === "warning" ? (
        <WarningIcon size={14} data-status-mark="" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
      ) : status === "info" ? (
        <StatusDot tone="info" />
      ) : (
        status && <StatusIcon status={MARK[status].status} size={14} data-status-mark="" className={"shrink-0 forced-colors:text-[CanvasText] " + MARK[status].tone} />
      )}
      {label}
      {remove}
    </span>
  );
}

/** The well's 14px corner is its chips' 6px and the 8px round them, and the card's 22px less the same 8px, so all three curves share a centre. */
export const TAG_TRAY = "rounded-well bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] p-2 forced-colors:border";
const TRAY_CHIP = "bg-(--matte-chosen-a) shadow-(--matte-key-shadow)";

export function Tray({ items, label }: { items: ReactNode[]; label: string }) {
  if (items.length < 2) return null;
  return (
    <ul aria-label={label} data-body="matte" className={"flex min-w-0 flex-wrap gap-1.5 " + TAG_TRAY}>
      {items.map((item, i) => (
        <li key={i} className={"max-w-full rounded-[calc(var(--radius-control)-4px)] px-2.5 py-1 text-small text-fg [overflow-wrap:anywhere] forced-colors:border " + TRAY_CHIP}>
          {item}
        </li>
      ))}
    </ul>
  );
}
