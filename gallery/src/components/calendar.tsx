/**
 * Calendar, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): book a day and a timeslot on one white paper.
 *
 * - Days are circles on a 7-column grid: unavailable days are quiet and disabled, open days are the ink on paper,
 *   today (when not chosen) sits in the grey bubble (no dot), and the chosen day is a filled circle.
 * - Timeslots sit beside the month at @md and up (under it on a narrow stage or phone): a single highlighted choice, swapping in on Flat's responsive spring when the day changes.
 * - Confirming turns the paper into the booked confirmation on Flat's expressive spring: one standing figure for the
 *   booked day and time, and a Change time pill to edit.
 * - Native roles and keyboard: role="grid" with one tab stop and arrow keys across days (PageUp/PageDown change month);
 *   timeslots are a radiogroup with arrow keys. Reduced motion lands everything at once.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useExit, useMotionDial, useTransition } from "@/motion";
import { CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";

export type CalendarDay = {
  /** ISO date, YYYY-MM-DD (e.g. "2026-11-19"). */
  date: string;
  /** Open timeslots on this day, in order (e.g. ["09:30", "11:00", "14:00"]). Empty means unavailable. */
  slots: string[];
};

export type CalendarBooking = {
  /** Booked ISO date, YYYY-MM-DD. */
  date: string;
  /** Booked timeslot label, e.g. "11:00". */
  slot: string;
};

