import { useRef, useState } from "react";
import { Heatmap, type HeatmapRow } from "@/components/heatmap";
import { Segmented } from "@/components/segmented";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { ghostLeave, ghostMove, useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "heatmap",
  title: "Heatmap",
  lede: "How much, in four steps of one hue.",
  order: 1.0008,
  group: "Charts",
  verbs: ["hover"],
  summary:
    "A dot matrix whose depth says how much: usage per day, deploys per week, mail per hour. One data hue in four steps over an empty dot, labels in tabular figures, a tooltip on hover, touch and focus, and a legend from less to more.",
  summaryByWorld: {
    matte: "A dot matrix whose depth says how much: usage per day, deploys per week, mail per hour. One data hue in four steps over an empty dot, a small ink label on hover, touch and focus, and a key from less to more.",
    flat: "A grid of small rounded squares on white paper whose depth says how much: reads by hour, posts per week, replies per day. One hue in four steps over an empty square; hover pops a square and floats an ink pill tooltip with its count.",
  },
  fun: "The grid arrives in two waves, the peaks last; move over it and a lens follows the pointer.",
  tiers: ["instant", "responsive"],
};


export const docs: PageDocs = {
  components: ["heatmap"],
  exports: ["Heatmap"],
  usage: `import { Heatmap } from "@/components/heatmap";

// Rows of dots. A value is a count, zero is an empty dot, and null draws nothing (a day still to come).
// "columns" names each column for the tooltip and for screen readers.
<Heatmap
  label="Page views per day"
  hue="teal"
  cell={12}
  columns={Array.from({ length: 31 }, (_, i) => \`day \${i + 1}\`)}
  unit={["view", "views"]}
  rows={[
    { label: "August", values: [812, 640, 1204 /* … */], total: "25,998" },
    { label: "September", values: [903, 771, 698 /* … */], total: "24,310" },
  ]}
/>

// A year of weeks: seven rows, 53 columns, month names over the columns it starts in.
<Heatmap
  label="Deploys per day, last 53 weeks"
  rows={weekdays}
  columns={weeks}
  columnTicks={[{ index: 0, label: "Oct" }, { index: 3, label: "Nov" } /* … */]}
  unit={["deploy", "deploys"]}
/>`,
  use: [
    "A person needs to see where the weight sits in a long run of values: usage per day across a few months, deploys across a year, mail by hour of the week. The eye reads pattern before it reads numbers.",
    "Each cell is one count, and the counts share a scale. The four steps are the quartiles of the non-zero values by default, so the dots stay evenly spread. Pass `steps` when the levels should mean something fixed, such as an SLA.",
    "The grid is wider than its box, such as a year on a phone. The dots keep their size and scroll sideways inside the box, starting at the latest column.",
    "Pick the hue for what the grid is about, and keep it the same wherever that same thing is drawn in a view. Blue is the first hue, then amber, teal, violet and rose.",
  ],
  useByWorld: {
    matte: [
      "A person needs to see where the weight sits in a long run of values: usage per day across a few months, deploys across a year, mail by hour of the week. The eye reads pattern before it reads numbers.",
      "Each cell is one count, and the counts share a scale. The four steps are the quartiles of the non-zero values by default, so the dots stay evenly spread. Pass `steps` when the levels should mean something fixed, such as an SLA.",
      "The grid is wider than its box, such as a year on a phone. The dots keep their size and scroll sideways inside the box, starting at the latest column.",
      "Pick the hue for what the grid is about, and keep it the same wherever that same thing is drawn in a view. Blue is the first hue, then amber, teal, violet and rose.",
    ],
    flat: [
      "Seeing where the weight sits across days or hours on a small site: reads by hour of the week, posts per month, replies per day.",
      "Monochrome by default: omit `hue` and the four steps walk Depth's ink from light grey to full ink on rounded squares, set on one white paper beside a standing total.",
      "Passing a wider grid (a month or a year): the squares keep their size and scroll sideways inside their own box while row labels stay put.",
    ],
  },
  skip: [
    "The exact numbers are the point. Use a Table.",
    "You compare a handful of amounts. Use a Bar chart, which puts the values on a scale the eye can measure.",
    "You need to show how a value moves in time, with a trend. Use a Line chart.",
    "The values go below zero, or two things share one grid. A heatmap has one scale and one direction: more or less.",
    "The grid has more than a few hundred columns. Aggregate first, because a dot per hour for a year is not a reading.",
  ],
  skipByWorld: {
    matte: [
      "The exact numbers are the point. Use a Table.",
      "You compare a handful of amounts. Use a Bar chart, which puts the values on a scale the eye can measure.",
      "You need to show how a value moves in time, with a trend. Use a Line chart.",
      "The values go below zero, or two things share one grid. A heatmap has one scale and one direction: more or less.",
      "The grid has more than a few hundred columns. Aggregate first, because a dot per hour for a year is not a reading.",
    ],
    flat: [
      "One headline count on its own. Use Stat.",
      "Values that go below zero, or two series on one grid. A heatmap has one scale and one direction: less to more.",
      "More than a few hundred columns. Aggregate to two-hour slots, days or weeks so each square stays readable.",
    ],
  },
  keyboard: [
    [["Tab"], "Moves into the grid as one stop, on the last cell of the first row, which is the one in view. Tab again leaves it."],
    [["ArrowRight", "ArrowLeft"], "Moves one cell along the row and shows its tooltip. It stops at the ends."],
    [["ArrowDown", "ArrowUp"], "Moves to the same column in the next or the previous row."],
    [["Home", "End"], "Goes to the first or the last cell of the row."],
    [["Ctrl+Home", "Ctrl+End"], "Goes to the first cell of the first row, or the last cell of the last row."],
    [["Esc"], "Hides the tooltip without moving focus. It returns when you move to another cell."],
  ],
  a11y: [
    "The grid is role=\"grid\" with rows and gridcells, named by `label` and described by a summary such as \"Deploys per day, 214 in all, most on Wed, week of 12 Oct with 31\". Pass `summary` to say something better.",
    "Each dot is named by its row, its column and its value (\"Wed, week of 12 Oct, 31 deploys\", or \"no data\"), so color is never the only signal. The tooltip repeats that name, so it is hidden from screen readers.",
    "The visible row labels and totals sit in their own columns and are hidden from screen readers. The same words are in each row as a hidden row header and a hidden cell, so the grid still reads row by row.",
    "One tab stop (a roving tabindex), arrow keys in two dimensions, and a focus ring around the dot, drawn only for the keyboard. The ring uses the focus color, so it passes 3:1 in both themes.",
    "A 12px dot is far smaller than a finger, so one layer takes the pointer. When the grid fits, a finger scrubs across it and the dot under it shows its tooltip, which stays until the next touch elsewhere. When the grid scrolls, a drag scrolls it and a tap picks a dot. So the pointer's target is that one layer, never a 12px dot on its own, which is how the grid meets WCAG's target size (2.5.8). The lightest step is under 3:1 against a card, which is why the names and the tooltip carry every number.",
    "The caller must give the grid a `label` that says what the dots count, and `columns` that say what each column is. Without columns, dots are named by number.",
    "Under reduced motion the tooltip appears at once. Hover adds a ring and nothing moves.",
  ],
  a11yByWorld: {
    matte: [
      "The grid is role=\"grid\" with rows and gridcells, named by `label` and described by a summary such as \"Deploys per day, 214 in all, most on Wed, week of 12 Oct with 31\". Pass `summary` to say something better.",
      "Each dot is named by its row, its column and its value (\"Wed, week of 12 Oct, 31 deploys\", or \"no data\"), so color is never the only signal. The tooltip repeats that name, so it is hidden from screen readers.",
      "The visible row labels and totals sit in their own columns and are hidden from screen readers. The same words are in each row as a hidden row header and a hidden cell, so the grid still reads row by row.",
      "One tab stop (a roving tabindex), arrow keys in two dimensions, and a focus ring around the dot, drawn only for the keyboard. The ring uses the focus color, so it passes 3:1 in both themes.",
      "A 12px dot is far smaller than a finger, so one layer takes the pointer. When the grid fits, a finger scrubs across it and the dot under it shows its tooltip, which stays until the next touch elsewhere. When the grid scrolls, a drag scrolls it and a tap picks a dot. So the pointer's target is that one layer, never a 12px dot on its own, which is how the grid meets WCAG's target size (2.5.8). The lightest step is under 3:1 against a card, which is why the names and the tooltip carry every number.",
      "The caller must give the grid a `label` that says what the dots count, and `columns` that say what each column is. Without columns, dots are named by number.",
      "Under reduced motion the tooltip appears at once. Hover adds a ring and nothing moves.",
    ],
    flat: [
      "The grid is role=\"grid\" with rows and gridcells, named by `label` and described by a summary with the total and busiest slot.",
      "Every square is named by its row, its column and its value (\"Fri, 18:00, 42 reads\"), so depth is never the only signal.",
      "One tab stop with arrow keys in two dimensions and a focus ring for the keyboard.",
      "One pointer layer covers the grid so touch scrubbing works smoothly without tiny per-cell hit targets.",
      "Under reduced motion the floating pill tooltip appears at once and squares do not scale.",
    ],
  },
};

