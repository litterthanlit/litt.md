import { AgentOrchestrator, type OrchestratorWorker } from "@/components/agent-orchestrator";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-orchestrator",
  title: "Agent orchestrator",
  lede: "A frameless Device parent-to-subagent tree with hairline branches, recessed lamps, steering keys, and smoked-LCD readout.",
  order: 0.92,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Coordinate a parent agent and its parallel subagents on a clean frameless screen parted by 1px hairlines. Arrow keys step the cobalt selection bar through the branched worker tree while the inline Geist Mono handoff drawer tracks tokens and notes; Approve handoff, Pause, Resume, and Spawn hardware keys steer the swarm live beside a smoked-LCD run readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The coordinator and subagent workers sit in a single-tab-stop listbox with zero dead space between rows and 1px hairline branch connectors. Signal red lights running lamps, orange lights strictly when a worker waits on handoff approval, and Spawn appends a new subagent with Web Audio detents only in answer to a hand.",
};

export const docs: PageDocs = {
  components: ["agent-orchestrator"],
  exports: ["AgentOrchestrator"],
  usage: `import { AgentOrchestrator } from "@/components/agent-orchestrator";

// Needs data-material="device" on <html>.
<AgentOrchestrator goal="Ship Device agentic kit" />`,
  use: [
    "Monitoring and steering a parent orchestrator and parallel background subagents under Device.",
    "Approving blocked subagent handoffs, pausing active workers, or spawning follow-up verifiers from one compact deck.",
  ],
  skip: [
    "Monitoring four fixed equal-level hardware channels—use AgentDispatch.",
    "Inspecting a flat chronological log of shell commands—use EventTape.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through the coordinator and child subagents."],
    [["Home", "End"], "Jumps to the root orchestrator or last spawned subagent."],
    [["Tab"], "Moves from the worker tree to the primary steering key and Spawn key."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps the entire worker tree to one Tab stop.",
    "Worker state is always printed in words beside the recessed lamp, never by colour alone.",
    "Approvals, pauses, resumes, and spawned subagents announce once in a polite status region.",
  ],
};

const CLEAN_SWARM: OrchestratorWorker[] = [
  { id: "r0", role: "Orchestrator", target: "release-2026-12", state: "done", elapsed: "2m 08s", tokensK: 11.4, note: "All 3 subagents finished with zero regressions.", root: true },
  { id: "r1", role: "Planner", target: "plans/device-kit.md", state: "done", elapsed: "24s", tokensK: 16.0, note: "Scoped 4 agentic hardware components." },
  { id: "r2", role: "Builder", target: "gallery/src/components/", state: "done", elapsed: "1m 12s", tokensK: 42.8, note: "Implemented components and gallery pages." },
  { id: "r3", role: "Verifier", target: "npm run verify", state: "done", elapsed: "32s", tokensK: 18.2, note: "All lint, collision, and build checks passed." },
];

function ActiveOrchestratorDemo() {
  return <AgentOrchestrator goal="Ship Device agentic kit" showNote />;
}

function TileOrchestratorDemo() {
  return <AgentOrchestrator goal="Ship Device agentic kit" showNote={false} />;
}

function CompletedSwarmDemo() {
  return <AgentOrchestrator goal="Release 2026.12 sweep" workers={CLEAN_SWARM} showNote />;
}

export default function AgentOrchestratorPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TileOrchestratorDemo />}>
      <Stage
        title="Active parent-to-subagent tree"
        tier="instant"
        size="lg"
        code="ActiveOrchestratorDemo"
        caption="Select any subagent to inspect its monospace handoff note, approve Reviewer's waiting handoff, or press + Spawn to add a verifier."
      >
        <ActiveOrchestratorDemo />
      </Stage>

      <Stage
        title="Completed swarm readout"
        tier="instant"
        size="lg"
        code="CompletedSwarmDemo"
        caption="Once every worker finishes, the smoked-LCD readout settles on 0 RUN · 0 WAIT and any worker can be re-run with one press."
      >
        <CompletedSwarmDemo />
      </Stage>

      <TryIt
        of="AgentOrchestrator"
        component={AgentOrchestrator}
        props={{ goal: "Ship Device agentic kit", showNote: true }}
        controls={["goal", "showNote"]}
      />
    </Page>
  );
}
