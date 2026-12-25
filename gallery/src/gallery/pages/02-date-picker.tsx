import { useMaterial } from "@/motion";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { XCircleIcon } from "@/components/icons";
import {
  addDays,
  BookingCalendar,
  Calendar,
  DatePicker,
  getToday,
  getWeekday,
  type BookingDay,
  type DatePreset,
  type DateRange,
} from "@/components/date-picker";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "date-picker",
  title: "Date picker",
  lede: "A day or a range, in words, typed or picked from a month; or a day and a timeslot to book.",
  order: 2.08,
  group: "Inputs",
  verbs: ["select", "open"],
  summary:
    "The chosen date is the loud thing, in words (\"Tue 14 Jan\"), never a format hint. Type a date in any common form, or open the month from the calendar button: today is in ink, the chosen day an ink fill, days you can't pick are grey, and a range tints the days between its ends. Values are YYYY-MM-DD strings. A new month slides in from the side it comes from, and nothing else moves.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["date-picker"],
  exports: ["DatePicker", "Calendar", "BookingCalendar", "getToday", "addDays", "getWeekday", "parseDay"],
  usage: `import { DatePicker, Calendar, BookingCalendar, getToday, addDays, getWeekday } from "@/components/date-picker";

// One day. Values are YYYY-MM-DD strings, never Date objects. range says which days can be picked.
const [launch, setLaunch] = useState<string | null>(null);
<DatePicker label="Launch date" name="launch" range={{ min: getToday() }} value={launch} onValueChange={setLaunch} />

// A range, with presets above the calendar. A form gets period-start and period-end.
const today = getToday();
<DatePicker
  mode="range"
  label="Report period"
  name="period"
  defaultValue={{ start: addDays(today, -6), end: today }}
  range={{
    max: today,
    presets: [
      { label: "Last week", value: { start: addDays(today, -6), end: today } },
      { label: "Last month", value: { start: addDays(today, -29), end: today } },
    ],
  }}
/>

// The calendar on its own, with weekends ruled out.
<Calendar label="Handover call" value={day} onValueChange={setDay} range={{ isDisabled: (d) => [0, 6].includes(getWeekday(d)) }} />

// A day and a timeslot to book: only the days and times that are open.
<BookingCalendar
  title="Portfolio chat"
  detail="20 min · Video"
  today="2026-12-08"
  availability={[
    { date: "2026-12-08", slots: ["14:00", "16:30"] },
    { date: "2026-12-10", slots: ["09:30", "11:00", "14:00"] },
  ]}
  onBook={(booking) => console.log(booking)}
/>`,
  use: [
    "A day for something that happens once: a launch, a deadline, a handover call. Use DatePicker in a form, with range.min or range.max where the past or the future makes no sense.",
    "A report's period. Use mode=\"range\" and give it range.presets such as Last week, because most people want one of a few periods.",
    "A calendar that stays on the page beside what it filters, such as a schedule. Use Calendar on its own.",
    "Booking a short call or office hours, where a day and a time together are the job: BookingCalendar, with only the days and times that are actually open.",
    "Days that cannot be picked: before range.min, after range.max, or any day range.isDisabled rules out, such as weekends.",
    "Dates that must not drift. The values are plain YYYY-MM-DD strings, so no time zone can move a day on its way to the server.",
  ],
  skip: [
    "A time as well as a day. This picks whole days; pair it with a Select of times.",
    "A birth date or another day years away is fine to type, but paging there month by month is slow: say in your own words that typing works.",
    "A booking that needs more than one slot, recurring schedules or a team calendar. Keep BookingCalendar to one slot.",
    "Several separate days. A range is one start and one end.",
    "A relative period with no calendar, such as Last 7 days or Last 30 days alone. Use Segmented or Select.",
  ],
  keyboard: [
    [["ArrowDown"], "In the field: reads what was typed and opens the calendar with focus on the picked day, else today."],
    [["Enter"], "In the field: reads what was typed, as leaving the field does."],
    [["ArrowLeft", "ArrowRight"], "Moves a day. Past the first or last day of the month the next month slides in."],
    [["ArrowUp", "ArrowDown"], "Moves a week."],
    [["Home", "End"], "Moves to the first or last day of the week."],
    [["PageUp", "PageDown"], "Moves a month, to the same day or the month's last."],
    [["Shift+PageUp", "Shift+PageDown"], "Moves a year."],
    [["Enter", "Space"], "Picks the focused day. In a range the first pick is the start and the second the end. In the field's calendar it closes and focus returns to the calendar button."],
    [["Tab"], "Moves between the presets, previous and next, and the grid, which is one tab stop."],
    [["Esc"], "Closes the calendar, keeps the value and returns focus to the calendar button."],
  ],
  a11y: [
    "The grid is a role=\"grid\" named by the month, which is also a polite live region, so a screen reader hears the new month after paging. Weekday headers carry their full names.",
    "Each day is a button whose name reads in full, such as \"Saturday 17 October 2026, today, selected\", with start of range, end of range or in range in a range. Its gridcell carries aria-selected.",
    "Disabled days stay in the grid and in the arrow keys' path as aria-disabled buttons, so a person can hear why a day cannot be picked. Days of the last and next month are dimmed and take no pointer; the keys page to them.",
    "The field is a text field named by its label, holding the date in words. A date it cannot read, or a day that cannot be picked, puts the field back and says why under it, linked with aria-describedby, with aria-invalid, and once in a polite status. Your own error goes in through aria-describedby and aria-invalid.",
    "The calendar button beside the date is named for the field (\"Calendar for Launch date\") and opens a dialog named by the button. Focus lands on the picked day, or today, and goes back to the button when a pick closes it. On a phone it is a bottom sheet named the same way.",
    "Focus is an inset 2px ring in the focus color. The picked day is an ink fill with canvas text, never the accent, and today is marked by weight or a hairline ring, so neither depends on color alone: the names say both, and today carries aria-current=\"date\".",
    "Days are 40px, and 44px on a coarse pointer, as are previous and next, the presets and the calendar button. Under reduced motion the month changes at once, with no slide.",
    "BookingCalendar's timeslots are a radiogroup named for the chosen day, each change and the confirmation are announced once in a polite status, and its days read in full (\"Thu, 10 December 2026, 4 open\").",
    "A form gets YYYY-MM-DD through a hidden field named name, or name-start and name-end for a range. Validate on submit yourself and pass the message to error.",
  ],
};

