import { Allowance, Usage, type UsageWindow } from "@/blocks/usage";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "usage",
  title: "Usage",
  lede: "A plan's usage, drawn only in rails.",
  order: 30.2, group: "Blocks",
  summary:
    "A studio plan's usage, drawn only in rails (and, for an agent, its allowance as one small card): trends in thin lines at the foot of the figures, storage and bandwidth split by kind, the plan's limits with their budgets, and build times by site. Each hue names one kind of file across the whole page, everything else stays in the foreground, and nothing moves.",
  tiers: [],
  block: "usage",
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

function AllowanceDemo() {
  return <Allowance title="Usage" windows={WINDOWS} defaultWindowId="week" />;
}

function NearLimitDemo() {
  return <Allowance title="5-hour limit" windows={NEAR_LIMIT_WINDOWS} />;
}

function UsageDemo() {
  return <Usage />;
}

function PhoneDemo() {
  return (
    <AppFrame label="Usage, phone" phone>
      <Usage />
    </AppFrame>
  );
}

export default function UsagePage() {
  return (
    <Page meta={meta}>
      <Stage
        title="A plan, in rails"
        size="lg"
        align="start"
        code="UsageDemo"
        caption="Every mark here is thin: a 2px line under each figure, 4px rails for storage, bandwidth and the limits, and one rail per site for build times. The hues name kinds of file and keep them everywhere: video is violet in storage and in bandwidth. Rose is build time. The trends and the limits measure one thing each, so they stay in the foreground. There are no boxes between the sections, only air, and nothing moves."
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="On a phone"
        align="start"
        code="PhoneDemo"
        caption="The same page in one column. The figures go two across, the two columns stack, the spread puts each site's name above its rail, and every reading stays whole."
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="An agent's allowance"
        tier="expressive"
        align="start"
        code="AllowanceDemo"
        caption="The same page's quota as one small card, for an agent's tokens: the share used is the one standing figure, with one pill bar and a reset line. Switch between the 5-hour window and the weekly total to watch the percentage digits roll and the bar glide to its new share."
      >
        <AllowanceDemo />
      </Stage>

      <Stage
        title="Near the limit"
        tier="expressive"
        align="start"
        code="NearLimitDemo"
        caption="At 90% and up, the figure and bar switch to the danger color while the reset countdown stays calm beside it."
      >
        <NearLimitDemo />
      </Stage>
    </Page>
  );
}
