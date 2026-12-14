import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "quiet",
  title: "Quiet",
  lede: "The quiet is in the card. The colour is in the ground.",
  order: 0.48,
  group: "Worlds",
  world: "quiet",
  summary: "Money, accounts and calm apps. Frosted glass over a painted, grainy ground: a heavy figure, hairline rows, sky blue where something is on, and lit ink buttons. Motion is Flat's, kept calm.",
  tiers: [],
};

export default function QuietPage() {
  return <WorldSite material="quiet" />;
}
