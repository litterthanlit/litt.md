import { useState } from "react";
import { Segmented } from "@/components/segmented";
import { Sparkline } from "@/components/sparkline";
import { Button } from "@/components/button";
import { RollingNumber, Stat, StatGroup } from "@/components/stat";
import { useMaterial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "stat",
  title: "Stat",
  lede: "One figure, in a tile.",
  ledeByWorld: {
    heat: "One figure under its label, on a slab with a stripe along the top.",
    flat: "One figure on a paper card, that rolls to a new value.",
  },
  order: 9.03, group: "Data",
  summary:
    "A number tile for one figure: a small label, the value large in the sans with tabular numbers, an optional change in words and an optional trend at the foot. In a group only the first figure is large. A group of tiles measures itself, and nothing about a tile moves.",
  summaryByWorld: {
    matte: "A white paper card for one figure: a small grey label, the value large in ink on the first card or a card alone and row-sized on the rest, an optional change in words after an arrow that is green for good news and red for bad, and an optional trend at the foot. When the value changes, only the digits that differ roll; the first paint is still.",
    flat: "A paper card for one figure: a small label, the value standing up in the ink with tabular numbers (28px on the first card or a card alone, a row-sized value on the rest), an optional change in words after an arrow mark, and an optional trend at the foot. When the value changes, each digit rolls to its new figure on its own spring, the rightmost first; the first paint is still.",
    heat: "A telemetry slab for one figure: the label, the value in tabular numbers, an optional change in words and an optional trend at the foot. A group shares one slab, a line between the figures. A group of tiles measures itself, and nothing about a tile moves.",
  },
  fun: "The figure counts up with the same pen as the sparkline under it.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["stat"],
  exports: ["Stat", "StatGroup", "RollingNumber"],
  usage: `import { Stat, StatGroup } from "@/components/stat";

// A group has one large figure, its first tile; the others are row-sized values under it.
<StatGroup>
  <Stat label="Deploys this week" value={38} change="Up 12% on last week" />
  <Stat label="Active projects" value={12} />
  <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s on last week" />
  <Stat label="Uptime" value={99.98} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} change="Same as last week" />
</StatGroup>

// The change reads from before to now, with the direction in words. Never a bare +4.
<Stat label="Failed deploys" value={3} change="Up 2 since 9:00" />

// A figure that changes rolls to its new value: only the digits that differ move. Pass a number, and write it with format.
<Stat label="Deploys this week" value={deploys} />

// The figure on its own, inside another part (a total, a percent, a price).
<RollingNumber value={12480.5} format={{ style: "currency", currency: "EUR" }} />

// A trend sits at the foot of the tile. Pass a React node, for example a summary of the last week.
<Stat
  label="Deploys this week"
  value={38}
  good="up"
          change="Up 12% on last week"
  trend="Last week: 34"
/>`,
  use: [
    "One number is the point of the tile: how many, how long, how much. Four to eight of them sit at the top of a dashboard.",
    "A change since last time is worth a line. Say it in words, such as \"Up 12% on last week\".",
    "The shape of the last days or weeks is worth a glance beside the figure. Pass a Sparkline as `trend`: it sits at the foot of the tile, so the trends in a row line up whether or not a tile has a change.",
    "The tiles share a row, and you want them to stay level when one has a change and another does not.",
    "The set sits in a main area of any width. The group measures itself, so it works in a frame, on a phone and beside a sidebar.",
  ],
  skip: [
    "You need to compare values across a series. Use a Chart, or a Table when the numbers matter more than the shape.",
    "The tile should open something. Use a Card, which has a link and a hover.",
    "The figure is progress toward a limit, such as storage used. Use a Meter.",
    "A figure that loads once, or one that changes many times a second, such as a timer. A roll on first render would confirm nothing, so it does not roll; use plain tabular figures for a clock.",
  ],
  a11y: [
    "The group is a description list: each label is a term and its value is the description, so a screen reader reads \"Active projects, 12\".",
    "Color is never a signal here. The words in the change say the direction; the arrow before them only repeats it.",
    "The change is fg-subtle, which reaches 4.5:1 on the tile in light and dark.",
    "A trend is part of the same description, read after the value and the change. A Sparkline in it is an image named by its summary, so the exact figure stays in the value above it.",
    "The tile has no hover and no focus stop. A figure that changes rolls its digits; the digits are hidden from screen readers, who get the whole value as text, and a change is not announced, so say it in a live region if it should be. Under reduced motion the new figure is set at once.",
    "Write the unit into the figure with `format` (a unit style), or in the label. A bare \"41\" says nothing.",
  ],
};

function StudioStatsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Active projects" value={12} good="up" change="Up 2 this month" />
        <Stat label="Deploys this week" value={38} good="up" change="Up 12% this week" />
        <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s this week" />
        <Stat label="Uptime" value={99.98} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} />
      </StatGroup>
    </div>
  );
}

function NewsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s on last week" />
        <Stat label="Failed deploys" value={3} good="down" change="Up 2 on last week" />
        <Stat label="Sites live" value={14} change="Same as last week" />
        <Stat label="Clients" value={9} />
      </StatGroup>
    </div>
  );
}

/** Deploys per day for 14 days; the last seven add up to the 38 on the tile. */
const DEPLOYS = [5, 6, 4, 7, 6, 2, 4, 3, 1, 8, 5, 7, 9, 5];
/** Median build time per day in seconds, against a goal of 45. */
const BUILD = [47, 46, 48, 45, 46, 44, 45, 43, 44, 42, 43, 40, 42, 41];
/** Failed deploys per day; the last seven add up to the 3 on the tile. */
const FAILED = [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 0];

function TrendDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat
          label="Deploys this week"
          value={38}
          good="up"
          change="Up 12% on last week"
          trend={<Sparkline label="Deploys per day, last 14 days" values={DEPLOYS} hue="blue" />}
        />
        <Stat
          label="Median build"
          value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }}
          trend={<Sparkline label="Median build time, last 14 days" values={BUILD} formatValue={(v) => v + " s"} baseline={45} />}
        />
        <Stat
          label="Failed deploys"
          value={3}
          good="down" change="Up 2 on last week"
          trend={<Sparkline label="Failed deploys per day, last 14 days" values={FAILED} />}
        />
        <Stat label="Clients" value={9} />
      </StatGroup>
    </div>
  );
}

function NarrowDemo() {
  return (
    <div className="grid w-full max-w-3xl items-start gap-8 sm:grid-cols-[minmax(0,22rem)_minmax(0,16rem)]">
      <div className="grid gap-2">
        <p className="text-caption font-normal text-fg-subtle">A group 22rem wide</p>
        <StatGroup>
          <Stat label="Active projects" value={12} />
          <Stat label="Deploys this week" value={38} good="up" change="Up 12% this week" />
          <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} />
          <Stat label="Uptime" value={99.98} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} />
        </StatGroup>
      </div>
      <div className="grid gap-2">
        <p className="text-caption font-normal text-fg-subtle">A group 16rem wide</p>
        <StatGroup>
          <Stat label="Active projects" value={12} />
          <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s this week" />
        </StatGroup>
      </div>
    </div>
  );
}

/* ---------- the overview's tile ---------- */

const TILE_DEPLOYS = [5, 7, 4, 9, 6, 1, 0, 6, 8, 5, 9, 7, 2, 1];

function StatTile() {
  /* Matte and Plain draw one series in ink, as their charts do. */
  const world = useMaterial();
  const hue = world === "matte" || world === "plain" ? undefined : "blue";
  return (
    <div className="w-full max-w-xs">
      <Stat
        label="Deploys this week"
        value={38}
        good="up"
          change="Up 12% on last week"
        trend={<Sparkline label="Deploys per day, last 14 days" values={TILE_DEPLOYS} hue={hue} />}
      />
    </div>
  );
}

/* ---------- Flat's tile: one count on its own paper card, the large figure (v1.22) ---------- */