/* ---------------------------------------------------------- book a timeslot */

/** Real upcoming availability across December 2026 and January 2027, with natural busy days and varying slots. */
const AVAILABILITY: BookingDay[] = [
  { date: "2026-12-08", slots: ["14:00", "15:30", "16:30"] },
  { date: "2026-12-09", slots: ["10:00", "13:30", "15:00", "16:30"] },
  { date: "2026-12-10", slots: ["09:30", "11:00", "14:00", "15:30"] },
  { date: "2026-12-11", slots: ["10:30", "13:00", "15:00", "17:00"] },
  { date: "2026-12-15", slots: ["09:30", "11:30", "14:30", "16:00"] },
  { date: "2026-12-16", slots: ["10:00", "14:00", "15:30", "17:00"] },
  { date: "2026-12-17", slots: ["09:30", "11:00", "13:30", "15:00"] },
  { date: "2026-12-18", slots: ["10:00", "11:30", "14:00", "16:30"] },
  { date: "2027-01-05", slots: ["09:30", "11:00", "14:00", "15:30"] },
  { date: "2027-01-06", slots: ["10:30", "13:30", "15:00", "16:30"] },
  { date: "2027-01-07", slots: ["09:30", "11:30", "14:30", "17:00"] },
  { date: "2027-01-08", slots: ["10:00", "13:00", "15:30", "16:30"] },
];

const TODAY = "2026-12-08";

function BookingDemo() {
  return <BookingCalendar title="Portfolio chat" detail="20 min · Video" today={TODAY} availability={AVAILABILITY} defaultDay="2026-12-10" defaultSlot="11:00" />;
}

function BookedDemo() {
  return (
    <BookingCalendar
      title="Office hours"
      detail="30 min · Studio call"
      today={TODAY}
      availability={AVAILABILITY}
      defaultDay="2026-12-15"
      defaultSlot="14:30"
      defaultBooked={{ date: "2026-12-15", slot: "14:30" }}
    />
  );
}

/** An error the demo's form draws under a field, which the field points at. */
function FormError({ id, children }: { id: string; children: string | null }) {
  return children ? (
    <p id={id} className="-mt-4 flex items-center gap-2 px-1 text-small text-fg">
      <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />
      {children}
    </p>
  ) : null;
}

/** A quiet status line beside a field, so each stage shows what it did. */
function Status({ children }: { children: string }) {
  return (
    <p role="status" className="min-h-5 text-caption font-normal text-fg-subtle">
      {children}
    </p>
  );
}

