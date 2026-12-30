/**
 * Form: how fields, groups and a submit make a page (anatomies.md, "Form").
 *
 * - Loud: the submit, the one accent. Make it a primary Button. One column at every width: labels above fields, no
 *   card and no second column, so the reading order is the order on screen.
 * - Form is a real <form noValidate>. It prevents the browser's submit and hands your onSubmit the form's data. What
 *   you return is what the form says at its top: the problems, the words that say it worked, or nothing.
 * - Problems: the danger mark, how many in words ("Three things to fix") and one link per problem. No panel, no edge,
 *   no box. Focus moves to the list, which is how it is read out, so it is not a live region. A link moves focus to its
 *   field and scrolls it into view, and never changes the address, so it is safe in an app that routes by hash.
 *   The list goes once every field it names has lost its error (aria-invalid), and not one problem at a time, so the
 *   page moves once. A problem on something that was never marked stays until the next submit.
 * - Worked: the words take the list's place with the success mark, and focus moves there.
 * - While onSubmit's promise is pending the form is aria-busy and a second submit does nothing.
 * - A late answer never takes the page from someone who has moved on. If they typed, moved focus or scrolled away while
 *   it was on its way, the answer shows at the top and is said politely, and focus and scroll stay with them.
 * - A form inside this one in React but not on the page, such as one in a Dialog, submits on its own.
 * - Fields draw their own errors. Keep the same list in state and pass each field its error.
 * - FormSection is a heading with a hairline above it, its grey line and its fields. Fieldset groups fields under a grey
 *   legend with no frame; with rows it is a list of switches with a hairline between rows. FormActions is the row of
 *   buttons, submit first.
 * - Matte: a form with a submit sits on one white sheet (tokens.css, .matter-sheet), and its FormActions is the sheet's
 *   footer under a hairline, Cancel then the submit at the right. A form already on a card or a dialog draws no sheet,
 *   and there too the submit is last, at the right; where the buttons stack, the submit is on top. The order is changed
 *   in the document, so Tab and a screen reader meet the buttons as they are drawn.
 * - Optional fields are the ones to mark, in their label's words, and there are no asterisks.
 * - Nothing animates: what a submit answers appears at once.
 * - Nothing here validates. Your code decides what is wrong and returns it.
 */
