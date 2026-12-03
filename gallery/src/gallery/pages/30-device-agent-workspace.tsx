import { useContext } from "react";
import { DeviceAgentWorkspace } from "@/blocks/device-agent-workspace";
import { PreviewContext, type PageMeta } from "../kit";
import { MuteKey, useMuted } from "../mute";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "device-agent-workspace",
  title: "Device agent console",
  lede: "A full-bleed Device hardware agent console: aluminium plates, black-bezel LCD glass, 4-channel rack, reels, and Web Audio keys.",
  order: 30.95,
  group: "Blocks",
  worlds: ["device"],
  verbs: ["press", "select", "type"],
  summary:
    "A full-bleed Device multi-agent hardware console built on anodized aluminium plates, black polished bezels, smoked LCD glass, recessed wells, 2px-skirt keys, red and orange hardware lamps, screen-blue glass selection, mechanical AgentIndicator, TapeProgress reels, SevenSegment counters, Gauge context dial, AgentDispatch deck, and hand-triggered Web Audio feedback. It belongs to Device.",
  tiers: ["instant", "responsive"],
  block: "device-agent-workspace",
};

function DeviceTopActions() {
  const [muted, setMuted] = useMuted();
  return (
    <>
      <MuteKey muted={muted} setMuted={setMuted} />
      <SpaceTopNav material="device" activeSpace="device-agent-workspace" />
    </>
  );
}

export default function DeviceAgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  if (preview) return <DeviceAgentWorkspace />;
  return <DeviceAgentWorkspace headingAs="h1" topActions={<DeviceTopActions />} />;
}
