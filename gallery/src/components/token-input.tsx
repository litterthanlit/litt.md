/**
 * Token input (taste/anatomies.md, "Token input"): a short list of typed or pasted values, each a Tag in Field's
 * recessed field: who a report goes to, the senders of a mail rule, the tags of a project.
 *
 * - Loud: the tokens, as Tags. The label is Field's (FieldFrame), in each world's own lettering.
 * - In Heat the field is that world's own body (worlds/heat/token-input.tsx).
 * - The field is the one Combobox keeps its picks in: 44px and growing by whole rows, the Tags 10px in from the side as
 *   a 24px Tag sits from the top, their ×'s out of the Tab order so the field is one Tab stop. ArrowLeft at the start of
 *   the text walks into them. Each world draws the field as it draws Field's; the Tags are Tag's.
 * - Making Tags: Enter, a comma, a paste (split on commas, semicolons, line breaks and the spaces between addresses)
 *   and leaving the field. Values are trimmed, and empty ones and repeats (ignoring case) are dropped.
 * - Backspace in an empty field takes the last Tag back into the text, to be fixed, and out of the value.
 * - A value that fails `validate` is still a Tag and still in the value, as a text field keeps what you typed. It
 *   carries the danger mark, and the first failing one's reason takes the hint line.
 * - The hint line is the part's own and its height is always reserved, so nothing below moves.
 * - Past three, the Tags fold into words ("Four added") when focus leaves, with every value kept for screen readers.
 *   A failing value keeps the field open, so the problem stays in sight. A press elsewhere folds it only once the
 *   press is over, so the thing being pressed does not move from under the pointer.
 * - Motion: a Tag a press added or removed fades and its neighbours slide; a key's change is at once. Device and Rack
 *   switch in place.
 */
