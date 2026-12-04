import { ScheduleDeck, type ScheduledAgentJob } from "@/components/schedule-deck";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "schedule-deck",
  title: "Schedule deck",
  lede: "A frameless Device 7-column calendar and recurring agent cron deck with cobalt active day, job lamps, and smoked-LCD countdown.",
  order: 0.93,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Browse a month of recurring agent runs on a clean 7-column frameless calendar grid parted by 1px hairlines. Scheduled days carry tiny recessed lamps (orange strictly when an approval-gated run is scheduled, monochrome for automated runs); selecting a day fills it in cobalt and lists its jobs below with tactile Run and Pause keys beside a smoked-LCD countdown. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Calendar cells touch cleanly with zero dead space and step months via sculpted micro-keycaps. Pressing Run or Pause on any job updates its lamp, explicit status word, and the smoked-LCD countdown immediately with Device's tactile voices and zero load-time motion.",
};

export const docs: PageDocs = {
  components: ["schedule-deck"],
  exports: ["ScheduleDeck"],
  usage: `import { ScheduleDeck } from "@/components/schedule-deck";

// Needs data-material="device" on <html>.
<ScheduleDeck year={2026} month={11} defaultDay={3} />`,
  use: [
    "Scheduling and monitoring recurring agent sweeps, nightly audits, and approval-gated cron runs under Device.",
    "Pairing a compact hardware calendar with immediate Run / Pause controls for the selected day.",
  ],
  skip: [
    "Picking a single form date value—use DatePicker.",
    "Booking guest appointment slots—use Calendar.",
  ],
  keyboard: [
    [["Tab"], "Moves across month-step keys, calendar dates, and Run / Pause job keys."],
    [["Enter", "Space"], "Selects the focused calendar day or toggles Run / Pause on a scheduled job."],
  ],
  a11y: [
    "Every day button carries its full month, day, and scheduled job count as an accessible name with aria-pressed for the active day.",
    "Scheduled job modes are always spoken in words (Auto, Ask, Paused, Running) beside their recessed lamps.",
    "Month switches, day selection, and job state changes announce politely in a live status region.",
  ],
};

const COMPACT_JOBS: ScheduledAgentJob[] = [
  { id: "c1", day: 3, time: "08:00", name: "Nightly token audit", cadence: "Daily · 08:00", mode: "auto" },
  { id: "c2", day: 3, time: "14:30", name: "PR review sweep", cadence: "Weekdays · 14:30", mode: "ask" },
  { id: "c3", day: 9, time: "07:00", name: "Bundle budget check", cadence: "Wed · 07:00", mode: "auto" },
  { id: "c4", day: 16, time: "16:00", name: "Release notes draft", cadence: "Wed · 16:00", mode: "ask" },
];

function MonthScheduleDemo() {
  return <ScheduleDeck year={2026} month={11} defaultDay={3} today={3} />;
}

function LightScheduleDemo() {
  return <ScheduleDeck year={2026} month={11} defaultDay={9} today={3} jobs={COMPACT_JOBS} countdown="NEXT · 06D 15H" />;
}

export default function ScheduleDeckPage() {
  return (
    <Page meta={meta} docs={docs} tile={<MonthScheduleDemo />}>
      <Stage
        title="Monthly agent cron schedule"
        tier="instant"
        size="lg"
        code="MonthScheduleDemo"
        caption="Pick any lit day on the 7-column grid to inspect its scheduled agent runs, then trigger Run or Pause with tactile hardware keys."
      >
        <MonthScheduleDemo />
      </Stage>

      <Stage
        title="Quiet mid-month cadence"
        tier="instant"
        size="lg"
        code="LightScheduleDemo"
        caption="Pass custom scheduled jobs and countdown text to monitor lighter weekly release cadences."
      >
        <LightScheduleDemo />
      </Stage>

      <TryIt
        of="ScheduleDeck"
        component={ScheduleDeck}
        props={{ year: 2026, month: 11, defaultDay: 3, countdown: "NEXT · 02H 14M" }}
        controls={["countdown"]}
      />
    </Page>
  );
}
