/**
 * File drop, the Flat bodies: a dashed well at the surface corner, unfilled on the ground, and rows on a hairline.
 * While a file is over the well its line turns solid ink and the floor takes a soft ink fill. Disabled keeps the
 * dashes, fainter. Matte draws these too, at its own corner. The contract is file-drop.tsx's.
 */
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";

/** Flat: the dashed well. */
export function FileDropFlatBody({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="flat"
      data-drop=""
      data-disabled={disabled || undefined}
      className={
        "grid justify-items-center gap-1 rounded-surface px-4 py-6 text-center transition-colors duration-(--dur-instant) ease-matter " +
        (dragging
          ? "cursor-pointer bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] outline-2 -outline-offset-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "matter-field outline-[1.5px] -outline-offset-[1.5px] outline-dashed " +
            (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer outline-[color-mix(in_oklab,var(--fg)_22%,transparent)]"))
      }
    >
      {children}
    </div>
  );
}

/** Flat: a row on a hairline. */
export function FileRowFlatBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="flat" className={className + " border-b border-line"}>
      {children}
    </li>
  );
}