/* ----------------------------------------------------------------- data

   Deterministic: a seeded generator and fixed dates, so the same picture renders on the server, the client and
   in a screenshot. Dates are built in UTC and named by hand, never by the locale. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = ["August", "September", "October"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY = 86_400_000;
/** The studio's "today": Saturday 17 October 2026. Anything after it has no data yet. */
const TODAY = Date.UTC(2026, 9, 17);

/** A small seeded random generator (mulberry32): the same numbers every time. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Page views per day on matterui.dev: weekdays about twice the weekend, now and then a post that travels. */
function usageRow(label: string, month: number, days: number, seed: number): HeatmapRow {
  const next = seeded(seed);
  const values = Array.from({ length: 31 }, (_, i) => {
    const at = Date.UTC(2026, month, i + 1);
    const weekend = [0, 6].includes(new Date(at).getUTCDay());
    const base = weekend ? 430 : 960;
    const spike = next() < 0.07 ? 1.9 : 1;
    const v = Math.round(base * (0.62 + next() * 0.76) * spike);
    return i + 1 > days || at > TODAY ? null : v;
  });
  const total = values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
  return { label, values, total: total.toLocaleString("en-GB") };
}

const USAGE_ROWS = [usageRow(MONTH_NAMES[0]!, 7, 31, 11), usageRow(MONTH_NAMES[1]!, 8, 30, 23), usageRow(MONTH_NAMES[2]!, 9, 31, 37)];
const USAGE_DAYS = Array.from({ length: 31 }, (_, i) => `day ${i + 1}`);

