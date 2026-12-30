/**
 * Dashboard: a deploy dashboard, built from the parts. A block: a whole screen built from the Matter UI parts, to copy and
 * make your own. Swap the sample data and the links at the top for yours; the layout and the words around them stay.
 *
 * An app shell with a full-height sidebar, four number tiles, a chart of deploys per day, and a table of recent deploys
 * with its pagination. On a phone the sidebar becomes a top bar and the nav opens in the bottom sheet. One accent fill
 * in the view would be a primary button, and this view has none. Depth draws another screen from the same props: what the
 * studio's agents spend (worlds/flat/dashboard.tsx). Device draws the same deploys on one plate, with no cards
 * (worlds/device/dashboard.tsx). Matte draws one too: what needs you, one number and the latest
 * builds (worlds/matte/dashboard.tsx). Rack stacks one tile for each deploy beside a black side panel
 * (worlds/rack/dashboard.tsx).
 */
import { type ReactNode, useId, useMemo, useState } from "react";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { BarChart, type ChartSeries, Meter, StackedBarChart } from "@/components/chart";
import { Pagination } from "@/components/pagination";
import { deltaMark, Stat, StatGroup } from "@/components/stat";
import { Table } from "@/components/table";
import { Tag, type TagStatus } from "@/components/tag";
import { Heading } from "@/components/framed";
import { RangeSlider } from "@/components/slider";
import { Sparkline } from "@/components/sparkline";
import { byWorld, useMaterial } from "@/motion";
import { DashboardDeviceBody } from "@/worlds/device/dashboard";
import { DashboardFlatBody } from "@/worlds/flat/dashboard";
import { DashboardMatteBody } from "@/worlds/matte/dashboard";
import { DashboardRackBody } from "@/worlds/rack/dashboard";
import { type Cohort, CohortGrid } from "@/components/cohort-grid";
import { Funnel } from "@/components/funnel";
import { Legend } from "@/components/legend";
import { Avatar } from "@/components/avatar";
import { BarList } from "@/components/bar-list";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Distribution } from "@/components/distribution";
import { Gauge } from "@/components/gauge";
import { Heatmap } from "@/components/heatmap";
import { TextField } from "@/components/input";
import { Kbd } from "@/components/kbd";
import { Pad, type PadValue } from "@/components/pad";
import { Segmented } from "@/components/segmented";
import { Plan } from "@/components/plan";
import { TokenInput } from "@/components/token-input";

/* ---------------------------------------------------------------- the studio, in Press and the quiet worlds */

const DAYS = ["3 Oct", "4 Oct", "5 Oct", "6 Oct", "7 Oct", "8 Oct", "9 Oct", "10 Oct", "11 Oct", "12 Oct", "13 Oct", "14 Oct", "15 Oct", "16 Oct"];
const PER_DAY = [5, 7, 4, 9, 6, 1, 0, 6, 8, 5, 9, 7, 2, 1];

type Status = "ready" | "building" | "failed";
type PressDeploy = { project: string; branch: string; status: Status; time: string };
const TONE: Record<Status, TagStatus> = { ready: "success", building: "neutral", failed: "danger" };

const FIRST_PAGE: PressDeploy[] = [
  { project: "Halo site", branch: "main", status: "ready", time: "2 min ago" },
  { project: "Northwind rebrand", branch: "redesign/nav", status: "building", time: "9 min ago" },
  { project: "Atlas portfolio", branch: "main", status: "ready", time: "1 hour ago" },
  { project: "Lumen docs", branch: "fix/search", status: "failed", time: "3 hours ago" },
  { project: "Halden gallery", branch: "main", status: "ready", time: "yesterday" },
  { project: "Case study template", branch: "content/q4", status: "ready", time: "2 days ago" },
];

/** The rest of the history, so the pager has pages to go to. Older rows are all ready except one. */
const EARLIER: PressDeploy[] = Array.from({ length: 18 }, (_, i) => ({
  project: FIRST_PAGE[(i + 2) % 6]!.project,
  branch: FIRST_PAGE[(i + 2) % 6]!.branch,
  status: i === 7 ? "failed" : "ready",
  time: i < 4 ? `${i + 3} days ago` : `${i - 1} weeks ago`,
}));
const DEPLOYS = [...FIRST_PAGE, ...EARLIER];
const PAGE_SIZE = 6;

