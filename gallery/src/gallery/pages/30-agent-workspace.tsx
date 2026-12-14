import { useContext } from "react";
import { FlatAgentWorkspace } from "@/blocks/agent-workspace";
import { PreviewContext, type PageMeta } from "../kit";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "A full-bleed Depth agent interface: daily review drafts, inline diffs, continuous chat, and connectors.",
  order: 30.6,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed Depth agent interface on pure white paper with a whisper-soft left sidebar, generous whitespace, a sticky daily review briefing paired with crisp bordered action cards (editable email reply, Linear triage update, editable Slack reply, inline monochrome code diff, and suggested automation), a continuous borderless Chat thread, and a unified Connectors & Usage settings sheet. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  block: "agent-workspace",
};

export default function AgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  if (preview) return <FlatAgentWorkspace />;
  return (
    <FlatAgentWorkspace
      headingAs="h1"
      topActions={<SpaceTopNav material="flat" activeSpace="agent-workspace" />}
    />
  );
}
