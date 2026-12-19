/**
 * Date picker: a day, or a range of days, from a month calendar (components.md, "Date picker"). Calendar is the
 * grid on its own; DatePicker is a field that opens it in a Popover; BookingCalendar is the option that adds a
 * day's timeslots and a booking confirmation.
 *
 * - Values are YYYY-MM-DD strings, never Date objects. The date math here runs on whole days counted from
 *   1970-01-01 in UTC, and Intl formats with timeZone "UTC", so no time zone can move a day. Today is the
 *   viewer's own date. It is read after hydration (null on the server), so Next.js never renders a stale
 *   ring. The locale defaults to en-GB and the week to Monday, both props.
 * - Calendar: a header with the month and year at the body size in --fg and previous and next as icon-only
 *   ghost sm Buttons (44px on a coarse pointer). Weekday names in caption --fg-subtle, from Intl. Always six
 *   weeks, so the height never changes. Days are 40px cells (44 on a coarse pointer) at the control radius,
 *   numbers at the small size with tabular figures. Days of the last and next month are
 *   --fg-disabled and inert: they carry no state and take no pointer, and the keys page to them. Disabled
 *   days (min, max, isDisabled) are --fg-disabled too, take no hover and stay reachable by the keys, as
 *   aria-disabled buttons.
 * - Day states: hover fills with fg 6% on the instant tier (a finger's press too). Today has an inset 1px
 *   --line-strong ring. A picked day is an --fg fill with --canvas text, never the accent (R6). In a range the
 *   two ends are filled and the days between sit on an fg 8% band that runs square across each row; the band
 *   covers the end cells too, rounded on their outer side, so it only shows its round end under a preview.
 *   While the second end is chosen, the pointer (or the focused day) previews the band. Picking the second
 *   end before the first swaps them.
 * - Flat (proposals/flat-pill.md): days are circles, a picked day or a range end an ink circle with
 *   --canvas on it, the days between a --surface-3 band. The field is a grey pill with no
 *   outline (ink ring on focus, danger ring on an error). The presets column loses its divider and the chosen
 *   preset is a grey bubble.
 * - Keyboard: the date grid pattern. One day is the tab stop (the picked day, else today, kept inside min and
 *   max). Arrows move a day or a week, Home and End go to the week's ends, PageUp and PageDown a month (the
 *   same day, or the month's last), with Shift a year. Enter or Space picks (the day is a real button). Focus
 *   is an inset 2px --focus ring. Paging past min or max stops at them, and the previous and next buttons
 *   disable there and hand focus to each other.
 * - Motion: a new month slides half of the travel token in from the side it comes from and cross-fades, on
 *   the responsive tier, as Tabs panels do: the old month leaves a quarter of it the other way on the exit
 *   token, taken out of the flow (popLayout) so the grid never jumps. The month name cross-fades with it.
 *   Nothing else moves. The hooks return 0 under reduced motion.
 * - Accessibility: the grid is labelled by the month, a polite live region that also announces paging.
 *   Each day's button reads in full ("Saturday 17 October 2026, today, selected", the date as Intl writes it for
 *   the locale), and its gridcell carries aria-selected. Another month's day is an aria-disabled gridcell with a
 *   hidden number. A leaving month is inert.
 *
 * DatePicker:
 * - Field: the Select's raised trigger, its look and sizes (copied: select.tsx does not export them). You press
 *   it, so it is a block, not a cut (R3), and it stays pressed while the calendar is open. It shows the date in
 *   words from Intl ("17 Oct 2026"; a range is "3 Oct to 17 Oct 2026") or a placeholder in --fg-subtle, with
 *   a 16px calendar icon at the end. It is a button with aria-haspopup="dialog", named by its label and its
 *   value. Label above, hint or error below, as SelectField's.
 * - It opens the Calendar in a PopoverContent, which is a bottom sheet on compact screens. Focus lands on the
 *   tab-stop day. Picking a day closes it and focus returns to the field at once; in a range it closes after
 *   the second day. Presets sit in a column of 36px rows beside the calendar, and above it as a row of sm
 *   secondary Buttons on compact screens. A preset is a pick, so it closes the popover too.
 * - PopoverContent's widths (256, 320, 384) cannot hold a 280px calendar and a presets column, so on the
 *   desktop the panel makes the popover surface hug it (one inline width, set before Radix measures it).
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
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { useDevice, useMaterial, useExit, useMotionDial, useTransition, useTravel } from "@/motion";
import { Button } from "@/components/button";
import { CalendarIcon, CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover";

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

function useFormats(locale: string) {
  return useMemo(() => {
    const make = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o });
    return {
      month: make({ month: "long", year: "numeric" }),
      weekday: make({ weekday: "short" }),
      weekdayLong: make({ weekday: "long" }),
      full: make({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      day: make({ day: "numeric" }),
      field: make({ day: "numeric", month: "short", year: "numeric" }),
      fieldNoYear: make({ day: "numeric", month: "short" }),
    };
  }, [locale]);
}

/** The field's words: "17 Oct 2026", or "3 Oct to 17 Oct 2026" for a range. Null when nothing is picked. */
function fieldText(value: unknown, fmt: ReturnType<typeof useFormats>): string | null {
  const { start, end } = readValue(value);
  if (!start || !end) return null;
  if (start === end) return fmt.field.format(asUtc(start));
  const from = start.slice(0, 4) === end.slice(0, 4) ? fmt.fieldNoYear : fmt.field;
  return `${from.format(asUtc(start))} to ${fmt.field.format(asUtc(end))}`;
}