/** "Monday 19 October", for the demos' own words. The date is read at midnight UTC, so no time zone moves it. */
function spoken(date: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/* ------------------------------------------------------------- the field */

/** The field alone, holding a day a little way off. */
function DateField({ label }: { label: string }) {
  const today = getToday();
  const [day, setDay] = useState<string | null>(addDays(today, 12));
  return (
    <div className="w-full max-w-xs">
      <DatePicker label={label} range={{ min: today }} value={day} onValueChange={setDay} />
    </div>
  );
}

function LaunchFieldDemo() {
  return <DateField label="Launch date" />;
}

function TimerFieldDemo() {
  return <DateField label="Timer start" />;
}

function SendFieldDemo() {
  return <DateField label="Send on" />;
}

/* ---------------------------------------------------------- a launch date */

function LaunchDateDemo() {
  const today = getToday();
  const [launch, setLaunch] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!launch) {
      setError("Choose the day the site goes live.");
      setSent("");
      document.getElementById("launch-date")?.focus();
      return;
    }
    setSent(`Saved. The site goes live on ${spoken(String(new FormData(e.currentTarget).get("launch")))}.`);
  };
  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-sm gap-6">
      <DatePicker
        label="Launch date"
        name="launch"
        id="launch-date"
        range={{ min: today }}
        value={launch}
        onValueChange={(day) => {
          setLaunch(day);
          setError(null);
        }}
        aria-invalid={!!error}
        aria-describedby={error ? "launch-error" : undefined}
      />
      <FormError id="launch-error">{error}</FormError>
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Schedule launch
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------- a report period */

const WORDS = ["no days", "one day", "two days", "three days", "four days", "five days", "six days", "seven days", "eight days", "nine days", "ten days"];
/** A count of days in words, digits past ten. */
const inWords = (n: number) => WORDS[n] ?? `${n} days`;

/** How many days a range covers, ends included. */
function length(r: DateRange) {
  let n = 1;
  for (let d = r.start; d < r.end; d = addDays(d, 1)) n++;
  return n;
}

function ReportPeriodDemo() {
  const press = useMaterial() === "press";
  const today = getToday();
  const presets: DatePreset<"range">[] = [
    { label: "Last week", value: { start: addDays(today, -6), end: today } },
    { label: "Last month", value: { start: addDays(today, -29), end: today } },
    { label: "This month", value: { start: `${today.slice(0, 7)}-01`, end: today } },
  ];
  const [period, setPeriod] = useState<DateRange>(presets[0]!.value);
  const days = length(period);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <DatePicker mode="range" label="Report period" name="period" range={{ max: today, presets }} value={period} onValueChange={setPeriod} />
      <Status>{`${press ? inWords(days)[0]!.toUpperCase() + inWords(days).slice(1) : inWords(days)} of deploys for Grotta Type`}</Status>
    </div>
  );
}

/* ---------------------------------------------------------- beside a schedule */

type Booking = { time: string; title: string };

/** The studio's week, from today, so the demo always has something near. */
function bookings(today: string): Map<string, Booking[]> {
  return new Map([
    [today, [{ time: "10:00", title: "Marlow Labs, review of the pricing page" }, { time: "14:30", title: "Deploy the Grotta Type specimen" }]],
    [addDays(today, 1), [{ time: "09:30", title: "Sidebar Weekly, interview about studio tools" }]],
    [addDays(today, 3), [{ time: "11:00", title: "Grotta Type, handover of the Framer site" }, { time: "16:00", title: "Studio review" }]],
    [addDays(today, 7), [{ time: "09:00", title: "Marlow Labs launch" }]],
  ]);
}

