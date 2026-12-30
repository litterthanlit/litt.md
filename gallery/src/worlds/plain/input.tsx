/**
 * Input, Plain's body: one pale shape to type on, and nothing else drawn.
 *
 * - The shape says "write here", as it says "press here" under a quiet button. No line, no edge, no shade.
 * - The hand, and the cursor in it, take the shape one step darker; the keyboard also gets the --focus outline.
 * - An error tints the shape, and the words under the field say it too, so it never rests on color alone. Disabled
 *   pales the words.
 * - The label is words above in --fg at the text weight, the hint grey words below (--fg-subtle), the error --danger.
 * - Forced colors draw a real border, since they drop the fill.
 */
import type { FieldBodyProps, InputBodyProps, TextareaBodyProps } from "@/components/input";

const field =
  "matter-edge w-full min-w-0 rounded-control bg-(--shape) px-3.5 font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) enabled:hover:bg-(--shape-held) focus:bg-(--shape-held) " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "aria-invalid:bg-(--shape-wrong)! " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled forced-colors:border";

const inputLook = "h-control-md text-body";

const textareaLook = "py-2.5 text-body";

/** Plain, one pale shape to type on. */
export function InputPlainBody({ className, control }: InputBodyProps) {
  return (
    <input
      data-body="plain"
      className={[field, inputLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Plain, the same shape for a longer text. */
export function TextareaPlainBody({ className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="plain"
      className={[field, "block resize-y", textareaLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Plain, the label above in the text weight, the hint or the error under it, flush with the shape. */
export function FieldPlainBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="plain" className="grid content-start gap-2">
      <label id={labelId} htmlFor={id} className={"text-small " + (disabled ? "text-fg-disabled" : "text-fg")}>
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
