import { LapTimer, type LapSector } from "@/components/lap-timer";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "lap-timer",
  title: "Lap timer",
  lede: "A lap clock and sector splits on a Heat slab.",
  order: 9.08,
  group: "Data",
  verbs: ["watch", "press"],
  worlds: ["heat"],
  summary:
    "A lap and sector timer on one Heat slab: a large clock, one line that says how the lap compares, and a bar for each sector, as wide as its reference time, ending in a green or red square. Start lap, Record split and Reset. It never runs until pressed. It belongs to Heat.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["lap-timer", "button"],
  exports: ["LapTimer"],
  usage: `import { LapTimer } from "@/components/lap-timer";

<LapTimer
  track="Camden Beach sprint"
  lap={3}
  totalLaps={5}
/>`,
  use: [
    "Live lap timing, sector splits, and delta comparisons in racing games, motorsport dashboards, or time-trial events under Heat.",
    "Inspecting sector-by-sector pace without cluttering the screen with charts.",
  ],
  skip: [
    "Another world's page. LapTimer uses Heat's striped slab and outer brackets; it needs data-material=\"heat\" on <html>.",
    "A full leaderboard of multiple drivers. Use Table.",
    "A percentage progress bar. Use Progress.",
  ],
  keyboard: [
    [["Tab"], "Moves across the Start lap, Record split and Reset buttons."],
    [["S"], "Starts, pauses or resumes the lap while focus is inside the part, like Start lap."],
    [["L"], "Records the next sector split while focus is inside the part, like Record split."],
    [["R"], "Resets to the reference lap while focus is inside the part, like Reset."],
  ],
  a11y: [
    "Starts on the reference lap, so nothing moves or counts on its own on mount.",
    "Every delta is said in words, faster or slower, beside its green or red square. The bars are hidden from a screen reader, which reads each sector's time.",
    "Each split, the pause and the reset are announced once in a polite status region. The running clock is not.",
  ],
};

const CIRCUIT_SECTORS: LapSector[] = [
  { id: "S1", seconds: 21.842, delta: -0.312 },
  { id: "S2", seconds: 28.415, delta: 0.145 },
  { id: "S3", seconds: 22.091, delta: -0.198 },
];

function SprintTimerDemo() {
  return <LapTimer track="Camden Beach sprint" lap={3} totalLaps={5} className="max-w-md" />;
}

function CircuitTimerDemo() {
  return <LapTimer track="Rosewood circuit" lap={4} totalLaps={6} sectors={CIRCUIT_SECTORS} className="max-w-md" />;
}

export default function LapTimerPage() {
  return (
    <Page
      meta={meta}
      docs={docs}
      tile={<LapTimer track="Camden Beach sprint" lap={3} totalLaps={5} className="min-w-[20rem]" />}
    >
      <Stage
        title="Sprint lap and sectors"
        tier="instant"
        code="SprintTimerDemo"
        caption="Press Start lap to run the clock, and Record split at the end of each sector. The third split ends the lap."
      >
        <SprintTimerDemo />
      </Stage>
      <Stage
        title="Custom circuit splits"
        tier="instant"
        code="CircuitTimerDemo"
        caption="Pass your own reference lap: each bar is as wide as its sector's time."
      >
        <CircuitTimerDemo />
      </Stage>
      <TryIt
        lead={false}
        of="LapTimer"
        component={LapTimer}
        props={{ track: "Camden Beach sprint", lap: 3, totalLaps: 5, className: "max-w-md" }}
        controls={[
          { name: "track", type: "text" },
          { name: "lap", type: "number" },
          { name: "totalLaps", type: "number" },
        ]}
      />
    </Page>
  );
}
