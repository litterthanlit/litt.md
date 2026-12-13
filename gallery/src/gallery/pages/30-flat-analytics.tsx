import { useContext } from "react";
import { FlatAnalytics } from "@/blocks/flat-analytics";
import { PreviewContext, type PageMeta } from "../kit";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "flat-analytics",
  title: "Usage & analytics",
  lede: "A full-bleed Depth usage and analytics studio: brushed daily spend, rolling KPIs, model mix, budgets, and invoices.",
  order: 30.9,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["press", "select", "drag"],
  summary:
    "A full-bleed Depth usage and analytics studio on pure white paper with a whisper-soft left section rail, gliding window switcher (7d / 30d / 90d), standing RollingNumber KPIs synced live to a brushable RangeChart, click-to-filter pure-2D model mix bar, sortable workspace spend list with authentic brand marks inside pure-white tiles, Sparkline model latency trends, interactive monthly spend cap Slider with guardrail Switches and AgentUsage allowance, and expandable itemized invoices. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  block: "flat-analytics",
};

export default function FlatAnalyticsPage() {
  const preview = useContext(PreviewContext);
  if (preview) return <FlatAnalytics />;
  return (
    <FlatAnalytics
      headingAs="h1"
      topActions={<SpaceTopNav material="flat" activeSpace="flat-analytics" />}
    />
  );
}
