import { MemoryBank, type MemoryEntry } from "@/components/memory-bank";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "memory-bank",
  title: "Memory bank",
  lede: "A frameless Device persistent agent memory and rules cartridge deck with scope filters, hardware keys, and smoked-LCD slot count.",
  order: 0.95,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Inspect, confirm, pin, mute, or forget persistent agent memories and workspace rules between crisp 1px hairlines. Scope tabs filter Global, Repo, and Session cartridges; orange lights strictly in the recessed lamp of a suggested memory waiting for confirmation, while tactile Confirm, Pin, Mute, Forget, and Undo keys sit beside a smoked-LCD slot readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Stored memories form a single-tab-stop listbox with zero dead space between rows and cobalt keyboard selection. Forgetting any memory reveals an inline Undo hardware key immediately so nothing is lost on a mispress; all changes announce once politely.",
};

export const docs: PageDocs = {
  components: ["memory-bank"],
  exports: ["MemoryBank"],
  usage: `import { MemoryBank } from "@/components/memory-bank";

// Needs data-material="device" on <html>.
<MemoryBank title="Memory bank" capacity={12} />`,
  use: [
    "Letting operators inspect, confirm, pin, or forget persistent agent rules and studio preferences under Device.",
    "Separating global, repository, and session-scoped instructions with explicit status words and safe Undo.",
  ],
  skip: [
    "Managing live context-window token usage across files and traces—use ContextMeter.",
    "Arming or gating executable tools and MCP servers—use ToolRack.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Steps the cobalt selection bar through the visible memory cartridges."],
    [["Home", "End"], "Jumps to the first or last visible memory."],
    [["Tab"], "Moves across scope filter tabs, the memory listbox, and Confirm / Pin / Mute / Forget keys."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps memory browsing to one Tab stop.",
    "Every memory state (Pinned, Active, Review, Muted) is spoken in words beside its recessed lamp.",
    "Confirming, pinning, muting, forgetting, and undoing announce politely in a live status region.",
  ],
};

const REPO_RULES: MemoryEntry[] = [
  { id: "r1", text: "Keep every hex value inside tokens.css only", scope: "repo", state: "pinned" },
  { id: "r2", text: "Run check.mjs and verify before opening any PR", scope: "repo", state: "pinned" },
  { id: "r3", text: "Match light and dark declaration parity across blocks", scope: "repo", state: "active" },
];

function StudioMemoryDemo() {
  return <MemoryBank title="Memory bank" capacity={12} />;
}

function RepoRulesDemo() {
  return <MemoryBank title="Repo rules" capacity={8} entries={REPO_RULES} />;
}

export default function MemoryBankPage() {
  return (
    <Page meta={meta} docs={docs} tile={<StudioMemoryDemo />}>
      <Stage
        title="Studio memory bank with pending review"
        tier="instant"
        size="lg"
        code="StudioMemoryDemo"
        caption="Filter by Global, Repo, or Session, confirm the orange-lit suggested rule, or pin, mute, and forget with one-step Undo."
      >
        <StudioMemoryDemo />
      </Stage>

      <Stage
        title="Pinned repository rules"
        tier="instant"
        size="lg"
        code="RepoRulesDemo"
        caption="When no memories await review, the smoked-LCD slot readout settles quietly on monochrome ink."
      >
        <RepoRulesDemo />
      </Stage>

      <TryIt
        of="MemoryBank"
        component={MemoryBank}
        props={{ title: "Memory bank", capacity: 12 }}
        controls={["title", { name: "capacity", type: "number", min: 6, max: 24, step: 2 }]}
      />
    </Page>
  );
}
