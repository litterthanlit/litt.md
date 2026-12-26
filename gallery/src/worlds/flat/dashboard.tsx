/**
 * Dashboard, the Flat (Depth) body: what the studio's agents spend, as four views in one app shell. The brush on the
 * chart is the one control that matters: drag it and the figure, the facts, the models and the agents all recount.
 *
 * - Overview. Loud: the spend, once, over its own chart. Under it four quiet facts, the models as one bar of shades, and
 *   the agents as rows, each marked by its own glyph and colour. Nothing else on the page is coloured.
 * - Models. One table, so four models compare without opening anything.
 * - Budgets. Loud: what is left. The cap is a slider, and Save shows only once it has moved.
 * - Invoices. A list; a month opens to its own page and Back returns to it.
 *
 * Every figure is counted from DAILY and the weights at the top of the file, so parts always add up to their total and
 * no figure is typed twice. Replace those with your billing's.
 */
import type { DashboardProps } from "@/blocks/dashboard";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentMark, type AgentId } from "@/components/agent-mark";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Details, DetailsItem } from "@/components/details";
import { Distribution } from "@/components/distribution";
import { ChartBarIcon, ChartLineIcon, ChevronLeftIcon, CreditCardIcon, DownloadIcon, SlidersIcon, WarningIcon } from "@/components/icons";
import { List } from "@/components/list";
import { RangeChart } from "@/components/range-chart";
import { Segmented } from "@/components/segmented";
import { Slider } from "@/components/slider";
import { Sparkline } from "@/components/sparkline";
import { RollingNumber } from "@/components/stat";
import { Switch } from "@/components/switch";
import { Table, type TableColumn, type TableSort } from "@/components/table";
import { toast, Toaster } from "@/components/toast";

/* ----------------------------------------------------------------- data */

/** The last thirty days' spend in dollars, oldest first, with the release in its third week. */
const LAST_30 = [21, 24, 19, 22, 26, 15, 14, 25, 28, 31, 29, 34, 18, 17, 39, 44, 41, 37, 35, 20, 19, 32, 30, 29, 26, 28, 22, 23, 35, 33];

/** The day DAILY starts, and the days before LAST_30: a steady climb, quieter at weekends. */
const START = Date.UTC(2026, 4, 1);
const EARLIER = Array.from({ length: 178 }, (_, i) => {
  const weekend = [0, 6].includes(new Date(START + i * 86_400_000).getUTCDay());
  return Math.round((weekend ? 12 : 21) + i / 14 + ((i * 7) % 11) - 5);
});
const DAILY = [...EARLIER, ...LAST_30];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = DAILY.map((spend, i) => {
  const at = new Date(START + i * 86_400_000);
  const day = at.getUTCDate();
  return { spend, day, month: at.getUTCMonth(), label: `${day} ${MONTHS[at.getUTCMonth()].slice(0, 3)}` };
});
const TODAY = DAYS[DAYS.length - 1];
/** The release, in LAST_30. The month names its stretches; a week has none, and in a quarter they are too narrow to name. */
const RELEASE = [
  { label: "Before the release", start: 0 },
  { label: "Release week", start: 14 },
  { label: "Since", start: 21 },
];

/** How a dollar of spend divides: `spend`, `tokens` and `runs` are weights, so any units do. */
type Weights = { spend: number; tokens: number; runs: number };

const MODELS: (Weights & { id: string; name: string; job: string; cached: number; typical: string; slowest: string; input: string; output: string; weeks: number[] })[] = [
  { id: "opus", name: "Claude Opus 5.6", job: "Plans and architecture", spend: 359, tokens: 42.8, runs: 2040, cached: 68, typical: "2.1 s", slowest: "4.6 s", input: "$4", output: "$20", weeks: [18, 22, 20, 26, 24, 31, 29, 34, 32, 30, 28, 33] },
  { id: "sonnet", name: "Claude Sonnet 5.6", job: "Reviews and interface work", spend: 294, tokens: 58.4, runs: 1710, cached: 71, typical: "1.2 s", slowest: "2.4 s", input: "$2", output: "$10", weeks: [24, 23, 28, 26, 30, 35, 33, 38, 36, 40, 39, 42] },
  { id: "haiku", name: "Claude Haiku 5.5", job: "Sweeps and triage", spend: 114, tokens: 28.1, runs: 842, cached: 54, typical: "0.4 s", slowest: "0.9 s", input: "From $0.10", output: "From $0.50", weeks: [11, 14, 13, 15, 19, 17, 20, 18, 21, 23, 22, 25] },
  { id: "index", name: "Context index", job: "Finding files and docs", spend: 49, tokens: 13.3, runs: 220, cached: 82, typical: "0.2 s", slowest: "0.4 s", input: "$0.10", output: "None", weeks: [6, 7, 7, 8, 9, 8, 8, 9, 10, 9, 9, 10] },
];

