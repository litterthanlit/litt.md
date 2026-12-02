import { FlatAgentWorkspace } from "@/blocks/agent-workspace";
import { Page, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "A Flat agent interface: daily review drafts, inline diffs, live chat threads, and connected apps.",
  order: 30.6,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "select"],
  summary:
    "A full Flat agent interface on the calm grey ground: a collapsible sidebar with New chat, Home, Connectors, and Pinned or Recent threads; a sticky daily review briefing paired with live white paper cards (editable email reply, inline monochrome diff, Linear triage update, editable Slack draft, and recurring automation) with Snooze menus and ink undo toasts; a single-column Chat view built from AgentRun, AgentDiff, and PromptBox; and a Connectors view pairing ToolConnectors with AgentUsage. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  block: "agent-workspace",
};

export default function AgentWorkspacePage() {
  return (
    <Page meta={meta} hideHeader>
      <div className="w-full min-w-0">
        <FlatAgentWorkspace headingAs="h1" />
      </div>
    </Page>
  );
}