/* ------------------------------------------------------------------ props */

/* DatePicker's props come first, so its docs table starts with the label, the hint and the error. */
export type DatePickerSize = "sm" | "md" | "lg";

/** A one-click choice beside the calendar, such as "Last 7 days". */
export type DatePreset<M extends CalendarMode = "single"> = {
  /** What the row or button says. */
  label: string;
  /** What it picks: a YYYY-MM-DD string, or { start, end } in range mode. */
  value: CalendarValue<M>;
};

export type DatePickerProps<M extends CalendarMode = "single"> = Omit<CalendarProps<M>, "label" | "className"> & {
  /** The label above the field. It also names the popover, and is the sheet's heading on a phone. Required, because a placeholder is not a label. */
  label: string;
  /** A hint under the field. An error replaces it. */
  hint?: ReactNode;
  /** Shown in danger color under the field and linked with aria-describedby. Also draws the danger edge. Say how to fix it. */
  error?: ReactNode;
  /** Shown while nothing is picked, in the subtle color. Defaults to "Choose a date", or "Choose dates" for a range. */
  placeholder?: string;
  /** Height on the shared control scale: sm is 32, md is 44, lg is 56. Use lg next to an lg button. */
  size?: DatePickerSize;
  /** The field name a form sends the value under, as YYYY-MM-DD. A range sends two: name-start and name-end. */
  name?: string;
  /** One-click choices, such as "Last 7 days". A column of rows beside the calendar, and a row of buttons above it on a phone. */
  presets?: DatePreset<M>[];
  /** Dims the field and keeps the calendar closed. */
  disabled?: boolean;
  /** The id of the field's button. One is made for you. */
  id?: string;
  /** Extra classes for the field's wrapper, such as a width. */
  className?: string;
};

/* --------------------------------------------------------------- calendar */

