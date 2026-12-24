import { Allowance, Usage, type UsageWindow } from "@/blocks/usage";
import { useMaterial } from "@/motion";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "usage",
  title: "Usage",
  lede: "What a plan has spent: one figure, one line.",
  ledeByWorld: { matte: "One number, and the line that got there." },
  order: 30.2, group: "Blocks",
  summary:
    "What a plan has spent, as one small object: the month's spend as the one loud figure, a grey line that says in words how it changed since last month, one line chart of the month, and under a hairline three quiet facts (runs, tokens, when it resets). It takes each world's material. For an agent, its allowance is one small card of its own.",
  summaryByWorld: {
    matte: "What a plan has spent as one number on white paper, how it compares in grey words, and the line that got there. Point at the line, drag along it or arrow through it, and the number becomes the total by that day. An agent's allowance is the same card: what is left of the limit that runs out first, when it is full again, and one thin line. Where it went opens the breakdown.",
  },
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
    back: "Back to full in 2 hours",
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
    back: "Back to full on Monday",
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
    back: "More in 18 minutes",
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
  const matte = useMaterial() === "matte";
  return (
    <Page meta={meta}>
      <Stage
        title="A month's spend"
        size="lg"
        code="UsageDemo"
        caption={matte ? "Point at the line and the number becomes the total by that day, with the rest of the month gone grey. On touch, drag along it. From the keyboard the line is one stop: the arrows move a day, Page Up and Page Down a week, and Escape goes back to the month." : "The spend is the one loud figure, with how it changed in grey words under it. The line is the month, one thin data mark with a dot on today, and it has no axes because the figure beside it says the value. Under the hairline, three quiet facts. Nothing moves."}
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="On a phone"
        code="PhoneDemo"
        caption={matte ? "The same card in one narrow column. The number is 48px and the line takes the width. A finger leaves its day up until you touch somewhere else." : "The same object in one narrow column. The figure keeps its size, the line takes the width, and the three facts stay in one row."}
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="An agent's allowance"
        tier="expressive"
        code="AllowanceDemo"
        caption={matte ? "What is left, not what is used, of the limit that runs out first. This one has a 5-hour limit too, and the week is nearer its end. Press Where it went for the breakdown." : "The same plan's quota as one small card, for an agent's tokens: the share used is the one standing figure, with one pill bar and a reset line. Switch between the 5-hour window and the weekly total to watch the percentage digits roll and the bar glide to its new share."}
      >
        <AllowanceDemo />
      </Stage>

      <Stage
        title="Near the limit"
        tier="expressive"
        code="NearLimitDemo"
        caption={matte ? "The words carry it: 6% left, and when there is more. The number stays in ink, because running low is not an error." : "At 90% and up, the figure and bar switch to the danger color while the reset countdown stays calm beside it."}
      >
        <NearLimitDemo />
      </Stage>
    </Page>
  );
}
