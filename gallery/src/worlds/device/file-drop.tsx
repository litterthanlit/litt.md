/**
 * File drop, the Device bodies: a dashed well milled at the well corner, and rows on a hairline. While a file is over
 * the well its line turns solid ink and the floor drops to the cut. The upload line is ink: Device draws no data hues.
 * Forced colors keeps the outline, in Highlight while dragging. The contract is file-drop.tsx's.
 */
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";

/** Device: the dashed well. */
export function FileDropDeviceBody({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="device"
      className={
        "grid justify-items-center gap-1 rounded-well px-4 py-6 text-center " +
        (dragging
          ? "cursor-pointer bg-cut outline-2 -outline-offset-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "outline-1 -outline-offset-1 outline-dashed " + (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer outline-line-control"))
      }
    >
      {children}
    </div>
  );
}

/** Device: a row on a hairline, its upload line in ink. */
export function FileRowDeviceBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="device" className={className + " border-b border-line [&_[data-line]]:bg-fg"}>
      {children}
    </li>
  );
}