/** On Flat's wall readers arrive by themselves, now and then one leaves, until a hand arrives. */
const READERS_RUN = [3, 1, 5, -1, 2, 4, 1, -1];
const TILE_BASE: Record<Period, { value: number; change: number; since: string }> = {
  today: { value: 38, change: 12, since: "on yesterday" },
  week: { value: 412, change: 64, since: "on last week" },
  all: { value: 12_480, change: 1_240, since: "this month" },
};

function ReadersTile() {
  const [period, setPeriod] = useState<Period>("all");
  const [counts, setCounts] = useState(() => ({ today: TILE_BASE.today.value, week: TILE_BASE.week.value, all: TILE_BASE.all.value }));
  const run = useSelfRun(
    (n) => {
      const by = READERS_RUN[n % READERS_RUN.length]!;
      setCounts((c) => ({ ...c, [period]: Math.max(0, c[period] + by) }));
    },
    { every: 2600 },
  );
  const base = TILE_BASE[period];
  const current = counts[period];
  const delta = base.change + Math.max(0, current - base.value);
  return (
    <div ref={run.ref} className="w-full max-w-xs">
      <Stat
        label="Subscribers"
        value={current}
        change={`Up ${delta.toLocaleString("en-US")} ${base.since}`}
        trend={
          <Segmented
            className="w-full"
            label="Period"
            value={period}
            onValueChange={setPeriod}
            options={(Object.keys(READER_PERIODS) as Period[]).map((value) => ({ value, label: READER_PERIODS[value].label }))}
          />
        }
      />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a shoot's week in figures ---------- */

function ShootStatsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Scenes" value={12} good="down" change="Up 2 on last week" />
        <Stat label="Takes this week" value={38} change="Up 12% on last week" />
        <Stat label="Median take" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s on last week" />
        <Stat label="Card A left" value={62} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} />
      </StatGroup>
    </div>
  );
}

function ClipsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Median take" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s on last week" />
        <Stat label="Clipped takes" value={3} good="down" change="Up 2 on last week" />
        <Stat label="Takes this week" value={38} change="Same as last week" />
        <Stat label="Cards" value={9} />
      </StatGroup>
    </div>
  );
}

/** Takes per day for 14 days; the last seven add up to the 38 on the tile. */
const TAKES = [5, 6, 4, 7, 6, 2, 4, 3, 1, 8, 5, 7, 9, 5];
/** Median take length per day in seconds, against a goal of 45. */
const TAKE_LENGTH = [47, 46, 48, 45, 46, 44, 45, 43, 44, 42, 43, 40, 42, 41];
/** Clipped takes per day; the last seven add up to the 3 on the tile. */
const CLIPPED = [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 0];

function TakesTrendDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Takes this week" value={38} change="Up 12% on last week" trend={<Sparkline label="Takes per day, last 14 days" values={TAKES} />} />
        <Stat
          label="Median take"
          value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }}
          trend={<Sparkline label="Median take length, last 14 days" values={TAKE_LENGTH} formatValue={(v) => v + " s"} baseline={45} />}
        />
        <Stat
          label="Clipped takes"
          value={3}
          good="down" change="Up 2 on last week"
          trend={<Sparkline label="Clipped takes per day, last 14 days" values={CLIPPED} />}
        />
        <Stat label="Cards" value={9} />
      </StatGroup>
    </div>
  );
}

function ShootNarrowDemo() {
  return (
    <div className="grid w-full max-w-3xl items-start gap-8 sm:grid-cols-[minmax(0,22rem)_minmax(0,16rem)]">
      <div className="grid gap-2">
        <p className="text-caption font-normal text-fg-subtle">A group 22rem wide</p>
        <StatGroup>
          <Stat label="Scenes" value={12} />
          <Stat label="Takes this week" value={38} change="Up 12% on last week" />
          <Stat label="Median take" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} />
          <Stat label="Card A left" value={62} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} />
        </StatGroup>
      </div>
      <div className="grid gap-2">
        <p className="text-caption font-normal text-fg-subtle">A group 16rem wide</p>
        <StatGroup>
          <Stat label="Scenes" value={12} />
          <Stat label="Median take" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} good="down" change="Down 6 s on last week" />
        </StatGroup>
      </div>
    </div>
  );
}

