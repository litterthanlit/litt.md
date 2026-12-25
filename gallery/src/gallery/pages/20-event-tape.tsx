import { EventTape, type EventTapeEntry } from "@/components/event-tape";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { GhostCycle } from "../self-run";

export const meta: PageMeta = {
  id: "event-tape",
  title: "Event tape",
  lede: "An agent's events printed on tape, running past a read head that picks the one you are reading.",
  order: 1.04,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Inspect a chronological stream of agent reads, edits, verification runs and approval gates. Each event is a frame on a strip of tape between sprocket holes, and the strip runs past a fixed red read head: the frame under the head is the selected one. Its command, output and any pending gate sit under the deck, where a waiting write is approved with one key. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The tape is a single-tab-stop listbox using aria-activedescendant. A step slides the strip one frame under the head on the responsive curve, only for a hand and never under reduced motion. Verbs and statuses stay in All Geist while commands, paths and log lines render in Geist Mono.",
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
    "Long chronological release feeds or studio audit trails—use Plan with a time on each step.",
    "Browsing static files with Quick Look previews—use FileBrowser.",
  ],
  keyboard: [
    [["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"], "Advances or rewinds the tape one frame under the read head."],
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
    target: "node skills/matter-ui/scripts/check.mjs",
    status: "done",
    duration: "1.1s",
    timecode: "01M 02S 14F",
    output: ["414 dark declarations match", "1,770 contrast pairs pass"],
  },
  {
    id: "b2",
    kind: "file",
    verb: "Edited",
    target: "gallery/src/components/audio-player.tsx",
    status: "done",
    duration: "0.4s",
    timecode: "01M 06S 21F",
    output: ["+ AudioPlayer with 1:1 pointer scrubbing", "+ timecode readout"],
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
    <Page meta={meta} docs={docs} tile={<GhostCycle selector="[role=option]"><CompactTileDemo /></GhostCycle>}>
      <Stage
        title="Agent run stream with approval gate"
        tier="instant"
        size="lg"
        code="LiveTapeDemo"
        caption="Filter between All, Runs, and Gates, step the tape under the read head, and approve the waiting write gate inline."
      >
        <LiveTapeDemo />
      </Stage>

      <Stage
        title="Completed verification stream"
        tier="instant"
        size="lg"
        code="CleanBuildDemo"
        caption="When no gates are waiting, no lamp on the tape is orange."
      >
        <CleanBuildDemo />
      </Stage>

      <TryIt
        lead={false}
        of="EventTape"
        component={EventTape}
        props={{ title: "Event tape", defaultSelectedId: "e3", defaultExpanded: true }}
        controls={["title", "defaultExpanded"]}
      />
    </Page>
  );
}
