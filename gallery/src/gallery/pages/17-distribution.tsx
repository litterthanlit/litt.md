import { useState } from "react";
import { Distribution, type DistributionItem } from "@/components/distribution";
import { Segmented } from "@/components/segmented";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "distribution",
  title: "Distribution",
  lede: "How values spread: stacks of dots, or one rail per row.",
  order: 0.42,
  group: "Charts",
  verbs: ["hover"],
  summary:
    "Given items, one thin rail per row on a shared scale (the range faint, the middle half in a hue, the median a tick). Given values, a distribution drawn as stacks of dots, mirrored about a center line, so you see where most values fall. With a goal, dots inside it take a data hue and the rest stay gray. The median is a line, an outlier can be named, and the legend gives the shares in numbers.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["distribution"],
  exports: ["Distribution"],
  usage: `import { Distribution, type DistributionItem } from "@/components/distribution";

// Reply times in minutes on a log axis, split at a four hour goal.
// The label names the image and builds its summary.
<Distribution
  label="Reply times"
  values={replyMinutes}
  scale="log"
  domain={[3, 4320]}
  ticks={[
    { value: 5, label: "5m" },
    { value: 60, label: "1h" },
    { value: 240, label: "4h" },
    { value: 1440, label: "1d" },
  ]}
  formatValue={duration}
  unit={["reply", "replies"]}
  goal={240}
  goalLabel="4 h goal"
  markers={[{ value: 1980, label: "Rui · 33 h" }]}
/>

// No goal: every dot takes the hue. Linear, in seconds.
<Distribution
  label="Build times"
  values={buildSeconds}
  hue="teal"
  formatValue={(v) => \`\${Math.round(v)} s\`}
  unit={["build", "builds"]}
/>

// Rails: give it items, one thin row each on a shared scale (a few rows, compared at a glance).
// Rows from raw values: the component works out the range, the middle half and the median.
// The label names the list. Each row reads "Halo site: median 39 s, middle half 33 s to 49 s, range 25 s to 67 s".
<Distribution
  label="Build times by site"
  items={[
    { label: "Halo site", values: haloBuildSeconds },
    { label: "Northwind", values: northwindBuildSeconds },
  ]}
  formatValue={(v) => \`\${Math.round(v)} s\`}
/>

// Durations from minutes to days on a log scale, with a goal. A row whose median is past it says so.
<Distribution
  label="Reply times by client"
  scale="log"
  domain={[2, 3000]}
  ticks={[
    { value: 10, label: "10 m" },
    { value: 60, label: "1 h" },
    { value: 360, label: "6 h" },
    { value: 1440, label: "1 d" },
  ]}
  formatValue={duration}
  hue="teal"
  goal={240}
  goalLabel="4 h goal"
  items={clients}
/>

// Numbers an API has already worked out: pass the five of them instead of the values.
<Distribution
  label="Largest paint by page"
  hue="violet"
  formatValue={(v) => \`\${v.toFixed(1)} s\`}
  items={[{ label: "/work", min: 1.1, p25: 1.6, median: 2, p75: 2.6, max: 4.1 }]}
/>`,
  use: [
    "You have dozens to thousands of values and want the shape: where most fall, how long the tail is, and how many are past a goal. Reply times, build times, page weights.",
    "A goal splits the values into two groups, and the share on each side is the point. Dots inside it take a hue, the rest stay gray.",
    "One value deserves a name, such as the slowest reply. A marker rings it on the center line and keeps its label on show.",
    "The width varies. It measures its container and draws a bin every 8px, so a phone gets fewer, wider bins.",
    "The values run from minutes to days. A log axis gives each order of magnitude the same room.",
  ],
  skip: [
    "You compare a handful of categories. Use a BarChart.",
    "You follow change over time. Use a LineChart.",
    "The exact numbers matter more than the shape. Use a Table.",
    "You have fewer than about thirty values. A dot per value is easy to count, but a list or a bar chart says it more plainly.",
    "You need more than one distribution on one axis, or a continuous density curve. Matter draws one set of dots and has no area.",
  ],
  keyboard: [
    [["Tab"], "Moves to the plot as one stop, on the bin that holds the median. Tab again leaves it."],
    [["ArrowRight", "ArrowDown"], "Moves to the next bin that has dots and shows its tooltip."],
    [["ArrowLeft", "ArrowUp"], "Moves to the previous bin that has dots."],
    [["Home", "End"], "Goes to the first or the last bin that has dots."],
    [["Esc"], "Hides the tooltip without moving focus. It returns when you move to another bin."],
  ],
  a11y: [
    "The drawing is an image (role=\"img\") named by a summary, such as \"Reply times, 412 replies: median 1 h 5 m, 84% within the 4 h goal\". Pass `summary` to say something better.",
    "A visually hidden table lists every bin that has dots with its range and true count, then the median, the goal and each marker, so a screen reader can read the numbers without the picture.",
    "There is a hidden button per bin that has dots, in a labelled group outside the image. Each is named by its range and count (\"1 h to 1 h 5 m: 12 replies\"), and the tooltip repeats that, so it is hidden from screen readers.",
    "Color is never the only signal. The goal is a dashed line with a label, the median is a line with a label, the legend gives both shares as numbers, and the tooltip and the table give the counts. The gray past the goal and the hue before it both reach 3:1 on the card in light and dark.",
    "Moving by keyboard shows the tooltip and draws a 2px focus ring around the stack. The ring uses the focus color, so it passes 3:1 in both themes.",
    "On touch a finger scrubs: the bin under it shows its tooltip, which stays until the next touch elsewhere. The pointer target is the whole plot, so a bin narrower than a finger is no problem, and a vertical drag still scrolls the page.",
    "Under reduced motion the dots appear at once. Hover and focus change color only.",
  ],
};

