/**
 * Code input (taste/anatomies.md, "Code input"): a one-time code, such as the six digits from a sign-in email. It looks
 * like one cell per digit and behaves like one text field.
 *
 * - Loud: the digits. One recessed cell each, 44 by 52, evenly spaced, the digit large and semibold. A box too narrow
 *   for them shares its width between them.
 * - One real <input> lies over the cells, invisible, so paste, the browser's one-time-code autofill, the password
 *   manager and undo work, and a screen reader hears one field with its label. The cells are drawn from its value and
 *   hidden from assistive tech. Only digits get in, so a pasted "246 810" lands as 246810. The caret stays at the end.
 * - The label is Field's (FieldFrame). It says what the code is for and where it went.
 * - The last digit runs onComplete once; nothing waits for a button. While its promise is pending the field is
 *   read-only and busy. An answer for a code that has since changed is ignored.
 * - Wrong: the words take the line under the cells with the danger mark, and the digits stay, selected, so typing
 *   replaces them all and clears the error. Right: the digits take the success ink and the line says "Verified.".
 *   The line's height is always reserved, and it is a polite status, so each answer is said once.
 * - One contract, five bodies (byWorld): this file holds the typing, the check and the words, and PressBody below.
 *   worlds/flat/code-input.tsx is Depth's (and Matte's), and Device, Rack and Heat draw their own.
 */
import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { CodeInputPlainBody } from "@/worlds/plain/code-input";
import { byWorld, useMaterial } from "@/motion";
import { CheckCircleIcon } from "@/components/icons";
import { FieldErrorWords, FieldFrame } from "@/components/input";
import { CodeInputDeviceBody } from "@/worlds/device/code-input";
import { CodeInputFlatBody } from "@/worlds/flat/code-input";
import { CodeInputHeatBody } from "@/worlds/heat/code-input";
import { CodeInputRackBody } from "@/worlds/rack/code-input";

/** What the check found: a string says what is wrong, true says it worked, and nothing says nothing. */
export type CodeResult = string | true | void;

export type CodeInputProps = {
  /** The label above the cells. Say what the code is for and where it went: "Enter the code we sent to ana@ink.studio". */
  label: ReactNode;
  /** How many digits the code has. */
  length?: number;
  /** The code so far, for a controlled field. */
  value?: string;
  /** The starting code, for an uncontrolled field. */
  defaultValue?: string;
  /** Runs on every change with the digits so far. */
  onValueChange?: (value: string) => void;
  /**
   * Runs when the last cell fills, with the whole code, and again when the same code is pasted. Check it here and return,
   * or resolve to, what you found. Catch a failure of your own, such as no connection, and return words for it.
   */
  onComplete?: (code: string) => CodeResult | Promise<CodeResult>;
  /** Unavailable: muted, skipped by Tab, and left out of a form. */
  disabled?: boolean;
  /** The form field name, so a form submits the code. */
  name?: string;
  /** The id of the input, for a link of your own. */
  id?: string;
  /** Focus the field when it mounts, as on a page whose only job is this code. */
  autoFocus?: boolean;
  /** Extra classes for the whole component. */
  className?: string;
  /** Links help or an error you draw yourself, read before the line under the cells. */
  "aria-describedby"?: string;
  /** Draws the danger edge and marks the field invalid. Say what is wrong in text you link with aria-describedby. */
  "aria-invalid"?: boolean | "true" | "false";
};

/** What a body draws: the cells, from the code so far. The input, the label and the line are the contract's. */
export type CodeInputBodyProps = {
  length: number;
  /** The digits so far. */
  code: string;
  /** The cell the next digit goes into. */
  at: number;
  focused: boolean;
  disabled: boolean;
  error: boolean;
  /** Every digit is selected, so the next one typed replaces them all. */
  selected: boolean;
  /** The code was right: the digits take the success ink. */
  verified: boolean;
  /** The code is being checked. */
  busy?: boolean;
};

