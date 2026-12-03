import { useContext } from "react";
import { DeviceAgentWorkspace } from "@/blocks/device-agent-workspace";
import { PreviewContext, type PageMeta } from "../kit";
import { MuteKey, useMuted } from "../mute";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "device-agent-workspace",
  title: "Device agent console",
  lede: "A full-bleed Device hardware workstation: light-glass FileBrowser, ⌘K CommandMenu, recessed AgentIndicators, tape timeline, and click-wheel deck.",
  order: 30.95,
  group: "Blocks",
  worlds: ["device"],
  verbs: ["press", "select", "type"],
  summary:
    "A full-bleed Device hardware agent workstation modeled on litterthanlit/components: a machined aluminium frame around a crisp light-glass screen with a frameless FileBrowser and Quick Look previews, a black-bezel CommandMenu (⌘K) with cobalt selection and LCD status footer, recessed 3x2 AgentIndicator wells, compact smoked-LCD readout, hairline tape timeline with red playhead, and circular click-wheel D-pad. It belongs to Device.",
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