function PressSection({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-4">
      <div className="grid gap-1">
        <Heading level={2} id={id} className="text-body text-fg">
          {title}
        </Heading>
        <p className="text-small text-fg-subtle">{note}</p>
      </div>
      {children}
    </section>
  );
}

/** The links in the sidebar. Point them at your own routes. */
const NAV = [
  { label: "Overview", href: "/", current: true },
  { label: "Projects", href: "/projects" },
  { label: "Clients", href: "/clients" },
  { label: "Settings", href: "/settings" },
];

type PressDashboardProps = {
  /** Starts every landmark's name ("Studio navigation", "Studio recent deploys"). Change it when two dashboards share a page. */
  label?: string;
  /** The window's height, passed to AppShell. Set it when the dashboard sits in a box shorter than the viewport. */
  viewportHeight?: string;
};

function PressDashboard({ label = "Studio", viewportHeight }: PressDashboardProps) {
  const [page, setPage] = useState(1);
  const rows = DEPLOYS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <AppShell
      viewportHeight={viewportHeight}
      wordmark={<a href="/">matterui.dev</a>}
      nav={
        <SidebarNav label={`${label} navigation`}>
          {NAV.map((l) => (
            <SidebarLink key={l.href} href={l.href} current={l.current}>
              {l.label}
            </SidebarLink>
          ))}
        </SidebarNav>
      }
    >
      <div className="@container grid grid-cols-1 gap-8">
        <Heading level={1} className="text-h3 text-fg">Overview</Heading>

        <StatGroup>
          <Stat label="Active projects" value={12} change="Up 2 on last month" />
          <Stat label="Deploys this week" value={38} change="Up 12% on last week" />
          <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} change="Down 6 s on last week" />
          <Stat label="Uptime" value={99.98} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} change="Same as last month" />
        </StatGroup>

        <PressSection title="Deploys per day" note={"The last 14 days, oldest first. " + byWorld(useMaterial(), { press: "Today is the full-strength bar.", heat: "Today is the amber bar." })}>
          <div className="matter-raised rounded-surface p-4 @min-[36rem]:p-6">
            <BarChart
              label="Deploys per day, last 14 days"
              labels={DAYS}
              series={[{ name: "Deploys", values: PER_DAY }]}
            />
          </div>
        </PressSection>

        <PressSection title="Recent deploys" note="Every build on every branch, newest first.">
          <div>
            <Table aria-label={`${label} recent deploys`}
    columns={[
      { id: "project", label: "Project", cell: (d) => d.project },
      { id: "branch", label: "Branch", cell: (d) => d.branch },
      { id: "status", label: "Status", cell: (d) => <Tag status={TONE[d.status]}>{d.status[0]!.toUpperCase() + d.status.slice(1)}</Tag> },
      { id: "time", label: "Time", numeric: true, cell: (d) => d.time },
    ]}
    rows={rows.map((d) => ({ ...d, id: `${page}-${d.project}-${d.time}` }))}
  />
            <Pagination className="mt-4" label={`${label} deploys`} page={page} pageSize={PAGE_SIZE} total={DEPLOYS.length} onPageChange={setPage} />
          </div>
        </PressSection>
      </div>
    </AppShell>
  );
}

/* ---------------------------------------------------------------- Growth (formerly the growth block) */

/*
 * Growth: twelve weeks of a store's growth, drawn in rails. A block: a whole screen built from the Matter UI parts, to copy
 * and make your own. Swap the sample data at the top for yours; the layout, the hues and the words around them stay.
 *
 * Sign-ups by source stack into thin columns you can filter by source (the Legend) and by week (the RangeSlider), then
 * the funnel from visit to paid and retention by signup week. Each source keeps one hue (R7), everything else stays in
 * the foreground, and only the chart's entrance moves. The grid measures itself, so it stacks in a narrow box.
 */

/* ----------------------------------------------------------------- data */

/** A seeded generator (mulberry32), so the block draws the same data on every load and on the server. */
function Growthseeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WEEKS = ["4 Aug", "11 Aug", "18 Aug", "25 Aug", "1 Sep", "8 Sep", "15 Sep", "22 Sep", "29 Sep", "6 Oct", "13 Oct", "20 Oct"];

/** Twelve weeks that grow from a level, with some noise. */
function weekly(seed: number, level: number, growth: number) {
  const next = Growthseeded(seed);
  return WEEKS.map((_, i) => Math.max(0, Math.round(level * (1 + growth * i) * (0.85 + next() * 0.3))));
}

