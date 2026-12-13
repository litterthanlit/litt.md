import { useState } from "react";
import { Calendar, type CalendarDay } from "@/components/calendar";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "calendar",
  title: "Calendar",
  lede: "Pick a day and a timeslot on one paper.",
  ledeByWorld: { flat: "Choose a date and time, then book a slot or change your selection." },
  order: 1.0005,
  group: "Selection",
  verbs: ["select", "press"],
  worlds: ["flat"],
  summary:
    "A timeslot booking calendar on one white Depth paper: open days in the ink, unavailable days quiet, the chosen day in an ink circle, and that day's timeslots as grey bubble pills that turn ink when picked. Confirming turns the paper into the booked time as the one standing figure, with Change time to edit. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Nothing moves on load. Picking a day moves the ink circle on the instant tier and swaps in that day's open timeslots on Depth's responsive spring. Pressing a day, slot or button shrinks it to 0.96. Confirming lands the booked time on Depth's expressive spring, and Change time returns to the picker. Under reduced motion every change lands at once.",
};

export const docs: PageDocs = {
  components: ["calendar"],
  exports: ["Calendar"],
  usage: `import { Calendar } from "@/components/calendar";

<Calendar
  title="Portfolio chat"
  detail="20 min · Video"
  today="2026-12-08"
  availability={[
    { date: "2026-12-08", slots: ["14:00", "16:30"] },
    { date: "2026-12-10", slots: ["09:30", "11:00", "14:00", "15:30"] },
    { date: "2026-12-11", slots: ["10:30", "13:00", "15:00", "17:00"] },
  ]}
  onBook={(booking) => console.log(booking)}
/>`,
  use: [
    "Booking a short call, office hours or a studio review on a personal site, where picking a day and a time is the whole job.",
    "Availability with real gaps: pass only the days and times that are actually open, and unavailable days stay quiet and out of reach.",
  ],
  skip: [
    "Another world's page. Calendar belongs to Depth's grey ground, white paper and ink pills, and needs data-material=\"flat\" on <html>.",
    "Choosing any arbitrary date for a form field (a birthday, a filter). Use a date picker.",
    "Multi-day ranges, recurring schedules or team calendars. Keep the booking card focused on one slot.",
  ],
  keyboard: [
    [["Tab"], "Moves across Previous and Next month, into the month grid as one stop, then into the timeslots and the confirm button."],
    [["←", "→", "↑", "↓"], "Moves day by day or week by week across open days; in the timeslots, steps through available times."],
    [["Home", "End"], "Jumps to the ends of the week or the first and last open time."],
    [["Page Up", "Page Down"], "Steps to the previous or next month."],
    [["Enter", "Space"], "Picks the focused day or timeslot, or confirms the booking."],
  ],
  a11y: [
    "The month is a grid named by the month and year, with one tab stop and full day names (\"Thu, 10 December 2026, 4 open\").",
    "Today is marked with aria-current=\"date\" and a grey bubble when unselected — never a status dot.",
    "Timeslots are a radiogroup named for the chosen day; each change and confirmation is announced once in a polite status.",
    "Under reduced motion every transition lands at once.",
  ],
};

/** Real upcoming availability across December 2026 and January 2027, with natural busy days and varying slots. */
const AVAILABILITY: CalendarDay[] = [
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
  return <Calendar title="Portfolio chat" detail="20 min · Video" today={TODAY} availability={AVAILABILITY} defaultDay="2026-12-10" defaultSlot="11:00" />;
}

/** Self-running tile: steps through four open days and picks a timeslot on each until a hand arrives. */
const RUN_PICKS: [string, string][] = [
  ["2026-12-10", "11:00"],
  ["2026-12-11", "15:00"],
  ["2026-12-15", "09:30"],
  ["2026-12-17", "13:30"],
];

function BookingTile() {
  const [day, setDay] = useState(RUN_PICKS[0]![0]);
  const [slot, setSlot] = useState<string | null>(RUN_PICKS[0]![1]);
  const run = useSelfRun(
    (n) => {
      const [nextDay, nextSlot] = RUN_PICKS[(n + 1) % RUN_PICKS.length]!;
      setDay(nextDay);
      setSlot(nextSlot);
    },
    { every: 2100, first: 1100 },
  );
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <Calendar
        title="Portfolio chat"
        detail="20 min · Video"
        today={TODAY}
        availability={AVAILABILITY}
        day={day}
        onDayChange={setDay}
        slot={slot}
        onSlotChange={setSlot}
      />
    </div>
  );
}

function BookedDemo() {
  return (
    <Calendar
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

export default function CalendarPage() {
  return (
    <Page meta={meta} docs={docs} tile={<BookingTile />}>
      <Stage
        title="Book a timeslot"
        tier="expressive"
        code="BookingDemo"
        caption="Pick any open day and its available timeslots swap in beside it. Choose a time and press Book to land on the confirmation paper, or Change time to pick another slot. Step between December and January with the circles."
      >
        <BookingDemo />
      </Stage>

      <Stage
        title="Confirmed"
        tier="expressive"
        code="BookedDemo"
        caption="Once confirmed, the booked day and time stand up as the one figure on the paper, with Change time to go back."
      >
        <BookedDemo />
      </Stage>

      <TryIt
        of="Calendar"
        component={Calendar}
        props={{ title: "Portfolio chat", detail: "20 min · Video", today: TODAY, availability: AVAILABILITY, defaultDay: "2026-12-10", defaultSlot: "11:00" }}
        controls={["title", "detail", "actionLabel"]}
      />
    </Page>
  );
}
