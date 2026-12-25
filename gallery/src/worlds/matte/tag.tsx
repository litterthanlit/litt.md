/**
 * Tag, Matte's body: a status is a grey chip with a 6px dot in the status's colour and the word in the ink (R5: the
 * word says it, the dot only sits beside it); a plain label is the same chip without a dot, 28px tall at a 10px corner
 * (a chip, never a pill). The grey is the ink at 6%, so a chip
 * stays a chip on white paper and on Matte's grey ground alike. A removable tag's × sits last and shows when reached for. Forced colors drops fills, so a
 * chip keeps a border and the dot takes the text color.
 */
import type { TagBodyProps, TagStatus } from "@/components/tag";
import type { ReactNode } from "react";

const DOT: Record<TagStatus, string> = {
  success: "bg-success-mark",
  warning: "bg-warning-mark",
  danger: "bg-danger-mark",
  neutral: "bg-fg-muted",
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
      {status && (
        <span aria-hidden="true" data-status-mark="" className={"size-1.5 shrink-0 rounded-pill forced-colors:[forced-color-adjust:none] forced-colors:bg-[CanvasText] " + DOT[status]} />
      )}
      {label}
      {remove}
    </span>
  );
}

export const TRAY = "rounded-well bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] p-1.5 forced-colors:border";
export const TRAY_CHIP = "bg-(--matte-chosen-a) shadow-(--matte-key-shadow)";

export function Tray({ items, label }: { items: ReactNode[]; label: string }) {
  if (items.length < 2) return null;
  return (
    <ul aria-label={label} data-body="matte" className={"flex min-w-0 flex-wrap gap-1.5 " + TRAY}>
      {items.map((item, i) => (
        <li key={i} className={"max-w-full rounded-[calc(var(--radius-control)-4px)] px-2.5 py-1 text-small text-fg [overflow-wrap:anywhere] forced-colors:border " + TRAY_CHIP}>
          {item}
        </li>
      ))}
    </ul>
  );
}
