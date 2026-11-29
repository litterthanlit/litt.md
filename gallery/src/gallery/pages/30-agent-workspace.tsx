import { FlatAgentWorkspace } from "@/blocks/agent-workspace";
import { Page, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "All seven Flat agent parts working live on one grey ground.",
  order: 30.6,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "drag"],
  summary:
    "A complete Flat agent workspace built directly on the grey ground from white papers: Prompt box, pure 2D Agent shapes, Tool use with monochrome app logos, Agent diff with monochrome hunks, Agent timeline, Tool connectors with over-centre switches, and Agent usage. Toggling connectors changes which tools execute on the next run, applying the diff completes the timeline, and each run rolls the usage figure forward. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  block: "agent-workspace",
};

export default function AgentWorkspacePage() {
  return (
    <Page meta={meta}>
      <div className="w-full min-w-0">
        <FlatAgentWorkspace />
      </div>
    </Page>
  );
}