/** Press: each cell a cut, its line and shade, with no plate round them. */
function PressBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="press" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            className={
              "matter-edge grid h-13 min-w-7 flex-1 basis-0 place-items-center rounded-control in-[[data-material=flat]]:rounded-[calc(var(--radius-surface)-4px)] text-h1 tabular-nums font-label " +
              "transition-[box-shadow] duration-(--dur-instant) ease-matter forced-colors:border " +
              /* Forced colors drop the ring (a box-shadow), so the current cell takes an outline there. */
              (current ? "forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight] " : "") +
              (disabled
                ? "bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
                : "bg-field font-field text-field-ink " +
                  (current
                    ? error
                      ? "shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)]"
                      : "shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)]"
                    : error
                      ? "shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)]"
                      : "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)]"))
            }
          >
            {char ? (
              <span
                data-selected={selected || undefined}
                className={
                  "px-1 leading-7 " +
                  /* status-ok: the field's verified state */
                  (verified ? "text-success " : "") +
                  (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_24%,transparent)] in-[[data-material=matte]]:bg-[color-mix(in_oklab,var(--matte-focus)_24%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")
                }
              >
                {char}
              </span>
            ) : current ? (
              <span className="h-6 w-px bg-field-ink forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/** One field for a short code, drawn as one cell per digit. Paste and one-time-code autofill work as in any field. */
export function CodeInput({
  label,
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  disabled = false,
  name,
  id: idProp,
  autoFocus,
  className = "",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: CodeInputProps) {
  const Body = byWorld(useMaterial(), { press: PressBody, flat: CodeInputFlatBody, device: CodeInputDeviceBody, rack: CodeInputRackBody, heat: CodeInputHeatBody, plain: CodeInputPlainBody });
  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const noteId = `${uid}-note`;
  const input = useRef<HTMLInputElement>(null);
  const clean = (s: string) => s.replace(/\D/g, "").slice(0, length);
  const [own, setOwn] = useState(() => clean(defaultValue));
  const [focused, setFocused] = useState(false);
  const [all, setAll] = useState(false);
  const code = value !== undefined ? clean(value) : own;

  /* The code being checked, or checked. It is dropped as soon as the code is another one, so a late answer finds
     nothing to answer. */
  const [asked, setAsked] = useState<{ ticket: number; code: string; busy: boolean; result?: CodeResult } | null>(null);
  const tickets = useRef(0);
  if (asked && asked.code !== code) setAsked(null);
  const current = asked?.code === code ? asked : null;
  const busy = current?.busy ?? false;
  const problem = typeof current?.result === "string" ? current.result : undefined;
  const wrong = problem !== undefined;
  const verified = current?.result === true;
  const invalid = wrong || ariaInvalid === true || ariaInvalid === "true";

  /* A wrong code is selected where the hand already is; it never pulls focus back. Each check that ends badly selects
     afresh, so one wrong code pasted over another is ready to be typed over too. */
  const checked = wrong ? current?.ticket : undefined;
  useEffect(() => {
    const el = input.current;
    if (checked === undefined || !el || document.activeElement !== el) return;
    el.select();
    setAll(true);
  }, [checked]);

  /* The caret sits at the end, so a click on any cell carries on from the last digit, unless everything is selected. */
  const settle = () => {
    const el = input.current;
    if (!el) return;
    if (wrong) el.select();
    const every = el.value.length > 0 && el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if (!every) el.setSelectionRange(el.value.length, el.value.length);
    setAll(every);
  };

  const complete = (next: string) => {
    if (!onComplete) return;
    const ticket = ++tickets.current;
    const answer = onComplete(next);
    const settleWith = (result: CodeResult) => setAsked((a) => (a?.ticket === ticket ? { ...a, busy: false, result } : a));
    if (!(answer instanceof Promise)) return setAsked({ ticket, code: next, busy: false, result: answer });
    setAsked({ ticket, code: next, busy: true });
    answer.then(settleWith, (reason) => {
      settleWith(undefined);
      throw reason;
    });
  };

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const next = clean(e.target.value);
    if (next === code) return;
    if (value === undefined) setOwn(next);
    setAll(false);
    onValueChange?.(next);
    if (next.length === length) complete(next);
  };

  const selected = focused && !disabled && all && code.length > 0;
  /* The row is as wide as the box allows, up to 44px cells. A max-width, not a width, so the page never counts the
     full size as its minimum. */
  const widest = `calc(${length} * 2.75rem + ${length - 1} * var(--space-2))`;

  return (
    <div className={"min-w-0 " + className}>
      <FieldFrame id={id} labelId={`${uid}-label`} noteId={noteId} label={label} note={undefined} error={undefined} disabled={disabled}>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
          <div className="relative w-full" style={{ maxWidth: widest }}>
            <Body
              length={length}
              code={code}
              at={selected ? 0 : Math.min(code.length, length - 1)}
              focused={focused}
              disabled={disabled}
              error={invalid}
              selected={selected}
              verified={verified}
              busy={busy}
            />
            <input
              ref={input}
              id={id}
              name={name}
              value={code}
              onChange={change}
              onFocus={() => {
                setFocused(true);
                settle();
              }}
              onBlur={() => setFocused(false)}
              /* A press on a selection drops it after the click, so a wrong code takes the press itself. */
              onMouseDown={(e) => {
                if (!wrong || e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.focus();
                settle();
              }}
              /* The same code again changes nothing in the field, so the browser says nothing: check it again here. */
              onPaste={(e) => {
                if (busy || code.length < length || clean(e.clipboardData.getData("text")) !== code) return;
                e.preventDefault();
                complete(code);
              }}
              onClick={settle}
              onKeyUp={settle}
              onSelect={(e) => {
                const el = e.currentTarget;
                setAll(el.value.length > 0 && el.selectionStart === 0 && el.selectionEnd === el.value.length);
              }}
              disabled={disabled}
              readOnly={busy}
              autoFocus={autoFocus}
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]*"
              spellCheck={false}
              /* No maxLength: a pasted "246 810" is seven characters until the space is dropped. clean() keeps the length. */
              aria-busy={busy || undefined}
              aria-invalid={invalid || undefined}
              aria-describedby={[ariaDescribedBy, noteId].filter(Boolean).join(" ")}
              /* Over the cells and invisible: it takes the clicks, the typing and the autofill. 16px, so iOS never zooms. */
              className="absolute inset-0 size-full cursor-text appearance-none bg-transparent text-(length:--control-text-lg) caret-transparent opacity-0 outline-none disabled:cursor-not-allowed"
            />
          </div>
          <p id={noteId} role="status" className={"flex min-h-5 items-center gap-2 text-small in-[[data-material=flat]]:px-0.5 " + (wrong ? "text-danger" : "text-fg-subtle")}>
            {verified && <CheckCircleIcon size={16} aria-hidden="true" className="shrink-0 text-success-mark" />}
            {wrong ? <FieldErrorWords mark>{problem}</FieldErrorWords> : verified ? <span>Verified.</span> : null}
          </p>
        </div>
      </FieldFrame>
    </div>
  );
}
