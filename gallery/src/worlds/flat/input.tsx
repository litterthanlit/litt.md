/** Depth text fields. Shared labels and notes apply to both text entry and selection. */
import { XCircleIcon } from "@/components/icons";
import type { FieldBodyProps, InputBodyProps, TextareaBodyProps } from "@/components/input";

const flatField =
  "matter-edge w-full min-w-0 bg-field font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "transition-[box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled " +
  "forced-colors:border forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

/* The text starts a little past the pill's curve, so the words clear the round end. */
const inputLook = "h-control-md px-[calc(var(--control-pad-md)+4px)] text-body";

const textareaLook = "px-control-pad-md py-3 text-body";

/** Single-line field. */
export function InputFlatBody({ className, control }: InputBodyProps) {
  return (
    <input
      data-body="flat" data-depth-part="input"
      className={[flatField, "rounded-control", inputLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Resizable multiline field. */
export function TextareaFlatBody({ className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="flat" data-depth-part="input"
      className={[flatField, "block resize-y rounded-surface", textareaLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/* A hint is drawn only while the field has focus, or lies flat (disabled); forced colors always draws it. */
const HINT =
  "text-fg-subtle opacity-0 transition-opacity duration-(--dur-instant) ease-matter " +
  "group-focus-within/field:opacity-100 group-has-disabled/field:opacity-100 forced-colors:opacity-100";

/**
 * The label in grey above, then the field, then one reserved line. A hint fades in on that line while the field has
 * focus (or when the field is disabled, which can never take focus); an error replaces it with a mark and words in
 * danger and stays. The hint is always in the document and linked by aria-describedby, so a screen reader hears it on
 * focus whether or not it is drawn. The line is reserved only when there is a hint or an error, so the form does not jump.
 */
export function FieldFlatBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="flat" data-depth-part="input" className="group/field grid content-start gap-1.5">
      <label id={labelId} htmlFor={id} className={"px-control-pad-md text-small font-normal " + (disabled ? "text-fg-disabled" : "text-fg-muted")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"flex min-h-5 items-center gap-2 px-control-pad-md text-small " + (error ? "text-danger" : HINT)}>
          {error && <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />}
          <span>{note}</span>
        </p>
      )}
    </div>
  );
}