/** The Monday of each of the last 53 weeks, oldest first, in UTC. */
const WEEK_STARTS = Array.from({ length: 53 }, (_, c) => {
  const monday = TODAY - ((new Date(TODAY).getUTCDay() + 6) % 7) * DAY;
  return monday - (52 - c) * 7 * DAY;
});
const WEEK_NAMES = WEEK_STARTS.map((t) => `week of ${new Date(t).getUTCDate()} ${MONTHS[new Date(t).getUTCMonth()]}`);
/** A month name over the first week that starts in that month. */
const MONTH_TICKS = WEEK_STARTS.flatMap((t, c) => {
  const month = new Date(t).getUTCMonth();
  const before = c > 0 ? new Date(WEEK_STARTS[c - 1]!).getUTCMonth() : -1;
  return month === before ? [] : [{ index: c, label: MONTHS[month]! }];
});

/** Deploys across a year of a small studio: busy weekdays, quiet weekends, a slow late December and a slow August. */
const DEPLOY_ROWS: HeatmapRow[] = (() => {
  const next = seeded(2026);
  const rows: (number | null)[][] = WEEKDAYS.map(() => []);
  WEEK_STARTS.forEach((monday, c) => {
    const month = new Date(monday).getUTCMonth();
    const date = new Date(monday).getUTCDate();
    const quiet = (month === 11 && date > 20) || (month === 0 && date < 4) ? 0.15 : month === 7 ? 0.55 : 1;
    const launch = 1 + 0.9 * Math.max(0, Math.sin(c / 4.1)) ** 2;
    WEEKDAYS.forEach((_, r) => {
      const at = monday + r * DAY;
      const weekend = r >= 5;
      const draw = next();
      const base = weekend ? 1.1 : 6.2;
      const v = draw < (weekend ? 0.7 : 0.1) ? 0 : Math.round(base * quiet * launch * (0.3 + next() * 1.4));
      rows[r]!.push(at > TODAY ? null : v);
    });
  });
  return WEEKDAYS.map((label, r) => ({ label, values: rows[r]! }));
})();

