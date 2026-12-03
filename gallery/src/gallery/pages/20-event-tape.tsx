import { EventTape, type EventTapeEntry } from "@/components/event-tape";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "event-tape",
  title: "Event tape",
  lede: "A frameless Device command and agent stream log with cobalt keyboard selection and a smoked-LCD status readout.",
  order: 1.04,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Inspect a chronological stream of agent reads, edits, verification runs, and approval gates parted only by 1px hairlines. Arrow keys move Device's cobalt screen-blue selection bar across rows; Enter or Space expands the Geist Mono command receipt inline, where pending gates can be approved with one key press. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The event list is a single-tab-stop listbox using aria-activedescendant. Verbs, filters, and durations stay in All Geist while commands, file paths, and log lines render in Geist Mono. Sculpted micro-keycaps at the foot mirror keyboard navigation beside a compact smoked-LCD status readout.",
};

export const docs: PageDocs = {
  components: ["event-tape"],
  exports: ["EventTape"],
  usage: `import { EventTape } from "@/components/event-tape";

// Needs data-material="device" on <html>.
<EventTape title="Event tape" defaultSelectedId="e3" />`,
  use: [
    "Reviewing chronological agent tool runs, file edits, and human-in-the-loop approval gates under Device.",
    "Offering keyboard-first log inspection with inline monospace output and zero heavy card chrome.",
  ],
  skip: [
    "Long chronological release feeds or studio audit trails—use ActivityTimeline.",
    "Browsing static files with Quick Look previews—use FileBrowser.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through the visible events."],
    [["Home", "End"], "Jumps to the first or last event in the filtered list."],
    [["Enter", "Space"], "Toggles the inline monospace receipt pane for the selected event."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps the entire stream to one Tab stop.",
    "Every event state is printed in words alongside its tiny recessed hardware lamp—never color alone.",
    "Filter switches, row changes, and gate approvals announce politely in a live status region.",
  ],
};

const BUILD_FEED: EventTapeEntry[] = [
  {
    id: "b1",
    kind: "run",
    verb: "Ran",
    target: "node skills/litt-md/scripts/check.mjs",
    status: "done",
    duration: "1.1s",
    timecode: "01M 02S 14F",
    output: ["414 dark declarations match", "1,770 contrast pairs pass"],
  },
  {
    id: "b2",
    kind: "file",
    verb: "Edited",
    target: "gallery/src/components/waveform-player.tsx",
    status: "done",
    duration: "0.4s",
    timecode: "01M 06S 21F",
    output: ["+ WaveformPlayer with 1:1 pointer scrubbing", "+ smoked-LCD timecode pill"],
  },
  {
    id: "b3",
    kind: "run",
    verb: "Ran",
    target: "npm run build",
    status: "done",
    duration: "19.8s",
    timecode: "01M 26S 19F",
    output: ["1,598 modules transformed", "dist/ built with 0 warnings"],
  },
];

function LiveTapeDemo() {
  return <EventTape title="Event tape" defaultSelectedId="e3" defaultExpanded />;
}

function CompactTileDemo() {
  return <EventTape title="Event tape" defaultSelectedId="e3" defaultExpanded={false} />;
}

function CleanBuildDemo() {
  return <EventTape title="Release check" entries={BUILD_FEED} defaultSelectedId="b1" defaultExpanded />;
}

export default function EventTapePage() {
  return (
    <Page meta={meta} docs={docs} tile={<CompactTileDemo />}>
      <Stage
        title="Agent run stream with approval gate"
        tier="instant"
        size="lg"
        code="LiveTapeDemo"
        caption="Filter between All, Runs, and Gates, arrow through entries with cobalt selection, and approve the waiting write gate inline."
      >
        <LiveTapeDemo />
      </Stage>

      <Stage
        title="Completed verification stream"
        tier="instant"
        size="lg"
        code="CleanBuildDemo"
        caption="When no gates are waiting, the smoked-LCD footer settles quietly on the event count."
      >
        <CleanBuildDemo />
      </Stage>

      <TryIt
        of="EventTape"
        component={EventTape}
        props={{ title: "Event tape", defaultSelectedId: "e3", defaultExpanded: true }}
        controls={["title", "defaultExpanded"]}
      />
    </Page>
  );
}
