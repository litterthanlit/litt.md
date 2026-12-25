import { BarChart, Chart, Meter, StackedBarChart, type ChartSeries } from "@/components/chart";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "chart",
  title: "Chart",
  lede: "A line with its latest value written large above it.",
  ledeByWorld: { heat: "A line of telemetry with its latest reading written large above it." },
  order: 10.01, group: "Charts",
  verbs: ["hover"],
  summary:
    "The latest value written large above a line that ends in a dot at it. There are no gridlines and no frame, only the baseline, and the axis names its two ends. One series is the data colour and a second is grey; hover or focus moves the large value to the category under the pointer. Bars, stacked rails and a meter share the same quiet drawing.",
  summaryByWorld: {
    heat: "The latest reading written large above a square telemetry trace that ends in a square mark at it. No gridlines and no frame: only the baseline in mono figures, an amber crosshair on the active reading, and a tooltip on hover and focus.",
  },
  fun: "A meter's fill grows in, its reading counts with it, and the target tick pops as the fill passes.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["chart"],
  exports: ["Chart", "BarChart", "StackedBarChart", "Meter"],
  usage: `import { Chart, BarChart, Meter } from "@/components/chart";

const days = ["3 Oct", "4 Oct", "5 Oct", /* … */ "16 Oct"];

// A line. The latest value is written large above it and the line ends in a dot there.
// The first and last label name the two ends of the baseline.
<Chart
  label="Median build time, last 14 days"
  labels={days}
  series={[{ name: "Build time", values: [44, 41, 46, 39, 41, 38, 40] }]}
  format={(v) => \`\${v} s\`}
/>

// A second series is grey, and a legend names both.
<Chart label="Visits" labels={days} series={[
  { name: "This week", values: [/* … */] },
  { name: "Last week", values: [/* … */] },
]} />

// A line that lives far from zero: the baseline sits at 99.
<Chart label="Uptime, last 14 days" labels={days} baseline={99} format={(v) => \`\${v}%\`} series={[{ name: "Uptime", values: [99.9, 99.95, 99.7, 99.98] }]} />

// Bars, the latest the full-strength one.
<BarChart label="Deploys per day, last 14 days" labels={days} series={[{ name: "Deploys", values: [5, 7, 4, 9, 6, 1, 0, 6, 8, 5, 9, 7, 2, 1] }]} />

// The parts of each day as one thin stacked rail, a hue per series, the total written large.
<StackedBarChart label="Storage added per day" labels={days} format={(v) => \`\${v} GB\`} series={[
  { name: "Video", values: [/* … */] },
  { name: "Images", values: [/* … */] },
]} />

// A rail for one value against a limit. A hue when the color names the thing.
<Meter label="Storage" value={42} valueText="42 of 100 GB" />
<Meter label="Bandwidth" value={91} valueText="91 of 100 GB" target={80} targetText="budget 80 GB" />`,
  use: [
    "A person needs the shape of a few dozen numbers and, above all, where it is now: build time over two weeks, deploys per day, traffic by month.",
    "The chart sits on a card or a stage and must stay quiet. Its marks are never the accent, so the one accent on the view stays on the primary action.",
    "You have one or two series to compare. The first is the data colour, the second grey.",
    "A line that lives far from zero. Set baseline so the line uses the plot.",
    "The chart must work at any width. It measures its container, so it fits a tile, a column and a phone.",
    "A single value against a limit, such as storage used or a quota. Use a Meter.",
  ],
  useByWorld: {
    heat: [
      "A person needs the shape of a few dozen numbers and, above all, where it is now: build time over two weeks, deploys per day, traffic by month.",
      "The chart sits on a card or a stage and must stay quiet. Its marks are ink, and only the reading in hand is amber, so keep other amber on the view to the primary action.",
      "You have one or two series to compare. The first is ink, the second grey.",
      "A line that lives far from zero. Set baseline so the line uses the plot.",
      "The chart must work at any width. It measures its container, so it fits a tile, a column and a phone.",
      "A single value against a limit, such as storage used or a quota. Use a Meter.",
    ],
  },
  skip: [
    "The exact numbers are the point. Use a Table, which lines the values up so the eye can run down a column.",
    "One number and its change. Use a Stat.",
    "You need gridlines, a value axis, areas, pies or two scales on one chart. Matter has none of these: the latest value is written, and a second scale misleads.",
    "A whole divided into parts. Use a Distribution.",
    "Thousands of points or a chart that zooms and pans. This one draws a mark per category and has no zoom.",
    "The values go below the baseline. They sit on it and are not drawn lower.",
  ],
  keyboard: [
    [["Tab"], "Moves to the chart as one stop, on the latest mark. Tab again leaves it."],
    [["ArrowRight", "ArrowDown"], "Moves to the next mark and shows its tooltip."],
    [["ArrowLeft", "ArrowUp"], "Moves to the previous mark."],
    [["Home", "End"], "Goes to the first or the last mark."],
    [["Esc"], "Hides the tooltip without moving focus. It returns when you move to another mark."],
  ],
  a11y: [
    "The drawing is an image (role=\"img\") named by a summary, such as \"Deploys per day, last 14 days: from 5 to 1, peak 9\". The large value above it is hidden from screen readers, because the summary and the table say it.",
    "A visually hidden table lists every value, with the category in its row header, so a screen reader can read the numbers without the picture. No value is written only in a tooltip.",
    "There is a hidden button per category in a labelled group, outside the image. Each is named \"3 Oct: 5\", and the tooltip repeats that, so it is hidden from screen readers.",
    "Moving by keyboard shows the tooltip, moves the large value to that category and draws the focus ring around the mark. The ring uses the focus color, so it passes 3:1 in both themes.",
    "Every data mark reaches 3:1 on canvas and every surface in both themes. A second series is grey, and the legend and the tooltip name each series in words, so tone is never the only signal.",
    "On touch a finger scrubs: the mark nearest it shows its tooltip, and the tooltip stays until the next touch elsewhere. A vertical drag still scrolls the page.",
    "Under reduced motion the bars and the line appear at once. Hover and focus change color only.",
    "A Meter is role=\"meter\" with its label as the name and its reading as the value text.",
  ],
};

