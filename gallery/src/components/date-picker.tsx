/**
 * Date picker: a day, or a range of days (taste/anatomies.md, "Date picker"). The loud thing is the chosen date, in
 * words ("Tue 14 Jan"). Calendar is the month grid on its own; DatePicker is a field that holds the date in words, takes
 * a typed date and opens the Calendar in a Popover. BookingCalendar, at the end of the file, is a separate part: a day,
 * its timeslots and a booking confirmation, outside this anatomy.
 *
 * - Five props: label, value, onValueChange, mode and range ({ min, max, isDisabled, presets }), plus what a native
 *   input takes (defaultValue, name, required, disabled, id, className, aria-describedby, aria-invalid). Calendar takes
 *   the same mode, value, onValueChange and range, and a label that names it for a screen reader. Dates are en-GB words
 *   and weeks start on Monday.
 * - Values are YYYY-MM-DD strings, never Date objects. The date math runs on whole days counted from 1970-01-01 in UTC,
 *   and Intl formats with timeZone "UTC", so no time zone can move a day. Today is the viewer's own date, read after
 *   hydration (null on the server).
 * - The field is Field's (FieldFrame and the world's Input): the date in words ("Tue 14 Jan", with the year when it is
 *   not this year; a range is "Fri 3 Oct to Fri 17 Oct"), never a format hint. Typing a date in any common form works
 *   ("jan 20", "20 Jan 2027", "20/1", "2027-01-20", "tomorrow"; a range is two of them with "to" between), read when
 *   the field is left or Enter is pressed. A date it cannot read, or a day that cannot be picked, puts the field back to
 *   the last date and says why on the note line under it ("Pick Mon 21 Dec or later", "Try a date like 14 Jan"), with the danger
 *   mark, once in a polite status too. A grey calendar button at the field's start opens the calendar, as do ↓ and
 *   Alt+↓ in the field.
 * - Calendar: the month and year, previous and next as icon-only ghost buttons, weekday names in grey, and six weeks of
 *   days, so the height never changes. No week numbers and no lines between days. Today is in ink at the label weight
 *   (Depth; the other worlds keep a hairline ring). The chosen day is an ink fill with canvas text, never the accent.
 *   Days that cannot be picked (before min, after max, isDisabled) are grey, take no hover and stay reachable by the
 *   keys, as aria-disabled buttons. Days of the next and last month are blank in Depth and grey in the other worlds,
 *   and take no pointer. A range tints the days between it, with its ends in ink; while the second end is chosen the
 *   pointer (or the focused day) previews the tint.
 * - Presets (range.presets) only when the task has them, as grey words above the calendar; the one that matches the
 *   value is in ink and pressed. A preset is a pick.
 * - Keyboard: the date grid pattern. One day is the tab stop (the picked day, else today, kept inside min and max).
 *   Arrows move a day or a week, Home and End go to the week's ends, PageUp and PageDown a month, with Shift a year.
 *   Enter or Space picks. Focus is an inset 2px ring. Previous and next disable at min and max and hand focus to each
 *   other.
 * - Motion: a new month slides half of the travel token in from the side it comes from and cross-fades on the responsive
 *   tier, because a hand paged it; nothing else moves. Reduced motion changes the month at once.
 * - In the picker the Calendar sits in a Popover (a bottom sheet on a phone) named by its button ("Calendar for Launch date"). Focus lands on the
 *   tab-stop day; a pick closes it (in a range, the second day) and focus goes back to the calendar button.
 * - Matte: today has a dot in the color of what you hold, a weekday is one letter, and the chosen day is one disc that
 *   goes from day to day. A range keeps its two ends still, so the days between them can follow the pointer.
 * - A form gets the value through a hidden field named `name`, or `name-start` and `name-end` for a range.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { byWorld, lastInput, useMaterial, useExit, useMotionDial, useTransition, useTravel } from "@/motion";
import { useSound } from "@/motion/sound";
import { CALENDAR_HEAT } from "@/worlds/heat/date-picker";
import { CALENDAR_DEVICE } from "@/worlds/device/date-picker";
import { Button } from "@/components/button";
import { CalendarIcon, CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { FieldFrame, Input, selectOnEnter } from "@/components/input";
import { Popover } from "@/components/popover";
import { Roll } from "@/motion/change";

/* ------------------------------------------------------------- date math */

/** "single" picks one day, "range" a start and an end. */
export type CalendarMode = "single" | "range";
/** Two days as YYYY-MM-DD, start on or before end. */
export type DateRange = { start: string; end: string };
/** What a calendar holds: a YYYY-MM-DD string in single mode, a DateRange in range mode. */
export type CalendarValue<M extends CalendarMode = CalendarMode> = M extends "range" ? DateRange : string;
/** A day of the week, as Date.getDay counts it: 0 is Sunday, 1 is Monday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DAY_MS = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** A UTC Date for a year, a month (0 to 11, may overflow) and a day. setUTCFullYear keeps years under 100 as written. */
function utcDate(y: number, m: number, d: number): Date {
  const t = new Date(0);
  t.setUTCFullYear(y, m, d);
  return t;
}

/** Whole days since 1970-01-01 for a YYYY-MM-DD string, or NaN when it is not a real day ("2026-02-30"). */
function toDays(date: string): number {
  const m = ISO.exec(date);
  if (!m) return NaN;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const t = utcDate(y, mo, d);
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo || t.getUTCDate() !== d) return NaN;
  return Math.round(t.getTime() / DAY_MS);
}

