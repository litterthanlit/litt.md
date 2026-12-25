/**
 * File drop, Matte's bodies: the dashed well at the surface corner, rows on a hairline, and a mark at the start of each
 * row that says where its file is: a blue half disc while it goes up, a green check once it is in, a red cross when it
 * failed, with why in red words and Retry. A file turned away draws the well's edge red. The contract is file-drop.tsx's.
 */
import type { ReactNode } from "react";
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";
import { StatusIcon } from "@/components/icons";

/** Matte: the dashed well, red at the edge while something it was given could not be taken. */
export function FileDropMatteBody({ area, dragging, disabled, invalid, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="matte"
      data-drop=""
      data-invalid={invalid && !dragging ? "" : undefined}
      data-disabled={disabled || undefined}
      className={
        "grid justify-items-center gap-1 rounded-surface px-4 py-6 text-center transition-colors duration-(--dur-instant) ease-matter " +
        (dragging
          ? "cursor-pointer bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] outline-2 -outline-offset-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "matter-field outline-[1.5px] -outline-offset-[1.5px] outline-dashed " +
            (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer " + (invalid ? "outline-danger" : "outline-[color-mix(in_oklab,var(--fg)_22%,transparent)]")))
      }
    >
      {children}
    </div>
  );
}

const MARK = {
  uploading: { status: "running", ink: "text-now-mark" },
  done: { status: "done", ink: "text-done-mark" },
  failed: { status: "failed", ink: "text-danger-mark" },
} as const;

/** Matte: a row on a hairline, its file's mark at the start. A row for a file turned away has no state and no mark. */
export function FileRowMatteBody({ className, state, children }: FileRowBodyProps) {
  return (
    <li data-body="matte" className={className + " relative border-b border-line" + (state ? " pl-6.5" : "") + (state === "failed" ? " gap-y-0!" : "")}>
      {state && <StatusIcon status={MARK[state].status} aria-hidden="true" data-file-state={state} className={"absolute top-1/2 left-0 -translate-y-1/2 " + MARK[state].ink} />}
      {children}
    </li>
  );
}

/** Matte: why a row's file failed, in red words. The row's own cross is its mark, so there is no second one. */
export function FileRowWhyMatteBody({ children }: { children: ReactNode }) {
  /* status-ok: a field's validation note */
  return <p data-body="matte" className="col-span-2 min-w-0 text-small text-danger">{children}</p>;
}
