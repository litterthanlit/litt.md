import { Distribution } from "@/components/distribution";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "distribution",
  title: "Distribution",
  lede: "How a whole divides: one bar, and every value written under it.",
  order: 0.42,
  group: "Charts",
  verbs: ["watch"],
  summary:
    "How a whole divides into its parts. The biggest share is named large above one bar; the rest are shades of one data color, biggest first, at most four parts and Other. A legend under the bar names each part in grey with its value in ink, so nothing is learned only by pointing.",
  summaryByWorld: {
    matte: "How a whole divides into its parts. The biggest share is named large above one bar; each part has its own color, biggest first, at most four parts and a grey Other. A legend under the bar names each part in grey with its value in ink, so nothing is learned only by pointing.",
  },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["distribution"],
  exports: ["Distribution"],
  usage: `import { Distribution } from "@/components/distribution";

// Each part is said as a share of the whole; pass format to say it in your own unit.
// More than four parts fold the smallest into Other.
<Distribution
  label="Readers by browser"
  parts={[
    { name: "Safari", value: 5840 },
    { name: "Chrome", value: 3120 },
    { name: "Firefox", value: 640 },
    { name: "Edge", value: 410 },
  ]}
/>`,
  use: [
    "A whole that divides into a few parts, where the biggest share is the answer: readers by browser, storage by project, spend by plan.",
    "You want every value written. The legend always says them, so a screen reader and a printed page lose nothing.",
  ],
  skip: [
    "More than five parts that matter. Use a Table, or a BarList that gives each its own row.",
    "Change over time. Use a Chart.",
    "A quantity against a limit. That is a Meter.",
    "How a set of numbers spreads, with their median and tail. Draw it with a Chart of counts, or a Table.",
  ],
  a11y: [
    "The group is named by the label. The bar is hidden from screen readers, because the legend, a list, says every name and value.",
    "No value lives only in a hover or a tooltip: the biggest is written large and every one is in the legend.",
    "Color is never the only signal: the legend writes each part's value beside its swatch, and the parts are drawn biggest first, so the order tells them apart.",
    "In forced colors each part gets a border, so the parts stay apart.",
  ],
};

const BROWSERS = [
  { name: "Chrome", value: 3120 },
  { name: "Safari", value: 5840 },
  { name: "Firefox", value: 640 },
  { name: "Edge", value: 410 },
  { name: "Arc", value: 180 },
  { name: "Brave", value: 120 },
];

const STORAGE = [
  { name: "Halo site", value: 41.2 },
  { name: "Northwind rebrand", value: 22.6 },
  { name: "Atlas portfolio", value: 9.4 },
  { name: "Other", value: 3.1 },
];

function BrowsersDemo() {
  return (
    <div className="w-full max-w-md">
      <Distribution label="Readers by browser" parts={BROWSERS} />
    </div>
  );
}

function StorageDemo() {
  return (
    <div className="w-full max-w-md">
      <Distribution label="Storage by project" parts={STORAGE} format={(value) => `${value.toFixed(1)} GB`} />
    </div>
  );
}

function NarrowDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Distribution label="Readers by browser" parts={BROWSERS} />
    </div>
  );
}

export default function DistributionPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Readers by browser"
        tier="instant"
        code="BrowsersDemo"
        byWorld={{
          device: {
            demo: <BrowsersDemo />,
            code: "BrowsersDemo",
            caption:
              "The biggest share is named large above one bar. The parts are the ink at its own strengths, biggest first, and Other is last and the palest. Point at a part or its entry: it stands out of the bar and the large figure reads it.",
          },
          matte: {
            demo: <BrowsersDemo />,
            caption: "The biggest share is named large above one bar. Each part has its own color, biggest first; there are six browsers, so the four biggest keep their own and the other two fold into Other, which is always last and grey. Every value is written under the bar, and pointing at a part or arrowing along the bar says it again.",
          },
        }}
        caption="The biggest share is named large above one bar. The parts are shades of one data color, biggest first; there are six browsers, so the four biggest keep their own and the other two fold into Other, which is always last and the lightest. Every value is written under the bar, with nothing to hover."
      >
        <BrowsersDemo />
      </Stage>

      <Stage
        title="In your own unit"
        tier="instant"
        code="StorageDemo"
        caption="format turns a value into the words you want, here gigabytes. The part you named Other stays the last part and keeps its place at the end however big it is."
      >
        <StorageDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        code="NarrowDemo"
        caption="The bar fills its container and the legend wraps, so a narrow screen loses nothing and a long name truncates before it pushes a value off."
      >
        <NarrowDemo />
      </Stage>

      <TryIt lead={false} of="Distribution" component={Distribution} props={{ label: "Readers by browser", parts: BROWSERS, className: "w-full max-w-md" }} controls={["label"]} />
    </Page>
  );
}