function TakesTile() {
  return (
    <div className="w-full max-w-xs">
      <Stat label="Takes this week" value={38} change="Up 12% on last week" trend={<Sparkline label="Takes per day, last 14 days" values={TILE_DEPLOYS} />} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site's week in figures ---------- */

type Period = "today" | "week" | "all";

const READER_PERIODS: Record<Period, { label: string; value: number; delta: string }> = {
  today: { label: "Today", value: 38, delta: "Up 12 on yesterday" },
  week: { label: "This week", value: 412, delta: "Up 64 on last week" },
  all: { label: "All time", value: 12480, delta: "Up 1,240 this month" },
};

/** A newsletter's subscriber count on its own card: pick a period and the figure rolls to it, digit by digit. */
function SubscriberCountDemo() {
  const [period, setPeriod] = useState<Period>("all");
  const shown = READER_PERIODS[period];
  return (
    <div className="grid w-full max-w-xs justify-items-center gap-4">
      <div className="w-full">
        <Stat label="Subscribers" value={shown.value} change={shown.delta} />
      </div>
      <Segmented
        label="Period"
        value={period}
        onValueChange={setPeriod}
        options={(Object.keys(READER_PERIODS) as Period[]).map((value) => ({ value, label: READER_PERIODS[value].label }))}
      />
    </div>
  );
}

function LetterNewsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Time on a post" value={4} format={{ style: "unit", unit: "minute", unitDisplay: "short" }} change="Up 30 s on last week" />
        <Stat label="Unsubscribed" value={3} good="down" change="Up 2 on last week" />
        <Stat label="Replies this week" value={14} change="Same as last week" />
        <Stat label="Series" value={3} />
      </StatGroup>
    </div>
  );
}

/* ---------- Heat's own (proposals/heat.md): session telemetry, speed trap, and bounty figures ---------- */

const HEAT_SPEEDS = [294, 298, 301, 305, 303, 309, 307, 311, 310, 314, 312, 316, 315, 318];
const HEAT_LAPS = [73.4, 73.1, 72.8, 72.9, 72.5, 72.2, 72.3, 72.0, 71.9, 71.8, 71.7, 71.6, 71.5, 71.4];
const HEAT_INFRACTIONS = [1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 1, 2, 1];

function RaceStatTile() {
  return (
    <div className="w-full max-w-xs">
      <Stat
        label="Top speed"
        value={318} format={{ style: "unit", unit: "kilometer-per-hour", unitDisplay: "short" }}
        change="Up 9 km/h on last run"
        trend={<Sparkline label="Top speed per run, last 14 runs" values={HEAT_SPEEDS} formatValue={(v) => `${v} km/h`} />}
      />
    </div>
  );
}

function RaceStatsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Best lap" value="1:14.4" change="Down 0.25 s on session" />
        <Stat label="Top speed" value={318} format={{ style: "unit", unit: "kilometer-per-hour", unitDisplay: "short" }} change="Up 9 km/h on last run" />
        <Stat label="Bounty" value="142,500" change="Up 24,000 tonight" />
        <Stat label="Heat level" value="×3" />
      </StatGroup>
    </div>
  );
}

function RaceNewsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat label="Best lap" value="1:14.4" change="Down 0.25 s on session" />
        <Stat label="Infractions" value={6} change="Up 2 in pursuit" />
        <Stat label="Clean laps" value={14} change="Same as last night" />
        <Stat label="Blacklist rank" value="#4" />
      </StatGroup>
    </div>
  );
}

