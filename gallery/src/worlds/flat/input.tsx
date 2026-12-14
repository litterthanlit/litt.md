/** Depth text fields. Shared labels and notes apply to both text entry and selection. */
import type { FieldBodyProps, InputBodyProps, InputSize, TextareaBodyProps } from "@/components/input";

const flatField =
  "w-full min-w-0 bg-field font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) shadow-none " +
  "transition-[box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none focus-visible:shadow-(--focus-ring) " +
  "aria-invalid:bg-[color-mix(in_oklab,var(--danger)_12%,var(--cut))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled " +
  "forced-colors:border forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-2";

/* The text starts a little past the pill's curve, so the words clear the round end. */
const inputSizes: Record<InputSize, string> = {
  sm: "h-control-sm px-[calc(var(--control-pad-sm)+4px)] text-small pointer-coarse:h-control-md",
  md: "h-control-md px-[calc(var(--control-pad-md)+4px)] text-body",
  lg: "h-control-lg px-[calc(var(--control-pad-lg)+4px)] text-(length:--control-text-lg)",
};

const textareaSizes: Record<InputSize, string> = {
  sm: "px-control-pad-sm py-2 text-small",
  md: "px-control-pad-md py-3 text-body",
  lg: "px-control-pad-lg py-4 text-(length:--control-text-lg)",
};

/** Single-line field. */
export function InputFlatBody({ size, invalid, mono, className, control }: InputBodyProps) {
  return (
    <input
      data-body="flat" data-depth-part="input"
      aria-invalid={invalid || undefined}
      className={[flatField, "rounded-control", inputSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Resizable multiline field. */
export function TextareaFlatBody({ size, invalid, mono, className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="flat" data-depth-part="input"
      aria-invalid={invalid || undefined}
      className={[flatField, "block resize-y rounded-surface", textareaSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Keep the label, hint and error aligned across text fields and selects. */
export function FieldFlatBody({ id, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="flat" data-depth-part="input" className="grid content-start gap-1.5">
      <label htmlFor={id} className={"px-control-pad-md text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"px-control-pad-md text-small " + (error ? "text-danger" : "text-fg-subtle")}>
          {note}
        </p>
      )}
    </div>
  );
}
