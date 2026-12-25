import { MemoryBank, type MemoryEntry } from "@/components/memory-bank";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { GhostCycle } from "../self-run";

export const meta: PageMeta = {
  id: "memory-bank",
  title: "Memory bank",
  lede: "A bank of memory cartridges: one slot for each memory the agent can keep, so how full it is shows at a glance.",
  order: 0.95,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Inspect, confirm, pin, mute, or forget the rules an agent keeps between sessions. A recessed well holds one slot per unit of capacity: each stored memory is a cartridge standing in its slot with its number, lamp, rule and scope, and each free slot stays empty, so the bank's fullness is drawn rather than printed. The scope keys dim the cartridges outside the scope and leave every slot where it is. Orange lights only in the lamp of a memory waiting for review. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The cartridges form a single-tab-stop listbox; arrows step the selection outline from slot to slot and the selected rule's full text and keys sit under the well. Forgetting a memory empties its slot and shows an Undo key at once, so nothing is lost on a mispress; every change announces once politely.",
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
    "Allowing or blocking executable tools and MCP servers—use ToolPermissions.",
  ],
  keyboard: [
    [["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"], "Steps the selection from cartridge to cartridge in the current scope."],
    [["Home", "End"], "Jumps to the first or last visible memory."],
    [["Tab"], "Moves across the scope keys, the bank, and the Confirm, Pin, Mute and Forget keys."],
  ],
  a11y: [
    "The bank is one listbox with aria-activedescendant, so browsing it is one Tab stop; empty slots are hidden from assistive tech and the slot count is printed in words.",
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
    <Page meta={meta} docs={docs} tile={<GhostCycle selector="[role=option]"><StudioMemoryDemo /></GhostCycle>}>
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
        caption="When no memories await review, no lamp is orange."
      >
        <RepoRulesDemo />
      </Stage>

      <TryIt
        lead={false}
        of="MemoryBank"
        component={MemoryBank}
        props={{ title: "Memory bank", capacity: 12 }}
        controls={["title", { name: "capacity", type: "number", min: 6, max: 24, step: 2 }]}
      />
    </Page>
  );
}