export type CalendarProps = {
  /** What is being booked, e.g. "Portfolio chat". */
  title?: string;
  /** Quiet detail beside or under the title, e.g. "20 min · Video". */
  detail?: string;
  /** Days with open slots. Dates absent or with no slots are unavailable. */
  availability: CalendarDay[];
  /** Today's ISO date (YYYY-MM-DD), marked in the grey bubble when unselected. */
  today?: string;
  /** Controlled chosen day (YYYY-MM-DD). */
  day?: string;
  /** Starting chosen day (YYYY-MM-DD). Defaults to the first open day. */
  defaultDay?: string;
  /** Fires when the person picks a day. */
  onDayChange?: (date: string) => void;
  /** Controlled chosen timeslot label, or null. */
  slot?: string | null;
  /** Starting chosen timeslot label, or null. */
  defaultSlot?: string | null;
  /** Fires when the person picks a timeslot. */
  onSlotChange?: (slot: string | null) => void;
  /** Fires when the person confirms the booking. */
  onBook?: (booking: CalendarBooking) => void;
  /** Starting confirmed booking, for previewing or restoring a booked state. */
  defaultBooked?: CalendarBooking | null;
  /** Label for the confirm button. Default "Book". */
  actionLabel?: string;
  className?: string;
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type YM = { year: number; month: number }; // month is 0-indexed

function parseIso(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addDays(iso: string, delta: number): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const d = new Date(Date.UTC(p.year, p.month, p.day + delta));
  return toIso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function shiftMonth({ year, month }: YM, by: number): YM {
  const d = new Date(Date.UTC(year, month + by, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

function formatDayShort(iso: string): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const d = new Date(Date.UTC(p.year, p.month, p.day));
  return `${DAYS_SHORT[d.getUTCDay()]} ${p.day} ${MONTHS_SHORT[p.month]}`;
}

function formatDayLong(iso: string): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const d = new Date(Date.UTC(p.year, p.month, p.day));
  return `${DAYS_SHORT[d.getUTCDay()]}, ${p.day} ${MONTHS[p.month]} ${p.year}`;
}

/** Build the Monday-first weeks of a month (4 to 6 rows, 7 cells each; null outside the month). */
function monthWeeks({ year, month }: YM): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(toIso(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

const CIRCLE_NAV =
  "matter-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill bg-block text-fg " +
  "transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) " +
  "motion-safe:active:scale-[var(--press-scale)] disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]";

/** Flat's booking calendar: pick an open day, pick a timeslot, confirm on one white paper. */
export function Calendar({
  title = "Portfolio chat",
  detail = "20 min · Video",
  availability,
  today,
  day: controlledDay,
  defaultDay,
  onDayChange,
  slot: controlledSlot,
  defaultSlot = null,
  onSlotChange,
  onBook,
  defaultBooked = null,
  actionLabel = "Book",
  className = "",
}: CalendarProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const swap = useTransition("responsive");
  const leave = useExit("responsive");
  const headingId = useId();
  const slotsLabelId = useId();

  const byDate = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const item of availability) {
      if (item.slots.length > 0) map.set(item.date, item.slots);
    }
    return map;
  }, [availability]);

  const firstOpen = useMemo(() => availability.find((d) => d.slots.length > 0)?.date ?? today ?? "2026-11-19", [availability, today]);

  const [ownDay, setOwnDay] = useState<string>(() => defaultDay ?? firstOpen);
  const selectedDay = controlledDay ?? ownDay;

  const [ownSlot, setOwnSlot] = useState<string | null>(() => {
    if (defaultSlot !== undefined && defaultSlot !== null) return defaultSlot;
    return byDate.get(defaultDay ?? firstOpen)?.[0] ?? null;
  });
  const selectedSlot = controlledSlot !== undefined ? controlledSlot : ownSlot;

  const [booked, setBooked] = useState<CalendarBooking | null>(defaultBooked);
  const [live, setLive] = useState("");

  /* Visible month follows the selected day when controlled, or steps by Previous / Next. */
  const [view, setView] = useState<YM>(() => {
    const p = parseIso(selectedDay) ?? { year: 2026, month: 10, day: 1 };
    return { year: p.year, month: p.month };
  });

  useEffect(() => {
    const p = parseIso(selectedDay);
    if (p && (p.year !== view.year || p.month !== view.month)) {
      setView({ year: p.year, month: p.month });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDay]);

  /* Month bounds from availability, so Previous / Next never wander into empty years. */
  const monthRange = useMemo(() => {
    const parsed = availability.map((d) => parseIso(d.date)).filter((p): p is NonNullable<typeof p> => p !== null);
    if (!parsed.length) return { min: view, max: view };
    parsed.sort((a, b) => a.year - b.year || a.month - b.month);
    const first = parsed[0]!;
    const last = parsed[parsed.length - 1]!;
    return { min: { year: first.year, month: first.month }, max: { year: last.year, month: last.month } };
  }, [availability, view]);

  const canPrev = view.year > monthRange.min.year || (view.year === monthRange.min.year && view.month > monthRange.min.month);
  const canNext = view.year < monthRange.max.year || (view.year === monthRange.max.year && view.month < monthRange.max.month);

  const weeks = useMemo(() => monthWeeks(view), [view]);
  const slots = byDate.get(selectedDay) ?? [];

  /* Focusable cell in the current month: the chosen day if in view, else the first open day in view, else the 1st. */
  const [focusDay, setFocusDay] = useState<string>(selectedDay);
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());
  const changeBtnRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<"booked" | "picker" | null>(null);

  const inView = (iso: string) => {
    const p = parseIso(iso);
    return !!p && p.year === view.year && p.month === view.month;
  };
  const tabStop = useMemo(() => {
    if (inView(focusDay) && byDate.has(focusDay)) return focusDay;
    if (inView(selectedDay) && byDate.has(selectedDay)) return selectedDay;
    const firstInMonth = weeks.flat().find((d): d is string => d !== null && byDate.has(d));
    return firstInMonth ?? weeks.flat().find((d): d is string => d !== null) ?? selectedDay;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusDay, selectedDay, weeks, byDate]);

  const pickDay = useCallback(
    (iso: string, announce = true) => {
      const nextSlots = byDate.get(iso) ?? [];
      if (controlledDay === undefined) setOwnDay(iso);
      onDayChange?.(iso);
      setFocusDay(iso);
      /* Keep the chosen slot if the new day also has it, else pick its first open slot. */
      const nextSlot = selectedSlot && nextSlots.includes(selectedSlot) ? selectedSlot : (nextSlots[0] ?? null);
      if (controlledSlot === undefined) setOwnSlot(nextSlot);
      onSlotChange?.(nextSlot);
      if (announce) setLive(`${formatDayLong(iso)}, ${nextSlots.length} open ${nextSlots.length === 1 ? "time" : "times"}`);
    },
    [byDate, controlledDay, controlledSlot, onDayChange, onSlotChange, selectedSlot],
  );

  const pickSlot = useCallback(
    (next: string, announce = true) => {
      if (controlledSlot === undefined) setOwnSlot(next);
      onSlotChange?.(next);
      if (announce) setLive(`${next} on ${formatDayShort(selectedDay)}`);
    },
    [controlledSlot, onSlotChange, selectedDay],
  );

  const stepMonth = (by: number, moveFocus = false) => {
    const next = shiftMonth(view, by);
    setView(next);
    setLive(`${MONTHS[next.month]} ${next.year}`);
    if (moveFocus) {
      const nextWeeks = monthWeeks(next).flat();
      const target = nextWeeks.find((d): d is string => d !== null && byDate.has(d)) ?? nextWeeks.find((d): d is string => d !== null);
      if (target) {
        setFocusDay(target);
        requestAnimationFrame(() => cellRefs.current.get(target)?.focus({ preventScroll: true }));
      }
    }
  };

  const confirm = () => {
    if (!selectedSlot) return;
    const next: CalendarBooking = { date: selectedDay, slot: selectedSlot };
    pendingFocusRef.current = "booked";
    setBooked(next);
    setLive(`Booked ${title} for ${formatDayShort(next.date)} at ${next.slot}`);
    onBook?.(next);
  };

  const edit = () => {
    pendingFocusRef.current = "picker";
    setBooked(null);
    setLive("Choose another day or time");
  };

  /* Keyboard on the calendar grid: arrows move by day or week, Home/End to week ends, PageUp/PageDown by month. */
  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>("button[data-iso]");
    const cur = target?.dataset.iso;
    if (!cur) return;
    let next: string | null = null;
    if (e.key === "ArrowRight") next = addDays(cur, 1);
    else if (e.key === "ArrowLeft") next = addDays(cur, -1);
    else if (e.key === "ArrowDown") next = addDays(cur, 7);
    else if (e.key === "ArrowUp") next = addDays(cur, -7);
    else if (e.key === "Home") {
      const p = parseIso(cur)!;
      const dow = (new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay() + 6) % 7;
      next = addDays(cur, -dow);
    } else if (e.key === "End") {
      const p = parseIso(cur)!;
      const dow = (new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay() + 6) % 7;
      next = addDays(cur, 6 - dow);
    } else if (e.key === "PageUp" && canPrev) {
      e.preventDefault();
      stepMonth(-1, true);
      return;
    } else if (e.key === "PageDown" && canNext) {
      e.preventDefault();
      stepMonth(1, true);
      return;
    } else return;

    e.preventDefault();
    /* Skip disabled days in the direction of travel (up to 14 days) so keyboard users land on an open day. */
    const step = e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "End" ? -1 : 1;
    let probe = next;
    for (let i = 0; i < 14 && !byDate.has(probe); i++) probe = addDays(probe, step);
    if (!byDate.has(probe)) return;
    const p = parseIso(probe)!;
    if (p.year !== view.year || p.month !== view.month) setView({ year: p.year, month: p.month });
    setFocusDay(probe);
    requestAnimationFrame(() => cellRefs.current.get(probe)?.focus({ preventScroll: true }));
  };

  /* Keyboard on the timeslot radiogroup: arrows wrap through open times. */
  const slotRefs = useRef(new Map<string, HTMLButtonElement>());
  const onSlotsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!slots.length) return;
    const idx = selectedSlot ? slots.indexOf(selectedSlot) : 0;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (idx + 1) % slots.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (idx - 1 + slots.length) % slots.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = slots.length - 1;
    else return;
    e.preventDefault();
    const chosen = slots[next]!;
    pickSlot(chosen);
    slotRefs.current.get(chosen)?.focus({ preventScroll: true });
  };

  return (
    <div className={"@container w-full max-w-xl min-w-0 " + className}>
      <section
        aria-labelledby={headingId}
        data-depth-part="calendar"
        data-part="paper"
        className="matter-paper rounded-surface bg-surface-1 p-4 text-fg forced-colors:border in-[.flat-stage]:p-3.5 @md:p-5"
      >
        <AnimatePresence mode="wait" initial={false}>
          {booked ? (
            <motion.div
              key="booked"
              initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={arrive}
              className="grid gap-4 py-2"
            >
              <div className="grid gap-1">
                <p className="flex items-center gap-1.5 text-small text-fg-muted">
                  <CheckCircleIcon size={16} aria-hidden="true" className="text-success" />
                  Booked
                </p>
                <p id={headingId} className="text-figure tabular-nums text-fg @md:text-figure-lg">
                  {formatDayShort(booked.date)} · {booked.slot}
                </p>
                <p className="text-body text-fg-muted">
                  {title}
                  {detail ? ` · ${detail}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  ref={(el) => {
                    changeBtnRef.current = el;
                    if (el && pendingFocusRef.current === "booked") {
                      pendingFocusRef.current = null;
                      el.focus({ preventScroll: true });
                    }
                  }}
                  type="button"
                  data-part="pill"
                  onClick={edit}
                  className="matter-target relative inline-flex h-10 cursor-pointer items-center rounded-pill bg-block px-5 text-small font-label text-fg transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
                >
                  Change time
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="picker"
              ref={(el) => {
                if (el && pendingFocusRef.current === "picker") {
                  pendingFocusRef.current = null;
                  requestAnimationFrame(() => cellRefs.current.get(selectedDay)?.focus({ preventScroll: true }));
                }
              }}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={leave}
              className="grid gap-3 @md:grid-cols-[minmax(0,1fr)_11.5rem] @md:items-start @md:gap-6"
            >
              {/* Month column */}
              <div className="grid min-w-0 gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p id={headingId} data-month="" className="truncate text-body font-label text-fg @md:text-h3">
                      {MONTHS[view.month]} <span className="font-normal text-fg-muted tabular-nums">{view.year}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label="Previous month" disabled={!canPrev} onClick={() => stepMonth(-1)} className={CIRCLE_NAV}>
                      <ChevronLeftIcon />
                    </button>
                    <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => stepMonth(1)} className={CIRCLE_NAV}>
                      <ChevronRightIcon />
                    </button>
                  </div>
                </div>

                <div role="grid" aria-label={`${MONTHS[view.month]} ${view.year}`} onKeyDown={onGridKey} className="grid gap-0.5 @md:gap-1">
                  <div role="row" className="grid grid-cols-7 pb-0.5 text-center">
                    {WEEKDAYS.map((w) => (
                      <span key={w} role="columnheader" className="text-caption font-normal text-fg-subtle">
                        {w}
                      </span>
                    ))}
                  </div>
                  {weeks.map((week, wi) => (
                    <div key={wi} role="row" className="grid grid-cols-7">
                      {week.map((iso, di) => {
                        if (!iso) {
                          return <span key={`e-${wi}-${di}`} role="gridcell" aria-hidden="true" className="h-7 @md:h-9" />;
                        }
                        const dayNum = Number(iso.slice(8, 10));
                        const open = byDate.has(iso);
                        const chosen = iso === selectedDay;
                        const isToday = iso === today;
                        return (
                          <span key={iso} role="gridcell" className="grid place-items-center">
                            <button
                              ref={(el) => {
                                if (el) cellRefs.current.set(iso, el);
                                else cellRefs.current.delete(iso);
                              }}
                              type="button"
                              data-iso={iso}
                              disabled={!open}
                              tabIndex={iso === tabStop ? 0 : -1}
                              aria-label={`${formatDayLong(iso)}${isToday ? ", today" : ""}${open ? `, ${byDate.get(iso)!.length} open` : ", unavailable"}`}
                              aria-pressed={chosen}
                              aria-current={isToday ? "date" : undefined}
                              onClick={() => open && pickDay(iso)}
                              className={
                                "relative grid size-7 place-items-center rounded-pill text-small tabular-nums transition-[background-color,color,transform] duration-(--dur-instant) ease-matter " +
                                "@md:size-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                                (chosen
                                  ? "cursor-pointer bg-fg font-label text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                                  : open
                                    ? (isToday ? "cursor-pointer bg-block font-label text-fg " : "cursor-pointer text-fg hover:bg-block ") +
                                      "motion-safe:active:scale-[var(--press-scale)]"
                                    : "cursor-default text-fg-disabled")
                              }
                            >
                              {dayNum}
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeslots column (row underneath on narrow / tile, right column at @md) */}
              <div className="grid min-w-0 gap-2.5 @md:gap-3">
                <div className="hidden items-baseline justify-between gap-2 @md:flex">
                  <span id={slotsLabelId} className="truncate text-small font-label text-fg">
                    {formatDayShort(selectedDay)}
                  </span>
                  <span className="shrink-0 text-caption font-normal text-fg-muted tabular-nums">
                    {slots.length > 0 ? `${slots.length} open` : "Full"}
                  </span>
                </div>

                {slots.length > 0 ? (
                  <motion.div
                    key={selectedDay}
                    role="radiogroup"
                    aria-label={`Available times for ${formatDayShort(selectedDay)}`}
                    onKeyDown={onSlotsKey}
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={swap}
                    className="grid grid-cols-2 gap-2 @xs:grid-cols-4 @md:grid-cols-1"
                  >
                    {slots.map((s, idx) => {
                      const chosen = s === selectedSlot;
                      return (
                        <button
                          key={s}
                          ref={(el) => {
                            if (el) slotRefs.current.set(s, el);
                            else slotRefs.current.delete(s);
                          }}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          tabIndex={chosen || (!selectedSlot && idx === 0) ? 0 : -1}
                          onClick={() => pickSlot(s)}
                          className={
                            "matter-target relative flex h-9 cursor-pointer items-center justify-center rounded-pill px-2 text-small font-label tabular-nums " +
                            "transition-[background-color,color,transform] duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] " +
                            "@md:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                            (chosen
                              ? "bg-fg text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                              : "bg-block text-fg hover:bg-(--block-hover)")
                          }
                        >
                          {s}
                        </button>
                      );
                    })}
                  </motion.div>
                ) : (
                  <p className="text-small text-fg-muted">No open times</p>
                )}

                <div className="grid gap-1.5 pt-1 in-[.flat-stage]:hidden in-[.depth-tile]:hidden">
                  <button
                    type="button"
                    data-part="pill"
                    data-book=""
                    disabled={!selectedSlot}
                    onClick={confirm}
                    className={
                      "matter-target relative flex h-10 w-full items-center justify-center rounded-pill px-4 text-small font-label tabular-nums " +
                      "transition-[opacity,transform] duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] " +
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                      (selectedSlot
                        ? "cursor-pointer bg-fg text-canvas hover:opacity-90"
                        : "cursor-not-allowed bg-block text-fg-disabled")
                    }
                  >
                    {selectedSlot ? `${actionLabel} ${selectedSlot}` : actionLabel}
                  </button>
                  <p className="truncate text-center text-caption font-normal text-fg-muted">
                    {title}
                    {detail ? ` · ${detail}` : ""}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p role="status" aria-live="polite" className="sr-only">
          {live}
        </p>
      </section>
    </div>
  );
}