/* ---------------------------------------------------------------- data
   A seeded log-normal, so the plot is the same on every render and every machine. */

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` values with the given median and spread, kept between `lo` and `hi`, to one decimal. */
function logNormal(seed: number, count: number, median: number, sigma: number, lo: number, hi: number) {
  const next = seeded(seed);
  return Array.from({ length: count }, () => {
    const z = Math.sqrt(-2 * Math.log(Math.max(next(), 1e-9))) * Math.cos(2 * Math.PI * next());
    return Math.round(Math.min(hi, Math.max(lo, median * Math.exp(sigma * z))) * 10) / 10;
  });
}

const middle = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Minutes as "12 m", "1 h 16 m" or "1 d 9 h". */
function duration(minutes: number) {
  const t = Math.round(minutes);
  if (t < 60) return `${t} m`;
  if (t < 1440) {
    const m = t % 60;
    return m ? `${Math.floor(t / 60)} h ${m} m` : `${t / 60} h`;
  }
  const d = Math.floor(t / 1440);
  const h = Math.round((t % 1440) / 60);
  return h === 24 ? `${d + 1} d` : h ? `${d} d ${h} h` : `${d} d`;
}

const RUI = 1980; // 33 h, the slowest reply of the fortnight
const VIP = logNormal(11, 152, 38, 0.95, 3, 1300);
const TEAM = [...logNormal(12, 259, 100, 1.1, 3, 1700), RUI];
const REPLIES = { all: [...VIP, ...TEAM], vip: VIP, team: TEAM };
type Who = keyof typeof REPLIES;

const REPLY_TICKS = [
  { value: 5, label: "5m" },
  { value: 60, label: "1h" },
  { value: 240, label: "4h" },
  { value: 1440, label: "1d" },
  { value: 2880, label: "2d" },
];

function ReplySpeedDemo() {
  const [who, setWho] = useState<Who>("all");
  const values = REPLIES[who];
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="grid gap-1">
          <span className="text-small text-fg-subtle">Reply speed, 14 days</span>
          <span className="flex items-baseline gap-2">
            <span className="text-h3 tabular-nums text-fg">{duration(middle(values))}</span>
            <span className="text-small text-fg-subtle">median</span>
          </span>
        </p>
        <Segmented
          legend="Replies from"
          size="sm"
          value={who}
          onValueChange={setWho}
          options={[
            { value: "all", label: "All" },
            { value: "vip", label: "VIP" },
            { value: "team", label: "Team" },
          ]}
        />
      </div>
      <Distribution
        label="Reply times"
        values={values}
        scale="log"
        domain={[3, 4320]}
        ticks={REPLY_TICKS}
        formatValue={duration}
        unit={["reply", "replies"]}
        goal={240}
        goalLabel="4 h goal"
        markers={who === "vip" ? [] : [{ value: RUI, label: "Rui · 33 h" }]}
      />
    </div>
  );
}

const BUILDS = logNormal(7, 240, 41, 0.2, 18, 90);

function BuildTimesDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <p className="grid gap-1">
        <span className="text-small text-fg-subtle">Framer site builds, 14 days</span>
        <span className="flex items-baseline gap-2">
          <span className="text-h3 tabular-nums text-fg">{Math.round(middle(BUILDS))} s</span>
          <span className="text-small text-fg-subtle">median</span>
        </span>
      </p>
      <Distribution
        label="Build times"
        values={BUILDS}
        domain={[20, 80]}
        hue="teal"
        formatValue={(v) => `${Math.round(v)} s`}
        unit={["build", "builds"]}
      />
    </div>
  );
}

function PhoneDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Distribution
        label="Reply times"
        values={REPLIES.all}
        scale="log"
        domain={[3, 4320]}
        ticks={REPLY_TICKS}
        formatValue={duration}
        unit={["reply", "replies"]}
        goal={240}
        goalLabel="4 h goal"
        markers={[{ value: RUI, label: "Rui · 33 h" }]}
      />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): how long a take waits on the card, and how long a mix takes to export ---------- */

const SLOWEST = 1980; // 33 h, the take that waited longest this fortnight
const CARD_A = logNormal(11, 152, 38, 0.95, 3, 1300);
const CARD_B = [...logNormal(12, 259, 100, 1.1, 3, 1700), SLOWEST];
/* Card A's takes reach the library sooner than card B's. */
const BACKUPS = { all: [...CARD_A, ...CARD_B], a: CARD_A, b: CARD_B };
const WAIT_TICKS = [
  { value: 5, label: "5m" },
  { value: 60, label: "1h" },
  { value: 240, label: "4h" },
  { value: 1440, label: "1d" },
  { value: 2880, label: "2d" },
];
type Slot = keyof typeof BACKUPS;

function BackupWaitDemo() {
  const [slot, setSlot] = useState<Slot>("all");
  const values = BACKUPS[slot];
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="grid gap-1">
          <span className="text-small text-fg-subtle">Time from REC to the library, 14 days</span>
          <span className="flex items-baseline gap-2">
            <span className="text-h3 tabular-nums text-fg">{duration(middle(values))}</span>
            <span className="text-small text-fg-subtle">median</span>
          </span>
        </p>
        <Segmented
          legend="Takes from"
          size="sm"
          value={slot}
          onValueChange={setSlot}
          options={[
            { value: "all", label: "All" },
            { value: "a", label: "Card A" },
            { value: "b", label: "Card B" },
          ]}
        />
      </div>
      <Distribution
        label="Time to backup"
        values={values}
        scale="log"
        domain={[3, 4320]}
        ticks={WAIT_TICKS}
        formatValue={duration}
        unit={["take", "takes"]}
        goal={240}
        goalLabel="4 h goal"
        markers={slot === "a" ? [] : [{ value: SLOWEST, label: "take_112 · 33 h" }]}
      />
    </div>
  );
}

const EXPORTS = logNormal(7, 240, 41, 0.2, 18, 90);

function ExportTimesDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <p className="grid gap-1">
        <span className="text-small text-fg-subtle">Mix exports, 14 days</span>
        <span className="flex items-baseline gap-2">
          <span className="text-h3 tabular-nums text-fg">{Math.round(middle(EXPORTS))} s</span>
          <span className="text-small text-fg-subtle">median</span>
        </span>
      </p>
      <Distribution label="Export times" values={EXPORTS} domain={[20, 80]} formatValue={(v) => `${Math.round(v)} s`} unit={["export", "exports"]} />
    </div>
  );
}

function BackupPhoneDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Distribution
        label="Time to backup"
        values={BACKUPS.all}
        scale="log"
        domain={[3, 4320]}
        ticks={WAIT_TICKS}
        formatValue={duration}
        unit={["take", "takes"]}
        goal={240}
        goalLabel="4 h goal"
        markers={[{ value: SLOWEST, label: "take_112 · 33 h" }]}
      />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): how soon readers open the letter ---------- */

/** The same spread of minutes, read as the time from send to open: long-time readers, and the ones who came this autumn. */
const OPENS = { all: [...VIP, ...TEAM], long: VIP, new: TEAM };
type Readers = keyof typeof OPENS;

function OpenSpeedDemo() {
  const [who, setWho] = useState<Readers>("all");
  const values = OPENS[who];
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="grid gap-1">
          <span className="text-small text-fg-subtle">Time to open, issue 13</span>
          <span className="flex items-baseline gap-2">
            <span className="text-h3 tabular-nums text-fg">{duration(middle(values))}</span>
            <span className="text-small text-fg-subtle">median</span>
          </span>
        </p>
        <Segmented
          legend="Readers"
          size="sm"
          value={who}
          onValueChange={setWho}
          options={[
            { value: "all", label: "All" },
            { value: "long", label: "Since spring" },
            { value: "new", label: "New" },
          ]}
        />
      </div>
      <Distribution
        label="Time to open"
        values={values}
        scale="log"
        domain={[3, 4320]}
        ticks={REPLY_TICKS}
        formatValue={duration}
        unit={["open", "opens"]}
        goal={240}
        goalLabel="Within 4 h"
        markers={who === "long" ? [] : [{ value: RUI, label: "Mara · 33 h" }]}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- rails */

function RailsSeeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` whole numbers with the given median and spread, kept between `lo` and `hi`. */
function RailsLogNormal(seed: number, count: number, median: number, sigma: number, lo: number, hi: number) {
  const next = RailsSeeded(seed);
  return Array.from({ length: count }, () => {
    const z = Math.sqrt(-2 * Math.log(Math.max(next(), 1e-9))) * Math.cos(2 * Math.PI * next());
    return Math.round(Math.min(hi, Math.max(lo, median * Math.exp(sigma * z))));
  });
}

