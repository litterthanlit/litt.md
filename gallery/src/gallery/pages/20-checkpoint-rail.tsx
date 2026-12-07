import { CheckpointRail, type SessionCheckpoint } from "@/components/checkpoint-rail";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { GhostCycle } from "../self-run";

export const meta: PageMeta = {
  id: "checkpoint-rail",
  title: "Checkpoint rail",
  lede: "A frameless Device time-travel snapshot tape with a signal-red HEAD needle, cobalt snapshot list, and Restore / Fork keys.",
  order: 0.94,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Scrub through an agent session's saved checkpoints along a hairline ruler tape with a knife-thin red HEAD needle. Arrow keys or clicks step the cobalt selection bar through snapshots while the Geist Mono receipt shows the hash and diff delta; tactile Restore and Fork keys roll HEAD back or spin off a new branch immediately. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Both the red HEAD needle and cobalt preview needle move strictly by transform inside a clipped track. Checkpoints form a single-tab-stop listbox with zero dead space between rows; Restore disables automatically when viewing HEAD and announces every rollback or fork politely.",
};

export const docs: PageDocs = {
  components: ["checkpoint-rail"],
  exports: ["CheckpointRail"],
  usage: `import { CheckpointRail } from "@/components/checkpoint-rail";

// Needs data-material="device" on <html>.
<CheckpointRail branch="device-agentic-kit" defaultHeadId="cp4" />`,
  use: [
    "Giving operators safe one-click rollback and branch forking across multi-step agent edits under Device.",
    "Comparing HEAD against earlier session checkpoints with a clear visual tape needle and Geist Mono delta.",
  ],
  skip: [
    "Reviewing line-by-line code hunks before approving a pending write—use PatchGate.",
    "Scrubbing audio recordings—use WaveformPlayer.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"], "Steps the cobalt preview selection across saved checkpoints."],
    [["Home", "End"], "Jumps to the earliest or newest checkpoint on the rail."],
    [["Tab"], "Moves from the checkpoint list to Restore and Fork hardware keys."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps snapshot selection to one Tab stop.",
    "HEAD status is printed explicitly as 'HEAD' in the row and 'HEAD · #NN' in the smoked-LCD readout, never by needle colour alone.",
    "Restoring a snapshot or forking a branch announces once in a polite status region.",
  ],
};

const HOTFIX_CHECKPOINTS: SessionCheckpoint[] = [
  { id: "h1", step: "01", hash: "69d2c23", label: "Merge Device rework", delta: "+1,240 -310", time: "14:05", detail: "Baseline merge from PR 197" },
  { id: "h2", step: "02", hash: "6c95432", label: "Fix command-menu corners", delta: "+21 -11", time: "14:34", detail: "Switched search input to rounded-control" },
  { id: "h3", step: "03", hash: "7fc3fca", label: "Verify all 649 corners", delta: "0 files", time: "14:40", detail: "Green CI across all shards" },
];

function SessionRailDemo() {
  return <CheckpointRail branch="device-agentic-kit" defaultHeadId="cp4" />;
}

function HotfixRailDemo() {
  return <CheckpointRail branch="fix-command-corners" checkpoints={HOTFIX_CHECKPOINTS} defaultHeadId="h3" />;
}

export default function CheckpointRailPage() {
  return (
    <Page meta={meta} docs={docs} tile={<GhostCycle selector="[role=option]"><SessionRailDemo /></GhostCycle>}>
      <Stage
        title="Session snapshot tape and rollback"
        tier="instant"
        size="lg"
        code="SessionRailDemo"
        caption="Click anywhere on the hairline ruler or arrow through checkpoints, then press Restore to slide the red HEAD needle or Fork to branch."
      >
        <SessionRailDemo />
      </Stage>

      <Stage
        title="Short hotfix branch"
        tier="instant"
        size="lg"
        code="HotfixRailDemo"
        caption="Pass any ordered snapshot list; Restore disables cleanly whenever the selected checkpoint matches HEAD."
      >
        <HotfixRailDemo />
      </Stage>

      <TryIt
        of="CheckpointRail"
        component={CheckpointRail}
        props={{ branch: "device-agentic-kit", defaultHeadId: "cp4" }}
        controls={["branch"]}
      />
    </Page>
  );
}