import { Children, Fragment, cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { CheckCircleIcon, StatusIcon, XCircleIcon } from "@/components/icons";
import { FieldErrorWords } from "@/components/input";
import { byWorld, useMaterial } from "@/motion";
import { inWords, sentence } from "@/motion/words";

/* ------------------------------------------------------------------ focus helpers */

/* What can take focus. A disabled control cannot, so it is left out. */
const FOCUSABLE =
  "input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex='-1'])";

/* Keep the focused control clear of a sticky header and the screen's edge. Scrolls only when it has to. */
const EDGE = 96;

/* How far the page has to move under someone, in px, to count as having scrolled away. */
const MOVED = 24;

function focusElement(el: HTMLElement) {
  el.focus({ preventScroll: true });
  const { top, bottom } = el.getBoundingClientRect();
  if (top < EDGE || bottom > window.innerHeight - EDGE) el.scrollIntoView({ block: "center", behavior: "instant" });
}

/* Focus the element with this id, or its first focusable child when the id sits on a wrapper such as a fieldset. */
function focusById(id: string) {
  const el = document.getElementById(id);
  const target = el?.matches(FOCUSABLE) ? el : el?.querySelector<HTMLElement>(FOCUSABLE);
  if (target) focusElement(target);
}

/**
 * Moves focus to the first control marked aria-invalid inside a form, and scrolls it into view when it is out of sight.
 * For a plain <form> of your own, such as a two-field sign-in, where each error sits right under its field. Form does
 * not need it. Call it after the errors have rendered, such as in an effect.
 *
 * @param form The form, or any element that holds the fields. It does nothing for null or when no field is invalid.
 */
export function focusFirstInvalid(form: HTMLElement | null) {
  const el = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (el) focusElement(el);
}

/* ------------------------------------------------------------------ what a submit says */

export type FormError = {
  /** The id of the control to go to: the input, textarea or button. An id on a wrapper works too, and its first control gets focus. */
  id: string;
  /** What is wrong and how to fix it, the same words the field shows under itself. It is the link's text. */
  message: ReactNode;
};

/* A field that says it is wrong. A Fieldset says it with data-invalid. */
const WRONG = '[aria-invalid="true"], [data-invalid]';

/** What a submit answers: the problems, the words that say it worked ("Address saved."), or nothing. */
export type FormResult = FormError[] | string | void;

const link =
  "inline-flex min-h-6 items-center rounded-control text-fg underline underline-offset-4 pointer-coarse:min-h-11 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const saidOf = (answer: FormError[] | string) =>
  typeof answer === "string" ? answer : `${sentence(inWords(answer.length))} ${answer.length === 1 ? "thing" : "things"} to fix`;

/* Matte's are the filled marks its fields use for an error. */
const MARKS = {
  press: { worked: <CheckCircleIcon />, wrong: <XCircleIcon /> },
  matte: { worked: <StatusIcon status="done" />, wrong: <StatusIcon status="failed" /> },
};

/* The list of problems, or the words that say it worked: a mark and words on the page, focusable so focus can read it out.
   No ring of its own: it is not a control, and a ring around it would draw the box the anatomy leaves out. */
function Answer({ answer, ref }: { answer: FormError[] | string; ref: Ref<HTMLDivElement> }) {
  const id = useId();
  const worked = typeof answer === "string";
  const mark = byWorld(useMaterial(), MARKS);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby={id}
      className="flex items-start gap-2.5 text-body outline-none"
    >
      {/* The mark takes the first line's height, so it centres on the words beside it. */}
      <span aria-hidden="true" className={"flex h-[1lh] shrink-0 items-center " + (worked ? "text-success-mark" : "text-danger-mark")}>
        {worked ? mark.worked : mark.wrong}
      </span>
      <div className="min-w-0 flex-1">
        <p id={id} className={worked ? "text-fg" : "font-title text-fg"}>
          {saidOf(answer)}
        </p>
        {!worked && (
          <ul role="list" aria-labelledby={id} className="m-0 list-disc pt-1 pl-4">
            {answer.map((problem) => (
              <li key={problem.id}>
                {/* The href names the field for a screen reader's link list. The click moves focus by hand, because the hash belongs to the router. */}
                <a
                  href={`#${problem.id}`}
                  className={link}
                  onClick={(event) => {
                    event.preventDefault();
                    focusById(problem.id);
                  }}
                >
                  {problem.message}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ form */

export type FormProps = {
  /**
   * Called on each submit with the form's data, the pressed button's name and value included. Return the problems, or the words that say it worked, or nothing, now
   * or as a promise. While a promise is pending the form is aria-busy and a second submit does nothing.
   */
  onSubmit: (data: FormData) => FormResult | Promise<FormResult>;
  /** Sections, fields and the submit, in the order they are filled in. They sit in one column. */
  children: ReactNode;
  /** The id of the form element. */
  id?: string;
  /** Extra classes for the form, such as a width. */
  className?: string;
  /** Names the form, which makes it a landmark. */
  "aria-label"?: string;
  /** Names the form from a heading of your own. */
  "aria-labelledby"?: string;
};

/** A form in one column that says after a submit what to fix, or that it worked. */
export function Form({ onSubmit, children, className = "", ...rest }: FormProps) {
  const [answer, setAnswer] = useState<{ said: FormError[] | string; quiet: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const typed = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const own = useRef<HTMLFormElement>(null);

  /* A new object on every submit, so the same problems twice still take focus twice. */
  useEffect(() => {
    if (answer && !answer.quiet && top.current) focusElement(top.current);
  }, [answer]);

  /* Your code owns the errors, so the form watches its fields for them to go. */
  useEffect(() => {
    const form = own.current;
    if (!answer || typeof answer.said === "string" || !form) return;
    const problems = answer.said;
    const marked = new Set<string>();
    const look = () => {
      let left = 0;
      for (const { id } of problems) {
        const field = document.getElementById(id);
        const wrong = !!field && (field.matches(WRONG) || !!field.querySelector(WRONG));
        if (wrong) marked.add(id);
        if (wrong || !marked.has(id)) left++;
      }
      /* Never from under someone who is in the list. */
      if (!left && !top.current?.contains(document.activeElement)) setAnswer(null);
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-invalid", "data-invalid"] });
    return () => watch.disconnect();
  }, [answer]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (event.target !== form) return; // a form in a portal, whose submit bubbles through React and not the page
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    typed.current = false;
    try {
      const result = onSubmit(new FormData(form, (event.nativeEvent as SubmitEvent).submitter));
      const late = result instanceof Promise;
      if (late) {
        setAnswer(null);
        setBusy(true);
      }
      const focused = document.activeElement;
      const { top: y } = form.getBoundingClientRect();
      const said = await result;
      /* Focus on the page itself is a submit button that was disabled for the wait. */
      const stayed = [focused, document.body].includes(document.activeElement) && !typed.current && Math.abs(form.getBoundingClientRect().top - y) < MOVED;
      setAnswer(said?.length ? { said, quiet: late && !stayed } : null);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <form
      {...rest}
      ref={own}
      noValidate
      aria-busy={busy || undefined}
      /* Counted here, not with :only-of-type, which makes the browser restyle a whole page whenever a menu is added to it. */
      data-sections={Children.toArray(children).filter((c) => isValidElement(c) && c.type === FormSection).length > 1 ? "many" : undefined}
      onSubmit={submit}
      onInput={() => (typed.current = true)}
      className={"matter-sheet grid w-full grid-cols-[minmax(0,1fr)] content-start gap-4 " + className}
    >
      <p role="status" className="sr-only">
        {answer?.quiet && saidOf(answer.said)}
      </p>
      {answer && <Answer ref={top} answer={answer.said} />}
      {children}
    </form>
  );
}

/* ------------------------------------------------------------------ section */

export type FormSectionProps = {
  /** The section's name, at the body size and the title weight. In Matte 24px, or 18px where a Form holds several. */
  title: ReactNode;
  /** One grey line under the title. Leave it out unless it says something the title and the fields do not. */
  description?: ReactNode;
  /**
   * The title's heading level. 2 for a form that is the page; 3 or 4 when the form sits under a heading of its own,
   * such as a card's or a dialog's, so the page's outline stays in order. It looks the same at every level.
   */
  headingLevel?: 2 | 3 | 4;
  /** The section's fields, in one column. */
  children: ReactNode;
};

/* Matte: a form's one headline is 24px. A form of several sections has several, so each steps down to 18px. */
const MATTE_TITLE =
  "in-[[data-material=matte]]:text-h2 in-[[data-material=matte]]:in-data-[sections=many]:text-[length:var(--matte-section-size)] in-[[data-material=matte]]:in-data-[sections=many]:leading-6";

/** A heading with a hairline above it, its grey line, then its fields. */
export function FormSection({ title, description, headingLevel = 2, children }: FormSectionProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    /* A section after a section takes more air than the fields do, so the parting reads before the hairline. */
    <section aria-labelledby={titleId} className="grid grid-cols-[minmax(0,1fr)] content-start gap-4 border-t border-line in-[[data-material=plain]]:border-transparent pt-4 [section+&]:mt-4">
      <div className="grid gap-0.5 in-[[data-material=matte]]:gap-1 in-[[data-material=matte]]:pb-1">
        <Heading id={titleId} className={"text-body font-title text-fg in-[[data-material=matte]]:text-balance " + MATTE_TITLE}>
          {title}
        </Heading>
        {description && <p className="text-pretty text-small text-fg-subtle">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ fieldset */

export type FieldsetProps = {
  /** The group's name, in grey above the controls, and read out with each one. */
  legend: ReactNode;
  /** One grey line under the legend that says what the group is for. It is linked to the fieldset with aria-describedby. */
  description?: ReactNode;
  /** What is wrong with the group as a whole: a mark and words under it, linked to the fieldset. Say how to fix it. */
  error?: ReactNode;
  /** The children are rows with their own padding, such as Switches: they sit flush, with a hairline between one and the next. */
  rows?: boolean;
  /** The controls, in one column. */
  children: ReactNode;
  /** Disables every control in the group, through the fieldset. */
  disabled?: boolean;
  /** Extra classes for the fieldset. */
  className?: string;
};

/**
 * Related fields under one grey legend with no frame, such as an invoice address. For checkboxes or radios use
 * CheckboxGroup or RadioGroup, which are fieldsets already.
 */
export function Fieldset({ legend, description, error, rows = false, children, disabled, className = "" }: FieldsetProps) {
  const id = useId();
  const describedBy = [description ? `${id}-description` : undefined, error ? `${id}-error` : undefined].filter(Boolean).join(" ");
  return (
    <fieldset disabled={disabled} data-invalid={error ? "" : undefined} aria-describedby={describedBy || undefined} className={"my-2 min-w-0 border-0 p-0 first:mt-0 last:mb-0 " + className}>
      <legend className={"p-0 text-small " + (description ? "mb-1 " : "mb-3 ") + (disabled ? "text-fg-disabled" : "text-fg-muted")}>{legend}</legend>
      {description && (
        <p id={`${id}-description`} className={"mb-3 text-small " + (disabled ? "text-fg-disabled" : "text-fg-subtle")}>
          {description}
        </p>
      )}
      <div className={"grid grid-cols-[minmax(0,1fr)] " + (rows ? "divide-y divide-line" : "gap-4")}>{children}</div>
      {error && (
        /* status-ok: field error */
        <p id={`${id}-error`} className="mt-2 flex items-center gap-2 text-small text-danger">
          <FieldErrorWords mark>{error}</FieldErrorWords>
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ actions */

export type FormActionsProps = {
  /** The buttons, submit first. Make the submit a primary Button and Cancel a ghost Button. */
  children: ReactNode;
};

/* The buttons as one list, so a fragment around them does not keep them in their old order. */
function buttons(children: ReactNode, key = ""): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child];
    const own = key + child.key;
    return child.type === Fragment ? buttons(child.props.children, own) : [cloneElement(child, { key: own })];
  });
}

/** The row of buttons under a form, submit first. Below 640px they stack at full width with the submit on top. */
export function FormActions({ children }: FormActionsProps) {
  const matte = useMaterial() === "matte";
  const row = useRef<HTMLDivElement>(null);
  const [submitLast, setSubmitLast] = useState(true);
  /* Which way the row runs is the stylesheet's call (it stacks on a phone, except in a sheet's footer), so read it
     there: in a row the submit goes last, in a stack it stays on top. Reordered in the document and not with CSS, so
     Tab follows what is on screen. */
  useLayoutEffect(() => {
    if (!matte) return;
    const wide = window.matchMedia("(min-width: 40rem)");
    const read = () => setSubmitLast(row.current !== null && getComputedStyle(row.current).flexDirection === "row");
    read();
    wide.addEventListener("change", read);
    return () => wide.removeEventListener("change", read);
  }, [matte]);
  return (
    <div ref={row} data-form-actions="" className={"flex gap-(--control-group-gap) max-sm:flex-col [section+&]:mt-4" + (matte ? " justify-end" : "")}>
      {matte && submitLast ? buttons(children).reverse() : matte ? buttons(children) : children}
    </div>
  );
}