export type CalendarProps<M extends CalendarMode = "single"> = {
  /** "single" (the default) picks one day. "range" picks a start and then an end, and previews the band while the end is chosen. */
  mode?: M;
  /** The picked day as YYYY-MM-DD, or { start, end } in range mode. Pair it with onValueChange. Leave it out and the calendar keeps its own. */
  value?: CalendarValue<M> | null;
  /** The value to start with when you do not control it. */
  defaultValue?: CalendarValue<M> | null;
  /** Called with the picked day, or in range mode with { start, end } once the second end is picked. */
  onValueChange?: (value: CalendarValue<M>) => void;
  /** The earliest day that can be picked, as YYYY-MM-DD. Earlier days are dimmed, and the calendar does not page before its month. */
  min?: string;
  /** The latest day that can be picked, as YYYY-MM-DD. Later days are dimmed, and the calendar does not page past its month. */
  max?: string;
  /** Rules out more days, such as weekends: return true for a day that cannot be picked. It gets the day as YYYY-MM-DD. */
  isDisabled?: (date: string) => boolean;
  /** The locale for the month, the weekday names and each day's spoken name, as a BCP 47 tag. */
  locale?: string;
  /** The first column of each week: 0 is Sunday, 1 is Monday. */
  weekStartsOn?: Weekday;
  /** Names the calendar as a group for assistive tech, such as "Studio schedule". The grid itself is named by the month. */
  label?: string;
  /** Extra classes for the root, such as a margin. The calendar is as wide as its seven columns. */
  className?: string;
};

/** Set by DatePicker: the tab-stop day is where focus lands when the popover opens. */
const InPicker = createContext(false);

/** The fg 6% fill a day or a preset row takes under the pointer, and under a finger while it is pressed. */
const HOVER =
  "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";
/** Day cells: 40px, 44px on a finger. In a container narrower than seven of them the columns share what there is. */
const CELL = "aspect-square w-full";
const ROW = "grid grid-cols-[repeat(7,minmax(0,2.5rem))] pointer-coarse:grid-cols-[repeat(7,minmax(0,2.75rem))]";

const dayBase =
  "matter-target relative grid size-full place-items-center rounded-control in-[[data-material=flat],[data-material=matte]]:rounded-pill text-small tabular-nums select-none " +
  "[-webkit-tap-highlight-color:transparent] transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

/** One day as it is drawn and read. */
type Day = {
  date: string;
  /** Inside the month on show. Other days carry no state and take no pointer. */
  inMonth: boolean;
  disabled: boolean;
  today: boolean;
  /** Filled with --fg: the picked day, a range's ends, or the first end while the second is chosen. */
  filled: boolean;
  /** Where the fg 8% band sits in this cell. */
  band: "none" | "mid" | "start" | "end";
  selected: boolean;
  name: string;
};

/**
 * A month grid: the month and year, previous and next, the weekday names and six weeks of days. Pick one day, or a
 * range with mode="range". Values are YYYY-MM-DD strings. Use it on its own beside a schedule or a list; use
 * DatePicker for a form field.
 */