/** Minutes as "12 m", "1 h 16 m" or "1 d 9 h". */
function RailsDuration(minutes: number) {
  const t = Math.round(minutes);
  if (t < 60) return `${t} m`;
  if (t < 1440) {
    const m = t % 60;
    return m ? `${Math.floor(t / 60)} h ${m} m` : `${t / 60} h`;
  }
  const d = Math.floor(t / 1440);
  const h = Math.round((t % 1440) / 60);
  return h === 24 ? `${d + 1} d` : h ? `${d} d ${h} h` : `${d} d`;
}

/* Build times in seconds, one set of builds per Framer site. */
const RAILS_BUILD_TIMES: DistributionItem[] = [
  { label: "Halo site", values: RailsLogNormal(11, 48, 41, 0.22, 14, 100) },
  { label: "Northwind", values: RailsLogNormal(12, 52, 29, 0.28, 14, 100) },
  { label: "Marlow Labs", values: RailsLogNormal(13, 36, 58, 0.2, 14, 100) },
  { label: "Atlas portfolio", values: RailsLogNormal(14, 44, 37, 0.18, 14, 100) },
  { label: "Sidebar Weekly", values: RailsLogNormal(15, 30, 49, 0.25, 14, 100) },
  { label: "Grotta Type", values: RailsLogNormal(16, 56, 23, 0.16, 14, 100) },
];

