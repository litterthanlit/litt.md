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
    press: "One question that needs you, four quiet jobs and a message box.",
    flat: "A full-bleed Depth agent interface: daily review drafts, inline diffs, continuous chat, and connectors.",
    device: "A full-bleed hardware workstation: a file browser, a command menu, status lamps, a tape timeline and a click wheel.",
  },
  order: 30.6,
  group: "Blocks",
  worlds: ["press", "flat", "device"],
  verbs: ["type", "press", "select"],
  summary:
    "An agent workspace that asks for one thing at a time: what needs you as one question with its two keys, what is going on as a quiet list of plain rows that open one at a time, and one message box to ask for more. It belongs to Press.",
  summaryByWorld: {
    flat: "A full-bleed Depth agent interface on pure white paper with a whisper-soft left sidebar, generous whitespace, a sticky daily review briefing paired with crisp bordered action cards (editable email reply, Linear triage update, editable Slack reply, inline monochrome code diff, and suggested automation), a continuous borderless Chat thread, and a unified Connectors & Usage settings sheet. It belongs to Depth.",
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
