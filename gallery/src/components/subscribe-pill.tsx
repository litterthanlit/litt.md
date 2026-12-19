/**
 * SubscribePill, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): join a newsletter or waitlist on one
 * white pill, with an ink submit button that morphs into a self-drawing check on confirmation.
 *
 * - Sibling to Copy button and Ticker: one white pill (bg-surface-1, rounded-pill, h-13 sm:h-15, no edge and nothing
 *   cast) on the grey ground.
 * - Idle: a real email input and a blue submit pill at the end. Submitting a valid address sends the input upward with
 *   no bounce (exit responsive) while the confirmation line rises into place on Flat's expressive spring, and the right
 *   end turns into an ink circle whose check draws itself (strokeDashoffset 1 to 0).
 * - Invalid input: one quiet sentence underneath in text-danger, cleared the moment the person types again.
 * - `rehearse` prop (like CopyButton): plays a silent preview cycle for a self-running tile without calling `onSubscribe`
 *   or speaking to screen readers.
 * - Reduced motion swaps states immediately and shows the check without drawing.
 */
import { useId, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type SubscribePillProps = {
  /** Input placeholder text. Default "you@studio.com". */
  placeholder?: string;
  /** Accessible name for the email field. Default "Email address". */
  label?: string;
  /** Submit pill label. Default "Join". */
  actionLabel?: string;
  /** Confirmation line shown after subscribing. Default "You're on the list". */
  confirmedLabel?: string;
  /** Fires with the trimmed email address when a valid address is submitted. */
  onSubscribe?: (email: string) => void;
  /** Starting confirmed email, for previewing or restoring a subscribed state. */
  defaultEmail?: string | null;
  /** Silent rehearsal step for a self-running gallery tile; leave out in real apps. */
  rehearse?: { step: "idle" | "typing" | "done"; email?: string };
  className?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Flat's subscribe/waitlist pill: one white pill, an email field, an ink button, and an expressive confirmation. */
export function SubscribePill({
  placeholder = "you@studio.com",
  label = "Email address",
  actionLabel = "Join",
  confirmedLabel = "You're on the list",
  onSubscribe,
  defaultEmail = null,
  rehearse,
  className = "",
}: SubscribePillProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const leave = useExit("responsive");
  const draw = useTransition("responsive");

  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState(defaultEmail ?? "");
  const [subscribed, setSubscribed] = useState<string | null>(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [touched, setTouched] = useState(false);

  const rehearsing = !touched && rehearse !== undefined;
  const shownDone = rehearsing ? (rehearse.step === "done" ? (rehearse.email ?? placeholder) : null) : subscribed;
  const shownValue = rehearsing ? (rehearse.step === "typing" ? (rehearse.email ?? placeholder) : "") : value;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const trimmed = value.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Enter a valid email address");
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setSubscribed(trimmed);
    setLive(`${confirmedLabel} with ${trimmed}`);
    onSubscribe?.(trimmed);
  };

  const reset = () => {
    setTouched(true);
    setSubscribed(null);
    setValue("");
    setError(null);
    setLive("Enter another email address");
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <form
        noValidate
        onSubmit={handleSubmit}
        data-depth-part="subscribe-pill"
        data-part="paper"
        className="matter-paper relative flex h-13 w-full min-w-0 items-center gap-2 rounded-pill bg-surface-1 ps-5 pe-1.5 text-fg forced-colors:border @sm:h-15 @sm:ps-6 @sm:pe-2"
      >
        <div className="relative grid h-full min-w-0 flex-1 items-center overflow-hidden">
          <AnimatePresence initial={false}>
            {shownDone ? (
              <motion.div
                key="done"
                initial={reduced ? false : { y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: arrive }}
                exit={{ y: reduced ? 0 : -14, opacity: 0, transition: leave }}
                className="col-start-1 row-start-1 flex min-w-0 items-center"
              >
                <span className="truncate text-body font-label text-fg">{confirmedLabel}</span>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={reduced ? false : { y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: arrive }}
                exit={{ y: reduced ? 0 : -14, opacity: 0, transition: leave }}
                className="col-start-1 row-start-1 flex h-full min-w-0 items-center"
              >
                <label htmlFor={inputId} className="sr-only">
                  {label}
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder={placeholder}
                  value={shownValue}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onFocus={() => setTouched(true)}
                  onChange={(e) => {
                    setTouched(true);
                    setValue(e.target.value);
                    if (error) setError(null);
                  }}
                  className="h-full w-full min-w-0 bg-transparent text-body text-fg placeholder:text-fg-subtle outline-none"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {shownDone ? (
          <button
            type="button"
            data-part="pill"
            aria-label="Subscribe another email"
            onClick={reset}
            className="matter-target relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-pill bg-fg text-canvas transition-transform duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border @sm:size-11 [-webkit-tap-highlight-color:transparent]"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4.5">
              <motion.path
                d="m3 8.5 3.2 3L13 4.5"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={draw}
              />
            </svg>
          </button>
        ) : (
          <button
            type="submit"
            data-part="pill"
            className="matter-target relative inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-fg px-4 text-small font-label text-canvas transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-90 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border @sm:h-11 @sm:px-5 [-webkit-tap-highlight-color:transparent]"
          >
            {actionLabel}
          </button>
        )}
      </form>

      {error && (
        /* status-ok: field error */
        <p id={errorId} role="alert" className="mt-2 px-5 text-caption font-normal text-danger @sm:px-6">
          {error}
        </p>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}
