/**
 * Poll, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): a question for readers on one white paper, its
 * choices as clean grey pills before voting, and crisp separated share bars once revealed.
 *
 * - One paper on the ground: the question, the rolling vote total, then the choices.
 * - Before voting: choices wait as clean grey bubble pills (rounded-pill, bg-block) with no borders and nothing cast.
 * - Once revealed: each choice opens cleanly on the white paper with its label and tabular percentage on top and a
 *   dedicated 8px pill bar underneath — so bars never cut through text. Your pick is the one bar in full ink (bg-fg)
 *   with a crisp check and title weight; every other share sits in quiet grey on the same expressive spring.
 * - A hand always wins: picking another choice moves your vote at once, and picking yours again takes it back.
 * - Accessibility: native buttons with aria-pressed, each naming its share once revealed, a polite live line on every
 *   change, and real borders under forced colors.
 */
import { useId, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { CheckIcon } from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { useMotionDial, useTransition } from "@/motion";

/** One choice in a Poll. */
export type PollOption = {
  /** Stable identifier returned to onVote. */
  id: string;
  /** The choice's label in plain sentence case. */
  label: string;
  /** Starting votes for this choice before the current reader votes. */
  votes: number;
};

export type PollProps = {
  /** The question asked of the reader. */
  question: ReactNode;
  /** Two to six choices. */
  options: PollOption[];
  /** Controlled picked option id, or null when the reader has not voted yet. */
  value?: string | null;
  /** Initial picked option id when uncontrolled. */
  defaultValue?: string | null;
  /** Called when the reader picks a choice, or clears their vote (null). */
  onVote?: (id: string | null) => void;
  /** Show the shares before the reader votes. Defaults to false (revealed on pick). */
  showResults?: boolean;
  /** Show the total votes as the standing figure under the question. Defaults to true; off, the total is a quiet line. */
  showFigure?: boolean;
  /** Optional short note under the poll, such as when it closes. */
  note?: ReactNode;
  /** Extra classes on the root element. */
  className?: string;
};

/** A question for readers: clean pills before voting, and crisp separated share bars with your pick in ink once voted. */
export function Poll({
  question,
  options,
  value,
  defaultValue = null,
  onVote,
  showResults = false,
  showFigure = true,
  note,
  className = "",
}: PollProps) {
  const headingId = useId();
  const [inner, setInner] = useState<string | null>(defaultValue);
  const [status, setStatus] = useState("");
  const picked = value !== undefined ? value : inner;
  const revealed = showResults || picked !== null;
  const spring = useTransition("expressive");
  const { reduced } = useMotionDial();

  const counts = options.map((o) => o.votes + (picked === o.id ? 1 : 0));
  const total = counts.reduce((sum, n) => sum + n, 0);
  const votesWord = total === 1 ? "vote" : "votes";

  const choose = (o: PollOption) => {
    const next = picked === o.id ? null : o.id;
    if (value === undefined) setInner(next);
    onVote?.(next);
    if (next === null) {
      setStatus(`Removed your vote for ${o.label}.`);
    } else {
      const nextTotal = options.reduce((sum, item) => sum + item.votes + (item.id === next ? 1 : 0), 0);
      const mine = o.votes + 1;
      const pct = nextTotal > 0 ? Math.round((mine / nextTotal) * 100) : 0;
      setStatus(`Voted for ${o.label}, ${pct}%, ${mine} ${mine === 1 ? "vote" : "votes"}.`);
    }
  };

  return (
    <div
      data-depth-part="poll"
      data-part="paper"
      className={
        "matter-paper grid w-full min-w-0 gap-4 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border in-[.flat-stage]:gap-3.5 in-[.flat-stage]:p-4 " +
        className
      }
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p id={headingId} data-part="lettering" className="min-w-0 text-body font-title text-fg">
          {question}
        </p>
        {showFigure ? (
          <p className="flex shrink-0 items-baseline gap-1.5 text-fg">
            <span data-part="figure" className="text-figure leading-none tabular-nums">
              <RollingNumber value={total} />
            </span>
            <span data-part="lettering" className="text-caption font-normal text-fg-muted">
              {votesWord}
            </span>
          </p>
        ) : (
          <p data-part="lettering" className="shrink-0 text-small tabular-nums text-fg-muted">
            <RollingNumber value={total} /> {votesWord}
          </p>
        )}
      </header>

      <div role="group" aria-labelledby={headingId} className={revealed ? "grid gap-1.5" : "grid gap-2"}>
        {options.map((o, i) => {
          const count = counts[i]!;
          const share = total > 0 ? count / total : 0;
          const pct = Math.round(share * 100);
          const isPicked = picked === o.id;

          if (!revealed) {
            return (
              <button
                key={o.id}
                type="button"
                data-part="pill"
                aria-pressed={false}
                onClick={() => choose(o)}
                className="matter-target relative flex min-h-control-md w-full cursor-pointer items-center justify-between gap-3 rounded-pill bg-block px-4 py-2 text-left text-small font-normal text-fg select-none transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border forced-colors:border-[ButtonBorder] [-webkit-tap-highlight-color:transparent]"
              >
                <span className="min-w-0 truncate">{o.label}</span>
              </button>
            );
          }

          return (
            <button
              key={o.id}
              type="button"
              data-part="pill"
              aria-pressed={isPicked}
              onClick={() => choose(o)}
              className={
                "matter-target relative -mx-2 grid w-[calc(100%+1rem)] cursor-pointer gap-1.5 rounded-surface px-2 py-2 text-left select-none " +
                "transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-block motion-safe:active:scale-[var(--press-scale)] [-webkit-tap-highlight-color:transparent] " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                (isPicked
                  ? "forced-colors:border-2 forced-colors:border-[Highlight]"
                  : "forced-colors:border forced-colors:border-[ButtonBorder]")
              }
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className={"min-w-0 truncate text-small " + (isPicked ? "font-label text-fg" : "font-normal text-fg-muted")}>
                    {o.label}
                  </span>
                  {isPicked && (
                    <span
                      aria-hidden="true"
                      data-part="circle"
                      className="inline-flex shrink-0 items-center justify-center text-fg"
                    >
                      <CheckIcon size={13} />
                    </span>
                  )}
                </span>
                <span className={"shrink-0 text-small tabular-nums " + (isPicked ? "font-label text-fg" : "font-normal text-fg-muted")}>
                  {pct}%
                  <span className="sr-only">
                    {", "}
                    {count} {count === 1 ? "vote" : "votes"}
                  </span>
                </span>
              </span>

              <span aria-hidden="true" className="relative block h-2 w-full overflow-hidden rounded-pill bg-block">
                <motion.span
                  data-part="bubble"
                  initial={reduced ? false : { clipPath: "inset(0 100% 0 0 round 999px)" }}
                  animate={{ clipPath: `inset(0 ${((1 - Math.max(0.03, share)) * 100).toFixed(2)}% 0 0 round 999px)` }}
                  transition={spring}
                  className={
                    "block size-full transition-colors duration-(--dur-instant) ease-matter " +
                    (isPicked ? "bg-fg" : "bg-[color-mix(in_oklab,var(--fg)_26%,transparent)]")
                  }
                />
              </span>
            </button>
          );
        })}
      </div>

      {note && (
        <p data-part="lettering" className="text-small text-fg-muted">
          {note}
        </p>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </div>
  );
}
