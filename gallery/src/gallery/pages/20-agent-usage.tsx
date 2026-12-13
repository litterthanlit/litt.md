import { useState } from "react";
import { AgentUsage, type UsageWindow } from "@/components/agent-usage";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "agent-usage",
  title: "Agent usage",
  lede: "Allowance, reset window and token breakdown on one paper.",
  order: 1.00004,
  group: "Agents",
  verbs: ["select"],
  worlds: ["flat"],
  summary:
    "An agent usage and quota card on one white Depth paper: a period switcher beside the title, the share used as the one standing rolling figure, one crisp ink pill bar (warning in danger at 90% and up), a quiet reset countdown and three breakdown lines. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Nothing moves on load. Switching between periods rolls only the changed digits of the percentage via RollingNumber and glides the ink pill bar on Depth's expressive spring. Under reduced motion the figure and bar update immediately.",
};

export const docs: PageDocs = {
  components: ["agent-usage"],
  exports: ["AgentUsage"],
  usage: `import { AgentUsage } from "@/components/agent-usage";

<AgentUsage
  title="Usage"
  windows={[
    {
      id: "5h",
      label: "5h",
      usedPct: 42,
      summary: "84k of 200k tokens",
      reset: "Resets in 2h 14m",
      items: [
        { label: "Coding", amount: "49k", share: 58 },
        { label: "Tool calls", amount: "22k", share: 26 },
        { label: "Search", amount: "13k", share: 16 },
      ],
    },
    {
      id: "week",
      label: "Week",
      usedPct: 68,
      summary: "612k of 900k tokens",
      reset: "Resets Mon 00:00",
      items: [
        { label: "Coding", amount: "368k", share: 60 },
        { label: "Tool calls", amount: "152k", share: 25 },
        { label: "Search", amount: "92k", share: 15 },
      ],
    },
  ]}
/>`,
  use: [
    "Showing an agent's live rate-limit window, weekly token allowance or model spend in a settings panel or sidebar.",
    "Giving people one calm percentage and a reset time without dashboard chart clutter.",
  ],
  skip: [
    "Another world's page. AgentUsage belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Choosing which files stay attached to the current prompt window. Use Context budget.",
    "Multi-month billing history. Use a Chart or Heatmap.",
  ],
  keyboard: [
    [["Tab"], "Moves into the period Segmented control."],
    [["←", "→"], "Switches between usage windows (for example 5h and Week)."],
  ],
  a11y: [
    "The usage bar is a native role=\"progressbar\" announcing the exact percentage and token summary.",
    "RollingNumber exposes the full percentage as plain text while hiding animated digit cells.",
    "Switching periods announces the new window's percentage and summary once in a polite status region.",
    "At 90% and above the figure and bar turn danger color while the numbers and summary still carry the state in words.",
  ],
};

const WINDOWS: UsageWindow[] = [
  {
    id: "5h",
    label: "5h",
    usedPct: 42,
    summary: "84k of 200k tokens",
    reset: "Resets in 2h 14m",
    items: [
      { label: "Coding", amount: "49k", share: 58 },
      { label: "Tool calls", amount: "22k", share: 26 },
      { label: "Search", amount: "13k", share: 16 },
    ],
  },
  {
    id: "week",
    label: "Week",
    usedPct: 68,
    summary: "612k of 900k tokens",
    reset: "Resets Mon 00:00",
    items: [
      { label: "Coding", amount: "368k", share: 60 },
      { label: "Tool calls", amount: "152k", share: 25 },
      { label: "Search", amount: "92k", share: 15 },
    ],
  },
];

const NEAR_LIMIT_WINDOWS: UsageWindow[] = [
  {
    id: "5h",
    label: "5h",
    usedPct: 94,
    summary: "188k of 200k tokens",
    reset: "Resets in 18m",
    items: [
      { label: "Coding", amount: "122k", share: 65 },
      { label: "Tool calls", amount: "44k", share: 23 },
      { label: "Search", amount: "22k", share: 12 },
    ],
  },
];

function UsageDemo() {
  return <AgentUsage title="Usage" windows={WINDOWS} defaultWindowId="week" />;
}

/** Self-running tile: switches between 5h and Week calmly so the percentage rolls and bar glides until touched. */
function UsageTile() {
  const [win, setWin] = useState("week");
  const run = useSelfRun((n) => setWin(n % 2 === 0 ? "5h" : "week"), { every: 2200, first: 1100 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <AgentUsage title="Usage" windows={WINDOWS} windowId={win} onWindowChange={setWin} />
    </div>
  );
}

function NearLimitDemo() {
  return <AgentUsage title="5-hour limit" windows={NEAR_LIMIT_WINDOWS} />;
}

export default function AgentUsagePage() {
  return (
    <Page meta={meta} docs={docs} tile={<UsageTile />}>
      <Stage
        title="Allowance and breakdown"
        tier="expressive"
        code="UsageDemo"
        caption="Switch between the 5-hour window and the weekly total to watch the percentage digits roll and the ink pill bar glide to its new share."
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="Near the limit"
        tier="expressive"
        code="NearLimitDemo"
        caption="At 90% and up, the figure and bar switch to the danger color while the reset countdown stays calm beside it."
      >
        <NearLimitDemo />
      </Stage>

      <TryIt of="AgentUsage" component={AgentUsage} props={{ title: "Usage", windows: WINDOWS, defaultWindowId: "week" }} controls={["title"]} />
    </Page>
  );
}