/** Mail received by hour of the week: a working-day shape on weekdays, a fraction of it on the weekend. */
const MAIL_ROWS: HeatmapRow[] = (() => {
  const next = seeded(7);
  const shape = [1, 0, 0, 0, 0, 1, 3, 8, 18, 34, 41, 38, 26, 31, 40, 37, 29, 22, 12, 8, 6, 4, 3, 2];
  return WEEKDAYS.map((label, r) => ({
    label,
    values: shape.map((v) => Math.round(v * (r >= 5 ? 0.24 : 1) * (0.7 + next() * 0.6))),
  }));
})();
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
const HOUR_TICKS = [0, 6, 12, 18].map((h) => ({ index: h, label: HOURS[h]! }));

/* ----------------------------------------------------------------- demos */

function UsageDemo() {
  return (
    <Heatmap
      label="Page views per day, August to October"
      rows={USAGE_ROWS}
      columns={USAGE_DAYS}
      hue="teal"
      cell={12}
      unit={["view", "views"]}
    />
  );
}

function DeploysDemo() {
  return (
    <Heatmap
      label="Deploys per day, last 53 weeks"
      rows={DEPLOY_ROWS}
      columns={WEEK_NAMES}
      columnTicks={MONTH_TICKS}
      hue="blue"
      unit={["deploy", "deploys"]}
    />
  );
}

function MailDemo() {
  return (
    <Heatmap
      label="Mail received by hour of the week"
      rows={MAIL_ROWS}
      columns={HOURS}
      columnTicks={HOUR_TICKS}
      hue="violet"
      unit={["email", "emails"]}
    />
  );
}

/* ---------- the overview's tile ---------- */

/* A month of page views, deterministic so the build and the tests see the same dots. */
const TILE_DAYS = Array.from({ length: 31 }, (_, i) => i);
const tileRow = (seed: number) => TILE_DAYS.map((d) => Math.round(400 + 600 * Math.abs(Math.sin((d + 1) * seed)) + (d % 7 > 4 ? -300 : 0)));

function HeatmapTile() {
  return (
    <div className="w-full overflow-x-auto">
      <Heatmap
        label="Page views per day"
        hue="teal"
        cell={12}
        columns={TILE_DAYS.map((d) => `day ${d + 1}`)}
        unit={["view", "views"]}
        rows={[
          { label: "August", values: tileRow(1.7), total: "25,998" },
          { label: "September", values: tileRow(2.3), total: "24,310" },
          { label: "October", values: tileRow(3.1).map((v, d) => (d > 19 ? null : v)), total: "16,402" },
        ]}
      />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the crew's recording, in the ink ---------- */

/** Minutes the crew's recorders ran per day: shoot days about twice a day off, now and then a long field day. */
function minutesRow(label: string, month: number, days: number, seed: number): HeatmapRow {
  const next = seeded(seed);
  const values = Array.from({ length: 31 }, (_, i) => {
    const at = Date.UTC(2026, month, i + 1);
    const dayOff = [0, 6].includes(new Date(at).getUTCDay());
    const base = dayOff ? 430 : 960;
    const field = next() < 0.07 ? 1.9 : 1;
    const v = Math.round(base * (0.62 + next() * 0.76) * field);
    return i + 1 > days || at > TODAY ? null : v;
  });
  const total = values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
  return { label, values, total: total.toLocaleString("en-GB") };
}

const MINUTE_ROWS = [minutesRow(MONTH_NAMES[0]!, 7, 31, 11), minutesRow(MONTH_NAMES[1]!, 8, 30, 23), minutesRow(MONTH_NAMES[2]!, 9, 31, 37)];
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, i) => `day ${i + 1}`);

/** Takes across a year of shooting: busy shoot days, quiet weekends, a slow late December and a slow August. */
const TAKE_ROWS: HeatmapRow[] = (() => {
  const next = seeded(2026);
  const rows: (number | null)[][] = WEEKDAYS.map(() => []);
  WEEK_STARTS.forEach((monday, c) => {
    const month = new Date(monday).getUTCMonth();
    const date = new Date(monday).getUTCDate();
    const quiet = (month === 11 && date > 20) || (month === 0 && date < 4) ? 0.15 : month === 7 ? 0.55 : 1;
    const shoot = 1 + 0.9 * Math.max(0, Math.sin(c / 4.1)) ** 2;
    WEEKDAYS.forEach((_, r) => {
      const at = monday + r * DAY;
      const weekend = r >= 5;
      const draw = next();
      const base = weekend ? 1.1 : 6.2;
      const v = draw < (weekend ? 0.7 : 0.1) ? 0 : Math.round(base * quiet * shoot * (0.3 + next() * 1.4));
      rows[r]!.push(at > TODAY ? null : v);
    });
  });
  return WEEKDAYS.map((label, r) => ({ label, values: rows[r]! }));
})();