const DAYS = ["3 Oct", "4 Oct", "5 Oct", "6 Oct", "7 Oct", "8 Oct", "9 Oct", "10 Oct", "11 Oct", "12 Oct", "13 Oct", "14 Oct", "15 Oct", "16 Oct"];
const DEPLOYS = [5, 7, 4, 9, 6, 1, 0, 6, 8, 5, 9, 7, 2, 1];
const BUILD = [44, 41, 46, 39, 41, 38, 40, 43, 37, 39, 36, 40, 38, 35];
const UPTIME = [99.98, 99.99, 99.95, 99.7, 99.99, 100, 99.98, 99.96, 99.99, 99.9, 99.97, 100, 99.99, 99.98];

function BuildTimeDemo() {
  return (
    <div className="w-full max-w-3xl">
      <Chart label="Median build time, last 14 days" labels={DAYS} baseline={30} series={[{ name: "Build time", values: BUILD }]} format={(v) => `${v} s`} />
    </div>
  );
}

const THIS_WEEK: ChartSeries = { name: "This week", values: [120, 138, 131, 150, 162, 148, 171] };
const LAST_WEEK: ChartSeries = { name: "Last week", values: [110, 118, 126, 121, 137, 140, 133] };

function TwoSeriesDemo() {
  return (
    <div className="w-full max-w-3xl">
      <Chart label="Visits per day" labels={DAYS.slice(7)} series={[THIS_WEEK, LAST_WEEK]} />
    </div>
  );
}

function BaselineDemo() {
  return (
    <div className="w-full max-w-3xl">
      <Chart label="Uptime, last 14 days" labels={DAYS} baseline={99} series={[{ name: "Uptime", values: UPTIME }]} format={(v) => `${v}%`} />
    </div>
  );
}

function DeploysDemo() {
  return (
    <div className="w-full max-w-3xl">
      <BarChart label="Deploys per day, last 14 days" labels={DAYS} series={[{ name: "Deploys", values: DEPLOYS }]} />
    </div>
  );
}

const KINDS: ChartSeries[] = [
  { name: "Sites", values: [3, 2, 4, 3, 5, 1, 1] },
  { name: "Templates", values: [1, 3, 2, 2, 1, 0, 0] },
  { name: "Plugins", values: [0, 1, 1, 2, 2, 1, 0] },
];

function StackedDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StackedBarChart label="Storage added per day" labels={DAYS.slice(7)} series={KINDS} format={(v) => `${v} GB`} />
    </div>
  );
}

function NarrowDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Chart label="Median build time, last 14 days" labels={DAYS} series={[{ name: "Build time", values: BUILD }]} format={(v) => `${v} s`} />
    </div>
  );
}

function QuotasDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Storage" value={42} valueText="42 of 100 GB" />
      <Meter label="Build minutes" value={1380} max={3000} valueText="1,380 of 3,000" />
      <Meter label="Bandwidth" value={91} valueText="91 of 100 GB" />
    </div>
  );
}

function StorageDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Images" value={24} max={100} valueText="24 GB" hue="blue" />
      <Meter label="Video" value={58} max={100} valueText="58 GB" hue="violet" />
      <Meter label="Fonts" value={3} max={100} valueText="3 GB" hue="amber" />
    </div>
  );
}

function TargetsDemo2() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Build minutes" value={1380} max={3000} valueText="1,380 of 3,000" target={2400} targetText="budget 2,400" hue="blue" />
      <Meter label="Bandwidth" value={91} valueText="91 of 100 GB" target={80} targetText="budget 80 GB" />
      <Meter label="Launch checklist" value={7} max={10} valueText="7 of 10" steps={10} hue="teal" />
      <Meter label="Pages reviewed" value={3} max={5} valueText="3 of 5" steps={5} />
    </div>
  );
}

function CardsDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Card A" value={42} max={128} valueText="42 of 128 GB" />
      <Meter label="Library" value={1380} max={3000} valueText="1,380 of 3,000 GB" />
      <Meter label="Card B" value={117} max={128} valueText="117 of 128 GB" />
    </div>
  );
}

function LibraryKindsDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Takes" value={24} max={100} valueText="24 GB" hue="teal" />
      <Meter label="Stems" value={58} max={100} valueText="58 GB" hue="violet" />
      <Meter label="Mixes" value={3} max={100} valueText="3 GB" hue="amber" />
    </div>
  );
}

function OffloadTargetsDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Meter label="Library" value={1380} max={3000} valueText="1,380 of 3,000 GB" target={2400} targetText="budget 2,400 GB" hue="blue" />
      <Meter label="Card B" value={91} valueText="91% used" target={80} targetText="offload at 80%" />
      <Meter label="Sound report" value={7} max={10} valueText="7 of 10 takes noted" steps={10} hue="teal" />
      <Meter label="Scenes slated" value={3} max={5} valueText="3 of 5" steps={5} />
    </div>
  );
}

