import { useState } from "react";
import { ShareBudget, type BudgetShare } from "@/blocks/share-budget";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "share-budget",
  title: "Share a budget",
  lede: "Push one fader up and the others make room.",
  order: 30.02,
  group: "Blocks",
  worlds: ["device"],
  verbs: ["drag", "press"],
  summary:
    "One amount shared between a few things, on a desk of motor faders. The whole never changes: push one fader up and the others drive themselves down, each by its size. Lock one and it stays where it is. What the split comes to is the one loud line, and it is yours to work out. It belongs to Device.",
  tiers: ["instant"],
  block: "share-budget",
};

const SHARES: BudgetShare[] = [
  { id: "search", name: "Search", amount: 4800 },
  { id: "social", name: "Social", amount: 3000 },
  { id: "video", name: "Video", amount: 2400 },
  { id: "email", name: "Email", amount: 600 },
  { id: "events", name: "Events", amount: 1200 },
];

/* Sample numbers: the most visits a channel can bring, and how fast it fills up. Yours come from your own reports. */
const PULL: Record<string, { most: number; fills: number }> = {
  search: { most: 21000, fills: 3600 },
  social: { most: 17000, fills: 3000 },
  video: { most: 12000, fills: 4200 },
  email: { most: 9000, fills: 700 },
  events: { most: 5200, fills: 2600 },
};
const visitsOf = ({ id, amount }: BudgetShare) => Math.round((PULL[id]!.most * (1 - Math.exp(-amount / PULL[id]!.fills))) / 100) * 100;
const count = (n: number) => n.toLocaleString("en-US");

function BudgetDemo({ start = SHARES }: { start?: BudgetShare[] }) {
  const [shares, setShares] = useState(start);
  const visits = shares.reduce((sum, s) => sum + visitsOf(s), 0);
  return (
    <ShareBudget shares={shares.map((s) => ({ ...s, note: count(visitsOf(s)) }))} onSharesChange={setShares}>
      <p className="text-figure text-[length:2.5rem]! tabular-nums">{count(visits)} visits</p>
      <p className="mt-1 text-body text-fg-muted">From $12,000 a month</p>
    </ShareBudget>
  );
}

function LockedDemo() {
  return <BudgetDemo start={SHARES.map((s) => ({ ...s, locked: s.id !== "video" }))} />;
}

const HOURS: BudgetShare[] = [
  { id: "design", name: "Design", amount: 18 },
  { id: "build", name: "Build", amount: 16 },
  { id: "calls", name: "Calls", amount: 6 },
];

function HoursDemo() {
  const [shares, setShares] = useState(HOURS);
  return (
    <ShareBudget shares={shares} onSharesChange={setShares} step={1} format={(n) => `${n} h`}>
      <p className="text-figure">A 40 hour week</p>
    </ShareBudget>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Share a budget, phone" phone>
      <BudgetDemo />
    </AppFrame>
  );
}

export default function ShareBudgetPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="A month of marketing"
        tier="instant"
        size="lg"
        code="BudgetDemo"
        caption="Push Video up and watch the others drive down, while the visits it all brings change over the desk. Drag back and everyone returns. Lock Email and it keeps its amount. From the keyboard each fader is a slider."
      >
        <BudgetDemo />
      </Stage>
      <Stage title="Only one left unlocked" tier="instant" size="lg" code="LockedDemo" caption="With every other share locked there is nothing to trade with, so no fader moves and a line under the desk says which kind of key to press.">
        <LockedDemo />
      </Stage>
      <Stage title="Hours in place of money" tier="instant" size="lg" code="HoursDemo" caption="Any amount that has to add up: here a week, an hour at a time. step is the smallest amount that moves and format writes it.">
        <HoursDemo />
      </Stage>
      <Stage title="On a phone" tier="instant" code="PhoneDemo" caption="Five faders fit side by side. A finger drags a cap or taps beside it, and a swipe anywhere else scrolls the page.">
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