/* Each source keeps one hue everywhere on the page (R7): the legend, the chart and the tooltip agree. */
const SOURCES: ChartSeries[] = [
  { name: "Search", values: weekly(11, 540, 0.06), hue: "blue" },
  { name: "Social", values: weekly(12, 315, 0.11), hue: "amber" },
  { name: "Referral", values: weekly(13, 180, 0.09), hue: "teal" },
  { name: "Direct", values: weekly(14, 135, 0.03), hue: "violet" },
];

const total = (values: number[]) => values.reduce((s, v) => s + v, 0);
const groupDigits = (n: number) => n.toLocaleString("en-GB");

/** Retention by signup week: each cohort starts at 100% and settles, and later cohorts have fewer weeks behind them. Its size is that week's sign-ups. */
function cohorts(): Cohort[] {
  const next = Growthseeded(21);
  return WEEKS.slice(-8).map((label, c) => {
    const weeks = 8 - c;
    let level = 100;
    const values = Array.from({ length: weeks }, (_, w) => {
      if (w === 0) return 100;
      level = level * (w === 1 ? 0.46 + next() * 0.06 : 0.86 + next() * 0.06);
      return Math.round(level);
    });
    next(); // The run's spare draw, so the shares above stay as they are.
    return { label: `Week of ${label}`, size: total(SOURCES.map((s) => s.values[WEEKS.length - 8 + c]!)), values };
  });
}
const COHORTS = cohorts();

/* ----------------------------------------------------------------- the page */

/** A section of the page: a small heading, a quiet note, and its rails. No box: the air does the separating. */
function GrowthSection({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 content-start gap-6">
      <div className="grid gap-1">
        <h4 id={id} className="text-body text-fg">
          {title}
        </h4>
        <p className="text-small text-fg-subtle">{note}</p>
      </div>
      {children}
    </section>
  );
}

