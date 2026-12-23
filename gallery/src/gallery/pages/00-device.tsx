import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "device",
  title: "Device",
  lede: "Hardware. Keys and wells in one body, light by day and dark at night.",
  order: 0.3,
  group: "Worlds",
  world: "device",
  summary: "Agents, terminals and tools. Things are mechanisms: a set switches on in place in steps, and nothing fades or travels.",
  tiers: [],
};

export default function DevicePage() {
  return <WorldSite material="device" />;
}