/* Reply times in minutes, one client past the four hour goal. */
const RAILS_REPLY_TIMES: DistributionItem[] = [
  { label: "Northwind", values: RailsLogNormal(21, 60, 26, 0.8, 2, 2400) },
  { label: "Halden Gallery", values: RailsLogNormal(22, 48, 55, 0.9, 2, 2400) },
  { label: "Marlow Labs", values: RailsLogNormal(23, 40, 95, 0.85, 2, 2400) },
  { label: "Ines Duarte", values: RailsLogNormal(24, 36, 150, 0.9, 2, 2400) },
  { label: "Atlas Studio", values: RailsLogNormal(25, 28, 330, 1, 2, 2400) },
];

const RAILS_REPLY_TICKS = [
  { value: 10, label: "10 m" },
  { value: 60, label: "1 h" },
  { value: 360, label: "6 h" },
  { value: 1440, label: "1 d" },
];

/* Largest contentful paint in seconds, as an API would send it: five numbers per page. */
const RAILS_PAINT_TIMES: DistributionItem[] = [
  { label: "/", min: 0.9, p25: 1.2, median: 1.5, p75: 1.9, max: 2.8 },
  { label: "/work", min: 1.1, p25: 1.6, median: 2, p75: 2.6, max: 4.1 },
  { label: "/work/halden-gallery", min: 1.4, p25: 2.1, median: 2.7, p75: 3.3, max: 5.2 },
  { label: "/journal", min: 0.8, p25: 1, median: 1.3, p75: 1.6, max: 2.2 },
  { label: "/contact", min: 0.7, p25: 0.9, median: 1.1, p75: 1.3, max: 1.9 },
];