import { useEffect, useId, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { TokenFieldPlainBody } from "@/worlds/plain/token-input";
import { AT_ONCE, byWorld, lastInput, useDevice, useExit, useMaterial, useTransition } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { inWords, sentence } from "@/motion/words";
import { XCircleIcon } from "@/components/icons";
import { FieldFrame } from "@/components/input";
import { Tag, TagRemove } from "@/components/tag";
import { TokenFieldHeatBody } from "@/worlds/heat/token-input";

export type TokenInputProps = {
  /** The label above the field, in grey or ink as the world's fields have it. Clicking it focuses the field. Leave it out only where the row around the field says what it holds, and give `aria-label` instead. */
  label?: ReactNode;
  /** The values, when you control them. Pair it with onValueChange. */
  value?: string[];
  /** The values it starts with when you do not control it. */
  defaultValue?: string[];
  /** Called with the new list whenever a value is added or removed, or taken back into the text. */
  onValueChange?: (value: string[]) => void;
  /** Checks a value: return true, or the words that say what is wrong with it. A value that fails still becomes a Tag and stays in `value`, marked, with its words on the hint line. So check with the same function before you send. */
  validate?: (value: string) => string | true;
  /** The most values it holds. At the limit adding stops and the hint line says so ("Up to five"). */
  max?: number;
  /** The field name a form sends the values under, once per value, through hidden inputs. */
  name?: string;
  /** Makes the field unavailable: muted, skipped by Tab, and left out of a form, like a native field. */
  disabled?: boolean;
  /** The id of the text input, for a label or an error summary link of your own. */
  id?: string;
  /** Extra classes for the whole component: the label, the field and the hint line. */
  className?: string;
  /** Names the field when there is no visible `label`. */
  "aria-label"?: string;
  /** Names the field from an element of your own, in place of the label. */
  "aria-labelledby"?: string;
  /** Links an error you draw yourself, read before the hint line. */
  "aria-describedby"?: string;
  /** Draws the danger edge and marks the field invalid. Say what is wrong in text you link with aria-describedby. */
  "aria-invalid"?: boolean | "true" | "false";
};

/** Past this many, the Tags fold into words while the field is left. */
const SHOWN_TAGS = 3;
const HINT = "Press Enter or a comma after each one.";
const SEPARATOR = /[,;\r\n]/;

/** Typed or pasted text as values. Spaces part addresses only, so a tag such as "long exposure" stays whole. */
function split(text: string): string[] {
  return text
    .split(/[,;\r\n]+/)
    .flatMap((part) => {
      const words = part.trim().split(/\s+/);
      return words.every((w) => w.includes("@")) ? words : [part.trim()];
    })
    .filter(Boolean);
}

/** The text that went in between two states of the input: its change, found by trimming the shared start and end. */
function inserted(before: string, after: string): string {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
  return after.slice(start, after.length - end);
}

/* The field, as each world draws Field's: the cut with its line and shade; Depth's tube comes from depth-fields.css by
   data-depth-part. The ring follows the text input only, because the remove buttons draw their own. The corners never
   pass half the one-line height, so a field that wraps keeps the corners it had on one line. */
const FIELD =
  "matter-field relative flex min-h-control-md w-full min-w-0 cursor-text bg-field px-2.5 py-2 font-field font-normal text-body text-field-ink " +
  "rounded-[min(var(--radius-control),calc(var(--control-md)/2))] in-[[data-material=flat]]:rounded-surface " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "transition-[box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "data-[invalid]:has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:shadow-[inset_0_0_0_1px_var(--line)] " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  /* Matte's well: grey in a half-pixel ring, paper with the blue ring under focus. */
  "in-[[data-material=matte]]:bg-surface-2 in-[[data-material=matte]]:shadow-[inset_0_0_0_1px_var(--line)] " +
  "in-[[data-material=matte]]:has-[input:focus-visible]:bg-surface-1 in-[[data-material=matte]]:has-[input:focus-visible]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--focus)_22%,transparent),inset_0_0_0_2px_var(--focus)] " +
  "in-[[data-material=matte]]:data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger)] in-[[data-material=matte]]:data-[disabled]:shadow-none " +
  /* Forced colors drops box-shadow, so the edge becomes a real border and focus gets an outline. */
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

/** What a body draws as the field: the box's own attributes (its ref, focus and press handlers, the invalid and
 *  disabled marks) on one element around the Tags and the text input. */
export type TokenFieldBodyProps = ComponentProps<"div">;

/* Every world but Heat: the box above, in that world's tokens. */
function PressBody(field: TokenFieldBodyProps) {
  return <div {...field} data-body="press" className={FIELD} />;
}

/** `custom` is the exit transition for a press, or null for a key, which shows each state at once. */
const TAG_MOTION: Variants = {
  out: (leave: Transition | null) => (leave ? { opacity: 0, scale: 0.98 } : { opacity: 1, scale: 1 }),
  in: { opacity: 1, scale: 1 },
  gone: (leave: Transition | null) => ({ opacity: 0, transition: leave ?? AT_ONCE }),
};

/**
 * A labelled field that turns typed or pasted values into Tags. Enter, a comma, a paste or leaving the field adds what
 * you typed, and Backspace takes the last one back to fix. Hold the values with value and onValueChange, or give it a
 * defaultValue and a name to post them with a form.
 */
export function TokenInput({
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  validate,
  max,
  name,
  disabled = false,
  id: idProp,
  className = "",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: TokenInputProps) {
  const uid = useId();
  const inputId = idProp ?? `${uid}-input`;
  const labelId = `${uid}-label`;
  const noteId = `${uid}-note`;

  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const value = valueProp ?? inner;
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [said, setSaid] = useState("");

  const { coarse } = useDevice();
  const material = useMaterial();
  const om = useOverlayMotion();
  const spring = useTransition("responsive");
  const springOut = useExit("responsive");
  /* Device and Rack switch in place and nothing glides. */
  const switches = (material === "device" || material === "rack") && om.switches;
  /* Read on each render, so it follows the hand behind the change being drawn. */
  const instant = lastInput() === "keyboard";
  const enter = instant ? AT_ONCE : switches ? om.switchIn : spring;
  const leave = instant ? null : switches ? om.switchOut : springOut;

  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const after = useRef<{ token: string } | "input" | null>(null);
  const pressing = useRef(false);
  const hadFocus = useRef(false);

  useEffect(() => {
    const down = () => (pressing.current = true);
    const up = () => (pressing.current = false);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, []);

  /* Focus lands where the removed Tag was, once the Tags have re-rendered. */
  useEffect(() => {
    const target = after.current;
    if (!target) return;
    after.current = null;
    if (target !== "input") {
      const next = buttons.current.get(target.token);
      if (next) return next.focus();
    }
    inputRef.current?.focus();
  });

  const check = (v: string) => (validate ? validate(v) : true);
  const problem = value.map(check).find((verdict) => verdict !== true);
  const invalid = problem !== undefined || ariaInvalid === true || ariaInvalid === "true";
  const full = max !== undefined && value.length >= max;
  const limit = max !== undefined ? `Up to ${inWords(max)}` : "";
  const folded = !focused && value.length > SHOWN_TAGS && problem === undefined;

  function setValue(next: string[]) {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  }

  function commit(text: string) {
    const next = [...value];
    const taken = new Set(next.map((v) => v.toLowerCase()));
    const added: string[] = [];
    let repeat: string | undefined;
    let over = false;
    for (const part of split(text)) {
      if (taken.has(part.toLowerCase())) repeat ??= part;
      else if (max !== undefined && next.length >= max) over = true;
      else {
        next.push(part);
        taken.add(part.toLowerCase());
        added.push(part);
      }
    }
    setDraft("");
    if (added.length) setValue(next);
    const spoken: string[] = [];
    if (added.length) spoken.push(`Added ${added.join(", ")}`);
    const wrong = added.map(check).find((verdict) => verdict !== true);
    if (wrong) spoken.push(wrong);
    if (over || (added.length && max !== undefined && next.length >= max)) spoken.push(limit);
    else if (!added.length && repeat) spoken.push(`${repeat} is already added`);
    if (spoken.length) setSaid(spoken.join(". "));
  }

  /** Removes a Tag. A key moves focus to the next Tag or the input; `input` puts it in the input; `stay` leaves it. */
  function remove(token: string, focus: "stay" | "key" | "input") {
    const at = value.indexOf(token);
    if (at < 0 || disabled) return;
    const next = value.filter((v) => v !== token);
    setValue(next);
    setSaid(`Removed ${token}`);
    if (focus === "key") after.current = next[at] !== undefined ? { token: next[at] } : "input";
    else if (focus === "input") after.current = "input";
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (e.key === "Enter" && draft.trim() !== "") {
      e.preventDefault(); // an empty field still submits its form
      commit(draft);
    } else if (e.key === "Backspace" && el.value === "" && value.length > 0) {
      e.preventDefault();
      const last = value[value.length - 1];
      setValue(value.slice(0, -1));
      setDraft(last);
      setSaid(`Removed ${last}, back in the field to fix`);
    } else if (e.key === "ArrowLeft" && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && el.selectionStart === 0 && el.selectionEnd === 0 && value.length > 0) {
      e.preventDefault();
      buttons.current.get(value[value.length - 1])?.focus();
    }
  }

  function onRemoveKeyDown(e: KeyboardEvent<HTMLButtonElement>, token: string, at: number) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      buttons.current.get(value[Math.max(0, at - 1)])?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (at < value.length - 1) buttons.current.get(value[at + 1])?.focus();
      else inputRef.current?.focus();
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      remove(token, "key");
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text");
    if (!text) return;
    e.preventDefault(); // an input flattens line breaks, so the list is read from the clipboard itself
    const el = e.currentTarget;
    commit(draft.slice(0, el.selectionStart ?? draft.length) + text + draft.slice(el.selectionEnd ?? draft.length));
  }

  /* A press on a remove button keeps focus in the field when it is already there, so an open keyboard stays put. */
  const holdFocus = (e: MouseEvent) => {
    hadFocus.current = fieldRef.current?.contains(document.activeElement) ?? false;
    if (hadFocus.current) e.preventDefault();
  };

  /** Folds once a press that took focus away has finished, or at once. */
  function left() {
    const fold = () => {
      if (!fieldRef.current?.contains(document.activeElement)) setFocused(false);
    };
    if (!pressing.current) return setFocused(false);
    const done = new AbortController();
    const later = () => {
      done.abort();
      window.setTimeout(fold);
    };
    window.addEventListener("pointerup", later, { signal: done.signal });
    window.addEventListener("pointercancel", later, { signal: done.signal });
  }

  const Field = byWorld(material, { press: PressBody, heat: TokenFieldHeatBody, plain: TokenFieldPlainBody });

  const body = (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      <Field
        ref={fieldRef}
        data-depth-part="token-input"
        data-invalid={invalid ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        onMouseDown={(e) => {
          /* A press on the field's own air focuses the input and keeps focus from falling off it. */
          if (disabled || (e.target as HTMLElement).closest("button, input")) return;
          e.preventDefault();
          inputRef.current?.focus();
        }}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return; // moving inside the field
          if (document.activeElement === e.target) return; // the window lost focus, not the field
          if (draft.trim() !== "") commit(draft);
          left();
        }}
      >
        <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {folded ? (
            <span className={"flex h-6 shrink-0 items-center pl-2 " + (disabled ? "text-fg-subtle" : "")}>
              {sentence(inWords(value.length))} added
              <span className="sr-only">: {value.join(", ")}</span>
            </span>
          ) : (
            <ul role="list" aria-labelledby={ariaLabelledBy ?? (label === undefined ? undefined : labelId)} aria-label={label === undefined ? ariaLabel : undefined} className="contents">
              <AnimatePresence initial={false} mode="popLayout" custom={leave}>
                {value.map((token, at) => (
                  <motion.li
                    key={token}
                    layout={switches ? false : "position"}
                    className="group/tag flex max-w-full min-w-0 cursor-default"
                    custom={leave}
                    variants={TAG_MOTION}
                    initial="out"
                    animate="in"
                    exit="gone"
                    transition={enter}
                  >
                    <Tag status={check(token) === true ? undefined : "danger"}>
                      {/* One child, so a world's Tag that boxes its label keeps the × beside the word. A value is
                          someone's text, so Device does not set it in capitals. */}
                      <span className="flex min-w-0 items-center gap-1">
                        <span className={"min-w-0 truncate in-[[data-material=device]]:normal-case in-[[data-material=device]]:tracking-normal " + (disabled ? "text-fg-subtle" : "")}>
                          {token}
                          {check(token) !== true && <span className="sr-only">, needs fixing</span>}
                        </span>
                        {!disabled && (
                          <TagRemove
                            ref={(el) => {
                              if (el) buttons.current.set(token, el);
                              else buttons.current.delete(token);
                            }}
                            aria-label={`Remove ${token}`}
                            tabIndex={-1}
                            onMouseDown={holdFocus}
                            onKeyDown={(e) => onRemoveKeyDown(e, token, at)}
                            onClick={(e) =>
                              /* A finger does not call up the keyboard unless the field had it before the tap, which may
                                 itself have put focus on the ×. */
                              remove(token, e.detail === 0 ? "key" : !coarse || hadFocus.current ? "input" : "stay")
                            }
                          />
                        )}
                      </span>
                    </Tag>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <motion.div layout={switches ? false : "position"} transition={enter} className={"flex flex-1 " + (full || disabled ? "min-w-1" : "min-w-[8ch]")}>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              value={draft}
              disabled={disabled}
              readOnly={full}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label={label === undefined ? ariaLabel : undefined}
              aria-labelledby={ariaLabelledBy}
              aria-invalid={invalid || undefined}
              aria-describedby={[ariaDescribedBy, noteId].filter(Boolean).join(" ")}
              className="box-content h-6 min-w-0 flex-1 bg-transparent pl-2 outline-none disabled:cursor-not-allowed disabled:text-fg-disabled"
              onChange={(e) => {
                const text = e.target.value;
                if (SEPARATOR.test(inserted(draft, text))) return commit(text); // a typed comma, or a drop the browser kept whole
                setDraft(text);
              }}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
            />
          </motion.div>
        </div>
        {name && value.map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
      </Field>
      <p id={noteId} className={"flex min-h-5 items-center gap-2 text-small in-[[data-material=flat]]:px-0.5 " + (problem !== undefined ? "text-danger" : "text-fg-subtle")}>
        {problem !== undefined && <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />}
        <span className="min-w-0">{problem ?? (full ? limit : HINT)}</span>
      </p>
    </div>
  );

  return (
    <div className={"min-w-0 " + className}>
      {label === undefined ? (
        body
      ) : (
        <FieldFrame id={inputId} labelId={labelId} noteId={noteId} label={label} note={undefined} error={undefined} disabled={disabled}>
          {body}
        </FieldFrame>
      )}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </div>
    </div>
  );
}
