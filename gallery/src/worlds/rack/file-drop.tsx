/**
 * File drop, the Rack bodies (proposals/rack.md): a dashed well at the well's 2px corner, and thin rows on a hairline.
 * While a file is over the well its line turns solid ink over the tray. The upload line is ink too: in Rack yellow
 * leads and never carries data. The contract is file-drop.tsx's.
 */
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";

/** Rack: the dashed well. */
export function FileDropRackBody({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="rack"
      className={
        "grid justify-items-center gap-1 rounded-well px-4 py-6 text-center " +
        (dragging
          ? "cursor-pointer bg-tray outline-2 -outline-offset-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "outline-1 -outline-offset-1 outline-dashed " + (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer outline-line-control"))
      }
    >
      {children}
    </div>
  );
}

/** Rack: a thin row on a hairline. */
export function FileRowRackBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="rack" className={className + " border-b border-line [&_[data-line]]:bg-fg"}>
      {children}
    </li>
  );
}
