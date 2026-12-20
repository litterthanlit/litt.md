import { ContextMeter, type ContextBucket } from "@/components/context-meter";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { GhostCycle } from "../self-run";

export const meta: PageMeta = {
  id: "context-meter",
  title: "Context meter",
  lede: "A frameless Device context-window instrument with a 24-segment smoked-LCD meter and one-key trace compaction.",
  order: 0.97,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Monitor what fills an agent's context window with a 24-segment monochrome LCD bar meter recessed inside a concentric aluminium well. Selecting any bucket highlights its exact token share in cobalt on the glass; pressing Compact shrinks heavy tool traces and turn history immediately with Web Audio detents. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The 24-segment meter uses role=\"meter\" with explicit token aria-valuetext. Buckets form a single-tab-stop listbox with zero dead space between rows; segments past 85% light in signal red alongside the ceiling lamp, and Compact updates the standing figure in place with zero load-time motion.",
};

export const docs: PageDocs = {
  components: ["context-meter"],
  exports: ["ContextMeter"],
  usage: `import { ContextMeter } from "@/components/context-meter";

// Needs data-material="device" on <html>.
<ContextMeter title="Context window" limitK={128} />`,
  use: [
    "Showing live context-window utilization and giving operators a one-click hardware key to compact tool traces under Device.",
    "Highlighting how much of the window each category occupies right on a smoked-LCD bar meter.",
  ],
  skip: [
    "Monthly billing spend or subscription quota summaries—use Allowance in the Usage block.",
    "Simple percentage progress on a finite task—use Progress.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Steps through context buckets and highlights the selected bucket's share on the LCD meter."],
    [["Home", "End"], "Jumps to the first or last context bucket."],
    [["Tab"], "Moves from the bucket list to the Compact or Restore hardware key."],
  ],
  a11y: [
    "Native role=\"meter\" exposes current tokens, limit, and percentage via aria-valuetext.",
    "High-water ceiling warnings are spoken in words ('High') beside the red signal lamp, never colour alone.",
    "Compacting or restoring announces the updated token total politely in a live status region.",
  ],
};

const NEAR_CEILING: ContextBucket[] = [
  { id: "system", label: "System & rules", tokensK: 9.2, compactable: false },
  { id: "files", label: "Workspace files", tokensK: 48.0, compactable: false },
  { id: "tools", label: "Tool traces", tokensK: 42.4, compactable: true },
  { id: "history", label: "Turn history", tokensK: 16.2, compactable: true },
];

function StandardContextDemo() {
  return <ContextMeter title="Context window" limitK={128} />;
}

function HighLoadContextDemo() {
  return <ContextMeter title="Long refactor session" limitK={128} buckets={NEAR_CEILING} />;
}

export default function ContextMeterPage() {
  return (
    <Page meta={meta} docs={docs} tile={<GhostCycle selector="[role=option]"><StandardContextDemo /></GhostCycle>}>
      <Stage
        title="Context budget and bucket compaction"
        tier="instant"
        size="lg"
        code="StandardContextDemo"
        caption="Select any bucket to highlight its segments in cobalt on the smoked LCD, then press Compact to reclaim headroom."
      >
        <StandardContextDemo />
      </Stage>

      <Stage
        title="High-water warning at 90%"
        tier="instant"
        size="lg"
        code="HighLoadContextDemo"
        caption="Past 85%, segments at the ceiling and the top signal lamp switch to red alongside the High readout."
      >
        <HighLoadContextDemo />
      </Stage>

      <TryIt
        of="ContextMeter"
        component={ContextMeter}
        props={{ title: "Context window", limitK: 128 }}
        controls={["title", { name: "limitK", type: "number", min: 64, max: 256, step: 32 }]}
      />
    </Page>
  );
}
