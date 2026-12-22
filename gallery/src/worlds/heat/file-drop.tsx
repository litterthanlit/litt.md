/**
 * File drop, the Heat bodies (proposals/heat.md): a square dashed well in the strong line, and rows on a rule. While a
 * file is over the well its line turns solid cream and the floor takes a soft fill. The contract is file-drop.tsx's.
 */
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";

/** Heat: the square dashed well. */
export function FileDropHeatBody({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="heat"
      className={
        "grid justify-items-center gap-1 rounded-none px-4 py-6 text-center transition-colors duration-(--dur-instant) ease-matter " +
        (dragging
          ? "cursor-pointer bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] outline-2 -outline-offset-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "outline-1 -outline-offset-1 outline-dashed " + (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer outline-line-strong"))
      }
    >
      {children}
    </div>
  );
}

/** Heat: a row on a rule. */
export function FileRowHeatBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="heat" className={className + " border-b border-line"}>
      {children}
    </li>
  );
}