/** Takes started by hour of the week: a call time to wrap on weekdays, a fraction of it at the weekend. */
const TAKE_HOUR_ROWS: HeatmapRow[] = (() => {
  const next = seeded(7);
  const shape = [1, 0, 0, 0, 0, 1, 3, 8, 18, 34, 41, 38, 26, 31, 40, 37, 29, 22, 12, 8, 6, 4, 3, 2];
  return WEEKDAYS.map((label, r) => ({
    label,
    values: shape.map((v) => Math.round(v * (r >= 5 ? 0.24 : 1) * (0.7 + next() * 0.6))),
  }));
})();

function MinutesDemo() {
  return <Heatmap label="Minutes recorded per day, August to October" rows={MINUTE_ROWS} columns={DAYS_OF_MONTH} cell={12} unit={["minute", "minutes"]} />;
}

function TakesYearDemo() {
  return <Heatmap label="Takes per day, last 53 weeks" rows={TAKE_ROWS} columns={WEEK_NAMES} columnTicks={MONTH_TICKS} unit={["take", "takes"]} />;
}

function TakeHoursDemo() {
  return <Heatmap label="Takes started by hour of the week" rows={TAKE_HOUR_ROWS} columns={HOURS} columnTicks={HOUR_TICKS} unit={["take", "takes"]} />;
}

function MinutesTile() {
  return (
    <div className="w-full overflow-x-auto">
      <Heatmap
        label="Minutes recorded per day"
        cell={12}
        columns={TILE_DAYS.map((d) => `day ${d + 1}`)}
        unit={["minute", "minutes"]}
        rows={[
          { label: "August", values: tileRow(1.7), total: "25,998" },
          { label: "September", values: tileRow(2.3), total: "24,310" },
          { label: "October", values: tileRow(3.1).map((v, d) => (d > 19 ? null : v)), total: "16,402" },
        ]}
      />
    </div>
  );
}

/* ---------- Flat's own (v1.22): reads by hour on one white paper, four steps of one hue ---------- */

const FLAT_SLOTS = ["00:00", "02:00", "04:00", "06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"];
const FLAT_TICKS = [
  { index: 0, label: "00:00" },
  { index: 3, label: "06:00" },
  { index: 6, label: "12:00" },
  { index: 9, label: "18:00" },
];
const FLAT_SHAPE = [1, 0, 0, 3, 9, 7, 6, 5, 6, 10, 12, 6];

function flatWeek(scale: number, friday: number): HeatmapRow[] {
  return WEEKDAYS.map((label, d) => ({
    label,
    values: FLAT_SHAPE.map((v, h) => {
      const wobble = v > 2 ? ((d * 7 + h * 13) % 5) - 2 : 0;
      const swell = d === 4 && h >= 4 && h <= 6 ? friday : 0;
      return Math.max(0, Math.round((v * scale + wobble + swell) * 2));
    }),
  }));
}

const FLAT_WEEKS = {
  this: { label: "This week", total: "1,204", rows: flatWeek(1.4, 14) },
  last: { label: "Last week", total: "1,118", rows: flatWeek(1.1, 9) },
} as const;
type FlatWeekId = keyof typeof FLAT_WEEKS;

