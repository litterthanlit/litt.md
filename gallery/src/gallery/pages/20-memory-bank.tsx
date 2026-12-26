import { MemoryBank, type MemoryEntry } from "@/components/memory-bank";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { GhostCycle } from "../self-run";

export const meta: PageMeta = {
  id: "memory-bank",
  title: "Memory bank",
  lede: "What an agent keeps between sessions: a short list, the one waiting for you on top.",
  order: 0.95,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Inspect, confirm, pin, mute or forget the rules an agent keeps between sessions. Each memory is one row with its scope; how full the bank is stands in words. A memory waiting for review is first, with a warning mark and its Confirm and Forget keys; the other rows show Pin, Mute and Forget when you point at them or focus them. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "A plain list with Device keys. The keys of a quiet row share their space with its scope, so showing them moves nothing. Forgetting a memory shows an Undo key at once, and every change is announced once.",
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
    [["ArrowLeft", "ArrowRight"], "Changes the scope, on the scope control."],
    [["Tab"], "Moves through the scope control and each row's keys; a row shows its keys while one has focus."],
    [["Enter", "Space"], "Presses the focused key. Focus stays with the row, or moves to Undo after Forget."],
  ],
  a11y: [
    "The memories are a list; each row says whether it is pinned, muted or waiting for review.",
    "The icon keys are named Pin, Mute, Enable and Forget, and stay in the tab order while they are not drawn.",
    "Confirming, pinning, muting, forgetting and undoing announce politely in a live status region.",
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
    <Page meta={meta} docs={docs} tile={<GhostCycle selector="li"><StudioMemoryDemo /></GhostCycle>}>
      <Stage
        title="Studio memory bank with pending review"
        tier="instant"
        size="lg"
        code="StudioMemoryDemo"
        caption="Filter by Global, Repo, or Session, confirm the suggested rule, or pin, mute, and forget with one-step Undo."
      >
        <StudioMemoryDemo />
      </Stage>

      <Stage
        title="Pinned repository rules"
        tier="instant"
        size="lg"
        code="RepoRulesDemo"
        caption="When no memories await review, nothing is marked."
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
