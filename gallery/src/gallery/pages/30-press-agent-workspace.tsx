import { useContext } from "react";
import { PressAgentWorkspace } from "@/blocks/press-agent-workspace";
import { PreviewContext, type PageMeta } from "../kit";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "press-agent-workspace",
  title: "Press agent workspace",
  lede: "A full-bleed Press agent workspace with cool-gray trays, raised top-lit plates, PressLoader instruments, and AutonomyGate.",
  order: 30.7,
  group: "Blocks",
  worlds: ["press"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed Press agent workspace on cool-gray ground with a recessed sidebar, pinned studio briefing and quick-links tray where only the active item rises as a top-lit block, wide scrollable review plates with interactive PR #194 shipping and inline diff patching, concurrent parallel workers driven by live PressLoader mechanisms (keys, carriage, steps, draft), AutonomyGate, real company brand marks, ⌘K dispatch, ? Shortcuts sheet, and Context & Studio Memory. It belongs to Press.",
  tiers: ["instant", "responsive", "expressive"],
  block: "press-agent-workspace",
};

export default function PressAgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  if (preview) return <PressAgentWorkspace />;
  return (
    <PressAgentWorkspace
      headingAs="h1"
      topActions={<SpaceTopNav material="press" activeSpace="press-agent-workspace" />}
    />
  );
}
