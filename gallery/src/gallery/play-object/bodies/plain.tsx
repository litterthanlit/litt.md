/**
 * Plain's object, a document (plans/018, Plain's row; proposals/plain.md): a header line, the take on the page itself,
 * and a row of words under it. No frames, fills, shadows or motion.
 *
 * - The chosen word is ink at the heavier weight; the others are grey. Play is a word at the row's end.
 * - DOM puts the controls (selector, then Play) before the screen, and the non-focusable header last, so Tab reaches
 *   slider -> play -> screen while flex order stacks header -> page -> controls.
 */
import { useEffect, useRef } from "react";
import type { PlayObjectBody, PlayObjectBodyProps } from "../body";
import { COMPACT_BOX, COMPACT_SCREEN, SCREEN_HEIGHT } from "../body";

const WORD =
  "matter-target relative inline-flex h-control-sm shrink-0 cursor-pointer items-center px-3 text-small whitespace-nowrap select-none " +
  "pointer-coarse:h-control-md focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

function WordRow({ takes, at, selector, pick, index, className = "" }: Pick<PlayObjectBodyProps, "takes" | "at" | "selector" | "pick" | "index"> & { className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = row.current;
    const on = r?.querySelector<HTMLElement>("[data-chosen]");
    if (!r || !on || r.scrollWidth <= r.clientWidth) return;
    r.scrollTo({ left: on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2 });
  }, [at]);

  return (
    <div ref={row} className={"-mx-3 flex min-w-0 flex-1 items-center overflow-x-auto overscroll-x-contain [scrollbar-width:none] " + className}>
      <button
        {...index}
        aria-label={undefined}
        data-chosen={at === null ? "" : undefined}
        className={
          WORD +
          " " +
          (at === null
            ? "font-title text-fg forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]"
            : "font-normal text-fg-muted hover:text-fg")
        }
      >
        <span className="matter-trim relative">
          Index
        </span>
      </button>
      <div
        {...selector}
        className="flex shrink-0 items-center focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
      >
        {takes.map((t, i) => {
          const active = i === at;
          return (
            <span
              key={t.id}
              aria-hidden="true"
              data-chosen={active ? "" : undefined}
              onClick={() => pick(i)}
              className={
                WORD +
                " " +
                (active
                  ? "font-title text-fg forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]"
                  : "font-normal text-fg-muted hover:text-fg")
              }
            >
              <span className="matter-trim relative">
                {t.title}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function PlayWord({ play }: { play: PlayObjectBodyProps["play"] }) {
  const on = play["aria-pressed"];
  return (
    <button
      {...play}
      className={
        WORD +
        " shrink-0 " +
        (on
          ? "font-title text-fg forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]"
          : "font-normal text-fg-muted hover:text-fg")
      }
    >
      <span className="matter-trim relative">
        Play
      </span>
    </button>
  );
}

function HeaderLine({ readout, className = "" }: Pick<PlayObjectBodyProps, "readout"> & { className?: string }) {
  return (
    <div {...readout.props} className={"flex min-w-0 items-baseline justify-between gap-4 text-small " + className}>
      <span className="min-w-0 truncate font-title text-fg">{readout.title}</span>{" "}
      <span className="shrink-0 font-mono text-caption tabular-nums text-fg-muted">{readout.count}</span>
    </div>
  );
}

function PlainBody({ takes, at, selector, pick, index, play, readout, screen, compact }: PlayObjectBodyProps) {
  if (compact) {
    return (
      <div className={COMPACT_BOX}>
        <div className="grid shrink-0 gap-1 border-b border-line-control px-gutter py-2">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <HeaderLine readout={readout} className="min-w-0 flex-1" />
            <PlayWord play={play} />
          </div>
          <WordRow takes={takes} at={at} selector={selector} pick={pick} index={index} />
        </div>
        {screen}
      </div>
    );
  }
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {/* DOM order: controls (selector -> Play) first, then screen, then non-focusable header line. */}
      <div className="order-3 flex min-w-0 items-center justify-between gap-4">
        <WordRow takes={takes} at={at} selector={selector} pick={pick} index={index} />
        <PlayWord play={play} />
      </div>
      <div className="order-2 flex bg-canvas forced-colors:border">
        {screen}
      </div>
      <HeaderLine readout={readout} className="order-1" />
    </div>
  );
}

export const plain: PlayObjectBody = {
  name: "plain",
  shape: (compact) => (compact ? COMPACT_SCREEN : SCREEN_HEIGHT + " w-full rounded-none"),
  rail: false,
  Body: PlainBody,
};
