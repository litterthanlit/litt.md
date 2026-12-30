/**
 * Input, Matte's body: a field at the shared control size and corner. tokens.css's .matter-field gives it its look: by
 * day white with a fine edge that darkens under the pointer, by night a well a step below the surfaces with a lifted
 * edge, and grey when disabled or read-only. Focus from the keyboard takes a 2px blue ring (blue is only ever focus and links), and a click only firms the edge; an error
 * is a 1px red edge, and on focus 2px. The label is the title weight (450), the help words are muted, and an error is
 * a small red cross and red words that say what to fix (FieldErrorMatteBody, the look every Matte field shares).
 * The contract (props, ids, aria-invalid, aria-describedby) is input.tsx's.
 */
import type { ReactNode } from "react";
import { Roll } from "@/motion/change";
import { StatusIcon } from "@/components/icons";
import type { FieldBodyProps, InputBodyProps, TextareaBodyProps } from "@/components/input";

/** Matte's one look for a field's error: a small red cross, then the words, both red (the words take the line's colour). */
export function FieldErrorMatteBody({ children }: { children: ReactNode }) {
  return (
    /* status-ok: a field's validation note */
    <span data-body="matte" className="flex min-w-0 items-start gap-1.5 text-danger">
      <span aria-hidden="true" className="flex h-[1lh] shrink-0 items-center">
        <StatusIcon status="failed" size={14} className="text-danger-mark" />
      </span>
      <span className="min-w-0">{children}</span>
    </span>
  );
}

const matteField =
  "w-full min-w-0 bg-surface-2 font-normal text-fg placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "shadow-[inset_0_0_0_var(--matte-ring-w)_var(--matte-ring)] " +
  "transition-[box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none focus-visible:bg-surface-1 " +
  "focus-visible:shadow-[0_0_0_var(--matte-ring-w)_var(--matte-ring),0_0_0_3px_color-mix(in_oklab,var(--focus)_22%,transparent),inset_0_0_0_2px_var(--focus),inset_0_0_0_1px_var(--fg-subtle)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] " +
  "aria-invalid:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--danger)_22%,transparent),inset_0_0_0_2px_var(--danger)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled disabled:shadow-none " +
  "forced-colors:border forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

const inputLook = "h-control-md px-3.5 text-body";

const textareaLook = "px-3.5 py-2.5 text-body";

/** Single-line field. */
export function InputMatteBody({ className, control }: InputBodyProps) {
  return (
    <input
      data-body="matte"
      className={["matter-field", matteField, "rounded-control", inputLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Multiline field: the same field, taller. */
export function TextareaMatteBody({ className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="matte"
      className={["matter-field", matteField, "block resize-y rounded-control", textareaLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** The label above (450), the control, and the help or the error under it. Shared by text fields and selects. */
export function FieldMatteBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="matte" className="grid grid-cols-[minmax(0,1fr)] content-start gap-1.5">
      <label id={labelId} htmlFor={id} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"text-small " + (error ? "text-danger" : "text-fg-subtle")}>
          {/* The help words give way to what is wrong, and come back once it is put right. */}
          <Roll id={error ? "error" : "note"}>{error ? <FieldErrorMatteBody>{note}</FieldErrorMatteBody> : note}</Roll>
        </p>
      )}
    </div>
  );
}