/** Flat's lead demo: one white paper holding the week's reads by two-hour slot, a standing total and a week switch. */
function ReadsWeekDemo() {
  const [week, setWeek] = useState<FlatWeekId>("this");
  const shown = FLAT_WEEKS[week];
  return (
    <div data-part="paper" className="matter-paper grid w-full max-w-md min-w-0 gap-4 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Week"
          value={week}
          onValueChange={setWeek}
          options={(Object.keys(FLAT_WEEKS) as FlatWeekId[]).map((value) => ({ value, label: FLAT_WEEKS[value].label }))}
        />
        <p className="flex items-baseline gap-1.5">
          <span className="text-figure tabular-nums text-fg">{shown.total}</span>
          <span className="text-small text-fg-muted">reads</span>
        </p>
      </div>
      <div className="flex justify-center">
        <Heatmap
          label={`Reads by hour, ${shown.label.toLowerCase()}`}
          rows={shown.rows}
          columns={FLAT_SLOTS}
          columnTicks={FLAT_TICKS}
          cell={14}
          steps={[4, 12, 20, 28]}
          unit={["read", "reads"]}
        />
      </div>
    </div>
  );
}

/** Flat's wider variant: a full year of notes on one white paper, still in the four steps of one hue. */
function NotesYearDemo() {
  return (
    <div data-part="paper" className="matter-paper grid w-full max-w-3xl min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-body font-label text-fg">Notes published</p>
        <p className="text-small text-fg-muted">Last 53 weeks</p>
      </div>
      <Heatmap label="Notes published per day, last 53 weeks" rows={DEPLOY_ROWS} columns={WEEK_NAMES} columnTicks={MONTH_TICKS} unit={["note", "notes"]} />
    </div>
  );
}

/** Flat's single-hue variant: pass one Flat hue when a view needs a distinct series, keeping the same paper card. */
function RepliesHueDemo() {
  return (
    <div data-part="paper" className="matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-body font-label text-fg">Replies by hour</p>
        <p className="flex items-baseline gap-1.5">
          <span className="text-figure tabular-nums text-fg">418</span>
          <span className="text-small text-fg-muted">replies</span>
        </p>
      </div>
      <div className="flex justify-center">
        <Heatmap
          label="Replies by hour of the week"
          rows={FLAT_WEEKS.last.rows}
          columns={FLAT_SLOTS}
          columnTicks={FLAT_TICKS}
          hue="sky"
          cell={14}
          steps={[4, 12, 20, 28]}
          unit={["reply", "replies"]}
        />
      </div>
    </div>
  );
}

/** Flat's wall tile: four weekdays of soft monochrome squares on white paper, gently scrubbed by a ghost pointer until touched. */
const SCRUB_STOPS: [number, number][] = [
  [0.36, 0.25],
  [0.78, 0.25],
  [0.86, 0.52],
  [0.44, 0.78],
];

function ReadsTile() {
  const box = useRef<HTMLDivElement | null>(null);
  const run = useSelfRun(
    (n) => {
      const grid = box.current?.querySelector<HTMLElement>("[role=grid]");
      if (!grid) return;
      const step = n % (SCRUB_STOPS.length + 1);
      if (step === SCRUB_STOPS.length) {
        ghostLeave(grid);
        return;
      }
      const [fx, fy] = SCRUB_STOPS[step]!;
      ghostMove(grid, fx, fy);
    },
    { every: 1500, first: 900 },
  );
  return (
    <div
      ref={(el) => {
        box.current = el;
        run.ref(el);
      }}
      data-part="paper"
      className="matter-paper grid w-full max-w-sm min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="truncate text-body font-label text-fg">Reads by hour</p>
        <p className="flex shrink-0 items-baseline gap-1.5">
          <span className="text-figure tabular-nums text-fg">1,204</span>
          <span className="text-small text-fg-muted">reads</span>
        </p>
      </div>
      <div className="flex justify-center">
        <Heatmap
          label="Reads by hour, Mon to Thu"
          hue="teal"
          rows={FLAT_WEEKS.this.rows.slice(0, 4)}
          columns={FLAT_SLOTS}
          columnTicks={FLAT_TICKS}
          cell={14}
          steps={[4, 12, 20, 28]}
          unit={["read", "reads"]}
        />
      </div>
    </div>
  );
}