export default function ChartPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A line"
        tier="responsive"
        size="lg"
        code="BuildTimeDemo"
        caption="The latest value, 35 s, is written large above the line, and the line ends in a dot at it. There are no gridlines and no frame: only the baseline, set at 30 s so the line has room, with the first and last label at its two ends. Hover or arrow along the line and the large value moves to that day, with its date beside it. It draws once on the responsive tier."
      >
        <BuildTimeDemo />
      </Stage>

      <Stage
        title="Two series"
        tier="responsive"
        size="lg"
        code="TwoSeriesDemo"
        caption="The first series is the data colour, or the ink in worlds that draw with it, and the second is grey, so the eye goes to this week. Each line ends in a dot at its latest value and a legend names both. The large value is the first series'."
      >
        <TwoSeriesDemo />
      </Stage>

      <Stage
        title="A baseline of its own"
        tier="responsive"
        size="lg"
        code="BaselineDemo"
        caption="An uptime between 99.7 and 100 would be a flat line on a zero baseline. Set baseline to 99 and the line uses the plot, with the baseline still the only rule drawn."
      >
        <BaselineDemo />
      </Stage>

      <Stage
        title="Bars"
        tier="responsive"
        size="lg"
        code="DeploysDemo"
        byWorld={{
          heat: {
            demo: <DeploysDemo />,
            caption:
              "Bars stand on the same baseline, 60% of their slot at most 32px thick with square tops. They are ink, and only the day being read is amber, in corner brackets: today, until the pointer moves. The large value is its count.",
          },
          matte: {
            demo: <DeploysDemo />,
            caption: "Bars stand on the same baseline, with soft corners, 60% of their slot and at most 32px thick. The latest bar is ink and the others rest in pale grey; the large value is its count, and it follows the pointer from bar to bar.",
          },
        }}
        caption="Bars stand on the same baseline, 60% of their slot at most 32px thick with square tops. The latest bar is full strength and the others rest; the large value is its count, and it follows the pointer from bar to bar."
      >
        <DeploysDemo />
      </Stage>

      <Stage
        title="Stacked rails"
        tier="responsive"
        size="lg"
        code="StackedDemo"
        byWorld={{
          heat: {
            demo: <StackedDemo />,
            caption:
              "When each day is made of parts, the parts stack into one thin rail: at most 14px wide, the first part in ink and a data hue for each one after it, 2px of air between segments. The tallest day sets the scale. Corner brackets hold the day being read, today until you point at another, and the large value is its total. The tooltip lists each part.",
          },
        }}
        caption="When each day is made of parts, the parts stack into one thin rail: at most 8px wide, a data hue per series, 2px of air between segments. The tallest day sets the scale and the large value is the day's total, in the last day until you point at another. The tooltip lists each part."
      >
        <StackedDemo />
      </Stage>

      <Stage
        title="Meter"
        tier="instant"
        code="QuotasDemo"
        byWorld={{
          device: {
            demo: <CardsDemo />,
            code: "CardsDemo",
            caption:
              "One value against a limit: a 4px rail at the control radius, the ink filling it at 12%, and the reading in tabular figures at the end. The fill is the ink, never the accent, and it does not animate. A card that is nearly full says so in its words.",
          },
        }}
        caption="One value against a limit: a 4px rail at the control radius, the foreground filling it at 12%, and the reading in tabular figures at the end. The fill is the foreground, never the accent, and it does not animate. A quota that is nearly spent says so in its words."
      >
        <QuotasDemo />
      </Stage>

      <Stage
        title="Meters by kind"
        tier="instant"
        code="StorageDemo"
        byWorld={{
          heat: {
            demo: <StorageDemo />,
            caption:
              "A meter takes a hue when its color names the thing it measures, as in a storage breakdown where images, video and fonts keep their color across the page. The first data hue is ink, so images are ink here. The rail and the reading stay neutral. Nothing animates.",
          },
          device: {
            demo: <LibraryKindsDemo />,
            code: "LibraryKindsDemo",
            caption: "A storage breakdown of the library: takes, stems and mixes, each a rail of its own. Under Device a meter's hue is drawn in the ink, so the label says what each rail measures. The rail and the reading stay neutral. Nothing animates.",
          },
        }}
        caption="A meter takes a hue when its color names the thing it measures, as in a storage breakdown where images, video and fonts keep their hue across the page. The rail and the reading stay neutral. Nothing animates."
      >
        <StorageDemo />
      </Stage>

      <Stage
        title="Targets and steps"
        tier="instant"
        code="TargetsDemo2"
        byWorld={{
          device: {
            demo: <OffloadTargetsDemo />,
            code: "OffloadTargetsDemo",
            caption:
              "A target is a 2px tick that crosses the rail, taller than it, in the subtle grey: a line the fill can pass, as Card B has passed the 80% it should be offloaded at. Steps split the rail into equal segments 2px apart for a count of a few, such as seven of ten takes noted on the sound report. Nothing animates.",
          },
        }}
        caption="A target is a 2px tick that crosses the rail, taller than it, in the subtle gray: a budget the fill can pass, as bandwidth has. Steps split the rail into equal segments 2px apart for a count of a few, such as seven of ten checks. The hue stays a thread on the neutral track, and nothing animates."
      >
        <TargetsDemo2 />
      </Stage>

      <Stage
        title="A narrow screen"
        tier="instant"
        align="start"
        code="NarrowDemo"
        caption="The chart fills its container, so on a phone it takes the width of the screen less its margins. Only the first and the last label show, so nothing overlaps and nothing scrolls sideways. Touch the plot and drag along it: the point nearest your finger shows its tooltip, which stays until you touch elsewhere."
      >
        <NarrowDemo />
      </Stage>

      <TryIt lead={false} of="Chart" component={Chart} props={{ label: "Median build time, last 14 days", labels: DAYS, series: [{ name: "Build time", values: BUILD }], className: "w-full max-w-3xl" }} controls={["label"]} />
    </Page>
  );
}