const AGENTS: (Weights & { id: AgentId; name: string; job: string; cached: number })[] = [
  { id: "vesper", name: "Vesper", job: "Reviews pull requests", spend: 368, tokens: 64.2, runs: 2140, cached: 73 },
  { id: "oriel", name: "Oriel", job: "Keeps design tokens in step", spend: 214, tokens: 34.8, runs: 1120, cached: 67 },
  { id: "rill", name: "Rill", job: "Triages issues", spend: 146, tokens: 28.4, runs: 980, cached: 62 },
  { id: "moss", name: "Moss", job: "Writes the nightly digest", spend: 88, tokens: 15.2, runs: 572, cached: 59 },
];

const SAVED_CAP = 1200;
const ROUTING_SAVES = 0.12; // the share of the month's forecast that sending audits to the small model takes off

/* ----------------------------------------------------------------- counting */

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const usd = (value: number) => `$${value.toLocaleString("en-US")}`;
const count = (value: number) => value.toLocaleString("en-US");
/** Tokens are counted in tenths of a million, so they stay whole numbers until they are written. */
const millions = (tenths: number) => `${(tenths / 10).toFixed(1)}M`;
const MONEY: Intl.NumberFormatOptions = { style: "currency", currency: "USD", maximumFractionDigits: 0 };

/** A stretch of spend, with the tokens and the runs it bought. */
const readingOf = (spend: number): Weights => ({ spend, tokens: Math.round(spend * 1.7475), runs: Math.round(spend * 5.897) });

/** Divides a whole number by weight into whole numbers that add up to it: the largest remainders take what rounding left. */
function split(total: number, weights: readonly number[]): number[] {
  const all = sum(weights);
  const exact = weights.map((w) => (total * w) / all);
  const parts = exact.map(Math.floor);
  const byRemainder = exact.map((_, i) => i).sort((a, b) => exact[b] - parts[b] - (exact[a] - parts[a]));
  for (const i of byRemainder.slice(0, total - sum(parts))) parts[i] += 1;
  return parts;
}

/** Each model's or agent's part of a reading. */
function shareOut<T extends Weights>(rows: readonly T[], reading: Weights): T[] {
  const parts = { spend: split(reading.spend, rows.map((r) => r.spend)), tokens: split(reading.tokens, rows.map((r) => r.tokens)), runs: split(reading.runs, rows.map((r) => r.runs)) };
  return rows.map((row, i) => ({ ...row, spend: parts.spend[i], tokens: parts.tokens[i], runs: parts.runs[i] }));
}

/** The share of tokens read from cache, over all the models. */
const CACHED = Math.round(sum(MODELS.map((m) => m.cached * m.tokens)) / sum(MODELS.map((m) => m.tokens)));

/** One invoice per calendar month, newest first. The month that holds today is still open. */
const INVOICES = [...new Set(DAYS.map((d) => d.month))].reverse().map((month) => {
  const last = new Date(Date.UTC(2026, month + 1, 0)).getUTCDate();
  const open = month === TODAY.month;
  return {
    id: `INV-2026-${String(month + 1).padStart(2, "0")}`,
    title: `${MONTHS[month]} 2026`,
    line: `${open ? "Open until" : "Paid"} ${last} ${MONTHS[month]}`,
    total: sum(DAYS.filter((d) => d.month === month).map((d) => d.spend)),
  };
});
type Invoice = (typeof INVOICES)[number];

