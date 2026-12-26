/**
 * Input, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a flat square dark field in a crisp 1px
 * control line, with zero inset shadows and a sharp amber focus outline.
 *
 * - Square corners (`rounded-none`), `--field` fill, `--line-control` border, `--field-ink` text.
 * - Hover steps the border to `--fg`; focus takes the 2px `--focus` outline; invalid takes `--danger`; disabled lies
 *   flat on `--surface-2` with `--line` and `--fg-disabled`.
 * - The contract (props, aria-invalid, aria-describedby, the label) is input.tsx's.
 */
import type { InputBodyProps, TextareaBodyProps } from "@/components/input";

const field =
  "matter-edge w-full min-w-0 rounded-none border border-line-control bg-field font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "transition-[border-color,background-color] duration-(--dur-instant) ease-matter " +
  "enabled:not-aria-invalid:hover:border-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "aria-invalid:border-danger " +
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled " +
  "forced-colors:border";

const inputLook = "h-control-md px-control-pad-md text-body";

const textareaLook = "px-control-pad-md py-3 text-body";

/** Heat's input: flat square dark field in a crisp 1px control line. */
export function InputHeatBody({ className, control }: InputBodyProps) {
  return (
    <input
      data-body="heat"
      className={[field, inputLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/** Heat's textarea: the same flat square field, vertically resizable. */
export function TextareaHeatBody({ className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="heat"
      className={[field, "block resize-y", textareaLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}
