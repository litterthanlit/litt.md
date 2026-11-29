import { FlatAgentWorkspace } from "@/blocks/agent-workspace";
import { Page, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "An agent workspace as an app: sessions, a thread you talk to, and what the agent changed.",
  order: 30.6,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "drag"],
  summary:
    "A Flat agent workspace laid out as an app on the grey ground: your sessions at the left with Usage at their foot, the open session's thread in the middle (each prompt a turn that thinks, runs its steps and writes its answer) with the composer pinned under it, and at the right what the agent changed (File changes, applied once a turn finishes) and the tools it may use (Connectors, which decide the next turn's steps). It belongs to Flat.",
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