const fromDate = (t: Date) => `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
const fromDays = (n: number) => fromDate(new Date(n * DAY_MS));
const isDate = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(toDays(v));
/** The day as a Date at midnight UTC, for Intl with timeZone "UTC". */
const asUtc = (date: string) => new Date(toDays(date) * DAY_MS);

/** The viewer's own date today, as YYYY-MM-DD (their time zone, not UTC). */
export function getToday(): string {
  const now = new Date();
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A YYYY-MM-DD date moved by whole days; negative goes back. No time zone or daylight saving can shift it. */
export function addDays(date: string, days: number): string {
  return fromDays(toDays(date) + days);
}

/** The same day a number of months away, or that month's last day when it is shorter (31 Jan plus one is 28 or 29 Feb). */
function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const first = utcDate(y, m - 1 + months, 1);
  const last = utcDate(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate();
  return fromDate(utcDate(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)));
}

/** The day of the week of a YYYY-MM-DD date, as Date.getDay counts it: 0 is Sunday, 6 is Saturday. */
export function getWeekday(date: string): Weekday {
  /* 1970-01-01 was a Thursday. */
  return ((((toDays(date) + 4) % 7) + 7) % 7) as Weekday;
}

const clampDay = (date: string, min?: string, max?: string) =>
  min && date < min ? min : max && date > max ? max : date;

/** The month a date sits in, as YYYY-MM. YYYY-MM-DD strings sort by time, so months compare as strings too. */
const monthOf = (date: string) => date.slice(0, 7);

/** Six weeks of days for a month, starting on the week's first day. */
function sixWeeks(month: string, weekStartsOn: Weekday): string[][] {
  const first = `${month}-01`;
  const start = toDays(first) - ((getWeekday(first) - weekStartsOn + 7) % 7);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, i) => fromDays(start + w * 7 + i)));
}

/** A value read as a start and an end, both valid days or both null. Single mode is a range of one day. */
function readValue(value: unknown): { start: string | null; end: string | null } {
  if (isDate(value)) return { start: value, end: value };
  if (value && typeof value === "object") {
    const { start, end } = value as Partial<DateRange>;
    if (isDate(start) && isDate(end)) return start <= end ? { start, end } : { start: end, end: start };
  }
  return { start: null, end: null };
}

/* ------------------------------------------------------------------ today */

const noSubscribe = () => () => {};
const serverToday = () => null;
/** Today, read on every render. Null on the server and while hydrating, so the two renders always agree. */
function useToday(): string | null {
  return useSyncExternalStore(noSubscribe, getToday, serverToday);
}


/* ------------------------------------------------------------- formatting */

const LOCALE = "en-GB";
const WEEK_STARTS_ON: Weekday = 1;
const make = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...o });
const FMT = {
  month: make({ month: "long", year: "numeric" }),
  weekday: make({ weekday: "short" }),
  weekdayLong: make({ weekday: "long" }),
  full: make({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  day: make({ day: "numeric" }),
  words: make({ weekday: "short", day: "numeric", month: "short" }),
  wordsYear: make({ weekday: "short", day: "numeric", month: "short", year: "numeric" }),
};

/** A day in words: "Tue 14 Jan", with the year when it is not this year (or this year is not known yet). */
function inWords(date: string, today: string | null): string {
  const fmt = today && date.slice(0, 4) === today.slice(0, 4) ? FMT.words : FMT.wordsYear;
  /* From the parts, so no locale data can put a comma after the weekday. */
  return fmt
    .formatToParts(asUtc(date))
    .filter((p) => p.type !== "literal")
    .map((p) => p.value)
    .join(" ");
}

/** The field's words: "Tue 14 Jan", or "Fri 3 Oct to Fri 17 Oct" for a range. Null when nothing is picked. */
function fieldText(value: unknown, today: string | null): string | null {
  const { start, end } = readValue(value);
  if (!start || !end) return null;
  if (start === end) return inWords(start, today);
  return `${inWords(start, today)} to ${inWords(end, today)}`;
}

type Span = { start: string; end: string };
/** What a world's calendar draws the chosen days with. */
type CalendarLook = {
  Groove: (props: { from: number; to: number; first: boolean; last: boolean }) => ReactNode;
  DayKey: (props: { id: string; number: string; held: boolean }) => ReactNode;
  SpanWords: (props: { words: string; days: number }) => ReactNode;
};

/** Drag either end of the chosen days. `drag` is the value under the finger until it lets go. */
export function useSpanDrag({ on, picked, range, blocked, commit }: { on: boolean; picked: { start: string | null; end: string | null }; range: boolean; blocked: (date: string) => boolean; commit: (next: Span) => void }) {
  const { play } = useSound();
  const [drag, setDrag] = useState<(Span & { which: "start" | "end" }) | null>(null);
  const moved = useRef(false);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    moved.current = false;
    const date = (e.target as Element).closest<HTMLElement>("[data-day]")?.dataset.day;
    if (!on || e.button !== 0 || !date || !picked.start || !picked.end || (date !== picked.start && date !== picked.end)) return;
    const which: "start" | "end" = date === picked.end ? "end" : "start";
    let now: Span & { which: "start" | "end" } = { start: picked.start, end: picked.end, which };
    setDrag(now);
    play("key-down");
    const move = (m: globalThis.PointerEvent) => {
      const to = document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>("[data-day]")?.dataset.day;
      if (!to || blocked(to)) return;
      const next = !range ? { start: to, end: to, which } : which === "start" ? { start: to > now.end ? now.end : to, end: now.end, which } : { start: now.start, end: to < now.start ? now.start : to, which };
      if (next.start === now.start && next.end === now.end) return;
      moved.current = true;
      now = next;
      setDrag(next);
      play("notch", { pitch: 0.9 + Number((which === "end" ? next.end : next.start).slice(8)) / 80 });
    };
    const up = (u: globalThis.PointerEvent) => {
      stop.current?.();
      setDrag(null);
      play("key-up");
      if (u.type === "pointerup" && moved.current) commit({ start: now.start, end: now.end });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    stop.current = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      stop.current = undefined;
    };
  };

  /* The click that ends a drag is not a pick. */
  const onClickCapture = (e: MouseEvent) => {
    if (!moved.current) return;
    moved.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return { drag, handlers: on ? { onPointerDown, onClickCapture } : {} };
}

/** A range as a person says it: "8 to 17 December", or "28 Dec to 3 Jan" across months. */
function spanWords(start: string, end: string): string {
  const long = (d: string) => `${FMT.day.format(asUtc(d))} ${FMT.month.formatToParts(asUtc(d)).find((p) => p.type === "month")!.value}`;
  if (start === end) return long(start);
  if (monthOf(start) === monthOf(end)) return `${FMT.day.format(asUtc(start))} to ${long(end)}`;
  return `${long(start).replace(/ (\w{3})\w*$/, " $1")} to ${long(end).replace(/ (\w{3})\w*$/, " $1")}`;
}

/* --------------------------------------------------------------- typing */

const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const DAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const FILLER = new Set(["the", "of", "on"]);

/**
 * A day typed in any common form, as YYYY-MM-DD, or null when it cannot be read: "today", "tomorrow", "yesterday",
 * "2027-01-20", "20/1", "20.1.27", "20 jan", "jan 20", "Tue 20 January 2027", "20th Jan". Numbers put the day first,
 * as en-GB writes them. With no year it is the next such day from today that min and max allow, else the last one
 * before today; pass `from` to count from another day, as a range's end does from its start. Pass `year` to read such a
 * day in that year instead (the year of the value the field shows), when min, max and `from` allow it.
 */
export function parseDay(text: string, today: string, { min, max, from = today, year: shown }: { min?: string; max?: string; from?: string; year?: number } = {}): string | null {
  const s = text.trim().toLowerCase().replace(/,/g, " ").replace(/(\d)(st|nd|rd|th)\b/g, "$1");
  if (!s) return null;
  if (s === "today") return today;
  if (s === "tomorrow") return addDays(today, 1);
  if (s === "yesterday") return addDays(today, -1);
  if (ISO.test(s)) return isDate(s) ? s : null;
  const year0 = Number(today.slice(0, 4));
  const day = (d: number, m: number, y?: number): string | null => {
    const at = (full: number) => `${pad(full, 4)}-${pad(m)}-${pad(d)}`;
    if (y !== undefined) {
      const iso = at(y < 100 ? 2000 + y : y);
      return isDate(iso) ? iso : null;
    }
    if (shown !== undefined) {
      const iso = at(shown);
      if (isDate(iso) && (!min || iso >= min) && (!max || iso <= max) && (from === today || iso >= from)) return iso;
    }
    /* Eight years each way, so 29 February finds a leap year. */
    const real = Array.from({ length: 17 }, (_, i) => at(year0 - 8 + i)).filter(isDate);
    const fits = real.filter((iso) => (!min || iso >= min) && (!max || iso <= max));
    const next = fits.find((iso) => iso >= from);
    if (next) return next;
    /* Nothing ahead: a field for past days takes the last one. A range's end never goes back before its start. */
    const last = from === today ? fits.filter((iso) => iso < from).pop() : undefined;
    return last ?? real.find((iso) => iso >= from) ?? null;
  };
  const numeric = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/.exec(s);
  if (numeric) return day(Number(numeric[1]), Number(numeric[2]), numeric[3] ? Number(numeric[3]) : undefined);
  let month = -1;
  const nums: number[] = [];
  for (const w of s.split(/[\s/.-]+/).filter(Boolean)) {
    if (/^\d+$/.test(w)) nums.push(Number(w));
    else if (month < 0 && w.length >= 3 && MONTH_NAMES.some((m) => m.startsWith(w))) month = MONTH_NAMES.findIndex((m) => m.startsWith(w));
    else if (!(FILLER.has(w) || (w.length >= 2 && DAY_NAMES.some((d) => d.startsWith(w))))) return null;
  }
  if (month < 0) return null;
  const at = nums.findIndex((n) => n > 31);
  const year = at >= 0 ? nums.splice(at, 1)[0] : nums.length === 2 ? nums.pop() : undefined;
  return nums.length === 1 ? day(nums[0]!, month + 1, year) : null;
}

/** What is typed in the field read as a value: one day, or in a range two days with "to" (or a dash) between. */
function parseTyped(text: string, range: boolean, today: string, limits: { min?: string; max?: string }, shown: { start?: string | null; end?: string | null }): { start: string; end: string } | null {
  const yearOf = (date: string | null | undefined) => (date ? Number(date.slice(0, 4)) : undefined);
  const parts = range ? text.split(/\s+(?:to|until|-|–|—)\s+|\s*[–—]\s*/i) : [text];
  if (parts.length > 2) return null;
  const a = parseDay(parts[0]!, today, { ...limits, year: yearOf(shown.start) });
  if (!a) return null;
  const end = yearOf(shown.end);
  /* A shown end that falls before the new start belongs to the year after it, which `from` finds. */
  let b: string | null = a;
  if (parts.length > 1) {
    const inShown = parseDay(parts[1]!, today, { ...limits, from: a, year: end });
    b = inShown && inShown >= a ? inShown : parseDay(parts[1]!, today, { ...limits, from: a });
  }
  if (!b) return null;
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

/* ------------------------------------------------------------------ props */

/** A one-press choice above the calendar, such as "Last 7 days". */
export type DatePreset<M extends CalendarMode = "single"> = {
  /** What it says. */
  label: string;
  /** What it picks: a YYYY-MM-DD string, or { start, end } in range mode. */
  value: CalendarValue<M>;
};

/** Which days can be picked, and the presets above the calendar. Every field is optional. */
export type DatePickerRange<M extends CalendarMode = "single"> = {
  /** The earliest day that can be picked, as YYYY-MM-DD. Earlier days are grey, and the calendar does not page before its month. */
  min?: string;
  /** The latest day that can be picked, as YYYY-MM-DD. Later days are grey, and the calendar does not page past its month. */
  max?: string;
  /** Rules out more days, such as weekends: return true for a day that cannot be picked. */
  isDisabled?: (date: string) => boolean;
  /** One-press choices as grey words above the calendar, only when the task has them, such as "Last 7 days". */
  presets?: DatePreset<M>[];
};

export type DatePickerProps<M extends CalendarMode = "single"> = {
  /** The label above the field. It also names the calendar's popover, and is the sheet's heading on a phone. */
  label: string;
  /** The picked day as YYYY-MM-DD, or { start, end } in range mode. Pair it with onValueChange. Leave it out and the field keeps its own. */
  value?: CalendarValue<M> | null;
  /** Called with the picked or typed day, or in range mode with { start, end } once both ends are known. */
  onValueChange?: (value: CalendarValue<M>) => void;
  /** "single" (the default) picks one day. "range" picks a start and then an end. */
  mode?: M;
  /** Which days can be picked ({ min, max, isDisabled }) and the presets above the calendar. */
  range?: DatePickerRange<M>;
  /** The value to start with when you do not control it. */
  defaultValue?: CalendarValue<M> | null;
  /** The field name a form sends the value under, as YYYY-MM-DD. A range sends two: name-start and name-end. */
  name?: string;
  required?: boolean;
  /** Dims the field and keeps the calendar closed. */
  disabled?: boolean;
  /** The id of the text field. One is made for you. */
  id?: string;
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
  /** Your own note under the field (an error you draw), linked beside the field's own. */
  "aria-describedby"?: string;
  /** Marks the field invalid from outside, with your own words linked by aria-describedby. */
  "aria-invalid"?: boolean;
};

/* --------------------------------------------------------------- calendar */

export type CalendarProps<M extends CalendarMode = "single"> = {
  /** "single" (the default) picks one day. "range" picks a start and then an end, and previews the tint while the end is chosen. */
  mode?: M;
  /** The picked day as YYYY-MM-DD, or { start, end } in range mode. Pair it with onValueChange. Leave it out and the calendar keeps its own. */
  value?: CalendarValue<M> | null;
  /** Called with the picked day, or in range mode with { start, end } once the second end is picked. */
  onValueChange?: (value: CalendarValue<M>) => void;
  /** Which days can be picked ({ min, max, isDisabled }) and the presets above the month. */
  range?: DatePickerRange<M>;
  /** Names the calendar as a group for assistive tech, such as "Studio schedule". The grid itself is named by the month. */
  label?: string;
  /** The value to start with when you do not control it. */
  defaultValue?: CalendarValue<M> | null;
  /** Extra classes for the root, such as a margin. The calendar is as wide as its seven columns. */
  className?: string;
};

/** Set by DatePicker: the tab-stop day is where focus lands when the popover opens. */
const InPicker = createContext(false);

/** The fg 6% fill a day or a preset takes under the pointer, and under a finger while it is pressed. */
const HOVER =
  "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";
/** Day cells: 40px, 44px on a finger. In a container narrower than seven of them the columns share what there is. */
const CELL = "aspect-square w-full";
const ROW = "grid grid-cols-[repeat(7,minmax(0,2.5rem))] pointer-coarse:grid-cols-[repeat(7,minmax(0,2.75rem))]";
const dayBase =
  "matter-target relative grid size-full place-items-center rounded-control in-[[data-material=flat],[data-material=matte]]:rounded-pill text-small tabular-nums select-none " +
  "[-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** One day as it is drawn and read. */
type Day = {
  date: string;
  /** Inside the month on show. Other days carry no state and take no pointer. */
  inMonth: boolean;
  disabled: boolean;
  today: boolean;
  /** Filled with ink: the picked day, a range's ends, or the first end while the second is chosen. */
  filled: boolean;
  /** Where the tint sits in this cell. */
  band: "none" | "mid" | "start" | "end";
  selected: boolean;
  name: string;
};

const sameValue = (a: unknown, b: unknown) => {
  const x = readValue(a);
  const y = readValue(b);
  return x.start !== null && x.start === y.start && x.end === y.end;
};

/**
 * A month grid: the month and year, previous and next, the weekday names and six weeks of days. Pick one day, or a
 * range with mode="range". Values are YYYY-MM-DD strings. Use it on its own beside a schedule or a list; use
 * DatePicker for a form field.
 */
export function Calendar<M extends CalendarMode = "single">({
  mode,
  value: valueProp,
  onValueChange,
  range: limits = {},
  label,
  defaultValue = null,
  className = "",
}: CalendarProps<M>) {
  const { min, max, isDisabled, presets } = limits;
  const range = mode === "range";
  const inPicker = useContext(InPicker);
  const today = useToday();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const titleId = useId();
  const body = byWorld<string | undefined>(useMaterial(), { press: undefined, heat: "heat", device: "device" });
  const device = byWorld<CalendarLook | null>(useMaterial(), { press: null, device: CALENDAR_DEVICE });
  const uid = useId();

  const [inner, setInner] = useState<CalendarValue<M> | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const stored = readValue(value);

  /* The first end of a range while the second is being chosen. Nothing is reported until both are picked. */
  const [pending, setPending] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  /* The tab stop. It follows the value when the value changes from outside (a preset, a parent), and stays where it
     is when the change came from a pick here, so a range picked across two months keeps showing the second. */
  const [chosen, setChosen] = useState<string | null>(null);
  const key = `${stored.start}/${stored.end}`;
  const [seen, setSeen] = useState(key);
  const [own, setOwn] = useState<string | null>(null);
  if (seen !== key) {
    setSeen(key);
    if (key !== own) {
      setChosen(stored.start);
      setPending(null);
    }
  }
  const focus = clampDay(chosen ?? stored.start ?? today ?? new Date().toISOString().slice(0, 10), min, max);
  const month = monthOf(focus);

  /* Which way time moved, derived while rendering so the new month gets it in the same pass. */
  const [shown, setShown] = useState(month);
  const [dir, setDir] = useState<1 | -1>(1);
  if (shown !== month) {
    setShown(month);
    setDir(month > shown ? 1 : -1);
  }

  const canPrev = !min || monthOf(min) < month;
  const canNext = !max || monthOf(max) > month;
  const blocked = (date: string) => (min != null && date < min) || (max != null && date > max) || !!isDisabled?.(date);
  const { drag, handlers } = useSpanDrag({
    on: !!device && !pending,
    picked: stored,
    range,
    blocked,
    commit: (next) => {
      setChosen(next.start === stored.start ? next.end : next.start);
      commit((range ? next : next.start) as CalendarValue<M>);
    },
  });
  /* While a key is dragged the calendar shows where it is; the value changes when it is let go. */
  const picked: { start: string | null; end: string | null } = drag ?? stored;

  const root = useRef<HTMLDivElement | null>(null);
  const prevButton = useRef<HTMLButtonElement | null>(null);
  const nextButton = useRef<HTMLButtonElement | null>(null);
  /* A key moved the tab stop, so focus follows it into the (possibly new) month once it has rendered. */
  const follow = useRef(false);
  useLayoutEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    root.current?.querySelector<HTMLElement>(`[data-month="${month}"] [data-day="${focus}"]`)?.focus({ preventScroll: true });
  }, [focus, month]);

  const commit = (next: CalendarValue<M>) => {
    const r = readValue(next);
    setOwn(`${r.start}/${r.end}`);
    setInner(next);
    onValueChange?.(next);
  };

  const pick = (date: string) => {
    setChosen(date);
    if (blocked(date)) return;
    if (!range) return commit(date as CalendarValue<M>);
    if (!pending) return setPending(date);
    setPending(null);
    setHover(null);
    commit((pending <= date ? { start: pending, end: date } : { start: date, end: pending }) as CalendarValue<M>);
  };

  /* Previous and next keep the tab stop on the same day of the month. A button that is about to be disabled hands
     its focus to the other one, so focus never drops to the page. */
  const page = (step: -1 | 1) => {
    const next = clampDay(addMonths(focus, step), min, max);
    setChosen(next);
    const end = step < 0 ? !min || monthOf(min) < monthOf(next) : !max || monthOf(max) > monthOf(next);
    if (!end) requestAnimationFrame(() => (step < 0 ? nextButton : prevButton).current?.focus());
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target as HTMLElement).dataset.day) return;
    const col = (getWeekday(focus) - WEEK_STARTS_ON + 7) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => addDays(focus, -col),
      End: () => addDays(focus, 6 - col),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
    };
    const move = moves[e.key];
    if (!move || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    follow.current = true;
    setChosen(clampDay(move(), min, max));
  };

  /* The tint: a committed range, or the first end and the day under the pointer (or the focused day) while the second
     end is chosen. */
  const lead = pending ? (hover ?? focus) : null;
  const [lo, hi] = pending
    ? pending <= lead! ? [pending, lead!] : [lead!, pending]
    : [range ? picked.start : null, range ? picked.end : null];

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    /* 1970-01-04 was a Sunday. */
    const sample = fromDays(3 + ((WEEK_STARTS_ON + i) % 7));
    return { short: FMT.weekday.format(asUtc(sample)), long: FMT.weekdayLong.format(asUtc(sample)) };
  });

  const describe = (date: string): Day => {
    const inMonth = monthOf(date) === month;
    const isToday = date === today;
    let filled = false;
    let band: Day["band"] = "none";
    let selected = false;
    let state: string | null = null;
    if (inMonth) {
      if (pending) {
        filled = date === pending;
        if (filled) state = "selected";
      } else if (!range) {
        filled = selected = date === picked.start;
        if (filled) state = "selected";
      } else if (picked.start && picked.end) {
        filled = date === picked.start || date === picked.end;
        selected = date >= picked.start && date <= picked.end;
        if (picked.start === picked.end) state = filled ? "selected" : null;
        else state = date === picked.start ? "start of range" : date === picked.end ? "end of range" : selected ? "in range" : null;
      }
      if (lo && hi && lo !== hi && date >= lo && date <= hi) band = date === lo ? "start" : date === hi ? "end" : "mid";
    }
    const name = [FMT.full.format(asUtc(date)), isToday ? "today" : null, state].filter(Boolean).join(", ");
    return { date, inMonth, disabled: blocked(date), today: isToday, filled, band, selected, name };
  };

  const weeks = sixWeeks(month, WEEK_STARTS_ON).map((week) => week.map(describe));
  const title = FMT.month.format(asUtc(`${month}-01`));

  const variants: Variants = {
    in: (d: 1 | -1) => ({ opacity: 0, x: d * (travel / 2) }),
    show: { opacity: 1, x: 0, transition: enter },
    out: (d: 1 | -1) => ({ opacity: 0, x: -d * (travel / 4), transition: exit }),
  };

  const matte = useMaterial() === "matte";
  /* Matte: the day the disc stood under last, so the next one can start from there. */
  const disc = useRef<Stood | null>(null);
  const nav = "pointer-coarse:h-control-md pointer-coarse:w-control-md";

  return (
    <div
      ref={root}
      role={label ? "group" : undefined}
      aria-label={label}
      data-hook="calendar"
      data-body={body}
      className={"grid w-full max-w-max content-start gap-3 " + className}
    >
      {presets && presets.length > 0 && (
        <div className="-mx-2 flex flex-wrap gap-x-1">
          {presets.map((p) => {
            const on = sameValue(p.value, value);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setPending(null);
                  commit(p.value);
                }}
                className={
                  "matter-target relative h-8 cursor-pointer rounded-control px-2 text-small whitespace-nowrap pointer-coarse:h-11 " +
                  "[-webkit-tap-highlight-color:transparent] matter-press " +
                  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:aria-pressed:underline " +
                  HOVER +
                  (on ? " text-fg" : " text-fg-muted hover:text-fg")
                }
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}
      {device && range && picked.start && picked.end && !pending && <device.SpanWords words={spanWords(picked.start, picked.end)} days={toDays(picked.end) - toDays(picked.start) + 1} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* The grid's name, and a polite live region, so paging is announced. The animated title is only seen. */}
        <span id={titleId} aria-live="polite" aria-atomic="true" className="sr-only">
          {title}
        </span>
        <div aria-hidden="true" className="relative flex-1 text-body">
          {matte ? (
            <Roll className="w-full font-title text-fg">{title}</Roll>
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={month}
                className="block truncate text-body font-title text-fg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: enter }}
                exit={{ opacity: 0, transition: exit }}
              >
                {title}
              </motion.span>
            </AnimatePresence>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button icon={<ChevronLeftIcon />}
            ref={prevButton}
            size="sm"
            variant="ghost"
            aria-label="Previous month"
            disabled={!canPrev}
            onClick={() => page(-1)}
            className={nav}
           />
          <Button icon={<ChevronRightIcon />}
            ref={nextButton}
            size="sm"
            variant="ghost"
            aria-label="Next month"
            disabled={!canNext}
            onClick={() => page(1)}
            className={nav}
           />
        </div>
      </div>

      <div role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} onPointerLeave={() => setHover(null)} {...handlers} className="grid gap-1">
        <div role="row" className={ROW}>
          {weekdays.map((w) => (
            <div
              key={w.long}
              role="columnheader"
              aria-label={w.long}
              className="@container grid h-6 w-full place-items-center text-caption text-fg-subtle"
            >
              <Weekday name={w.short} />
            </div>
          ))}
        </div>
        <div className="relative">
          <AnimatePresence initial={false} mode="popLayout" custom={dir}>
            <MonthRows
              key={month}
              month={month}
              weeks={weeks}
              focus={focus}
              dir={dir}
              variants={variants}
              autoFocus={inPicker}
              onPick={pick}
              onHover={pending ? setHover : undefined}
              held={drag?.which}
              uid={uid}
              disc={matte && !range ? disc : undefined}
            />
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/** A weekday over its column: two letters where three would run into the next, as with large text on a phone. One in Matte. */
function Weekday({ name }: { name: string }) {
  if (useMaterial() === "matte") return name.slice(0, 1);
  return (
    <span className="whitespace-nowrap">
      {name.slice(0, 2)}
      <span className="hidden @min-[2.75em]:inline">{name.slice(2)}</span>
    </span>
  );
}

type MonthRowsProps = {
  ref?: Ref<HTMLDivElement>;
  month: string;
  weeks: Day[][];
  focus: string;
  dir: 1 | -1;
  variants: Variants;
  autoFocus: boolean;
  onPick: (date: string) => void;
  onHover?: (date: string) => void;
  /** The end of the chosen days that a finger holds. */
  held?: "start" | "end";
  uid: string;
  disc?: { current: Stood | null };
};

/** One month's six weeks. It forwards its ref, because AnimatePresence's popLayout measures the leaving month. */
function MonthRows({ ref, month, weeks, focus, dir, variants, autoFocus, onPick, onHover, held, uid, disc }: MonthRowsProps) {
  const present = useIsPresent();
  const device = byWorld<CalendarLook | null>(useMaterial(), { press: null, device: CALENDAR_DEVICE });
  /* The first and last chosen day in this month, which wear the keys. */
  const ends = weeks.flat().filter((d) => d.filled);
  return (
    <motion.div
      ref={ref}
      role="rowgroup"
      data-month={month}
      custom={dir}
      variants={variants}
      initial="in"
      animate="show"
      exit="out"
      inert={!present}
      className="grid gap-1"
    >
      {weeks.map((week) => {
        const on = week.map((d) => d.filled || d.band !== "none");
        const from = on.indexOf(true);
        const to = on.lastIndexOf(true);
        return (
          <div key={week[0]!.date} role="row" className={ROW + (device ? " relative" : "")}>
            {device && from >= 0 && <device.Groove from={from} to={to} first={week[from]!.band === "start" || week[from]!.band === "none"} last={week[to]!.band === "end" || week[to]!.band === "none"} />}
            {week.map((d) => {
              /* Each end keeps its own key, so it slides when moved; a lone day is the start. */
              const end = d.filled ? (ends.length > 1 && d.date === ends[ends.length - 1]!.date ? "end" : "start") : null;
              return <DayCell key={d.date} day={d} tabStop={d.date === focus} autoFocus={autoFocus} onPick={onPick} onHover={onHover} disc={disc} keyId={end ? `${uid}-${month}-${end}` : undefined} held={!!end && (held === end || (!!held && ends.length === 1))} />;
            })}
          </div>
        );
      })}
    </motion.div>
  );
}

const BAND: Record<Day["band"], string> = {
  none: "",
  mid: "",
  start: "rounded-l-control in-[[data-material=matte]]:rounded-l-pill",
  end: "rounded-r-control in-[[data-material=matte]]:rounded-r-pill",
};

/** Where the disc stood: its month and its place in the month's grid. */
type Stood = { month: string; x: number; y: number };

/** Matte's chosen day: a disc of ink that comes from the day it stood under before, in the same month. */
function Disc({ month, stood }: { month: string; stood?: { current: Stood | null } }) {
  const self = useRef<HTMLSpanElement>(null);
  const travel = useTransition("expressive");
  const how = useRef(travel);
  how.current = travel;
  useLayoutEffect(() => {
    const cell = self.current?.parentElement;
    if (!cell || !stood) return;
    const old = stood.current;
    const now = { month, x: cell.offsetLeft, y: cell.offsetTop };
    stood.current = now;
    const { duration, ease } = how.current;
    if (old?.month !== month || (old.x === now.x && old.y === now.y) || !duration || lastInput() === "keyboard") return;
    self.current!.animate([{ transform: `translate(${old.x - now.x}px, ${old.y - now.y}px)` }, { transform: "none" }], { duration: Number(duration) * 1000, easing: Array.isArray(ease) ? `cubic-bezier(${ease.join(", ")})` : "ease" });
  }, [month, stood]);
  return <span ref={self} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-pill bg-fg forced-color-adjust-none forced-colors:bg-[Highlight]" />;
}

function DayCell({
  day,
  tabStop,
  autoFocus,
  onPick,
  onHover,
  keyId,
  held = false,
  disc,
}: {
  keyId?: string;
  held?: boolean;
  day: Day;
  tabStop: boolean;
  autoFocus: boolean;
  onPick: (date: string) => void;
  onHover?: (date: string) => void;
  /** Matte, one day: where the disc stood last. */
  disc?: { current: Stood | null };
}) {
  const number = FMT.day.format(asUtc(day.date));
  const material = useMaterial();
  const matte = material === "matte";
  const heat = byWorld<{ chosen: string } | null>(material, { press: null, heat: CALENDAR_HEAT });
  const device = byWorld<CalendarLook | null>(material, { press: null, device: CALENDAR_DEVICE });
  if (!day.inMonth) {
    /* Another month's day: inactive here (aria-disabled), so its grey number is exempt from contrast, as a disabled
       control's is. Depth leaves the cell blank. */
    return (
      <div role="gridcell" aria-disabled="true" className={"grid place-items-center text-small tabular-nums text-fg-disabled select-none " + CELL}>
        <span aria-hidden="true" className="in-[[data-material=flat],[data-material=matte]]:invisible">
          {number}
        </span>
      </div>
    );
  }
  const look = device
    ? day.filled
      ? "text-fg"
      : day.disabled
        ? "text-fg-disabled"
        : "text-fg " + (day.band === "none" ? HOVER : "")
    : day.filled
    ? matte ? "z-1 text-canvas forced-colors:[forced-color-adjust:none] forced-colors:text-[HighlightText]" : heat ? heat.chosen : "bg-fg text-canvas in-[[data-material=flat],[data-material=matte]]:bg-fg in-[[data-material=flat],[data-material=matte]]:text-canvas forced-colors:in-[[data-material=flat],[data-material=matte]]:[forced-color-adjust:none] forced-colors:in-[[data-material=flat],[data-material=matte]]:bg-[Highlight] forced-colors:in-[[data-material=flat],[data-material=matte]]:text-[HighlightText]"
    : day.disabled
      ? "text-fg-disabled"
      : "text-fg " + HOVER;
  /* Today: Depth says it with weight in ink, Matte adds a dot; the other worlds keep a hairline ring. */
  const today = device
    ? day.today && !day.filled ? "font-label after:absolute after:bottom-1.5 after:size-1 after:rounded-pill after:bg-current" : ""
    : day.today && !day.filled ? "shadow-[inset_0_0_0_1px_var(--line-strong)] in-[[data-material=flat],[data-material=matte]]:shadow-none in-[[data-material=flat],[data-material=matte]]:font-label" : "";
  return (
    <div role="gridcell" aria-selected={day.selected} className={"relative " + CELL}>
      {!device && day.band !== "none" && (
        <span aria-hidden="true" className={"absolute inset-0 bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] in-[[data-material=flat],[data-material=matte]]:bg-surface-3 " + BAND[day.band]} />
      )}
      {matte && day.filled && (
        <Disc month={monthOf(day.date)} stood={disc} />
      )}
      <button
        type="button"
        data-day={day.date}
        data-autofocus={autoFocus && tabStop ? "" : undefined}
        tabIndex={tabStop ? 0 : -1}
        aria-label={day.name}
        aria-disabled={day.disabled || undefined}
        aria-current={day.today ? "date" : undefined}
        onClick={() => onPick(day.date)}
        onPointerEnter={onHover && !day.disabled ? () => onHover(day.date) : undefined}
        className={[dayBase, look, day.disabled ? "cursor-not-allowed" : day.filled && device ? "touch-none cursor-grab" : "cursor-pointer", today].join(" ")}
      >
        {device && keyId ? <device.DayKey id={keyId} number={number} held={held} /> : number}
        {matte && day.today && !day.filled && <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-pill bg-cap forced-colors:bg-[CanvasText]" />}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------ date picker */

/* The calendar button at the field's start: grey, the field's height square, so it is 44px under any pointer. */
const opener =
  "matter-target absolute inset-y-0 start-0 z-10 grid w-11 place-items-center rounded-control text-fg-subtle " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "enabled:cursor-pointer enabled:hover:text-fg data-[state=open]:text-fg disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  /* Plain: the sign ends the line, where a Select has its chevron, so the date starts under its label. */
  "in-[[data-material=plain]]:start-auto in-[[data-material=plain]]:end-0";

/**
 * A form field for a day or a range: the date in words, typed or picked from a Calendar in a popover (a bottom sheet on a
 * phone). Picking closes it, after the second day in a range. Pass name and a form gets the value.
 */
export function DatePicker<M extends CalendarMode = "single">({
  label,
  value: valueProp,
  onValueChange,
  mode,
  range: limits = {},
  defaultValue = null,
  name,
  required,
  disabled = false,
  id: idProp,
  className = "",
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
}: DatePickerProps<M>) {
  const range = mode === "range";
  const { min, max, isDisabled } = limits;
  const today = useToday();
  const [inner, setInner] = useState<CalendarValue<M> | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const [open, setOpen] = useState(false);
  /* What is being typed, until the field is left or Enter is pressed. */
  const [draft, setDraft] = useState<string | null>(null);
  /* Why a typed date was not taken, said under the field until the next edit. */
  const [note, setNote] = useState<string | null>(null);

  const auto = useId();
  const id = idProp ?? auto;
  const noteId = `${id}-note`;
  const picked = readValue(value);
  const text = draft ?? fieldText(value, today) ?? "";
  /* The month opens under the field, so it lines up with the end that the button is at. */
  const align = byWorld<"start" | "end">(useMaterial(), { press: "start", plain: "end" });

  const set = (next: CalendarValue<M>) => {
    setInner(next);
    onValueChange?.(next);
  };

  /* A pick closes the popover; Radix puts focus back on the calendar button. */
  const pick = (next: CalendarValue<M>) => {
    set(next);
    setDraft(null);
    setNote(null);
    setOpen(false);
  };

  /** Why a day cannot be picked, in words, or null when it can. */
  const refuse = (day: string) => {
    const now = today ?? getToday();
    if (min && day < min) return `Pick ${inWords(min, now)} or later`;
    if (max && day > max) return `Pick ${inWords(max, now)} or earlier`;
    if (isDisabled?.(day)) return `${inWords(day, now)} can't be picked`;
    return null;
  };

  const commit = () => {
    if (draft === null) return;
    const typed = draft.trim();
    setDraft(null);
    if (!typed) return setNote(null); // empty: back to the last date
    /* The words as they stood: reading them again could move a day whose year they leave out. */
    if (typed === fieldText(value, today)) return setNote(null);
    const read = parseTyped(typed, range, today ?? getToday(), { min, max }, picked);
    if (!read) return setNote(range ? "Try dates like 3 Oct to 17 Oct" : "Try a date like 14 Jan");
    const why = refuse(read.start) ?? (read.end !== read.start ? refuse(read.end) : null);
    if (why) return setNote(why);
    setNote(null);
    const next = (range ? read : read.start) as CalendarValue<M>;
    if (!sameValue(next, value)) set(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && draft !== null) {
      e.preventDefault(); // read it first, so a form sends the new date on the next Enter
      commit();
    } else if (e.key === "ArrowDown" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      commit();
      setOpen(true);
    }
  };

  const invalid = !!note || !!ariaInvalid;

  return (
    <div className={"min-w-0 " + className}>
      <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={note} disabled={disabled}>
        <div data-date-field="" className="relative [--date-start:2.75rem] in-[[data-material=plain]]:[--date-start:0.875rem] in-[[data-material=plain]]:[&_input]:pe-11">
          <Input
            id={id}
            value={text}
            onValueChange={(t) => {
              setDraft(t);
              setNote(null);
            }}
            {...selectOnEnter}
            onBlur={(e) => {
              selectOnEnter.onBlur(e);
              commit();
            }}
            onKeyDown={onKeyDown}
            disabled={disabled}
            required={required}
            autoComplete="off"
            spellCheck={false}
            placeholder={range ? "Pick or type dates" : "Pick or type a date"}
            aria-invalid={invalid || undefined}
            aria-describedby={[describedBy, note ? noteId : undefined].filter(Boolean).join(" ") || undefined}
            style={{ paddingInlineStart: "var(--date-start)" }}
            className="tabular-nums"
          />
          <Popover
            open={open}
            onOpenChange={setOpen}
            align={align}
            trigger={
              <button type="button" disabled={disabled} aria-label={`Calendar for ${label}`} className={opener}>
                <CalendarIcon />
              </button>
            }
          >
            <InPicker value>
              <Calendar<M> mode={mode} value={value} onValueChange={pick} range={limits} className="mx-auto" />
            </InPicker>
          </Popover>
        </div>
      </FieldFrame>
      {/* Why a typed date was not taken, said once. */}
      <span role="status" className="sr-only">
        {note}
      </span>
      {name && !range && <input type="hidden" name={name} value={picked.start ?? ""} />}
      {name && range && (
        <>
          <input type="hidden" name={`${name}-start`} value={picked.start ?? ""} />
          <input type="hidden" name={`${name}-end`} value={picked.end ?? ""} />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- booking calendar */

/**
 * BookingCalendar: pick an open day and a timeslot, then confirm, on one paper. Days are circles on a 7-column grid
 * (unavailable ones quiet and out of reach, today in a grey bubble, the chosen day filled); the day's timeslots sit
 * beside the month at @md and up, a radiogroup; confirming turns the paper into the booked day and time with a
 * Change time pill. role="grid" with one tab stop and arrow keys across days, PageUp/PageDown change month.
 */
export type BookingDay = {
  /** ISO date, YYYY-MM-DD (e.g. "2026-11-19"). */
  date: string;
  /** Open timeslots on this day, in order (e.g. ["09:30", "11:00", "14:00"]). Empty means unavailable. */
  slots: string[];
};

export type Booked = {
  /** Booked ISO date, YYYY-MM-DD. */
  date: string;
  /** Booked timeslot label, e.g. "11:00". */
  slot: string;
};

export type BookingCalendarProps = {
  /** What is being booked, e.g. "Portfolio chat". */
  title?: string;
  /** Quiet detail beside or under the title, e.g. "20 min · Video". */
  detail?: string;
  /** Days with open slots. Dates absent or with no slots are unavailable. */
  availability: BookingDay[];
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
  onBook?: (booking: Booked) => void;
  /** Starting confirmed booking, for previewing or restoring a booked state. */
  defaultBooked?: Booked | null;
  /** Label for the confirm button. Default "Book". */
  actionLabel?: string;
  className?: string;
};

const BK_WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const BK_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
const BK_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const BK_DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type BkMonth = { year: number; month: number }; // month is 0-indexed

function bkParseIso(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function bkToIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function bkShiftMonth({ year, month }: BkMonth, by: number): BkMonth {
  const d = new Date(Date.UTC(year, month + by, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

function bkFormatDayShort(iso: string): string {
  const p = bkParseIso(iso);
  if (!p) return iso;
  const d = new Date(Date.UTC(p.year, p.month, p.day));
  return `${BK_DAYS_SHORT[d.getUTCDay()]} ${p.day} ${BK_MONTHS_SHORT[p.month]}`;
}

function bkFormatDayLong(iso: string): string {
  const p = bkParseIso(iso);
  if (!p) return iso;
  const d = new Date(Date.UTC(p.year, p.month, p.day));
  return `${BK_DAYS_SHORT[d.getUTCDay()]}, ${p.day} ${BK_MONTHS[p.month]} ${p.year}`;
}

/** Build the Monday-first weeks of a month (4 to 6 rows, 7 cells each; null outside the month). */
function bkMonthWeeks({ year, month }: BkMonth): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(bkToIso(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** The booking calendar, an option of the date picker: pick an open day, pick a timeslot, confirm on one white paper. */
export function BookingCalendar({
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
}: BookingCalendarProps) {
  /* These parts are named in Depth's materials, so only Depth names them. */
  const depth = useMaterial() === "flat";
  /* Press's keys are square-cornered and 44 high, a chosen one is the ink, as the Calendar's picked day, and Book is its
     one blue key. Today keeps the Calendar's 1px ring, in a grey that reads on a key by night too. The other worlds that draw this body keep their rounds. */
  const press = useMaterial() === "press";
  const picked = "bg-fg text-canvas shadow-(--block-lift) forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";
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

  const [booked, setBooked] = useState<Booked | null>(defaultBooked);
  const [live, setLive] = useState("");

  /* Visible month follows the selected day when controlled, or steps by Previous / Next. */
  const [view, setView] = useState<BkMonth>(() => {
    const p = bkParseIso(selectedDay) ?? { year: 2026, month: 10, day: 1 };
    return { year: p.year, month: p.month };
  });

  useEffect(() => {
    const p = bkParseIso(selectedDay);
    if (p && (p.year !== view.year || p.month !== view.month)) {
      setView({ year: p.year, month: p.month });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDay]);

  /* Month bounds from availability, so Previous / Next never wander into empty years. */
  const monthRange = useMemo(() => {
    const parsed = availability.map((d) => bkParseIso(d.date)).filter((p): p is NonNullable<typeof p> => p !== null);
    if (!parsed.length) return { min: view, max: view };
    parsed.sort((a, b) => a.year - b.year || a.month - b.month);
    const first = parsed[0]!;
    const last = parsed[parsed.length - 1]!;
    return { min: { year: first.year, month: first.month }, max: { year: last.year, month: last.month } };
  }, [availability, view]);

  const canPrev = view.year > monthRange.min.year || (view.year === monthRange.min.year && view.month > monthRange.min.month);
  const canNext = view.year < monthRange.max.year || (view.year === monthRange.max.year && view.month < monthRange.max.month);

  const weeks = useMemo(() => bkMonthWeeks(view), [view]);
  const slots = byDate.get(selectedDay) ?? [];

  /* Focusable cell in the current month: the chosen day if in view, else the first open day in view, else the 1st. */
  const [focusDay, setFocusDay] = useState<string>(selectedDay);
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());
  const changeBtnRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<"booked" | "picker" | null>(null);

  const inView = (iso: string) => {
    const p = bkParseIso(iso);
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
      if (announce) setLive(`${bkFormatDayLong(iso)}, ${nextSlots.length} open ${nextSlots.length === 1 ? "time" : "times"}`);
    },
    [byDate, controlledDay, controlledSlot, onDayChange, onSlotChange, selectedSlot],
  );

  const pickSlot = useCallback(
    (next: string, announce = true) => {
      if (controlledSlot === undefined) setOwnSlot(next);
      onSlotChange?.(next);
      if (announce) setLive(`${next} on ${bkFormatDayShort(selectedDay)}`);
    },
    [controlledSlot, onSlotChange, selectedDay],
  );

  /* Focus moves before the next key is read: a frame later, a fast arrow would start from the old day. */
  const focusOn = (day: string) => {
    flushSync(() => setFocusDay(day));
    cellRefs.current.get(day)?.focus({ preventScroll: true });
  };

  const stepMonth = (by: number, moveFocus = false) => {
    const next = bkShiftMonth(view, by);
    setView(next);
    setLive(`${BK_MONTHS[next.month]} ${next.year}`);
    if (moveFocus) {
      const nextWeeks = bkMonthWeeks(next).flat();
      const target = nextWeeks.find((d): d is string => d !== null && byDate.has(d)) ?? nextWeeks.find((d): d is string => d !== null);
      if (target) focusOn(target);
    }
  };

  const confirm = () => {
    if (!selectedSlot) return;
    const next: Booked = { date: selectedDay, slot: selectedSlot };
    pendingFocusRef.current = "booked";
    setBooked(next);
    setLive(`Booked ${title} for ${bkFormatDayShort(next.date)} at ${next.slot}`);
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
      const p = bkParseIso(cur)!;
      const dow = (new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay() + 6) % 7;
      next = addDays(cur, -dow);
    } else if (e.key === "End") {
      const p = bkParseIso(cur)!;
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
    const p = bkParseIso(probe)!;
    if (p.year !== view.year || p.month !== view.month) setView({ year: p.year, month: p.month });
    focusOn(probe);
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
        data-depth-part="booking-calendar"
        data-part={depth ? "paper" : undefined}
        className="matter-paper rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @md:p-5 max-[26rem]:p-[min(1rem,3vw)]"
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
                  <CheckCircleIcon size={16} aria-hidden="true" className="text-success-mark" />
                  Booked
                </p>
                <p id={headingId} className="text-figure tabular-nums text-fg @md:text-figure-lg">
                  {bkFormatDayShort(booked.date)} · {booked.slot}
                </p>
                <p className="text-body text-fg-muted">
                  {title}
                  {detail ? ` · ${detail}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  ref={(el) => {
                    changeBtnRef.current = el;
                    if (el && pendingFocusRef.current === "booked") {
                      pendingFocusRef.current = null;
                      el.focus({ preventScroll: true });
                    }
                  }}
                  data-part={depth ? "pill" : undefined}
                  data-hook={depth ? undefined : "booking-change"}
                  onClick={edit}
                >
                  Change time
                </Button>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p id={headingId} data-month="" className="truncate text-body font-label text-fg @md:text-h3">
                      {BK_MONTHS[view.month]} <span className="font-normal text-fg-muted tabular-nums">{view.year}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button icon={<ChevronLeftIcon />} size={press ? "md" : "sm"} variant="secondary" aria-label="Previous month" disabled={!canPrev} onClick={() => stepMonth(-1)} />
                    <Button icon={<ChevronRightIcon />} size={press ? "md" : "sm"} variant="secondary" aria-label="Next month" disabled={!canNext} onClick={() => stepMonth(1)} />
                  </div>
                </div>

                <div role="grid" aria-label={`${BK_MONTHS[view.month]} ${view.year}`} onKeyDown={onGridKey} className="grid gap-0.5 @md:gap-1">
                  <div role="row" className="grid grid-cols-7 pb-0.5 text-center">
                    {BK_WEEKDAYS.map((w) => (
                      <span key={w} role="columnheader" aria-label={w} className="@container text-caption font-normal text-fg-subtle">
                        {/* One letter where two would run into the next. */}
                        {w[0]}
                        <span className="hidden @min-[1.75em]:inline">{w[1]}</span>
                      </span>
                    ))}
                  </div>
                  {weeks.map((week, wi) => (
                    <div key={wi} role="row" className="grid grid-cols-7">
                      {week.map((iso, di) => {
                        if (!iso) {
                          return <span key={`e-${wi}-${di}`} role="gridcell" aria-hidden="true" className={press ? "h-control-md" : "h-7 @md:h-9"} />;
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
                              aria-label={`${bkFormatDayLong(iso)}${isToday ? ", today" : ""}${open ? `, ${byDate.get(iso)!.length} open` : ", unavailable"}`}
                              aria-pressed={chosen}
                              aria-current={isToday ? "date" : undefined}
                              onClick={() => open && pickDay(iso)}
                              className={
                                "relative grid w-full place-items-center text-small tabular-nums matter-press " +
                                (press ? "h-control-md max-w-11 rounded-control focus-visible:z-1 " : "aspect-square max-w-7 rounded-pill in-[[data-material=device]]:rounded-control in-[[data-material=heat]]:rounded-control @md:max-w-9 ") +
                                "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                                (press && chosen
                                  ? "cursor-pointer font-label " + picked
                                  : press && open
                                    ? "cursor-pointer bg-block text-fg hover:bg-[color-mix(in_oklab,var(--block),var(--fg)_10%)] " + (isToday ? "font-label shadow-[var(--block-lift),inset_0_0_0_1px_var(--fg-muted)]" : "shadow-(--block-lift)")
                                    : chosen
                                  ? "cursor-pointer bg-fg font-label text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                                  : open
                                    ? (isToday ? "cursor-pointer bg-block font-label text-fg " : "cursor-pointer text-fg hover:bg-block ")
                                    : "cursor-default text-fg-disabled" + (press && isToday ? " shadow-[inset_0_0_0_1px_var(--fg-muted)]" : ""))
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
                    {bkFormatDayShort(selectedDay)}
                  </span>
                  <span className="shrink-0 text-caption font-normal text-fg-muted tabular-nums">
                    {slots.length > 0 ? `${slots.length} open` : "Full"}
                  </span>
                </div>

                {slots.length > 0 ? (
                  <motion.div
                    key={selectedDay}
                    role="radiogroup"
                    aria-label={`Available times for ${bkFormatDayShort(selectedDay)}`}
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
                            "matter-target relative flex cursor-pointer items-center justify-center px-2 text-small font-label tabular-nums " +
                            (press ? "h-control-md rounded-control " : "h-9 rounded-pill in-[[data-material=device]]:rounded-control in-[[data-material=heat]]:rounded-control in-[[data-material=matte]]:rounded-control ") +
                            "matter-press " +
                            "@md:px-4 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                            (press
                              ? chosen
                                ? picked
                                : "bg-block text-fg shadow-(--block-lift) hover:bg-[color-mix(in_oklab,var(--block),var(--fg)_10%)]"
                              : chosen
                              ? "bg-fg text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText] " +
                                /* Plain: the chosen time is the pale shape; the one black pill is Book. */
                                "in-[[data-material=plain]]:bg-(--shape) in-[[data-material=plain]]:text-fg in-[[data-material=plain]]:font-title " +
                                /* Device: the chosen key stays down with an ink bar; the ink key is the one that books. */
                                "in-[[data-material=device]]:bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] in-[[data-material=device]]:text-fg in-[[data-material=device]]:translate-y-(--press-depth) in-[[data-material=device]]:shadow-(--block-press) " +
                                "in-[[data-material=device]]:after:absolute in-[[data-material=device]]:after:bottom-1 in-[[data-material=device]]:after:left-1/2 in-[[data-material=device]]:after:h-0.5 in-[[data-material=device]]:after:w-3.5 in-[[data-material=device]]:after:-translate-x-1/2 in-[[data-material=device]]:after:rounded-pill in-[[data-material=device]]:after:bg-current"
                              : "bg-block text-fg hover:bg-(--block-hover) in-[[data-material=device]]:shadow-(--key-lift)")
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
                  <Button
                    variant="primary"
                    className="w-full justify-center tabular-nums"
                    data-part={depth ? "pill" : undefined}
                    data-book=""
                    disabled={!selectedSlot}
                    onClick={confirm}
                  >
                    {selectedSlot ? `${actionLabel} ${selectedSlot}` : actionLabel}
                  </Button>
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