function RaceTrendDemo() {
  return (
    <div className="w-full max-w-3xl">
      <StatGroup>
        <Stat
          label="Top speed"
          value={318} format={{ style: "unit", unit: "kilometer-per-hour", unitDisplay: "short" }}
          change="Up 9 km/h on last run"
          trend={<Sparkline label="Top speed per run, last 14 runs" values={HEAT_SPEEDS} formatValue={(v) => `${v} km/h`} />}
        />
        <Stat
          label="Lap pace"
          value={71.4} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }}
          trend={<Sparkline label="Lap time, last 14 laps" values={HEAT_LAPS} formatValue={(v) => `${v} s`} baseline={72} />}
        />
        <Stat
          label="Infractions"
          value={6}
          change="Up 2 in pursuit"
          trend={<Sparkline label="Infractions per pursuit, last 14 pursuits" values={HEAT_INFRACTIONS} />}
        />
        <Stat label="Blacklist rank" value="#4" />
      </StatGroup>
    </div>
  );
}

/** One figure and the button that changes it, so the roll is yours to start. */
function RollDemo() {
  const [deploys, setDeploys] = useState(38);
  const [credits, setCredits] = useState(20830);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-xl gap-4">
      <StatGroup>
        <Stat label="Deploys this week" value={deploys} good="up" change="Up 12% on last week" />
        <Stat label="Credits left" value={credits} change="About 120 a deploy" />
      </StatGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="primary"
          onClick={() => {
            setDeploys((d) => d + 1);
            setCredits((c) => c - 120);
            setSaid("Deployed atelier-nord.com. 120 credits used.");
          }}
        >
          Deploy
        </Button>
        <p role="status" className="text-small text-fg-subtle">
          {said}
        </p>
      </div>
    </div>
  );
}

/** The figure on its own, in a line of words. */
function InlineRollDemo() {
  const [cents, setCents] = useState(1248050);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <p className="text-body text-fg">
        Revenue in October: <RollingNumber value={cents / 100} format={{ style: "currency", currency: "EUR" }} className="font-title" />
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="sm" onClick={() => setCents((c) => c + 89900)}>
          Add the Halden invoice
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setCents((c) => Math.max(0, c - 12500))}>
          Refund €125
        </Button>
      </div>
    </div>
  );
}

