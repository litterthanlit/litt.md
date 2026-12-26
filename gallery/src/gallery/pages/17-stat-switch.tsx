import { StatSwitch, type StatSwitchItem } from "@/components/stat-switch";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "stat-switch",
  title: "Stat switch",
  lede: "A few numbers in one tray, with one line under the pressed one.",
  order: 1.07,
  group: "Charts",
  verbs: ["select"],
  worlds: ["press"],
  summary:
    "Two to four headline numbers in one tray. The pressed number is a white key and gets one large line under it, with what changed at the left and its days at the right. Point at the line, drag a finger along it or use the arrows to read a day. It belongs to Press.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["stat-switch"],
  exports: ["StatSwitch"],
  usage: `import { StatSwitch } from "@/components/stat-switch";

const visits = [
  { label: "Mon", value: 1310 },
  { label: "Tue", value: 1450 },
  { label: "Wed", value: 1520 },
];
const enquiries = [
  { label: "Mon", value: 2 },
  { label: "Tue", value: 3 },
  { label: "Wed", value: 2 },
];

<StatSwitch
  label="This week"
  stats={[
    { label: "Visits", value: "4,280", change: "Up 8% on last week", period: "Last 3 days", points: visits },
    { label: "Enquiries", value: "7", change: "Down 3 on last week", period: "Last 3 days", points: enquiries },
  ]}
/>`,
  use: [
    "Two to four numbers share a page, and the reader wants the story of one at a time.",
    "Each number has a run of days behind it, or at least a before and a now.",
  ],
  skip: [
    "The numbers are read together and none needs a line. Use a StatGroup.",
    "Two series are compared on one scale. Use a Chart.",
    "Another world's page. The tray and the white key are Press's.",
  ],
  keyboard: [
    [["Tab"], "Moves onto the pressed number, then onto the line, and on out."],
    [["←", "→", "↑", "↓"], "On the numbers, presses the previous or next one. On the line, reads the previous or next day."],
    [["Home", "End"], "On the line, reads the first or the last day."],
  ],
  a11y: [
    "The numbers are radios in a named group, so a screen reader hears each label, its value and which one is pressed.",
    "The line is a range input: every step says its day and its value.",
    "What changed is said in words beside the arrow, and nothing moves on arrival or on a key.",
  ],
};

/** Seven named days, oldest first. */
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const week = (values: number[]) => values.map((value, i) => ({ label: DAYS[i]!, value }));
const thousands = (v: number) => v.toLocaleString("en-GB");

/** The visits add up to 9,480 and the enquiries to 14. */
const SITE: StatSwitchItem[] = [
  { label: "Visits", value: "9,480", change: "Up 8% on last week", period: "Last 7 days", points: week([1310, 1450, 1520, 1610, 1490, 980, 1120]), format: thousands },
  { label: "Enquiries", value: "14", change: "Down 3 on last week", period: "Last 7 days", points: week([2, 3, 2, 4, 2, 0, 1]) },
];

function SiteWeekDemo() {
  return <StatSwitch label="Atelier Nord this week" stats={SITE} className="max-w-[32.5rem]" />;
}

export default function StatSwitchPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A site's week"
        code="SiteWeekDemo"
        caption="Press a number to see its week. Point at the line or drag along it to read one day."
      >
        <SiteWeekDemo />
      </Stage>
    </Page>
  );
}
