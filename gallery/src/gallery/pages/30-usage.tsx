import { Allowance, Usage, type UsageWindow } from "@/blocks/usage";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "usage",
  title: "Usage",
  lede: "What a plan has spent: one figure, one line.",
  order: 30.2, group: "Blocks",
  summary:
    "What a plan has spent, as one small object: the month's spend as the one loud figure, a grey line that says in words how it changed since last month, one line chart of the month, and under a hairline three quiet facts (runs, tokens, when it resets). It takes each world's material. For an agent, its allowance is one small card of its own.",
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
        title="A month's spend"
        size="lg"
        align="start"
        code="UsageDemo"
        caption="The spend is the one loud figure, with how it changed in grey words under it. The line is the month, one thin data mark with a dot on today, and it has no axes because the figure beside it says the value. Under the hairline, three quiet facts. Nothing moves."
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="On a phone"
        align="start"
        code="PhoneDemo"
        caption="The same object in one narrow column. The figure keeps its size, the line takes the width, and the three facts stay in one row."
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="An agent's allowance"
        tier="expressive"
        align="start"
        code="AllowanceDemo"
        caption="The same plan's quota as one small card, for an agent's tokens: the share used is the one standing figure, with one pill bar and a reset line. Switch between the 5-hour window and the weekly total to watch the percentage digits roll and the bar glide to its new share."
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
