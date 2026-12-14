import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "calm",
  title: "Quiet Flat",
  lede: "Ink, paper and a hair of shadow.",
  order: 0.49,
  group: "Worlds",
  world: "calm",
  summary: "Products, dashboards and tools that want to be calm, and the world the gallery opens in. Ink on white paper over a pale ground, a 0.5px ring of shadow where Depth has borders, lit ink and white keys, and blue only for focus and links.",
  tiers: [],
};

export default function CalmPage() {
  return <WorldSite material="calm" />;
}
