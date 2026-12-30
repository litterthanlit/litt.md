/**
 * Calendar, Device's pieces (material.md, 8): the days you chose are one groove with a key at each end.
 *
 * - A chosen day is an ink key (--fg, its skirt, `data-part="key"`) sitting in a groove (`data-part="slot"`: --tray,
 *   --tray-shade). A range is one groove through its weeks, round at its two real ends and nearly square where a week
 *   breaks it, with a key at each end. A single day is one key in one short groove.
 * - Drag a key and the groove follows it; the value changes when you let go. A tap and the arrow keys pick as ever. A
 *   held key sinks and its light comes on round it (`data-part="light"`).
 * - A range says itself above the month in large words with its count of days, and follows the drag.
 * - Today has a small dot under its number, not a ring.
 * - Forced colors gives the groove a border and the key a highlight.
 */
import { motion } from "motion/react";
import { useTransition } from "@/motion";

/** One week's stretch of the groove, from its first chosen column to its last. */
function Groove({ from, to, first, last }: { from: number; to: number; first: boolean; last: boolean }) {
  const end = "var(--radius-control)";
  const wrap = "calc(var(--radius-control) - 6px)";
  return (
    <span
      aria-hidden="true"
      data-part="slot"
      className="pointer-events-none absolute inset-y-0.5 bg-tray shadow-(--tray-shade) forced-colors:border"
      style={{ left: `${(from / 7) * 100}%`, width: `${((to - from + 1) / 7) * 100}%`, borderRadius: `${first ? end : wrap} ${last ? end : wrap} ${last ? end : wrap} ${first ? end : wrap}` }}
    />
  );
}

/** The key on a chosen day. It slides to where it is put, carrying its number. */
function DayKey({ id, number, held }: { id: string; number: string; held: boolean }) {
  const slide = useTransition("responsive");
  return (
    <motion.span layoutId={id} transition={slide} aria-hidden="true" className="absolute inset-x-1 top-1 bottom-1.5 z-1">
      {held && <span data-part="light" className="absolute inset-0 translate-y-(--press-depth) rounded-[calc(var(--radius-control)-2px)] shadow-[0_0_0_2px_var(--accent),0_0_0.75em_var(--accent)]" />}
      {/* The skirt, as Device's button draws it: the face's own shape, darker and a step down. */}
      {!held && <span className="absolute inset-0 translate-y-(--press-depth) rounded-[calc(var(--radius-control)-2px)] bg-[color-mix(in_oklab,black_42%,var(--fg))] forced-colors:hidden" />}
      <span
        data-part="key"
        className={
          "relative grid size-full place-items-center rounded-[calc(var(--radius-control)-2px)] bg-fg font-title text-canvas transition-[translate] duration-(--dur-instant) ease-matter " +
          "forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" +
          (held ? " translate-y-(--press-depth)" : "")
        }
      >
        {number}
      </span>
    </motion.span>
  );
}

/** A range in words and its length, over the month. */
function SpanWords({ words, days }: { words: string; days: number }) {
  return (
    <p aria-hidden="true" className="flex items-baseline justify-between gap-3">
      <span className="text-h1 font-label text-fg">{words}</span>
      <span className="shrink-0 text-small text-fg-muted tabular-nums">
        {days} {days === 1 ? "day" : "days"}
      </span>
    </p>
  );
}

/** What the Calendar draws with in Device. */
export const CALENDAR_DEVICE = { Groove, DayKey, SpanWords };
