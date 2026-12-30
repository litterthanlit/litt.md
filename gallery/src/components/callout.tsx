/**
 * Callout (taste/anatomies.md, Callout): a note in the page flow, such as "Invoices now round after tax" or "Your card
 * expires on 31 January".
 *
 * - Loud: the message, one sentence in ink (`title`).
 * - No box: a status mark on the left, then the words. No surface, no rail, no tinted fill, no coloured border, in any
 *   world. A grey second line (`children`) only when it adds something.
 * - At most one action, a text button on the sentence's line (`action`: its words and what it does): a ghost Button,
 *   words alone until hovered or focused. It is 32px tall under a mouse and 44px on a coarse pointer, as its own box,
 *   with negative margins that give the room back to the line.
 * - Colour: only the mark, in the tone's mark colour; the words stay in ink. Neutral is fg-subtle. A non-neutral tone
 *   also puts hidden text before the sentence ("Warning: "), so colour is never the only signal.
 * - Said once: a warning is a polite status and an error an alert, so a callout that appears after something the person
 *   did is announced as it arrives. A success is a polite status too. Information (neutral) is a note and is not
 *   announced.
 * - `onDismiss` adds a quiet × at the end of the sentence's line, named "Dismiss" and the sentence. The callout does not
 *   hide itself: remove it in the handler. If focus was on it, focus then goes to the next control on the page, or the
 *   one before when there is none after.
 * - Props: `tone`, `title`, `children`, `action`, `onDismiss`, plus the div's own attributes (className, id, aria-*).
 * - One body for every world: there is nothing to draw but a mark and words, and the mark takes the world's own status
 *   tokens. Motion: none. Dismissing just unmounts it.
 */
import { useId, useRef, type HTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/button";
import { CheckCircleIcon, InfoIcon, StatusIcon, WarningIcon, XCircleIcon, XIcon } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";

/** Neutral for information. Success, warning and danger colour the mark (never the words) and add a hidden word before the sentence. */
export type CalloutTone = "neutral" | "success" | "warning" | "danger";

/** The one thing to do about it: a text button at the end of the sentence. */
export type CalloutAction = {
  /** The button's words, such as "Update card". */
  label: string;
  /** What pressing it does. */
  onClick: () => void;
};

const ICON: Record<CalloutTone, ReactNode> = {
  neutral: <InfoIcon />,
  success: <CheckCircleIcon />,
  warning: <WarningIcon />,
  danger: <XCircleIcon />,
};
/** Matte draws a good or a bad end with the marks its states have everywhere else. */
const MATTE_ICON: Record<CalloutTone, ReactNode> = { ...ICON, success: <StatusIcon status="done" />, danger: <StatusIcon status="failed" /> };

const COLOR: Record<CalloutTone, string> = {
  neutral: "text-fg-subtle",
  success: "text-success-mark",
  warning: "text-warning-mark",
  danger: "text-danger-mark",
};

/* What a screen reader hears before the sentence, so the mark's colour is never the only signal. */
const SAID: Record<CalloutTone, string> = { neutral: "", success: "Success: ", warning: "Warning: ", danger: "Error: " };

/* A warning or a success is said politely as it arrives, an error at once; information is a note and is not said. */
const ROLE: Record<CalloutTone, "note" | "status" | "alert"> = { neutral: "note", success: "status", warning: "status", danger: "alert" };

export type CalloutProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
  /** Neutral, the default, is information and is not announced. Success and warning are said politely as they appear, danger at once. Only the mark takes the colour. */
  tone?: CalloutTone;
  /** The message: one sentence, in ink. */
  title: ReactNode;
  /** A grey second line, only when it adds something. */
  children?: ReactNode;
  /** At most one action, a text button on the sentence's line: `{ label: "Update card", onClick }`. */
  action?: CalloutAction;
  /** Shows a quiet × at the end of the line, named "Dismiss" and the sentence, and calls this when it is pressed. Remove the callout in the handler, because it does not hide itself. */
  onDismiss?: () => void;
};

/* The action: a ghost Button, words alone at rest, on the sentence's line. It is 32px tall (44px on a coarse pointer)
   as its own box, and its negative margins give the room back to the line, so the line keeps its height. Its side
   padding is given back too, so where it wraps its words start under the sentence's. */
const ACTION = "-mx-3 px-3! -my-1 align-baseline pointer-coarse:-my-2.5 pointer-coarse:h-control-md";
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Runs the dismissal, then hands focus on if the callout took it away with itself. */
function dismiss(box: HTMLElement | null, onDismiss: () => void) {
  if (!box?.contains(document.activeElement)) return onDismiss();
  const others = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !box.contains(el) && el.checkVisibility({ visibilityProperty: true }));
  const next = others.find((el) => box.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? others[others.length - 1];
  onDismiss();
  requestAnimationFrame(() => {
    if (!box.isConnected && document.activeElement === document.body) next?.focus();
  });
}

/** A note with no box: a status mark, one sentence in ink, an optional grey line, one optional text action, and an optional ×. */
export function Callout({ tone = "neutral", title, children, action, onDismiss, className = "", ...rest }: CalloutProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const box = useRef<HTMLDivElement>(null);
  const quiet = byWorld<"ghost" | "secondary">(useMaterial(), { press: "ghost", plain: "secondary" });
  const icons = byWorld(useMaterial(), { press: ICON, matte: MATTE_ICON });
  return (
    <div ref={box} role={ROLE[tone]} className={"flex items-start gap-2.5 text-body " + className} {...rest}>
      <span aria-hidden="true" className={`flex h-[1lh] shrink-0 items-center [&>svg]:size-4 ${COLOR[tone]}`}>
        {icons[tone]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-fg">
          {SAID[tone] && <span className="sr-only">{SAID[tone]}</span>}
          <span id={titleId}>{title}</span>
          {/* A wide space, not a margin: it is dropped where the action wraps. */}
          {action && <span className="[word-spacing:8px]"> </span>}
          {action && (
            <Button size="sm" variant={quiet} onClick={action.onClick} className={ACTION}>
              {action.label}
            </Button>
          )}
        </p>
        {children && <p className="mt-0.5 text-small text-fg-subtle">{children}</p>}
      </div>
      {onDismiss && (
        <span className="flex h-[1lh] shrink-0 items-center">
          <Button
            icon={<XIcon />}
            size="sm"
            variant="ghost"
            id={`${id}-dismiss`}
            aria-label="Dismiss"
            aria-labelledby={`${id}-dismiss ${titleId}`}
            className="-my-1 -mr-1.5 pointer-coarse:-my-2.5 pointer-coarse:-mr-2.5 pointer-coarse:h-control-md pointer-coarse:w-control-md"
            onClick={() => dismiss(box.current, onDismiss)}
          />
        </span>
      )}
    </div>
  );
}
