import { Allowance, Usage, type UsageWindow } from "@/blocks/usage";
import { useMaterial } from "@/motion";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "usage",
  title: "Usage",
  lede: "What a plan has spent: one figure, one line.",
  ledeByWorld: { matte: "One number, and what it went on." },
  order: 30.2, group: "Blocks",
  summary:
    "What a plan has spent, as one small object: the month's spend as the one loud figure, a grey line that says in words how it changed since last month, one line chart of the month, and under a hairline three quiet facts (runs, tokens, when it resets). It takes each world's material. For an agent, its allowance is one small card of its own.",
  summaryByWorld: {
    matte: "What a plan has spent as one number on white paper, how it compares in grey words, and a bar of colored blocks, with each thing it went on and its amount under it. Point at a part, touch it or arrow to it, and the number becomes that part. An agent's allowance is the same card: what is left of the limit that runs out first, when it is full again, and what used the rest.",
  },
  tiers: [],
  block: "usage",
};

const WINDOWS: UsageWindow[] = [
  {
    id: "5h",
    label: "5h",
    usedPct: 43,
    summary: "1.7M of 4M tokens",
    reset: "Resets in 2h 14m",
    back: "Back to full in 2 hours",
    items: [
      { label: "Coding", amount: "990k", share: 58 },
      { label: "Tool calls", amount: "440k", share: 26 },
      { label: "Search", amount: "270k", share: 16 },
    ],
  },
  {
    id: "week",
    label: "Week",
    usedPct: 68,
    summary: "16.3M of 24M tokens",
    reset: "Resets Mon 00:00",
    back: "Back to full on Monday",
    items: [
      { label: "Coding", amount: "9.8M", share: 60 },
      { label: "Tool calls", amount: "4.1M", share: 25 },
      { label: "Search", amount: "2.4M", share: 15 },
    ],
  },
];

const NEAR_LIMIT_WINDOWS: UsageWindow[] = [
  {
    id: "5h",
    label: "5h",
    usedPct: 94,
    summary: "3.76M of 4M tokens",
    reset: "Resets in 18m",
    back: "More in 18 minutes",
    items: [
      { label: "Coding", amount: "2.44M", share: 65 },
      { label: "Tool calls", amount: "870k", share: 23 },
      { label: "Search", amount: "450k", share: 12 },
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
        caption={matte ? "The month adds itself up, block by block. Point at a block or its name and it comes up, and the number turns to its amount. From the keyboard the names are one stop: the arrows move between them, and Escape goes back to the month." : "The spend is the one loud figure, with how it changed in grey words under it. The line is the month, one thin data mark with a dot on today, and it has no axes because the figure beside it says the value. Under the hairline, three quiet facts. Nothing moves."}
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="On a phone"
        code="PhoneDemo"
        caption={matte ? "The same card in one narrow column. The names and amounts wrap when they run out of room. A finger leaves its part up until you touch somewhere else." : "The same object in one narrow column. The figure keeps its size, the line takes the width, and the three facts stay in one row."}
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="An agent's allowance"
        tier="expressive"
        code="AllowanceDemo"
        caption={matte ? "What is left, not what is used, of the limit that runs out first. This one has a 5-hour limit too, and the week is nearer its end. The grey end of the bar is what is left. The names say what used it." : "The same plan's quota as one small card, for an agent's tokens: the share used is the one standing figure, with one pill bar and a reset line. Switch between the 5-hour window and the weekly total to watch the percentage digits roll and the bar glide to its new share."}
      >
        <AllowanceDemo />
      </Stage>

      <Stage
        title="Near the limit"
        tier="expressive"
        code="NearLimitDemo"
        caption={matte ? "A yellow triangle stands before the words, and the words carry it: 6% left, and when there is more. The parts keep their colors, so you still see what used it. At nothing left it says Full and the triangle is red." : "At 90% and up, the figure and bar switch to the danger color while the reset countdown stays calm beside it."}
      >
        <NearLimitDemo />
      </Stage>
    </Page>
  );
}