export default function StatPage() {
  return (
    <Page meta={meta} docs={docs} tile={<StatTile />} tileByWorld={{ device: <TakesTile />, flat: <ReadersTile />, heat: <RaceStatTile /> }}>
      <Stage
        title="The studio this week"
        code="StudioStatsDemo"
        byWorld={{
          device: {
            demo: <ShootStatsDemo />,
            title: "The shoot this week",
            code: "ShootStatsDemo",
            caption:
              "Four tiles in a group. The label is engraved and quiet, the value is the largest thing on the tile, in seven segments on the body, and a change says what changed in words. The tiles in a row share its height, so the one without a change stays level with the others. Nothing here moves, and a tile has no hover because it links nowhere.",
          },
          heat: {
            demo: <RaceStatsDemo />,
            title: "Session telemetry",
            code: "RaceStatsDemo",
            caption:
              "Four Heat telemetry slabs framed by corner marks and a diagonal hazard-stripe header band. Best lap, Top speed, Bounty and Heat level share one height across the row.",
          },
        }}
        caption="Four tiles in a group. The label is small and quiet, the value is the largest thing on the tile, and a change says what changed in words. The tiles in a row share its height, so the one without a change stays level with the others. Nothing here moves, and a tile has no hover because it links nowhere."
      >
        <StudioStatsDemo />
      </Stage>

      <Stage
        title="A change, from before to now"
        code="NewsDemo"
        byWorld={{
          matte: {
            demo: <NewsDemo />,
            caption:
              "The change reads from before to now in words, after an arrow mark drawn from them, and never as a bare +6. Say which way is good and the arrow turns green or red; the words stay grey, so the figure stays the loud thing.",
          },
          flat: {
            demo: <LetterNewsDemo />,
            code: "LetterNewsDemo",
            caption:
              "The change reads from before to now in words, after an arrow mark drawn from them, and never as a bare +6. It is grey, so the figure stays the loud thing; whether it is good news is for the words to say.",
          },
          device: {
            demo: <ClipsDemo />,
            code: "ClipsDemo",
            caption:
              "The change reads from before to now in words, after an arrow mark drawn from them, and never as a bare +6. It is grey, so the figure stays the loud thing; whether it is good news is for the words to say.",
          },
          heat: {
            demo: <RaceNewsDemo />,
            code: "RaceNewsDemo",
            caption:
              "The change reads from before to now in words, after an arrow mark drawn from them, and never as a bare +6. It is grey, so the figure stays the loud thing; whether it is good news is for the words to say.",
          },
        }}
        caption="The change reads from before to now in words, after an arrow mark drawn from them, and never as a bare +6. It is grey, so the figure stays the loud thing; whether it is good news is for the words to say."
      >
        <NewsDemo />
      </Stage>

      <Stage
        title="A trend at the foot"
        code="TrendDemo"
        byWorld={{
          rack: {
            demo: <TrendDemo />,
            caption:
              "A tile can hold a trend: pass a Sparkline as the trend prop. It sits at the very bottom of the tile, under the change, and fills the tile's width. The median build tile has no change and the clients tile has no trend, and the trends that exist still stand on one line, because every tile in a row shares its height. The figure stays above it, since a trend shows shape and not values.",
          },
          device: {
            demo: <TakesTrendDemo />,
            code: "TakesTrendDemo",
            caption:
              "A tile can hold a trend: pass a Sparkline as the trend prop. It sits at the very bottom of the tile, under the change, and fills the tile's width. The median take tile has no change and the cards tile has no trend, and the lines that exist still sit level, because every tile in a row shares its height and the trend takes the foot. The figure stays above it, since the line shows shape and not values.",
          },
          heat: {
            demo: <RaceTrendDemo />,
            code: "RaceTrendDemo",
            caption:
              "Each slab pairs its figure with Heat's floor-rising telemetry bar Sparkline at the foot, the latest bar lit in amber.",
          },
        }}
        caption="A tile can hold a trend: pass a Sparkline as the trend prop. It sits at the very bottom of the tile, under the change, and fills the tile's width. The median build tile has no change and the clients tile has no trend, and the lines that exist still sit level, because every tile in a row shares its height and the trend takes the foot. The figure stays above it, since the line shows shape and not values."
      >
        <TrendDemo />
      </Stage>

      <Stage
        title="A narrow group"
        align="start"
        code="NarrowDemo"
        byWorld={{ device: { demo: <ShootNarrowDemo />, code: "ShootNarrowDemo" } }}
        caption="The group measures its own width, not the window's. At 22rem its tiles stand two across, and under 20rem one. The same group works in a phone-wide frame, beside a sidebar and on a full page."
      >
        <NarrowDemo />
      </Stage>

      <Stage
        title="A figure that changes"
        code="RollDemo"
        byWorld={{
          flat: {
            demo: <SubscriberCountDemo />,
            title: "Subscribers",
            code: "SubscriberCountDemo",
            caption:
              "One count on its own paper card, so its figure is the large one. Pick a period and each digit rolls to its new figure on its own spring, the rightmost first: forward through nine to nought when the count goes up, as a counter carries, and back when it goes down. It moves only when the value changes, and a screen reader reads the number itself.",
          },
        }}
        caption="Press Deploy: only the digits that changed roll to their new value, up when the number rises and down when it falls. The first paint is still, and reduced motion sets the new figure at once."
      >
        <RollDemo />
      </Stage>

      <Stage
        title="The figure on its own"
        code="InlineRollDemo"
        caption="RollingNumber is the figure with no tile, for a count that updates in place inside another part. It takes any Intl.NumberFormat format, here euros, and the font and color of where it sits."
      >
        <InlineRollDemo />
      </Stage>

      <TryIt fill of="Stat" component={Stat} props={{ label: "Median build", value: 41, format: { style: "unit", unit: "second", unitDisplay: "narrow" }, change: "Down 6 s on last week", good: "down" }} />
    </Page>
  );
}
