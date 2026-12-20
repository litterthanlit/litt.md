/**
 * Input, Matte's body: a grey well (--surface-2) 40px tall at a 14px corner, held by a 0.5px
 * ring and no border. On focus the well turns to paper and takes a 2px blue ring (blue is only ever focus and links); an
 * error is a 1px red edge, and on focus 2px. The label is the title weight (450), the help words are muted, and an
 * error is red words that say what to fix. No hover state: a field that shifts under the cursor reads as pressed.
 * The contract (props, ids, aria-invalid, aria-describedby) is input.tsx's.
 */
import type { FieldBodyProps, InputBodyProps, InputSize, TextareaBodyProps } from "@/components/input";

const matteField =
  "w-full min-w-0 bg-surface-2 font-normal text-fg placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "shadow-[inset_0_0_0_var(--matte-ring-w)_var(--matte-ring)] " +
  "transition-[box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none focus-visible:bg-surface-1 " +
  "focus-visible:shadow-[0_0_0_var(--matte-ring-w)_var(--matte-ring),0_0_0_3px_color-mix(in_oklab,var(--focus)_22%,transparent),inset_0_0_0_2px_var(--focus)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] " +
  "aria-invalid:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--danger)_22%,transparent),inset_0_0_0_2px_var(--danger)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled disabled:shadow-none " +
  "forced-colors:border forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-2";

const inputSizes: Record<InputSize, string> = {
  sm: "h-control-sm px-3 text-small pointer-coarse:h-control-md",
  md: "h-control-md px-3.5 text-body",
  lg: "h-control-lg px-4 text-(length:--control-text-lg)",
};

const textareaSizes: Record<InputSize, string> = {
  sm: "px-3 py-2 text-small",
  md: "px-3.5 py-2.5 text-body",
  lg: "px-4 py-3 text-(length:--control-text-lg)",
};

/** Single-line field: a grey well that turns to paper under focus. */
export function InputMatteBody({ size, invalid, mono, className, control }: InputBodyProps) {
  return (
    <input
      data-body="matte"
      aria-invalid={invalid || undefined}
      className={[matteField, "rounded-control", inputSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Multiline field: the same well, at the control's corner. */
export function TextareaMatteBody({ size, invalid, mono, className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="matte"
      aria-invalid={invalid || undefined}
      className={[matteField, "block resize-y rounded-control", textareaSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** The label above (450), the control, and the help or the error under it. Shared by text fields and selects. */
export function FieldMatteBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="matte" className="grid content-start gap-1.5">
      <label id={labelId} htmlFor={id} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"text-small " + (error ? "text-danger" : "text-fg-subtle")}>
          {note}
        </p>
      )}
    </div>
  );
}