export default function HeatmapPage() {
  return (
    <Page meta={meta} docs={docs} tile={<HeatmapTile />} tileByWorld={{ device: <MinutesTile />, flat: <ReadsTile /> }}>
      <Stage
        title="Usage by month"
        tier="responsive"
        code="UsageDemo"
        byWorld={{
          rack: {
            demo: <UsageDemo />,
            caption:
              "One row of squares per month, with the month's total at the end in tabular figures. The whole square takes the color, in four steps of teal over an empty square, and the days still to come draw nothing. Hover a square, press it, or arrow to it, and an outline and a tooltip name the day and the count. Nothing fades.",
          },
          flat: {
            demo: <ReadsWeekDemo />,
            title: "The week in the ink",
            code: "ReadsWeekDemo",
            caption:
              "Reads of your site by two-hour slot on one white paper, with Friday's swell when the letter goes out. Each slot is a rounded square in four steps of Depth's ink. Hover a square, or arrow to it, and it pops with an ink pill tooltip.",
          },
          device: {
            demo: <MinutesDemo />,
            title: "Minutes recorded",
            code: "MinutesDemo",
            caption:
              "One row of dots per month of the crew's recording, with the month's total at the end in tabular figures. The dots are the ink in four steps over an empty dot, and the days still to come draw nothing. Hover a dot, or arrow to it, and a ring and a tooltip name the day and the minutes. The tooltip is the Chart's, and it fades in on the responsive tier.",
          },
        }}
        caption="One row of dots per month, with the month's total at the end in tabular figures. The dots are teal in four steps over an empty dot, and the days still to come draw nothing. Hover a dot, or arrow to it, and a ring and a tooltip name the day and the count. The tooltip is the Chart's, and it fades in on the responsive tier."
      >
        <UsageDemo />
      </Stage>

      <Stage
        title="A year of deploys"
        tier="instant"
        code="DeploysDemo"
        byWorld={{
          rack: {
            demo: <DeploysDemo />,
            caption:
              "Seven weekday rows by fifty-three weeks, with the month names over the columns they start in. The squares keep their size, so on a narrow screen the grid scrolls sideways inside its own box and starts at the latest week, while the weekday labels stay put. Arrow keys move in two dimensions, and Ctrl with Home or End jumps to the corners.",
          },
          flat: {
            demo: <NotesYearDemo />,
            title: "A year of notes",
            code: "NotesYearDemo",
            caption:
              "Seven weekday rows by fifty-three weeks on one white paper, in the four steps of one hue. The squares keep their size and scroll sideways inside their box on a narrow screen while the weekday labels stay put.",
          },
          device: { demo: <TakesYearDemo />, title: "A year of takes", code: "TakesYearDemo" },
        }}
        caption="Seven weekday rows by fifty-three weeks, with the month names over the columns they start in. The dots keep their size, so on a narrow screen the grid scrolls sideways inside its own box and starts at the latest week, while the weekday labels stay put. Only every second weekday is written when rows are this close, and a screen reader hears all seven. Arrow keys move in two dimensions, and Ctrl with Home or End jumps to the corners."
      >
        <DeploysDemo />
      </Stage>

      <Stage
        title="Hours of the week"
        tier="instant"
        code="MailDemo"
        byWorld={{
          rack: {
            demo: <MailDemo />,
            caption:
              "Mail received by hour, in violet. The scale is the quartiles of the non-zero hours, so the busiest quarter of the week is full color wherever it falls. On a touch screen the square under your finger shows its tooltip, which stays until you touch elsewhere. When the grid fits, a finger scrubs across it. When it scrolls, a drag scrolls it and a tap picks a square.",
          },
          flat: {
            demo: <RepliesHueDemo />,
            title: "One Depth hue",
            code: "RepliesHueDemo",
            caption:
              "Omit hue for Depth's monochrome ink ramp, or pass one Depth hue such as sky when a view tracks a second quantity on its own paper.",
          },
          device: {
            demo: <TakeHoursDemo />,
            code: "TakeHoursDemo",
            caption:
              "Takes started by hour, in the ink. The scale is the quartiles of the non-zero hours, so the busiest quarter of the week is the full ink wherever it falls. On a touch screen the dot under your finger shows its tooltip, which stays until you touch elsewhere. When the grid fits, a finger scrubs across it. When it scrolls, as it does on a phone, a drag scrolls it and a tap picks a dot.",
          },
        }}
        caption="Mail received by hour, in violet. The scale is the quartiles of the non-zero hours, so the busiest quarter of the week is full color wherever it falls. On a touch screen the dot under your finger shows its tooltip, which stays until you touch elsewhere. When the grid fits, a finger scrubs across it. When it scrolls, as it does on a phone, a drag scrolls it and a tap picks a dot."
      >
        <MailDemo />
      </Stage>
    </Page>
  );
}
