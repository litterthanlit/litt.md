import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "flat",
  title: "Depth",
  lede: "Quiet surfaces. Clear actions.",
  order: 0.2,
  group: "Worlds",
  world: "flat",
  summary: "Sites, portfolios and reading, and what the gallery opens in. Things come from where you touched them: a set deals out of what opened it and gathers back.",
  tiers: [],
};

export default function DepthPage() {
  return <WorldSite material="flat" />;
}