export function Calendar<M extends CalendarMode = "single">({
  mode,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDisabled,
  locale = "en-GB",
  weekStartsOn = 1,
  label,
  className = "",
}: CalendarProps<M>) {
  const range = mode === "range";
  const inPicker = useContext(InPicker);
  const fmt = useFormats(locale);
  const today = useToday();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const titleId = useId();

  const [inner, setInner] = useState<CalendarValue<M> | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const picked = readValue(value);

  /* The first end of a range while the second is being chosen. Nothing is reported until both are picked. */
  const [pending, setPending] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  /* The tab stop. It follows the value when the value changes from outside (a preset, a parent), and stays where it
     is when the change came from a pick here, so a range picked across two months keeps showing the second. */
  const [chosen, setChosen] = useState<string | null>(null);
  const key = `${picked.start}/${picked.end}`;
  const [seen, setSeen] = useState(key);
  const [own, setOwn] = useState<string | null>(null);
  if (seen !== key) {
    setSeen(key);
    if (key !== own) {
      setChosen(picked.start);
      setPending(null);
    }
  }
  const focus = clampDay(chosen ?? picked.start ?? today ?? new Date().toISOString().slice(0, 10), min, max);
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
    const col = (getWeekday(focus) - weekStartsOn + 7) % 7;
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

  /* The band: a committed range, or the first end and the day under the pointer (or the focused day) while the second
     end is chosen. */
  const lead = pending ? (hover ?? focus) : null;
  const [lo, hi] = pending
    ? pending <= lead! ? [pending, lead!] : [lead!, pending]
    : [range ? picked.start : null, range ? picked.end : null];

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    /* 1970-01-04 was a Sunday. */
    const sample = fromDays(3 + ((weekStartsOn + i) % 7));
    return { short: fmt.weekday.format(asUtc(sample)), long: fmt.weekdayLong.format(asUtc(sample)) };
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
    const name = [fmt.full.format(asUtc(date)), isToday ? "today" : null, state].filter(Boolean).join(", ");
    return { date, inMonth, disabled: blocked(date), today: isToday, filled, band, selected, name };
  };

  const weeks = sixWeeks(month, weekStartsOn).map((week) => week.map(describe));
  const title = fmt.month.format(asUtc(`${month}-01`));

  const variants: Variants = {
    in: (d: 1 | -1) => ({ opacity: 0, x: d * (travel / 2) }),
    show: { opacity: 1, x: 0, transition: enter },
    out: (d: 1 | -1) => ({ opacity: 0, x: -d * (travel / 4), transition: exit }),
  };

  const nav = "pointer-coarse:h-control-md pointer-coarse:w-control-md";

  return (
    <div
      ref={root}
      role={label ? "group" : undefined}
      aria-label={label}
      className={"grid w-full max-w-max content-start gap-3 " + className}
    >
      <div className="flex items-center justify-between gap-2">
        {/* The grid's name, and a polite live region, so paging is announced. The animated title is only seen. */}
        <span id={titleId} aria-live="polite" aria-atomic="true" className="sr-only">
          {title}
        </span>
        <div aria-hidden="true" className="relative min-w-0 flex-1">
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
        </div>
        <div className="flex items-center gap-1">
          <Button
            ref={prevButton}
            iconOnly
            size="sm"
            variant="ghost"
            aria-label="Previous month"
            disabled={!canPrev}
            onClick={() => page(-1)}
            className={nav}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            ref={nextButton}
            iconOnly
            size="sm"
            variant="ghost"
            aria-label="Next month"
            disabled={!canNext}
            onClick={() => page(1)}
            className={nav}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>

      <div role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} onPointerLeave={() => setHover(null)} className="grid gap-1">
        <div role="row" className={ROW}>
          {weekdays.map((w) => (
            <div
              key={w.long}
              role="columnheader"
              aria-label={w.long}
              className="grid h-6 w-full place-items-center text-caption text-fg-subtle"
            >
              {w.short}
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
              format={fmt.day}
              onPick={pick}
              onHover={pending ? setHover : undefined}
            />
          </AnimatePresence>
        </div>
      </div>
    </div>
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
  format: Intl.DateTimeFormat;
  onPick: (date: string) => void;
  onHover?: (date: string) => void;
};

/** One month's six weeks. It forwards its ref, because AnimatePresence's popLayout measures the leaving month. */
function MonthRows({ ref, month, weeks, focus, dir, variants, autoFocus, format, onPick, onHover }: MonthRowsProps) {
  const present = useIsPresent();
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
      {weeks.map((week) => (
        <div key={week[0]!.date} role="row" className={ROW}>
          {week.map((d) => (
            <DayCell key={d.date} day={d} tabStop={d.date === focus} autoFocus={autoFocus} format={format} onPick={onPick} onHover={onHover} />
          ))}
        </div>
      ))}
    </motion.div>
  );
}

const BAND: Record<Day["band"], string> = {
  none: "",
  mid: "",
  start: "rounded-l-control",
  end: "rounded-r-control",
};

function DayCell({
  day,
  tabStop,
  autoFocus,
  format,
  onPick,
  onHover,
}: {
  day: Day;
  tabStop: boolean;
  autoFocus: boolean;
  format: Intl.DateTimeFormat;
  onPick: (date: string) => void;
  onHover?: (date: string) => void;
}) {
  const number = format.format(asUtc(day.date));
  if (!day.inMonth) {
    /* Another month's day: inactive here (aria-disabled), so its dimmed number is exempt from contrast, as a disabled control's is. */
    return (
      <div role="gridcell" aria-disabled="true" className={"grid place-items-center text-small tabular-nums text-fg-disabled select-none " + CELL}>
        <span aria-hidden="true">{number}</span>
      </div>
    );
  }
  const look = day.filled
    ? "bg-fg text-canvas in-[[data-material=flat],[data-material=matte]]:bg-fg in-[[data-material=flat],[data-material=matte]]:text-canvas forced-colors:in-[[data-material=flat],[data-material=matte]]:[forced-color-adjust:none] forced-colors:in-[[data-material=flat],[data-material=matte]]:bg-[Highlight] forced-colors:in-[[data-material=flat],[data-material=matte]]:text-[HighlightText]"
    : day.disabled
      ? "text-fg-disabled"
      : "text-fg " + HOVER;
  return (
    <div role="gridcell" aria-selected={day.selected} className={"relative " + CELL}>
      {day.band !== "none" && (
        <span aria-hidden="true" className={"absolute inset-0 bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] in-[[data-material=flat],[data-material=matte]]:bg-surface-3 " + BAND[day.band]} />
      )}
      <button
        type="button"
        data-day={day.date}
        data-autofocus={autoFocus && tabStop ? "" : undefined}
        tabIndex={tabStop ? 0 : -1}
        aria-label={day.name}
        aria-disabled={day.disabled || undefined}
        onClick={() => onPick(day.date)}
        onPointerEnter={onHover && !day.disabled ? () => onHover(day.date) : undefined}
        className={[
          dayBase,
          look,
          day.disabled ? "cursor-not-allowed" : "cursor-pointer",
          day.today && !day.filled ? "shadow-[inset_0_0_0_1px_var(--line-strong)]" : "",
        ].join(" ")}
      >
        {number}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------ date picker */

/* The Select trigger's look and sizes (select.tsx), which do not ship as exports. */
const field =
  "group/trigger flex w-full min-w-0 cursor-pointer items-center gap-control rounded-control bg-block text-left font-normal text-fg " +
  "data-placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "[-webkit-tap-highlight-color:transparent] " +
  "shadow-(--block-lift) enabled:active:shadow-(--block-press) data-[state=open]:shadow-(--block-press) " +
  "hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
  "transition-[background-color,color,translate] duration-(--dur-instant) ease-matter " +
  "active:translate-y-(--press-depth) disabled:active:translate-y-0 data-[state=open]:translate-y-(--press-depth) " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),var(--block-lift)] " +
  "aria-invalid:enabled:active:shadow-[inset_0_0_0_1px_var(--danger),var(--block-press)] " +
  "aria-invalid:data-[state=open]:shadow-[inset_0_0_0_1px_var(--danger),var(--block-press)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:data-placeholder:text-fg-disabled " +
  "disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  /* Flat (rule 4): a grey pill with no outline, the ink ring for focus, the danger ring for an error, disabled flat. */
  "in-[[data-material=flat],[data-material=matte]]:focus-visible:outline-none in-[[data-material=flat],[data-material=matte]]:focus-visible:shadow-(--focus-ring) " +
  "in-[[data-material=flat],[data-material=matte]]:aria-invalid:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=flat],[data-material=matte]]:aria-invalid:enabled:active:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=flat],[data-material=matte]]:aria-invalid:data-[state=open]:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=flat],[data-material=matte]]:disabled:shadow-none " +
  /* Device: clean surface trigger with a 1px hairline and cobalt focus ring. */
  "in-[[data-material=device]]:bg-cut in-[[data-material=device]]:hover:bg-surface-1 in-[[data-material=device]]:shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=device]]:enabled:active:shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=device]]:data-[state=open]:shadow-[inset_0_0_0_1px_var(--focus),var(--focus-ring)] in-[[data-material=device]]:aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] in-[[data-material=device]]:aria-invalid:enabled:active:shadow-[inset_0_0_0_1px_var(--danger)] in-[[data-material=device]]:aria-invalid:data-[state=open]:shadow-[inset_0_0_0_1px_var(--danger),var(--focus-ring)] in-[[data-material=device]]:active:translate-y-0 in-[[data-material=device]]:data-[state=open]:translate-y-0 in-[[data-material=device]]:disabled:bg-surface-2 in-[[data-material=device]]:disabled:text-fg-disabled in-[[data-material=device]]:disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border";

const sizes: Record<DatePickerSize, string> = {
  sm: "h-control-sm px-control-pad-sm text-small pointer-coarse:h-control-md",
  md: "h-control-md px-control-pad-md text-body",
  lg: "h-control-lg px-control-pad-lg text-(length:--control-text-lg)",
};

const presetRow =
  "flex h-9 w-full cursor-pointer items-center whitespace-nowrap rounded-control px-3 text-left text-small " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "hover:text-fg pointer-coarse:active:text-fg " +
  HOVER +
  " " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

const sameValue = (a: unknown, b: unknown) => {
  const x = readValue(a);
  const y = readValue(b);
  return x.start !== null && x.start === y.start && x.end === y.end;
};

/**
 * A form field that opens a Calendar: the Select trigger's look, the date in words, and the calendar in a popover (a
 * bottom sheet on a phone). Picking closes it, after the second day in a range. Pass name and a form gets the value.
 */
export function DatePicker<M extends CalendarMode = "single">({
  label,
  hint,
  error,
  placeholder,
  size = "md",
  name,
  presets,
  disabled = false,
  id: idProp,
  className = "",
  mode,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDisabled,
  locale = "en-GB",
  weekStartsOn = 1,
}: DatePickerProps<M>) {
  const range = mode === "range";
  const { compact } = useDevice();
  const fmt = useFormats(locale);
  const [inner, setInner] = useState<CalendarValue<M> | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);

  const auto = useId();
  const id = idProp ?? auto;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const noteId = `${id}-note`;
  const note = error ?? hint;
  const text = fieldText(value, fmt);
  const picked = readValue(value);

  /* A pick closes the popover and puts focus back on the field at once, not when the exit has played. */
  const pick = (next: CalendarValue<M>) => {
    setInner(next);
    onValueChange?.(next);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  const calendar = (
    <InPicker value>
      <Calendar<M>
        mode={mode}
        value={value}
        onValueChange={pick}
        min={min}
        max={max}
        isDisabled={isDisabled}
        locale={locale}
        weekStartsOn={weekStartsOn}
      />
    </InPicker>
  );

  return (
    <div className={"grid gap-2 " + className}>
      {/* The label points at the field, but a click only moves focus: a label click would otherwise open the calendar. */}
      <label
        id={labelId}
        htmlFor={id}
        onClick={(e) => {
          e.preventDefault();
          trigger.current?.focus();
        }}
        className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}
      >
        {label}
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={trigger}
            id={id}
            type="button"
            disabled={disabled}
            aria-labelledby={`${labelId} ${valueId}`}
            aria-describedby={note ? noteId : undefined}
            aria-invalid={error ? true : undefined}
            data-placeholder={text ? undefined : ""}
            className={field + " " + sizes[size]}
          >
            <span id={valueId} className="min-w-0 flex-1 truncate">
              {text ?? placeholder ?? (range ? "Choose dates" : "Choose a date")}
            </span>
            <CalendarIcon className="shrink-0 text-fg-subtle in-[[data-material=device]]:text-field-ink-subtle group-disabled/trigger:text-fg-disabled" />
          </button>
        </PopoverTrigger>
        <PopoverContent label={label} padded={compact}>
          {compact ? (
            <div className="grid gap-4">
              {presets && presets.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {presets.map((p) => (
                    <Button key={p.label} size="sm" className="pointer-coarse:h-control-md" onClick={() => pick(p.value)}>
                      {p.label}
                    </Button>
                  ))}
                </div>
              )}
              {calendar}
            </div>
          ) : (
            <Hug>
              {presets && presets.length > 0 && (
                <div className="grid min-w-32 content-start border-r border-line pt-3 pr-1 in-[[data-material=flat],[data-material=matte]]:border-r-0">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => pick(p.value)}
                      className={presetRow + " " + (sameValue(p.value, value) ? "text-fg in-[[data-material=flat],[data-material=matte]]:bg-surface-3 forced-colors:underline" : "text-fg-muted")}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="p-3">{calendar}</div>
            </Hug>
          )}
        </PopoverContent>
      </Popover>
      {name && !range && <input type="hidden" name={name} value={picked.start ?? ""} />}
      {name && range && (
        <>
          <input type="hidden" name={`${name}-start`} value={picked.start ?? ""} />
          <input type="hidden" name={`${name}-end`} value={picked.end ?? ""} />
        </>
      )}
      {note && (
        <p id={noteId} className={"text-small " + (error ? "text-danger" : "text-fg-subtle")}>
          {note}
        </p>
      )}
    </div>
  );
}

