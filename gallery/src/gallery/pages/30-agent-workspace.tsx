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
    flat: "One white page where a small studio reads what its agents finished.",
    device: "An agent home on the silver body: the one question that needs you, what is running or done, and a message box.",
  },
  order: 30.6,
  group: "Blocks",
  worlds: ["press", "flat", "device"],
  verbs: ["type", "press", "select"],
  summary:
    "An agent workspace that asks for one thing at a time: what needs you as one question with its two keys, what is going on as a quiet list of plain rows that open one at a time, and one message box to ask for more. It belongs to Press.",
  summaryByWorld: {
    flat: "One white Depth page: a single header line, how many jobs are ready, and each job led by its agent's own mark. The open job says what changed and how it was checked over one glass button; Activity, Rules, Apps and a new job sit behind the header. It belongs to Depth.",
    device: "An agent home on the silver body: one plate asks the question that needs you with two keys, plain rows with a blue or green light say what is running or done and open one at a time, and the message box picks the model. It belongs to Device.",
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