function ScheduleDemo() {
  const today = getToday();
  const [day, setDay] = useState(today);
  const list = bookings(today).get(day) ?? [];
  return (
    <div className="flex w-full max-w-2xl flex-wrap items-start gap-x-12 gap-y-8">
      <Calendar label="Studio schedule" value={day} onValueChange={setDay} />
      <div className="grid min-w-[min(14rem,100%)] flex-1 content-start gap-4">
        <h3 className="text-body text-fg">{spoken(day)}</h3>
        {list.length ? (
          <ul className="grid gap-3">
            {list.map((b) => (
              <li key={b.time} className="flex flex-wrap gap-x-3 text-small">
                <span className="tabular-nums text-fg-subtle">{b.time}</span>
                <span className="text-fg-muted">{b.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-small text-fg-subtle">Nothing booked. A day for deep work.</p>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- weekdays only */

const weekend = (date: string) => getWeekday(date) === 0 || getWeekday(date) === 6;

function WeekdaysDemo() {
  const today = getToday();
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="grid gap-4">
      <Calendar label="Handover call" range={{ min: today, isDisabled: weekend }} value={day} onValueChange={setDay} />
      <Status>{day ? `Handover call with Grotta Type on ${spoken(day)}.` : "Pick a weekday for the handover call."}</Status>
    </div>
  );
}

/* ---------- the overview's tile ---------- */

function LaunchTile() {
  const [launch, setLaunch] = useState<string | null>(null);
  return (
    <div className="w-full max-w-xs">
      <DatePicker label="Launch date" name="launch" range={{ min: getToday() }} value={launch} onValueChange={setLaunch} />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a field recorder's timer, its takes and its schedule ---------- */

function TimerDemo() {
  const today = getToday();
  const [start, setStart] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!start) {
      setError("Choose the day the recorder starts.");
      setSent("");
      document.getElementById("timer-start")?.focus();
      return;
    }
    setSent(`Saved. The timer starts on ${spoken(String(new FormData(e.currentTarget).get("timer")))}.`);
  };
  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-sm gap-6">
      <DatePicker
        label="Timer start"
        name="timer"
        id="timer-start"
        range={{ min: today }}
        value={start}
        onValueChange={(day) => {
          setStart(day);
          setError(null);
        }}
        aria-invalid={!!error}
        aria-describedby={error ? "timer-error" : undefined}
      />
      <FormError id="timer-error">{error}</FormError>
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Set timer
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

function TakesPeriodDemo() {
  const today = getToday();
  const presets: DatePreset<"range">[] = [
    { label: "Last week", value: { start: addDays(today, -6), end: today } },
    { label: "Last month", value: { start: addDays(today, -29), end: today } },
    { label: "This month", value: { start: `${today.slice(0, 7)}-01`, end: today } },
  ];
  const [period, setPeriod] = useState<DateRange>(presets[0]!.value);
  const days = length(period);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <DatePicker mode="range" label="Export takes from" name="period" range={{ max: today, presets }} value={period} onValueChange={setPeriod} />
      <Status>{`${inWords(days)} of takes from card A, as WAV`}</Status>
    </div>
  );
}

/** The recorder's week, from today, so the demo always has something near. */
function sessions(today: string): Map<string, Booking[]> {
  return new Map([
    [today, [{ time: "05:30", title: "Dawn chorus in the valley, 2 h" }, { time: "14:30", title: "Room tone, Mossgrove Hotel lobby" }]],
    [addDays(today, 1), [{ time: "09:30", title: "Foley, footsteps on gravel" }]],
    [addDays(today, 3), [{ time: "11:00", title: "Dialogue, scene 12, takes 1 to 8" }, { time: "16:00", title: "Mix · take_04" }]],
    [addDays(today, 7), [{ time: "09:00", title: "Card A to the archive" }]],
  ]);
}

function SessionsDemo() {
  const today = getToday();
  const [day, setDay] = useState(today);
  const list = sessions(today).get(day) ?? [];
  return (
    <div className="flex w-full max-w-2xl flex-wrap items-start gap-x-12 gap-y-8">
      <Calendar label="Recording schedule" value={day} onValueChange={setDay} />
      <div className="grid min-w-[min(14rem,100%)] flex-1 content-start gap-4">
        <h3 className="text-body text-fg">{spoken(day)}</h3>
        {list.length ? (
          <ul className="grid gap-3">
            {list.map((b) => (
              <li key={b.time} className="flex flex-wrap gap-x-3 text-small">
                <span className="tabular-nums text-fg-subtle">{b.time}</span>
                <span className="text-fg-muted">{b.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-small text-fg-subtle">Nothing booked. A day for the mix.</p>
        )}
      </div>
    </div>
  );
}

function MixReviewDemo() {
  const today = getToday();
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="grid gap-4">
      <Calendar label="Mix review" range={{ min: today, isDisabled: weekend }} value={day} onValueChange={setDay} />
      <Status>{day ? `Mix review of take_04 on ${spoken(day)}.` : "Pick a weekday for the mix review."}</Status>
    </div>
  );
}

function TimerTile() {
  const [start, setStart] = useState<string | null>(null);
  return (
    <div className="w-full max-w-xs">
      <DatePicker label="Timer start" name="timer" range={{ min: getToday() }} value={start} onValueChange={setStart} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the day an issue goes out ---------- */

function SendDateDemo() {
  const today = getToday();
  const [day, setDay] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!day) {
      setError("Choose the day the issue goes out.");
      setSent("");
      document.getElementById("send-on")?.focus();
      return;
    }
    setSent(`Saved. It goes out on ${spoken(String(new FormData(e.currentTarget).get("send")))}.`);
  };
  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-sm gap-6">
      <DatePicker
        label="Send on"
        name="send"
        id="send-on"
        range={{ min: today }}
        value={day}
        onValueChange={(next) => {
          setDay(next);
          setError(null);
        }}
        aria-invalid={!!error}
        aria-describedby={error ? "send-error" : undefined}
      />
      <FormError id="send-error">{error}</FormError>
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Schedule issue
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

function SendDateTile() {
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="w-full max-w-xs">
      <DatePicker label="Send on" name="send" range={{ min: getToday() }} value={day} onValueChange={setDay} />
    </div>
  );
}

export default function DatePickerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<LaunchTile />} tileByWorld={{ device: <TimerTile />, flat: <SendDateTile /> }}>
      <Stage
        title="A launch date"
        tier="responsive"
        size="lg"
        code="LaunchFieldDemo"
        byWorld={{
          flat: {
            demo: <SendFieldDemo />,
            title: "The day an issue goes out",
            code: "SendFieldDemo",
            caption:
              "The field holds the date in words. Type \"20 jan\" or \"tomorrow\" and leave the field, or press the calendar button and pick. Today is in ink at weight and the chosen day an ink fill; days before today are grey, because an issue cannot go out in the past. Type yesterday and the line under the field says from when.",
          },
          device: {
            demo: <TimerFieldDemo />,
            title: "A timer for a dawn recording",
            code: "TimerFieldDemo",
            caption:
              "A recorder can wake by itself and arm for a take you will not be awake for. The field holds the date in words; type one, or press the calendar button and the calendar opens in a popover with focus on the picked day. Days before today are dimmed, because a timer cannot start in the past. A pick closes it and focus returns to the button.",
          },
        }}
        caption="The field holds the date in words, never a format hint. Type a date in any common form (“20 jan”, “20/1”, “tomorrow”) and leave the field, or press the calendar button: the month opens in a popover with focus on the picked day. Days before today can't be picked, because a launch cannot be in the past; type one and the line under the field says from when. A pick closes it and focus returns to the button."
      >
        <LaunchFieldDemo />
      </Stage>

      <Stage
        title="In a form"
        tier="responsive"
        size="lg"
        code="LaunchDateDemo"
        byWorld={{
          flat: { demo: <SendDateDemo />, code: "SendDateDemo" },
          device: { demo: <TimerDemo />, code: "TimerDemo" },
        }}
        caption="Submit with no date and the error says what to do."
      >
        <LaunchDateDemo />
      </Stage>

      <Stage
        title="A report period"
        tier="responsive"
        size="lg"
        code="ReportPeriodDemo"
        byWorld={{ device: { demo: <TakesPeriodDemo />, title: "Takes to export", code: "TakesPeriodDemo" } }}
        caption="A range takes two picks. The first fills a day, and the tint follows the pointer until the second, then the popover closes. The presets are grey words above the calendar and pick in one press; the one that matches is in ink. Typing works too: “1 dec to 7 dec”. Days after today can't be picked."
      >
        <ReportPeriodDemo />
      </Stage>

      <Stage
        title="Beside a schedule"
        tier="responsive"
        code="ScheduleDemo"
        byWorld={{ device: { demo: <SessionsDemo />, code: "SessionsDemo" } }}
        caption="The calendar on its own. Page with the arrows or PageUp and PageDown, and the new month slides half of the travel token in from the side it comes from as the old one fades, on the responsive tier. Always six weeks, so the list beside it never moves. Today is marked without a fill; the picked day is an ink fill, never the accent."
      >
        <ScheduleDemo />
      </Stage>

      <Stage
        title="Weekdays only"
        tier="instant"
        code="WeekdaysDemo"
        byWorld={{ device: { demo: <MixReviewDemo />, code: "MixReviewDemo" } }}
        caption="range.isDisabled rules out weekends and range.min rules out the past. Those days are grey and take no hover, and the arrow keys still reach them, so a screen reader can say why. A day under the pointer fills on the instant tier."
      >
        <WeekdaysDemo />
      </Stage>

      <Stage
        title="Book a timeslot"
        tier="expressive"
        code="BookingDemo"
        caption="BookingCalendar, a separate part that shares this page: pick any open day and its timeslots swap in beside it. Choose a time and press Book to land on the confirmation, or Change time to pick another. Unavailable days are quiet and out of reach."
      >
        <BookingDemo />
      </Stage>

      <Stage
        title="Booked"
        tier="expressive"
        code="BookedDemo"
        caption="Once confirmed, the booked day and time stand up as the one figure, with Change time to go back."
      >
        <BookedDemo />
      </Stage>
    </Page>
  );
}
