/**
 * File drop, the Rack bodies: a plain black panel at the well's 2px corner, and thin rows on a hairline. While a file is
 * over it the whole panel turns yellow, because letting go is the action. The upload is a blue bar. The contract is
 * file-drop.tsx's.
 */
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";
import { ON_SCREEN, ON_TILE } from "@/motion/tiles";

/** Rack: the black panel. */
export function FileDropRackBody({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="rack"
      style={dragging ? ON_TILE : disabled ? undefined : ON_SCREEN}
      className={
        "grid justify-items-center gap-1 rounded-well px-4 py-8 text-center text-fg forced-colors:border " +
        (dragging
          ? "cursor-pointer bg-[var(--tile-yellow-1)] forced-colors:outline-2 forced-colors:outline-[Highlight]"
          : disabled ? "cursor-not-allowed bg-surface-2" : "cursor-pointer bg-[var(--tile-screen)]")
      }
    >
      {children}
    </div>
  );
}

/** Rack: a thin row on a hairline. */
export function FileRowRackBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="rack" className={className + " border-b border-line [&_[data-line]]:bg-[var(--tile-blue-1)] [&_:has(>[data-line])]:h-1.5 [&_:has(>[data-line])]:rounded-none"}>
      {children}
    </li>
  );
}
