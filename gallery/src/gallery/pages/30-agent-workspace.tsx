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
    press: "A full-bleed agent workspace with mist blue trays, raised top-lit plates, PressLoader instruments, and AutonomyGate.",
    flat: "One white page where a small studio reads what its agents finished.",
    device: "A full-bleed hardware workstation: a file browser, a command menu, status lamps, a tape timeline and a click wheel.",
  },
  order: 30.6,
  group: "Blocks",
  worlds: ["press", "flat", "device"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed agent workspace on mist blue ground with a recessed sidebar, a pinned studio briefing and quick-links tray where only the active item rises as a top-lit block, wide scrollable review plates with interactive PR #194 shipping and inline diff patching, concurrent parallel workers driven by live PressLoader mechanisms, AutonomyGate, real company brand marks, a command menu, a shortcuts sheet, and Context and Studio Memory. It belongs to Press.",
  summaryByWorld: {
    flat: "One white Depth page: a single header line, how many jobs are ready, and each job led by its agent's own mark. The open job says what changed and how it was checked over one glass button; Activity, Rules, Apps and a new job sit behind the header. It belongs to Depth.",
    device: "A full-bleed hardware agent workstation: one body with everything set into it: a frameless FileBrowser and Quick Look previews, the CommandMenu (⌘K) with cobalt selection, 3x2 AgentIndicator wells, the gate in words, a hairline tape timeline with a red playhead, and a circular click-wheel D-pad. It belongs to Device.",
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