/** Saves rows as a CSV file. The browser says the download happened, so the page does not. */
function saveCsv(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

/* ----------------------------------------------------------------- pieces */

/** One level under the screen's title. */
type Sub = "h2" | "h3";

/** A small grey label over a section, with its quiet action at the end of the line. */
function Section({ title, level: Level, action, children }: { title: string; level: Sub; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid min-w-0 gap-3">
      <div className="flex min-h-control-sm items-center justify-between gap-4">
        <Level className="text-small font-normal text-fg-subtle">{title}</Level>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A name with what it does in grey under it: the first column of every table here. */
function Named({ name, job, mark }: { name: string; job: string; mark?: ReactNode }) {
  return (
    <span className="flex items-center gap-3">
      {mark}
      <span className="grid min-w-0">
        <span>{name}</span>
        <span className="text-small font-normal text-fg-subtle">{job}</span>
      </span>
    </span>
  );
}

/** Spend comes first, because on a phone the rest scrolls. */
const USED: TableColumn<Weights & { id: string; cached: number }>[] = [
  { id: "spend", label: "Spend", numeric: true, sortable: true, cell: (r) => usd(r.spend) },
  { id: "runs", label: "Runs", numeric: true, sortable: true, cell: (r) => count(r.runs) },
  { id: "tokens", label: "Tokens", numeric: true, sortable: true, cell: (r) => millions(r.tokens) },
  { id: "cached", label: "From cache", numeric: true, sortable: true, cell: (r) => `${r.cached}%` },
];

/* ----------------------------------------------------------------- the views */

const WINDOWS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
] as const;
type Span = (typeof WINDOWS)[number]["value"];

/** The words under the bars: every day of a week, every Monday of a month, the first of each month of a quarter. */
const AXIS: Record<Span, (d: (typeof DAYS)[number], i: number) => boolean> = {
  "7": () => true,
  "30": (_, i) => i % 7 === 0 && i < 28,
  "90": (d) => d.day === 1,
};

function Overview({ sub }: { sub: Sub }) {
  const [span, setSpan] = useState<Span>("30");
  const [brushed, setBrushed] = useState<[number, number] | null>(null);
  const [sort, setSort] = useState<TableSort | null>({ column: "spend", direction: "descending" });

  const size = Number(span);
  const start = DAYS.length - size;
  const days = DAYS.slice(start);
  const range = brushed ?? [0, size - 1];
  const inRange = days.slice(range[0], range[1] + 1);
  const reading = readingOf(sum(inRange.map((d) => d.spend)));
  const change = sum(days.map((d) => d.spend)) - sum(DAYS.slice(start - size, start).map((d) => d.spend));

  const agents = shareOut(AGENTS, reading);
  if (sort) {
    const by = sort.column as keyof Weights;
    agents.sort((a, b) => (a[by] - b[by]) * (sort.direction === "ascending" ? 1 : -1));
  }

  const facts = [
    { label: "A day", value: usd(Math.round(reading.spend / inRange.length)) },
    { label: "Runs", value: count(reading.runs) },
    { label: "Tokens", value: millions(reading.tokens) },
    { label: "From cache", value: `${CACHED}%` },
  ];

  return (
    <div className="grid min-w-0 gap-14">
      <div className="grid min-w-0 gap-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-body text-fg-muted">
            Agents spent {change === 0 ? "the same as" : `${usd(Math.abs(change))} ${change < 0 ? "less" : "more"} than`} in the {size} days before.
          </p>
          <Segmented
            label="Days shown"
            value={span}
            onValueChange={(next) => {
              setSpan(next);
              setBrushed(null);
            }}
            options={[...WINDOWS]}
          />
        </div>
        <RangeChart
          label="Spend"
          bars={days.map((d) => ({ label: d.label, value: d.spend }))}
          segments={span === "30" ? RELEASE : undefined}
          axis={days.flatMap((d, i) => (AXIS[span](d, i) ? [{ at: i, label: d.label }] : []))}
          value={range}
          onValueChange={setBrushed}
          format={MONEY}
          locale="en-US"
          height={144}
          className="[--type-display-size:var(--type-figure-lg-size)] [--type-display-leading:1.1]"
        />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="grid content-start gap-0.5">
              <dt className="text-small text-fg-subtle">{f.label}</dt>
              <dd className="m-0 text-body font-title tabular-nums text-fg">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The spend is this view's one large figure, so the biggest share steps down to the title size. */}
      <Distribution
        label="By model"
        parts={shareOut(MODELS, reading).map((m) => ({ name: m.name, value: m.spend }))}
        format={usd}
        className="[--type-figure-leading:var(--type-h4-leading)] [--type-figure-lg-size:var(--type-h4-size)] [--type-figure-tracking:var(--type-h4-tracking)] [--type-figure-weight:var(--weight-title)]"
      />

      <Section
        title="By agent"
        level={sub}
        action={
          <Button
            variant="ghost"
            size="sm"
            icon={<DownloadIcon />}
            onClick={() => saveCsv("spend.csv", [["Day", "Spend (USD)"], ...inRange.map((d) => [d.label, d.spend])])}
          >
            Export days
          </Button>
        }
      >
        <Table
          aria-label="Spend by agent"
          columns={[{ id: "agent", label: "Agent", cell: (a) => <Named name={a.name} job={a.job} mark={<AgentMark agent={a.id} size={28} decorative />} /> }, ...(USED as TableColumn<(typeof agents)[number]>[])]}
          rows={agents}
          sort={sort}
          onSortChange={setSort}
        />
      </Section>
    </div>
  );
}

function Models() {
  return (
    <div className="grid min-w-0 gap-4">
      <Table
        aria-label="Models compared"
        columns={[
          { id: "model", label: "Model", cell: (m) => <Named name={m.name} job={m.job} /> },
          { id: "weeks", label: "Twelve weeks", cell: (m) => <Sparkline label={`${m.name}, spend each week for twelve weeks`} values={m.weeks} hue="blue" height={28} formatValue={usd} className="w-24" /> },
          { id: "typical", label: "Typical wait", numeric: true, cell: (m) => m.typical },
          { id: "slowest", label: "Slowest", numeric: true, cell: (m) => m.slowest },
          { id: "cached", label: "From cache", numeric: true, cell: (m) => `${m.cached}%` },
          { id: "input", label: "Input", numeric: true, cell: (m) => m.input },
          { id: "output", label: "Output", numeric: true, cell: (m) => m.output },
        ]}
        rows={MODELS}
      />
      <p className="px-4 text-small text-fg-subtle">Input and output are prices for a million tokens.</p>
    </div>
  );
}

function Budgets({ sub, saved, onSave }: { sub: Sub; saved: number; onSave: (cap: number) => void }) {
  const [cap, setCap] = useState(saved);
  const [warn, setWarn] = useState(true);
  const [pause, setPause] = useState(true);
  const [route, setRoute] = useState(true);
  /* An Undo in the toast changes the saved cap from outside, so the slider follows it. */
  useEffect(() => setCap(saved), [saved]);

  const spent = INVOICES[0].total;
  const last = new Date(Date.UTC(2026, TODAY.month + 1, 0)).getUTCDate();
  const steady = Math.round((spent / TODAY.day) * last);
  const saving = Math.round(steady * ROUTING_SAVES);
  const forecast = route ? steady : steady + saving;
  const left = cap - spent;
  const over = forecast - cap;

  return (
    <div className="grid max-w-lg min-w-0 gap-6">
      <div className="grid gap-8">
        <div className="grid gap-1">
          <p className="text-small text-fg-subtle">{left < 0 ? "Over the cap by" : "Left this month"}</p>
          <p className="text-figure-lg tabular-nums text-fg">
            <RollingNumber value={Math.abs(left)} locale="en-US" format={MONEY} />
          </p>
          <p className="flex items-baseline gap-1.5 text-body text-fg-muted">
            {over > 0 && <WarningIcon size={14} aria-hidden="true" className="shrink-0 translate-y-0.5 text-warning-mark forced-colors:text-[CanvasText]" />}
            <span className={over > 0 ? "text-fg" : ""}>
              {usd(spent)} spent, on course for {usd(forecast)}
              {over > 0 ? `, ${usd(over)} over the cap.` : "."}
            </span>
          </p>
        </div>
        <div className="grid gap-3">
          <Slider label="Monthly cap" value={cap} onValueChange={setCap} range={{ min: 500, max: 2000, step: 50 }} format={usd} />
          <div className="flex min-h-control-md items-center justify-end gap-2">
            {cap !== saved && (
              <>
                <Button variant="ghost" onClick={() => setCap(saved)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    onSave(cap);
                    toast({ message: `Cap set to ${usd(cap)} a month`, action: { label: "Undo", keys: "⌘Z", onClick: () => onSave(saved) } });
                  }}
                >
                  Save cap
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
      <Section title="As it runs low" level={sub}>
        <Switch label="Tell #ops at 75%" description="Posts the day's spend to Slack." checked={warn} onCheckedChange={setWarn} />
        <Switch label="Pause background work at 90%" description="Chats keep running." checked={pause} onCheckedChange={setPause} />
        <Switch label="Send nightly audits to Claude Haiku 5.5" description={`Takes about ${usd(saving)} off the month.`} checked={route} onCheckedChange={setRoute} />
      </Section>
    </div>
  );
}

function InvoicePage({ invoice }: { invoice: Invoice }) {
  const lines = shareOut(MODELS, readingOf(invoice.total));
  return (
    <div className="grid min-w-0 gap-10">
      <div className="grid gap-1">
        <p className="text-figure-lg tabular-nums text-fg">{usd(invoice.total)}</p>
        <p className="text-body text-fg-muted">{invoice.line}</p>
      </div>
      <Table
        aria-label={`${invoice.title}, by model`}
        columns={[{ id: "model", label: "Model", cell: (m) => <Named name={m.name} job={m.job} /> }, ...(USED.map((c) => ({ ...c, sortable: false })) as TableColumn<(typeof lines)[number]>[])]}
        rows={lines}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Details bare as="div" className="min-w-0 flex-1 basis-64">
          <DetailsItem label="Invoice number" mono copy={invoice.id}>
            {invoice.id}
          </DetailsItem>
        </Details>
        <Button icon={<DownloadIcon />} onClick={() => saveCsv(`${invoice.id}.csv`, [["Model", "Runs", "Tokens (millions)", "Spend (USD)"], ...lines.map((m) => [m.name, m.runs, m.tokens / 10, m.spend])])}>
          Download CSV
        </Button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- the screen */

const VIEWS = [
  { id: "overview", label: "Overview", icon: <ChartBarIcon /> },
  { id: "models", label: "Models", icon: <ChartLineIcon /> },
  { id: "budgets", label: "Budgets", icon: <SlidersIcon /> },
  { id: "invoices", label: "Invoices", icon: <CreditCardIcon /> },
] as const;
type View = (typeof VIEWS)[number]["id"];

/** Depth: what the studio's agents spend, brushed by hand, with the models, the cap and the invoices one press away. */
export function DashboardFlatBody({ label = "Studio", headingAs: Heading = "h2", topActions, viewportHeight, className = "" }: DashboardProps) {
  const [view, setView] = useState<View>("overview");
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [cap, setCap] = useState(SAVED_CAP);
  const sub: Sub = Heading === "h1" ? "h2" : "h3";
  const invoice = view === "invoices" ? INVOICES.find((i) => i.id === invoiceId) : undefined;

  /* Opening an invoice and going back both take away the button that was pressed, so the title takes the focus. */
  const title = useRef<HTMLHeadingElement>(null);
  const turnTo = (id: string | null) => {
    setInvoiceId(id);
    requestAnimationFrame(() => title.current?.focus());
  };

  return (
    <Toaster>
      <AppShell
        className={"bg-surface-1 text-fg " + className}
        viewportHeight={viewportHeight}
        wordmark="matter studio"
        nav={
          <SidebarNav label={`${label} navigation`}>
            {VIEWS.map((v) => (
              <SidebarLink
                key={v.id}
                as="button"
                type="button"
                icon={v.icon}
                current={view === v.id}
                onClick={() => {
                  setView(v.id);
                  setInvoiceId(null);
                }}
              >
                {v.label}
              </SidebarLink>
            ))}
          </SidebarNav>
        }
      >
        <div data-body="flat" className="mx-auto grid w-full max-w-4xl min-w-0 content-start gap-8 pb-8">
          <header className="flex min-h-control-sm flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-1">
              {invoice && <Button variant="ghost" size="sm" icon={<ChevronLeftIcon />} aria-label="All invoices" onClick={() => turnTo(null)} className="-ml-2" />}
              <Heading ref={title} tabIndex={-1} className="truncate text-h4 text-fg outline-none">
                {invoice ? invoice.title : VIEWS.find((v) => v.id === view)!.label}
              </Heading>
            </div>
            {topActions && <div className="flex shrink-0 items-center gap-1">{topActions}</div>}
          </header>
          {view === "overview" && <Overview sub={sub} />}
          {view === "models" && <Models />}
          {view === "budgets" && <Budgets sub={sub} saved={cap} onSave={setCap} />}
          {view === "invoices" &&
            (invoice ? (
              <InvoicePage invoice={invoice} />
            ) : (
              /* A row's fill starts 16px before its words, so the list hangs out by that much and the words keep the page's edge. */
              <div className="-mx-4">
                <List label="Invoices" items={INVOICES.map((i) => ({ id: i.id, title: i.title, line: i.line, value: usd(i.total) }))} onOpen={(i) => turnTo(i.id)} />
              </div>
            ))}
        </div>
      </AppShell>
    </Toaster>
  );
}
