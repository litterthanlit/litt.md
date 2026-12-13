/**
 * Ticker, the Device body (after the components repo's ticker, in its player): notifications as one line on an LCD,
 * each typed in behind a block cursor as it arrives, with the count printed on the plate and two keys to step back and
 * on through the queue.
 *
 * - The LCD (`data-part="lcd"`): smoked glass, the message in the field's ink at the reading size. A warning or an
 *   alert leads with a chip (`data-part="chip"`) that says Heads up or Alert, so the tone is a word, never a colour.
 *   With nothing to say it reads "You're all caught up" in the dim ink.
 * - A new message types on at 42 characters a second behind a block cursor, the line holding its end in view while it
 *   types; it stays two seconds and a little per character, then the next in the queue takes its place. A long one
 *   then shows from its start, cut with an ellipsis. The last message rests on the line.
 * - Messages already there when it mounts show whole, at once: nothing moves on load (R4). It moves only when the app
 *   gives it a message.
 * - A hand holds it: hover, focus or a press pauses the typing and the dwell. On the line ← and → step through the
 *   queue, Home and End go to its ends; the two keys do the same.
 * - Under reduced motion nothing types: each message shows whole.
 * - Semantics: a group named Notifications, described by the current message in full; each new message is said once
 *   in a polite status. The typing itself is hidden from a screen reader.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useMotionDial } from "@/motion";
import { TONE_WORDS, type TickerProps } from "@/components/ticker";

const TYPE_RATE = 42;
const DWELL = 2000;
const PER_CHAR = 40;

const KEY =
  "matter-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-control bg-block text-fg shadow-(--key-lift) select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] disabled:cursor-default disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border";

function Chevron({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={back ? "M10 4l-4 4 4 4" : "M6 4l4 4-4 4"} />
    </svg>
  );
}

/** Device's ticker: one LCD line typing each notification, a count and two keys. */
export function TickerDeviceBody({ messages, label = "Notifications", emptyLabel = "You're all caught up", className = "" }: TickerProps) {
  const { reduced } = useMotionDial();
  const descId = useId();
  const [at, setAt] = useState(Math.max(0, messages.length - 1));
  const [typed, setTyped] = useState<number>(Infinity);
  const [held, setHeld] = useState(false);
  const [said, setSaid] = useState("");
  const seen = useRef(new Set(messages.map((m) => m.id)));
  const queue = useRef<number[]>([]);

  /* A message the line has not seen joins the queue; the first of them starts typing. */
  useEffect(() => {
    const fresh = messages.map((m, i) => ({ m, i })).filter(({ m }) => !seen.current.has(m.id));
    if (!fresh.length) return;
    for (const { m, i } of fresh) {
      seen.current.add(m.id);
      queue.current.push(i);
    }
    const last = fresh[fresh.length - 1]!.m;
    setSaid(`${TONE_WORDS[last.tone ?? "info"] ? TONE_WORDS[last.tone ?? "info"] + ": " : ""}${last.text}`);
    if (typed === Infinity && queue.current.length === fresh.length) {
      const next = queue.current.shift()!;
      setAt(next);
      setTyped(reduced ? Infinity : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const msg = messages[at];
  const text = msg?.text ?? "";
  const typing = typed < text.length;

  /* One timer at a time: the next character, or the dwell before the next queued message. */
  useEffect(() => {
    if (held || !msg) return;
    if (typing) {
      const id = window.setTimeout(() => setTyped((n) => n + 1), 1000 / TYPE_RATE);
      return () => window.clearTimeout(id);
    }
    if (!queue.current.length) {
      if (typed !== Infinity) setTyped(Infinity);
      return;
    }
    const id = window.setTimeout(() => {
      const next = queue.current.shift()!;
      setAt(next);
      setTyped(reduced ? Infinity : 0);
    }, DWELL + text.length * PER_CHAR);
    return () => window.clearTimeout(id);
  }, [held, msg, typing, typed, text.length, reduced]);

  const go = (i: number) => {
    if (!messages.length) return;
    queue.current = [];
    setAt(Math.max(0, Math.min(messages.length - 1, i)));
    setTyped(Infinity);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: messages.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  const tone = msg?.tone ?? "info";
  const word = TONE_WORDS[tone];
  const full = msg ? `Notification ${at + 1} of ${messages.length}: ${word ? word + ": " : ""}${text}` : emptyLabel;
  const shown = typed === Infinity ? text : text.slice(0, typed);

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={descId}
      tabIndex={0}
      data-body="device"
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={"flex w-full max-w-130 min-w-0 items-center gap-2 rounded-well outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus " + className}
    >
      <span id={descId} className="sr-only">
        {full}
      </span>
      <div data-part="lcd" aria-hidden="true" className="flex h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-control [background:var(--lcd)] px-3 text-field-ink shadow-(--lcd-edge)">
        {word && (
          <span data-part="chip" className="shrink-0 rounded-control bg-chip px-1.5 py-0.5 text-caption font-title text-chip-ink [text-transform:var(--label-case)]">
            {word}
          </span>
        )}
        <span className={"flex min-w-0 flex-1 overflow-hidden whitespace-nowrap " + (typing ? "justify-end" : "justify-start")}>
          <span className={"text-small " + (msg ? (typing ? "" : "truncate") : "text-field-ink-subtle")}>{msg ? shown : emptyLabel}</span>
          {typing && <span className="ml-px inline-block h-4 w-2 shrink-0 self-center bg-field-ink" />}
        </span>
      </div>
      {messages.length > 0 && (
        <span aria-hidden="true" className="shrink-0 px-1 text-caption text-fg-muted tabular-nums">
          {at + 1} / {messages.length}
        </span>
      )}
      <button type="button" data-part="key" aria-label="Previous notification" tabIndex={-1} disabled={at <= 0} onClick={() => go(at - 1)} className={KEY}>
        <Chevron back />
      </button>
      <button type="button" data-part="key" aria-label="Next notification" tabIndex={-1} disabled={at >= messages.length - 1} onClick={() => go(at + 1)} className={KEY}>
        <Chevron />
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
