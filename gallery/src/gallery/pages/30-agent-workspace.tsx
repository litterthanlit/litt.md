import { useContext } from "react";
import { AgentWorkspace } from "@/blocks/agent-workspace";
import { useMaterial } from "@/motion";
import { PreviewContext, type PageMeta } from "../kit";
import { MuteKey, useMuted } from "../mute";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "A full-bleed agent workspace: a review of the day, inline diffs, a continuous chat and connectors.",
  ledeByWorld: {
    press: "A full-bleed agent workspace with cool-gray trays, raised top-lit plates, PressLoader instruments, and AutonomyGate.",
    flat: "A full-bleed Depth agent interface: daily review drafts, inline diffs, continuous chat, and connectors.",
    device: "A full-bleed hardware workstation: a file browser on light glass, a command menu, status wells, a tape timeline and a click wheel.",
  },
  order: 30.6,
  group: "Blocks",
  worlds: ["press", "flat", "device"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed agent workspace on cool-gray ground with a recessed sidebar, a pinned studio briefing and quick-links tray where only the active item rises as a top-lit block, wide scrollable review plates with interactive PR #194 shipping and inline diff patching, concurrent parallel workers driven by live PressLoader mechanisms, AutonomyGate, real company brand marks, a command menu, a shortcuts sheet, and Context and Studio Memory. It belongs to Press.",
  summaryByWorld: {
    flat: "A full-bleed Depth agent interface on pure white paper with a whisper-soft left sidebar, generous whitespace, a sticky daily review briefing paired with crisp bordered action cards (editable email reply, Linear triage update, editable Slack reply, inline monochrome code diff, and suggested automation), a continuous borderless Chat thread, and a unified Connectors & Usage settings sheet. It belongs to Depth.",
    device: "A full-bleed hardware agent workstation: a machined aluminium frame around a crisp light-glass screen with a frameless FileBrowser and Quick Look previews, a black-bezel CommandMenu (⌘K) with cobalt selection and LCD status footer, recessed 3x2 AgentIndicator wells, a compact smoked-LCD readout, a hairline tape timeline with a red playhead, and a circular click-wheel D-pad. It belongs to Device.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "agent-workspace",
};

export default function AgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  const material = useMaterial();
  const [muted, setMuted] = useMuted();
  if (preview) return <AgentWorkspace />;
  const world = material === "device" ? "device" : material === "press" ? "press" : "flat";
  return (
    <AgentWorkspace
      headingAs="h1"
      topActions={
        <>
          {world === "device" && <MuteKey muted={muted} setMuted={setMuted} />}
          <SpaceTopNav material={world} activeSpace="agent-workspace" />
        </>
      }
    />
  );
}
