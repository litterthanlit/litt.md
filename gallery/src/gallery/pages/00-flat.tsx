import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "flat",
  title: "Depth",
  lede: "Quiet surfaces. Clear actions.",
  order: 0.2,
  group: "Worlds",
  world: "flat",
  summary: "Any product, from an agent to a shop to a phone app, and what the gallery opens in. White paper lifts on a soft shadow, Blue 4 marks the one thing to do, and things come from where you touched them.",
  tiers: [],
};

export default function DepthPage() {
  return <WorldSite material="flat" />;
}
