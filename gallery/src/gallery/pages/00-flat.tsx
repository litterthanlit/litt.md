import { WorldSite } from "../world-site";
import type { PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "flat",
  title: "Depth",
  lede: "Glass you can touch. Colour that's glad to see you.",
  order: 0.2,
  group: "Worlds",
  world: "flat",
  summary: "Apps and tools where people work alongside agents. Glass is anything you touch. Press, type or slide. Buttons and cards catch the light as your pointer comes near, and a slider's bead stretches as you throw it. Content sits on white paper, floating overlays are frosted, Depth blue marks the one primary action, and each agent keeps its own traditional Japanese colour.",
  tiers: [],
};

export default function DepthPage() {
  return <WorldSite material="flat" />;
}