/**
 * The desktop panel. PopoverContent's widths are 256, 320 and 384, and a calendar with a presets column needs more,
 * so the surface hugs this panel instead. It is set in a layout effect, before Radix measures and places the surface.
 */
function Hug({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const surface = ref.current?.closest<HTMLElement>("[data-popover-surface]");
    if (surface) {
      surface.style.width = "auto";
      surface.dataset.depthFloat = "date-picker";
    }
  }, []);
  return (
    <div ref={ref} className="flex">
      {children}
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

const BK_CIRCLE_NAV =
  "matter-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill bg-block text-fg " +
  "transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) " +
  "motion-safe:active:scale-[var(--press-scale)] disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]";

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

  const stepMonth = (by: number, moveFocus = false) => {
    const next = bkShiftMonth(view, by);
    setView(next);
    setLive(`${BK_MONTHS[next.month]} ${next.year}`);
    if (moveFocus) {
      const nextWeeks = bkMonthWeeks(next).flat();
      const target = nextWeeks.find((d): d is string => d !== null && byDate.has(d)) ?? nextWeeks.find((d): d is string => d !== null);
      if (target) {
        setFocusDay(target);
        requestAnimationFrame(() => cellRefs.current.get(target)?.focus({ preventScroll: true }));
      }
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
        data-depth-part="booking-calendar"
        data-part={depth ? "paper" : undefined}
        className="matter-paper rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @md:p-5"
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
                <button
                  ref={(el) => {
                    changeBtnRef.current = el;
                    if (el && pendingFocusRef.current === "booked") {
                      pendingFocusRef.current = null;
                      el.focus({ preventScroll: true });
                    }
                  }}
                  type="button"
                  data-part={depth ? "pill" : undefined}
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
                      {BK_MONTHS[view.month]} <span className="font-normal text-fg-muted tabular-nums">{view.year}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label="Previous month" disabled={!canPrev} onClick={() => stepMonth(-1)} className={BK_CIRCLE_NAV}>
                      <ChevronLeftIcon />
                    </button>
                    <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => stepMonth(1)} className={BK_CIRCLE_NAV}>
                      <ChevronRightIcon />
                    </button>
                  </div>
                </div>

                <div role="grid" aria-label={`${BK_MONTHS[view.month]} ${view.year}`} onKeyDown={onGridKey} className="grid gap-0.5 @md:gap-1">
                  <div role="row" className="grid grid-cols-7 pb-0.5 text-center">
                    {BK_WEEKDAYS.map((w) => (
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
                              aria-label={`${bkFormatDayLong(iso)}${isToday ? ", today" : ""}${open ? `, ${byDate.get(iso)!.length} open` : ", unavailable"}`}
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
                    data-part={depth ? "pill" : undefined}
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