function RailsBuildTimesDemo() {
  return (
    <div className="w-full max-w-xl">
      <Distribution label="Build times by site" items={RAILS_BUILD_TIMES} formatValue={(v) => `${Math.round(v)} s`} />
    </div>
  );
}

function RailsReplyTimesDemo() {
  return (
    <div className="w-full max-w-xl">
      <Distribution
        label="Reply times by client"
        items={RAILS_REPLY_TIMES}
        scale="log"
        domain={[2, 3000]}
        ticks={RAILS_REPLY_TICKS}
        formatValue={RailsDuration}
        hue="teal"
        goal={240}
        goalLabel="4 h goal"
      />
    </div>
  );
}

function RailsPaintTimesDemo() {
  return (
    <div className="w-full max-w-sm">
      <Distribution label="Largest paint by page" items={RAILS_PAINT_TIMES} formatValue={(v) => `${v.toFixed(1)} s`} hue="violet" />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a shoot's takes, cards and inputs, in the ink ---------- */

/* Take lengths in seconds, one set of takes per scene. */
const RAILS_TAKE_LENGTHS: DistributionItem[] = [
  { label: "Scene 9", values: RailsLogNormal(31, 48, 41, 0.22, 14, 100) },
  { label: "Scene 10", values: RailsLogNormal(32, 52, 29, 0.28, 14, 100) },
  { label: "Scene 11", values: RailsLogNormal(33, 36, 58, 0.2, 14, 100) },
  { label: "Scene 12", values: RailsLogNormal(34, 44, 37, 0.18, 14, 100) },
  { label: "Scene 12A", values: RailsLogNormal(35, 30, 49, 0.25, 14, 100) },
  { label: "Wild lines", values: RailsLogNormal(36, 56, 23, 0.16, 14, 100) },
];

/* Minutes from REC to a copy in the library, per card. One card is past the four hour goal. */
const RAILS_OFFLOAD_TIMES: DistributionItem[] = [
  { label: "Card A", values: RailsLogNormal(41, 60, 26, 0.8, 2, 2400) },
  { label: "Card B", values: RailsLogNormal(42, 48, 55, 0.9, 2, 2400) },
  { label: "Card C", values: RailsLogNormal(43, 40, 95, 0.85, 2, 2400) },
  { label: "Recorder 2 · Card A", values: RailsLogNormal(44, 36, 150, 0.9, 2, 2400) },
  { label: "Field kit · Card A", values: RailsLogNormal(45, 28, 330, 1, 2, 2400) },
];

/* Round-trip latency in milliseconds, as the recorder's self-test sends it: five numbers per input. */
const RAILS_LATENCY: DistributionItem[] = [
  { label: "Input 1", min: 0.9, p25: 1.2, median: 1.5, p75: 1.9, max: 2.8 },
  { label: "Input 2", min: 1.1, p25: 1.6, median: 2, p75: 2.6, max: 4.1 },
  { label: "Wireless lav", min: 1.4, p25: 2.1, median: 2.7, p75: 3.3, max: 5.2 },
  { label: "USB return", min: 0.8, p25: 1, median: 1.3, p75: 1.6, max: 2.2 },
  { label: "Line in", min: 0.7, p25: 0.9, median: 1.1, p75: 1.3, max: 1.9 },
];

function RailsTakeLengthsDemo() {
  return (
    <div className="w-full max-w-xl">
      <Distribution label="Take lengths by scene" items={RAILS_TAKE_LENGTHS} formatValue={(v) => `${Math.round(v)} s`} />
    </div>
  );
}

function RailsOffloadTimesDemo() {
  return (
    <div className="w-full max-w-xl">
      <Distribution
        label="Time to offload by card"
        items={RAILS_OFFLOAD_TIMES}
        scale="log"
        domain={[2, 3000]}
        ticks={RAILS_REPLY_TICKS}
        formatValue={RailsDuration}
        goal={240}
        goalLabel="4 h goal"
      />
    </div>
  );
}

function RailsLatencyDemo() {
  return (
    <div className="w-full max-w-sm">
      <Distribution label="Round-trip latency by input" items={RAILS_LATENCY} formatValue={(v) => `${v.toFixed(1)} ms`} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): how long readers stay on a post, by series ---------- */

const RAILS_TIME_ON_A_POST: DistributionItem[] = [
  { label: "Spring series", values: RailsLogNormal(21, 48, 4, 0.32, 1, 12) },
  { label: "The garden", values: RailsLogNormal(22, 40, 3, 0.36, 1, 12) },
  { label: "Pencil studies", values: RailsLogNormal(23, 36, 5, 0.3, 1, 12) },
  { label: "Notes", values: RailsLogNormal(24, 30, 6, 0.4, 1, 12) },
  { label: "The letter on the site", values: RailsLogNormal(25, 44, 2, 0.34, 1, 12) },
];

function RailsTimeOnAPostDemo() {
  return (
    <div className="w-full max-w-xl">
      <Distribution label="Time on a post, by series" items={RAILS_TIME_ON_A_POST} formatValue={(v) => `${Math.round(v)} min`} />
    </div>
  );
}

export default function DistributionPage() {
  const [reply, replayReply] = useReplay();
  const [build, replayBuild] = useReplay();
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Reply speed"
        tier="responsive"
        size="lg"
        code="ReplySpeedDemo"
        byWorld={{
          flat: {
            demo: <OpenSpeedDemo key={reply} />,
            title: "Time to open",
            code: "OpenSpeedDemo",
            caption:
              "How soon readers opened issue 13 after it went out. Each column is a slice of that time on a log axis, so minutes and days share the plot, and its dots stack out from the center line. Blue is within four hours and gray is past it. The blue line is the median. Mara opened it 33 hours later, so she is one dot, ringed and named. Hover or arrow to a column for its range and count. The switch redraws at once. The plot fades in once, on the responsive tier. Replay it to watch.",
          },
          device: {
            demo: <BackupWaitDemo key={reply} />,
            title: "Time to backup",
            code: "BackupWaitDemo",
            caption:
              "How long each take waited on the card before it reached the library. Each column is a slice of that wait on a log axis, so minutes and days share the plot, and its dots stack out from the centre line. The goal splits them: within four hours, and past it. The median is a line. take_112 sat on a card for 33 hours, so it is one dot, ringed and named. Hover or arrow to a column for its range and count. The switch redraws at once. The plot fades in once, on the responsive tier. Replay it to watch.",
          },
        }}
        onReplay={replayReply}
        caption="Each column is a slice of reply time on a log axis, so minutes and days share the plot, and its dots stack out from the center line. Blue is within the four hour goal and gray is past it. The blue line is the median. Rui's reply is one dot, ringed and named. Hover or arrow to a column for its range and count. The switch redraws at once. The plot fades in once, on the responsive tier. Replay it to watch."
      >
        <ReplySpeedDemo key={reply} />
      </Stage>

      <Stage
        title="Build times"
        tier="responsive"
        size="lg"
        code="BuildTimesDemo"
        byWorld={{
          device: {
            demo: <ExportTimesDemo key={build} />,
            title: "Export times",
            code: "ExportTimesDemo",
            caption:
              "With no goal there is nothing to split, so every dot is the ink. The axis is linear, in seconds. When a column holds more items than the plot is tall, a dot stands for several and the legend says how many.",
          },
        }}
        onReplay={replayBuild}
        caption="With no goal there is nothing to split, so every dot takes the hue, here teal. The axis is linear, in seconds. When a column holds more items than the plot is tall, a dot stands for several and the legend says how many."
      >
        <BuildTimesDemo key={build} />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        align="start"
        code="PhoneDemo"
        byWorld={{ device: { demo: <BackupPhoneDemo />, code: "BackupPhoneDemo" } }}
        caption="The plot fills its container, so a phone gets fewer, wider columns, and each dot stands for more replies. Tick labels that would touch are left out, and the marker's label stays inside the plot. Touch the plot and drag along it: the column under your finger shows its tooltip, which stays until you touch elsewhere. A vertical drag still scrolls the page."
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="Rails: build times by site"
        size="lg"
        code="RailsBuildTimesDemo"
        byWorld={{
          flat: {
            demo: <RailsTimeOnAPostDemo />,
            title: "Time on a post, by series",
            code: "RailsTimeOnAPostDemo",
            caption:
              "Each row is one series of posts. The faint rail is its full range, the blue rail over it is the RailsMiddle half of its readers, and the tick is the median, which is also the number at the end. Every rail sits on the same scale, so a series read quickly and one read slowly show at a glance. The rails start and end at the same place and the medians line up. Nothing moves.",
          },
          device: {
            demo: <RailsTakeLengthsDemo />,
            title: "Take lengths by scene",
            code: "RailsTakeLengthsDemo",
            caption:
              "Each row is one scene's takes. The faint rail is its full range, the darker rail over it is the RailsMiddle half of its takes, and the tick is the median, which is also the number at the end. Every rail sits on the same scale, so a scene of long takes and one of quick pickups read at a glance. The rails start and end at the same place and the medians line up. Nothing moves.",
          },
        }}
        caption="Each row is one Framer site. The faint rail is its full range, the blue rail over it is the RailsMiddle half of its builds, and the tick is the median, which is also the number at the end. Every rail sits on the same scale, so a slow site and a steady one read at a glance. The rails start and end at the same place and the medians line up. Nothing moves."
      >
        <RailsBuildTimesDemo />
      </Stage>

      <Stage
        title="Rails: reply times by client"
        size="lg"
        code="RailsReplyTimesDemo"
        byWorld={{
          device: {
            demo: <RailsOffloadTimesDemo />,
            title: "Time to offload by card",
            code: "RailsOffloadTimesDemo",
            caption:
              "The time from REC to a copy in the library runs from minutes to days, so the scale is logarithmic and each order of magnitude gets the same room. The dashed line is the four hour goal, labelled once under the rows. The field kit's median is past it, and its row says so in words, since the ink is the same for every row.",
          },
        }}
        caption="Reply times run from minutes to days, so the scale is logarithmic and each order of magnitude gets the same room. The dashed line is the four hour goal, labelled once under the rows. Atlas Studio's median is past it. It keeps its teal, because teal means the reply time and not good or bad, and its row says it is past the goal in words."
      >
        <RailsReplyTimesDemo />
      </Stage>

      <Stage
        title="Rails: from computed numbers"
        code="RailsPaintTimesDemo"
        byWorld={{
          device: {
            demo: <RailsLatencyDemo />,
            code: "RailsLatencyDemo",
            caption:
              "When the recorder's self-test has already worked out the quartiles, pass them as min, p25, median, p75 and max instead of the values. This box is narrower than 28rem, so each label moves above its rail and the rail takes the full width. The scale and its ticks come from the data, rounded out to round numbers.",
          },
        }}
        caption="When an API has already worked out the quartiles, pass them as min, p25, median, p75 and max instead of the values. This box is narrower than 28rem, so each label moves above its rail and the rail takes the full width. The scale and its ticks come from the data, rounded out to round numbers."
      >
        <RailsPaintTimesDemo />
      </Stage>
    </Page>
  );
}