export function Growth() {
  const [hidden, setHidden] = useState<string[]>([]);
  const [range, setRange] = useState<[number, number]>([0, WEEKS.length - 1]);
  const [from, to] = range;
  const labels = WEEKS.slice(from, to + 1);
  const shown = SOURCES.filter((s) => !hidden.includes(s.name)).map((s) => ({ ...s, values: s.values.slice(from, to + 1) }));
  const signups = SOURCES.map((s) => total(s.values.slice(from, to + 1)));

  return (
    <div className="@container w-full">
      <div className="grid grid-cols-1 gap-16">
        <header className="flex flex-wrap items-center gap-3">
          <h3 className="text-h3 text-fg">Halo templates</h3>
          <Tag>Store</Tag>
          <Tag>Last 12 weeks</Tag>
        </header>

        <StatGroup>
          <Stat label="Visitors" value="64,210" change="Up 18% on the 12 weeks before" trend={<Sparkline label="Visitors per week" values={weekly(31, 4200, 0.05)} />} />
          <Stat label="Sign-ups" value={groupDigits(total(SOURCES.flatMap((s) => s.values)))} change="Up 24%" trend={<Sparkline label="Sign-ups per week" values={WEEKS.map((_, i) => total(SOURCES.map((s) => s.values[i] ?? 0)))} />} />
          <Stat label="Paid" value={2106} change="Up 9%" trend={<Sparkline label="New paid accounts per week" values={weekly(33, 150, 0.03)} />} />
          <Stat label="Week 4 retention" value={34} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} change="Down 2 points" />
        </StatGroup>

        <GrowthSection title="Sign-ups by source" note="Each week is one rail, a hue per source. Hide a source or narrow the weeks, and the colors stay with their sources.">
          <div className="grid gap-6 @min-[44rem]:grid-cols-[minmax(0,1fr)_16rem] @min-[44rem]:items-end">
            <Legend
              label="Sources"
              items={SOURCES.map((s, i) => ({ name: s.name, hue: s.hue, value: groupDigits(signups[i]!) }))}
              hidden={hidden}
              onHiddenChange={setHidden}
            />
            <RangeSlider
              label="Weeks"
              range={{ min: 0, max: WEEKS.length - 1 }}
              value={range}
              onValueChange={setRange}
              format={(i) => WEEKS[i] ?? ""}
            />
          </div>
          <StackedBarChart label="Sign-ups per week by source" labels={labels} series={shown} />
        </GrowthSection>

        <div className="grid grid-cols-1 gap-16 @min-[52rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <GrowthSection title="Funnel" note="October, from a first visit to a paid plan. One quantity, one hue.">
            <Funnel
              label="Visit to paid, October"
              steps={[
                { label: "Visited", value: 18240 },
                { label: "Signed up", value: 6930 },
                { label: "Made a site", value: 2840 },
                { label: "Paid", value: 748 },
              ]}
            />
          </GrowthSection>
          <GrowthSection title="Retention" note="The share of each signup week still active, week by week. Later weeks have less behind them.">
            <CohortGrid label="Retention by signup week" cohorts={COHORTS} average />
          </GrowthSection>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Insights (formerly the insights block) */

/*
 * Insights: a studio's inbox and build insights, in the data colors. A block: a whole screen built from the Matter UI parts,
 * to copy and make your own. Swap the sample data at the top for yours; the panels and their words stay.
 *
 * Seven raised panels, one idea each: a dot plot of reply times, a bar list of shortcuts, a mail rule, a voice pad, a
 * deploy timeline, a credits gauge and a heatmap of the credits by day. Each hue means one thing in its panel (R7), the
 * deploy stays in the quiet foreground, and Create rule is the one accent fill. Two columns when the box is wide, one
 * on a phone.
 */

/* ----------------------------------------------------------------- data */

/** A seeded generator (mulberry32), so the block draws the same data on every load and on the server. */
function Insightsseeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Reply times in minutes, spread like real ones: most within the hour, a long tail into days. */
function replyMinutes(seed: number, count: number, median: number, spread: number) {
  const next = Insightsseeded(seed);
  return Array.from({ length: count }, () => {
    const z = Math.sqrt(-2 * Math.log(Math.max(next(), 1e-9))) * Math.cos(2 * Math.PI * next());
    return Math.round(Math.min(1700, Math.max(3, median * Math.exp(spread * z))) * 10) / 10;
  });
}

const VIP = replyMinutes(21, 140, 34, 0.9);
const TEAM = [...replyMinutes(22, 270, 92, 1.1), 1980];
const REPLIES = { all: [...VIP, ...TEAM], vip: VIP, team: TEAM };
type Who = keyof typeof REPLIES;

function duration(minutes: number) {
  const t = Math.round(minutes);
  if (t < 60) return `${t} m`;
  if (t < 1440) return t % 60 ? `${Math.floor(t / 60)} h ${t % 60} m` : `${t / 60} h`;
  return `${Math.round(t / 1440)} d`;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

/** Daily credit use for three months, with the days still to come left out. */
function usage(seed: number, days: number, upTo = days) {
  const next = Insightsseeded(seed);
  return Array.from({ length: days }, (_, i) => (i < upTo ? Math.round(300 + next() * 1100 * (i % 7 < 5 ? 1 : 0.35)) : null));
}
const MONTHS = [
  { label: "August", values: usage(31, 31) },
  { label: "September", values: usage(32, 30) },
  { label: "October", values: usage(33, 31, 17) },
].map((m) => ({ ...m, total: m.values.reduce<number>((sum, v) => sum + (v ?? 0), 0).toLocaleString("en-GB") }));

const DEPLOY = [
  {
    label: "Build",
    steps: [
      { label: "Clone repository", seconds: 2, status: "done" as const },
      { label: "Restore build cache", seconds: 4, status: "done" as const },
      { label: "Run build commands", seconds: 21, status: "done" as const },
    ],
  },
  {
    label: "Deploy",
    steps: [
      { label: "Upload build output", seconds: 9, status: "done" as const },
      { label: "Assign atelier-nord.com", seconds: 2, status: "done" as const },
    ],
  },
];

/* ----------------------------------------------------------------- the panels */

/** A raised panel with a title and a tag: one idea per panel. `wide` spans both columns of the grid. */
function Panel({ title, tag, wide = false, children }: { title: string; tag: ReactNode; wide?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={"matter-raised grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6 rounded-surface p-6 max-sm:p-4" + (wide ? " @min-[56rem]:col-span-2" : "")}
    >
      <header className="flex flex-wrap items-center gap-3">
        <h3 id={id} className="text-body text-fg">
          {title}
        </h3>
        {tag}
      </header>
      {children}
    </section>
  );
}

/** A figure with its word and a change said in words, like the Stat, inside a panel. */
function Figure({ value, word, delta }: { value: string; word: string; delta: string }) {
  return (
    <div className="grid gap-1">
      <p className="flex items-baseline gap-2">
        <span className="text-h3 tabular-nums text-fg">{value}</span>
        <span className="text-small text-fg-subtle">{word}</span>
      </p>
      <p className="flex items-center gap-1.5 text-caption text-fg">
        {deltaMark(delta, "good")}
        {delta}
        <span className="sr-only">, good news</span>
      </p>
    </div>
  );
}

function ReplySpeed() {
  const [who, setWho] = useState<Who>("all");
  const values = REPLIES[who];
  const mid = useMemo(() => median(values), [values]);
  return (
    <Panel title="Reply speed" tag={<Tag>14 days</Tag>}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Figure value={duration(mid)} word="median" delta="Down 18 min on the fortnight before" />
        <Segmented
          label="Whose replies"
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
        label="Reply times, last 14 days"
        parts={[
          { name: "Within 1 h", value: values.filter((v) => v <= 60).length },
          { name: "1 to 4 h", value: values.filter((v) => v > 60 && v <= 240).length },
          { name: "4 to 24 h", value: values.filter((v) => v > 240 && v <= 1440).length },
          { name: "Over a day", value: values.filter((v) => v > 1440).length },
        ]}
        format={(count) => `${count} ${count === 1 ? "reply" : "replies"}`}
      />
    </Panel>
  );
}

function Shortcuts() {
  return (
    <Panel title="Shortcuts" tag={<Tag>This week</Tag>}>
      <Figure value="2 h 14 m" word="saved" delta="Up 18% on last week" />
      <BarList
        label="Most-used shortcuts this week"
        unit={["time", "times"]}
        hue="violet"
        items={[
          { label: "Archive", value: 412, lead: <Kbd>E</Kbd> },
          { label: "Next and previous", value: 388, lead: <><Kbd>J</Kbd><Kbd>K</Kbd></> },
          { label: "Reply", value: 164, lead: <Kbd>R</Kbd> },
        ]}
      />
      <Callout title="Try H to snooze">You snoozed thirty-one threads with the mouse this week.</Callout>
    </Panel>
  );
}

const CAUGHT = [
  { from: "Stripe", subject: "Invoice #4821 is ready" },
  { from: "Ramp", subject: "Your October invoice" },
  { from: "Brex", subject: "Your invoice is paid" },
];

function NewRule() {
  const [made, setMade] = useState(false);
  return (
    <Panel title="New rule" tag={<Tag status="neutral">{made ? "On" : "Draft"}</Tag>}>
      <div className="grid gap-4">
        <TokenInput label="Mail from" defaultValue={["@stripe.com", "ramp.com", "brex.com"]} />
        <TextField label="That says" defaultValue="invoice" />
        <p className="flex items-center gap-3 text-small text-fg">
          Goes to <Tag>Finance</Tag>
        </p>
      </div>
      <div className="grid gap-2">
        <p className="flex justify-between gap-4 text-small text-fg-subtle">
          Would catch <span className="text-caption font-normal tabular-nums text-fg">12 of the last 50</span>
        </p>
        <ul aria-label="Mail the rule would catch">
          {CAUGHT.map((m) => (
            <li key={m.from} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
              <Avatar name={m.from} size="sm" aria-hidden />
              <span className="w-16 shrink-0 text-small text-fg">{m.from}</span>
              <span className="w-0 min-w-0 flex-1 truncate text-small text-fg-subtle">{m.subject}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex justify-end gap-3">
        {/* aria-disabled, not disabled: a disabled button drops keyboard focus to the body. */}
        <Button
          variant={made ? "secondary" : "primary"}
          aria-disabled={made || undefined}
          className={made ? "cursor-default! text-fg-subtle!" : ""}
          onClick={() => setMade(true)}
        >
          {made ? "Rule created" : "Create rule"}
        </Button>
      </div>
    </Panel>
  );
}

const VOICE_DEFAULT: PadValue = { x: 30, y: 40 };
const tone = (y: number) => (y >= 70 ? "Casual" : y >= 45 ? "Warm" : y >= 25 ? "Even" : "Formal");
const words = (x: number) => 20 + 2 * x;

function YourVoice() {
  const [voice, setVoice] = useState<PadValue>({ x: 15, y: 60 });
  const greeting = voice.y >= 45 ? "Hey Maya," : "Hello Maya,";
  const signoff = voice.y >= 45 ? "Cheers, Ines" : "Best regards, Ines";
  return (
    <Panel title="Your voice" tag={<Tag>Learning</Tag>}>
      <Pad
        label="How your replies sound"
        x={{ label: "Length", min: 0, max: 100, step: 5, minLabel: "Brief", maxLabel: "Detailed" }}
        y={{ label: "Tone", min: 0, max: 100, step: 5, minLabel: "Formal", maxLabel: "Casual" }}
        value={voice}
        onValueChange={setVoice}
        defaultMark={VOICE_DEFAULT}
        formatValue={({ x, y }) => `${tone(y)}, about ${words(x)} words`}
        height={176}
      />
      <div className="grid gap-2 border-t border-line pt-4">
        <p className="text-small text-fg-subtle">Reply to Maya</p>
        <p className="text-body text-fg">
          {greeting} Friday works. I will send the forecast by the end of the day. {signoff}
        </p>
        <div className="flex items-center justify-between gap-4">
          <span className="text-caption font-normal text-fg-subtle">About {words(voice.x)} words</span>
          <Button variant="secondary" size="sm" onClick={() => setVoice(VOICE_DEFAULT)}>
            Reset
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function InsightsDeploy() {
  const total = DEPLOY.flatMap((p) => p.steps).reduce((sum, s) => sum + s.seconds, 0);
  return (
    <Panel title="Publish Halo case study" tag={<Tag status="success">Live</Tag>}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-mono text-caption font-normal text-fg-subtle">Ines · main / 7be04d1</p>
        <p className="text-h3 tabular-nums text-fg">{total}s</p>
      </div>
      <Plan label="Steps of the deploy" steps={DEPLOY.flatMap((phase) => phase.steps).map((step) => ({ label: step.label, status: step.status }))} />
    </Panel>
  );
}

function Credits() {
  return (
    <Panel title="Credits" tag={<Tag>October</Tag>}>
      <Gauge
        label="Credits left"
        value={20830}
        max={30000}
        valueText="20,830 credits"
        figure="20,830"
        caption="About 2k a day on average"
        hue="teal"
        className="mx-auto"
      />
      {/* What used them: one quantity per row, so the meters stay in the quiet foreground. */}
      <div className="grid gap-4 border-t border-line pt-4">
        <Meter label="Builds" value={5240} max={9170} valueText="5,240" />
        <Meter label="Preview links" value={2610} max={9170} valueText="2,610" />
        <Meter label="Image resizing" value={1320} max={9170} valueText="1,320" />
      </div>
    </Panel>
  );
}

/** Every day of the last three months, one row each, at a pitch where every row keeps its name and its total. */
function Usage() {
  return (
    <Panel title="Credits by month" tag={<Tag>Aug to Oct</Tag>} wide>
      <Heatmap
        label="Credits used per day, by month"
        rows={MONTHS}
        hue="teal"
        unit={["credit", "credits"]}
        columns={Array.from({ length: 31 }, (_, i) => `day ${i + 1}`)}
        cell={12}
      />
    </Panel>
  );
}

/** The panels in a grid that measures itself: two columns when it is wide, one on a phone. The heatmap spans both. */
export function Insights() {
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-1 gap-6 @min-[56rem]:grid-cols-2">
        <ReplySpeed />
        <Shortcuts />
        <NewRule />
        <YourVoice />
        <InsightsDeploy />
        <Credits />
        <Usage />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the dashboard */

export type DashboardProps = {
  /** Starts every landmark's name ("Studio navigation", "Studio recent deploys"). Change it when two dashboards share a page. */
  label?: string;
  /** The window's height, passed to AppShell. Set it when the dashboard sits in a box shorter than the viewport. */
  viewportHeight?: string;
  /** Depth only: the heading level of the studio's title. Use "h1" when it is the page. */
  headingAs?: "h1" | "h2";
  /** Depth only: what sits at the top right of the studio, such as the world switcher. */
  topActions?: ReactNode;
  className?: string;
};

/** The studio's dashboard. Depth draws what its agents spend, brushed by hand; Matte draws what needs you and one number; every other world draws the deploy dashboard. */
export function Dashboard(props: DashboardProps) {
  const Body = byWorld(useMaterial(), { press: PressDashboard, device: DashboardDeviceBody, flat: DashboardFlatBody, matte: DashboardMatteBody, rack: DashboardRackBody });
  return <Body {...props} />;
}
