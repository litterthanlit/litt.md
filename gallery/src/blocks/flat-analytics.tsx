/**
 * FlatAnalytics: a full-bleed Flat usage & analytics studio on pure white paper with a whisper-soft left rail.
 *
 * Rules (Matter UI, Flat):
 * - Ground, then paper: pure white main surface (`bg-surface-1`), whisper-soft sidebar (`bg-surface-2`), 1px hairlines
 *   (`border-line`), 8px control radii (`rounded-[calc(var(--radius-surface)-8px)]`), color only on data and inside
 *   pure-white bordered icon tiles (zero duotone, zero status dots).
 * - One hero working surface: an interactive brushed RangeChart live-linked to standing RollingNumber KPIs, a pure-2D
 *   segmented model mix bar (click any model to filter the whole view), and a sortable workspace spend breakdown.
 * - Four focused views: Overview, Models (with Sparkline trends and token splits), Budgets (live Slider spend cap +
 *   guardrail Switches + AgentUsage), and Invoices (expandable itemized receipts + copyable invoice IDs).
 * - Reduced motion lands every figure, bar, and drawer immediately in one frame.
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { AgentUsage, type UsageWindow } from "@/components/agent-usage";
import {
  ChartBarIcon,
  ChartLineIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  CreditCardIcon,
  DownloadIcon,
  MenuIcon,
  ShieldIcon,
  SlidersIcon,
  StatusDot,
  WarningIcon,
  XIcon,
} from "@/components/icons";
import { RangeChart, type RangeChartBar, type RangeChartSegment, type RangeChartTick } from "@/components/range-chart";
import { RollingNumber } from "@/components/rolling-number";
import { Slider } from "@/components/slider";
import { Sparkline, type SparklineHue } from "@/components/sparkline";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { useExit, useMotionDial, useStagger, useTransition } from "@/motion";

type SectionId = "overview" | "models" | "budgets" | "invoices";
type WindowKey = "7d" | "30d" | "90d";
type MetricMode = "spend" | "tokens";
type SortKey = "cost" | "tokens" | "runs";

type ModelSpec = {
  id: string;
  name: string;
  family: string;
  share: number;
  hue: SparklineHue;
  barClass: string;
  p50: string;
  p95: string;
  cachePct: number;
  inputRate: string;
  outputRate: string;
  split: { input: number; cached: number; output: number };
  trend: number[];
};

type WorkspaceSpend = {
  id: string;
  name: string;
  detail: string;
  brand: ToolBrand;
  runs: number;
  tokensM: number;
  cachePct: number;
  cost: number;
  modelShares: Record<string, number>;
};

type InvoiceEntry = {
  id: string;
  period: string;
  issued: string;
  status: "Current" | "Paid";
  total: number;
  tokensM: number;
  runs: number;
  lines: { label: string; usage: string; amount: number }[];
};

const NAV_ITEMS: { id: SectionId; label: string; icon: "overview" | "models" | "budgets" | "invoices" }[] = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "models", label: "Models", icon: "models" },
  { id: "budgets", label: "Budgets", icon: "budgets" },
  { id: "invoices", label: "Invoices", icon: "invoices" },
];

const WINDOWS: { id: WindowKey; label: string; scale: number; priorDelta: string }[] = [
  { id: "7d", label: "7d", scale: 0.27, priorDelta: "−6% vs prior" },
  { id: "30d", label: "30d", scale: 1, priorDelta: "−8% vs prior" },
  { id: "90d", label: "90d", scale: 2.75, priorDelta: "+14% vs prior" },
];

const MODELS: ModelSpec[] = [
  {
    id: "opus",
    name: "Claude Opus",
    family: "Deep planning & architecture",
    share: 0.44,
    hue: "blue",
    barClass: "bg-data-blue",
    p50: "2.1s",
    p95: "4.6s",
    cachePct: 68,
    inputRate: "$15 / 1M",
    outputRate: "$75 / 1M",
    split: { input: 24, cached: 58, output: 18 },
    trend: [18, 22, 20, 26, 24, 31, 29, 34, 32, 30, 28, 33],
  },
  {
    id: "sonnet",
    name: "Claude Sonnet",
    family: "Code review, diffs & UI edits",
    share: 0.36,
    hue: "teal",
    barClass: "bg-data-teal",
    p50: "1.2s",
    p95: "2.4s",
    cachePct: 71,
    inputRate: "$3 / 1M",
    outputRate: "$15 / 1M",
    split: { input: 20, cached: 64, output: 16 },
    trend: [24, 23, 28, 26, 30, 35, 33, 38, 36, 40, 39, 42],
  },
  {
    id: "haiku",
    name: "Claude Haiku",
    family: "Sweeps, triage & linting",
    share: 0.14,
    hue: "sky",
    barClass: "bg-data-sky",
    p50: "0.4s",
    p95: "0.9s",
    cachePct: 54,
    inputRate: "$0.80 / 1M",
    outputRate: "$4 / 1M",
    split: { input: 36, cached: 46, output: 18 },
    trend: [11, 14, 13, 15, 19, 17, 20, 18, 21, 23, 22, 25],
  },
  {
    id: "embed",
    name: "Context index",
    family: "Repo & docs embeddings",
    share: 0.06,
    hue: "violet",
    barClass: "bg-data-violet",
    p50: "0.2s",
    p95: "0.4s",
    cachePct: 82,
    inputRate: "$0.10 / 1M",
    outputRate: "—",
    split: { input: 18, cached: 82, output: 0 },
    trend: [6, 7, 7, 8, 9, 8, 8, 9, 10, 9, 9, 10],
  },
];

/* 30-day realistic studio spend series ($) with a clean bump around the v0.7 launch. */
const DAILY_30: { label: string; spend: number; tokensK: number }[] = [
  { label: "Nov 3", spend: 21, tokensK: 3680 },
  { label: "Nov 4", spend: 24, tokensK: 4120 },
  { label: "Nov 5", spend: 19, tokensK: 3340 },
  { label: "Nov 6", spend: 22, tokensK: 3890 },
  { label: "Nov 7", spend: 26, tokensK: 4510 },
  { label: "Nov 8", spend: 15, tokensK: 2640 },
  { label: "Nov 9", spend: 14, tokensK: 2420 },
  { label: "Nov 10", spend: 25, tokensK: 4380 },
  { label: "Nov 11", spend: 28, tokensK: 4920 },
  { label: "Nov 12", spend: 31, tokensK: 5420 },
  { label: "Nov 13", spend: 29, tokensK: 5080 },
  { label: "Nov 14", spend: 34, tokensK: 5940 },
  { label: "Nov 15", spend: 18, tokensK: 3150 },
  { label: "Nov 16", spend: 17, tokensK: 2980 },
  { label: "Nov 17", spend: 39, tokensK: 6820 },
  { label: "Nov 18", spend: 44, tokensK: 7690 },
  { label: "Nov 19", spend: 41, tokensK: 7180 },
  { label: "Nov 20", spend: 37, tokensK: 6470 },
  { label: "Nov 21", spend: 35, tokensK: 6120 },
  { label: "Nov 22", spend: 20, tokensK: 3510 },
  { label: "Nov 23", spend: 19, tokensK: 3320 },
  { label: "Nov 24", spend: 32, tokensK: 5600 },
  { label: "Nov 25", spend: 30, tokensK: 5240 },
  { label: "Nov 26", spend: 29, tokensK: 5080 },
  { label: "Nov 27", spend: 26, tokensK: 4550 },
  { label: "Nov 28", spend: 28, tokensK: 4890 },
  { label: "Nov 29", spend: 22, tokensK: 3850 },
  { label: "Nov 30", spend: 23, tokensK: 4020 },
  { label: "Dec 1", spend: 35, tokensK: 6120 },
  { label: "Dec 2", spend: 33, tokensK: 5770 },
];

const WORKSPACES: WorkspaceSpend[] = [
  {
    id: "ws-github",
    name: "PR review & diff studio",
    detail: "litterthanlit/matter-ui · automated reviews & checks",
    brand: "github",
    runs: 2140,
    tokensM: 64.2,
    cachePct: 72,
    cost: 368,
    modelShares: { opus: 0.42, sonnet: 0.46, haiku: 0.08, embed: 0.04 },
  },
  {
    id: "ws-figma",
    name: "Design token sync",
    detail: "Figma frames, contrast & component specs",
    brand: "figma",
    runs: 1120,
    tokensM: 34.8,
    cachePct: 66,
    cost: 214,
    modelShares: { opus: 0.56, sonnet: 0.28, haiku: 0.1, embed: 0.06 },
  },
  {
    id: "ws-linear",
    name: "Issue triage & roadmap",
    detail: "Release 0.7 milestone grooming & summaries",
    brand: "linear",
    runs: 980,
    tokensM: 28.4,
    cachePct: 61,
    cost: 146,
    modelShares: { opus: 0.34, sonnet: 0.34, haiku: 0.24, embed: 0.08 },
  },
  {
    id: "ws-slack",
    name: "Ops & deploy digests",
    detail: "#design-reviews & nightly audit notes",
    brand: "slack",
    runs: 572,
    tokensM: 15.2,
    cachePct: 58,
    cost: 88,
    modelShares: { opus: 0.22, sonnet: 0.3, haiku: 0.38, embed: 0.1 },
  },
];

const INVOICES: InvoiceEntry[] = [
  {
    id: "INV-2026-12",
    period: "Dec 2026 (in progress)",
    issued: "Closes Dec 31",
    status: "Current",
    total: 816,
    tokensM: 142.6,
    runs: 4812,
    lines: [
      { label: "Claude Opus · 42.8M tokens (68% cached)", usage: "2,040 runs", amount: 359 },
      { label: "Claude Sonnet · 58.4M tokens (71% cached)", usage: "1,710 runs", amount: 294 },
      { label: "Claude Haiku · 28.1M tokens (54% cached)", usage: "842 runs", amount: 114 },
      { label: "Context index · 13.3M embeddings", usage: "220 runs", amount: 49 },
    ],
  },
  {
    id: "INV-2026-11",
    period: "Nov 2026",
    issued: "Paid Nov 30",
    status: "Paid",
    total: 891,
    tokensM: 156.2,
    runs: 5204,
    lines: [
      { label: "Claude Opus · 48.1M tokens (64% cached)", usage: "2,210 runs", amount: 404 },
      { label: "Claude Sonnet · 62.0M tokens (69% cached)", usage: "1,890 runs", amount: 312 },
      { label: "Claude Haiku · 31.4M tokens (51% cached)", usage: "894 runs", amount: 124 },
      { label: "Context index · 14.7M embeddings", usage: "210 runs", amount: 51 },
    ],
  },
  {
    id: "INV-2026-10",
    period: "Oct 2026",
    issued: "Paid Oct 31",
    status: "Paid",
    total: 742,
    tokensM: 128.4,
    runs: 4190,
    lines: [
      { label: "Claude Opus · 37.6M tokens (62% cached)", usage: "1,780 runs", amount: 326 },
      { label: "Claude Sonnet · 52.8M tokens (67% cached)", usage: "1,520 runs", amount: 268 },
      { label: "Claude Haiku · 25.9M tokens (50% cached)", usage: "702 runs", amount: 104 },
      { label: "Context index · 12.1M embeddings", usage: "188 runs", amount: 44 },
    ],
  },
  {
    id: "INV-2026-09",
    period: "Sep 2026",
    issued: "Paid Sep 30",
    status: "Paid",
    total: 668,
    tokensM: 114.9,
    runs: 3740,
    lines: [
      { label: "Claude Opus · 33.4M tokens (60% cached)", usage: "1,560 runs", amount: 294 },
      { label: "Claude Sonnet · 47.2M tokens (65% cached)", usage: "1,380 runs", amount: 240 },
      { label: "Claude Haiku · 23.1M tokens (49% cached)", usage: "620 runs", amount: 94 },
      { label: "Context index · 11.2M embeddings", usage: "180 runs", amount: 40 },
    ],
  },
];

function NavGlyph({ icon }: { icon: "overview" | "models" | "budgets" | "invoices" }) {
  if (icon === "overview") return <ChartBarIcon size={14} />;
  if (icon === "models") return <ChartLineIcon size={14} />;
  if (icon === "budgets") return <SlidersIcon size={14} />;
  return <CreditCardIcon size={14} />;
}

export type FlatAnalyticsProps = {
  /** Heading level for the section title so gallery pages render one h1. */
  headingAs?: "h1" | "h2";
  /** Optional navigation/theme controls rendered on the right of the top bar. */
  topActions?: ReactNode;
  className?: string;
};

/** Full-bleed Flat usage & analytics studio: brushed RangeChart, standing RollingNumber KPIs, model mix, budgets, and invoices. */
export function FlatAnalytics({ headingAs = "h2", topActions, className = "" }: FlatAnalyticsProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const expressive = useTransition("expressive");
  const exit = useExit("responsive");
  const stagger = useStagger();

  const [section, setSection] = useState<SectionId>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [windowKey, setWindowKey] = useState<WindowKey>("30d");
  const [metric, setMetric] = useState<MetricMode>("spend");
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [hoveredModel, setHoveredModel] = useState<string | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredWorkspace, setHoveredWorkspace] = useState<string | null>(null);
  const [hoveredSplit, setHoveredSplit] = useState<"input" | "cached" | "output" | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>("cost");

  /* Brushed RangeChart selection; null means full window. */
  const [customRange, setCustomRange] = useState<[number, number] | null>(null);

  /* Budgets interactive controls */
  const [monthlyCap, setMonthlyCap] = useState(1200);
  const [alert75, setAlert75] = useState(true);
  const [pause90, setPause90] = useState(true);
  const [autoHaiku, setAutoHaiku] = useState(true);

  /* Invoices expandable receipt + copy feedback */
  const [openInvoiceId, setOpenInvoiceId] = useState<string | null>(null);
  const [openModelId, setOpenModelId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeWindow = WINDOWS.find((w) => w.id === windowKey) ?? WINDOWS[1];
  const activeModelObj = MODELS.find((m) => m.id === selectedModel) ?? null;

  /* Build RangeChart bars for the active window & model filter. */
  const series = useMemo(() => {
    const base = windowKey === "7d" ? DAILY_30.slice(-7) : DAILY_30;
    const mult = (windowKey === "90d" ? 2.75 : 1) * (activeModelObj ? activeModelObj.share : 1);
    return base.map((pt, idx) => ({
      label: windowKey === "90d" ? `W${Math.floor(idx / 2) + 1}·${(idx % 2) + 1}` : pt.label,
      spend: Math.max(1, Math.round(pt.spend * mult)),
      tokensK: Math.max(50, Math.round(pt.tokensK * mult)),
    }));
  }, [windowKey, activeModelObj]);

  const defaultRange: [number, number] = [0, Math.max(0, series.length - 1)];
  const activeRange: [number, number] = useMemo(() => {
    if (!customRange) return defaultRange;
    const maxIdx = Math.max(0, series.length - 1);
    const a = Math.max(0, Math.min(maxIdx, customRange[0]));
    const b = Math.max(a, Math.min(maxIdx, customRange[1]));
    return [a, b];
  }, [customRange, series.length]);

  const isBrushed = activeRange[0] > 0 || activeRange[1] < series.length - 1;

  const chartBars: RangeChartBar[] = useMemo(
    () =>
      series.map((pt) => ({
        label: pt.label,
        value: metric === "spend" ? pt.spend : Math.round(pt.tokensK / 100) / 10,
      })),
    [series, metric],
  );

  const chartSegments: RangeChartSegment[] | undefined = useMemo(() => {
    if (windowKey === "7d") return undefined;
    return [
      { label: "Baseline", start: 0 },
      { label: "v0.7 launch", start: 14 },
      { label: "Current", start: 21 },
    ];
  }, [windowKey]);

  const chartAxis: RangeChartTick[] = useMemo(() => {
    if (windowKey === "7d") {
      return series.map((pt, i) => ({ at: i, label: pt.label }));
    }
    return [
      { at: 0, label: series[0]?.label ?? "" },
      { at: 14, label: series[14]?.label ?? "" },
      { at: series.length - 1, label: series[series.length - 1]?.label ?? "" },
    ];
  }, [series, windowKey]);

  /* Compute live KPIs from the brushed range. */
  const totals = useMemo(() => {
    const slice = series.slice(activeRange[0], activeRange[1] + 1);
    const fullSpend = series.reduce((acc, s) => acc + s.spend, 0);
    const spend = slice.reduce((acc, s) => acc + s.spend, 0);
    const tokensM = slice.reduce((acc, s) => acc + s.tokensK, 0) / 1000;
    const ratio = fullSpend > 0 ? spend / fullSpend : 1;
    const runs = Math.max(1, Math.round(4812 * activeWindow.scale * ratio * (activeModelObj ? activeModelObj.share : 1)));
    const cachePct = activeModelObj ? activeModelObj.cachePct : 66;
    const p50 = activeModelObj ? activeModelObj.p50 : "1.4s";
    const spanLabel = isBrushed
      ? `${series[activeRange[0]]?.label} – ${series[activeRange[1]]?.label}`
      : activeWindow.priorDelta;
    return { spend, tokensM: Math.round(tokensM * 10) / 10, runs, cachePct, p50, ratio, spanLabel };
  }, [series, activeRange, activeWindow, activeModelObj, isBrushed]);

  /* Scaled & sorted workspace rows synced to active window, brushed range, and model filter. */
  const workspaceRows = useMemo(() => {
    const mult = activeWindow.scale * totals.ratio;
    const mapped = WORKSPACES.map((ws) => {
      const mShare = activeModelObj ? ws.modelShares[activeModelObj.id] ?? 0.2 : 1;
      return {
        ...ws,
        cost: Math.max(1, Math.round(ws.cost * mult * mShare)),
        tokensM: Math.max(0.1, Math.round(ws.tokensM * mult * mShare * 10) / 10),
        runs: Math.max(1, Math.round(ws.runs * mult * mShare)),
      };
    });
    mapped.sort((a, b) => {
      if (sortBy === "tokens") return b.tokensM - a.tokensM;
      if (sortBy === "runs") return b.runs - a.runs;
      return b.cost - a.cost;
    });
    return mapped;
  }, [activeWindow.scale, totals.ratio, activeModelObj, sortBy]);

  /* Monthly budget computations */
  const currentMonthSpend = 816;
  const projectedMonthSpend = autoHaiku ? 924 : 1048;
  const capUsedPct = Math.min(100, Math.round((currentMonthSpend / monthlyCap) * 100));
  const nearCap = capUsedPct >= 90;

  const usageWindows: UsageWindow[] = useMemo(
    () => [
      {
        id: "month",
        label: "This month",
        usedPct: capUsedPct,
        summary: `$${currentMonthSpend.toLocaleString()} of $${monthlyCap.toLocaleString()} cap`,
        reset: "Resets Jan 1 · 00:00 UTC",
        items: [
          { label: "Claude Opus", amount: "$359", share: 44 },
          { label: "Claude Sonnet", amount: "$294", share: 36 },
          { label: "Claude Haiku", amount: "$114", share: 14 },
          { label: "Context index", amount: "$49", share: 6 },
        ],
      },
      {
        id: "projected",
        label: "Projected",
        usedPct: Math.min(100, Math.round((projectedMonthSpend / monthlyCap) * 100)),
        summary: `$${projectedMonthSpend.toLocaleString()} forecast of $${monthlyCap.toLocaleString()}`,
        reset: autoHaiku ? "Auto-routing nightly sweeps saves ~$124/mo" : "Standard routing active",
        items: [
          { label: "Claude Opus", amount: "$408", share: 44 },
          { label: "Claude Sonnet", amount: "$332", share: 36 },
          { label: "Claude Haiku", amount: "$128", share: 14 },
          { label: "Context index", amount: "$56", share: 6 },
        ],
      },
    ],
    [capUsedPct, monthlyCap, projectedMonthSpend, autoHaiku],
  );

  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      void navigator.clipboard.writeText(id).catch(() => {});
    }
    setCopiedId(id);
    toast({ title: `Copied ${id}` });
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1400);
  };

  const handleExportCsv = () => {
    toast({ title: `Exported ${windowKey} usage CSV`, description: `$${totals.spend.toLocaleString()} · ${totals.tokensM}M tokens` });
  };

  const sectionTitle = NAV_ITEMS.find((n) => n.id === section)?.label ?? "Overview";
  const Heading = headingAs;

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col justify-between gap-6 px-3 py-4">
      <div className="grid gap-4">
        <div className="flex items-center justify-between px-2">
          <div className="grid min-w-0">
            <span className="truncate text-small font-title text-fg">matter studio</span>
            <span className="truncate text-caption text-fg-subtle">Usage &amp; analytics</span>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="matter-target relative grid size-8 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:hidden"
          >
            <XIcon size={14} />
          </button>
        </div>

        <nav aria-label="Analytics sections" className="grid gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={
                  "matter-target relative flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-left text-small font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (active ? "text-fg" : "text-fg-muted hover:bg-surface-3/60 hover:text-fg")
                }
              >
                {active && (
                  <motion.span
                    layoutId={reduced ? undefined : `${uid}-nav-pill`}
                    transition={expressive}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[calc(var(--radius-surface)-8px)] bg-surface-1"
                  />
                )}
                <span className={"relative z-10 " + (active ? "text-fg" : "text-fg-subtle")}>
                  <NavGlyph icon={item.icon} />
                </span>
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="grid gap-3 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => {
            setSection("budgets");
            setMobileNavOpen(false);
          }}
          className="matter-target group relative grid w-full cursor-pointer gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 p-3 text-left transition-colors duration-(--dur-instant) ease-matter hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <div className="flex items-baseline justify-between gap-2 text-caption">
            <span className="font-title text-fg">Monthly cap</span>
            <span className={"inline-flex items-center gap-1.5 font-mono tabular-nums " + (nearCap ? "font-title text-fg" : "text-fg-muted")}>
              {nearCap && <WarningIcon size={12} aria-hidden="true" className="shrink-0 text-warning-mark" />}
              {capUsedPct}%
            </span>
          </div>
          <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
            <motion.span
              initial={false}
              animate={{ scaleX: Math.max(0.03, capUsedPct / 100), transition: expressive }}
              className={"block h-full w-full origin-left rounded-pill " + (nearCap ? "bg-danger" : "bg-fg")}
            />
          </div>
          <span className="text-caption tabular-nums text-fg-subtle group-hover:text-fg-muted">
            ${currentMonthSpend.toLocaleString()} of ${monthlyCap.toLocaleString()} · ${projectedMonthSpend.toLocaleString()} est.
          </span>
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="matter-target relative inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:border-line-strong hover:bg-surface-3/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <DownloadIcon size={13} className="text-fg-subtle" />
          <span>Export CSV</span>
        </button>
      </div>
    </div>
  );

  return (
    <Toaster>
      <LayoutGroup id={uid}>
        <div className={"grid min-h-dvh w-full min-w-0 bg-surface-1 text-fg lg:grid-cols-[14rem_minmax(0,1fr)] " + className}>
          {/* Desktop whisper-soft sidebar */}
          <aside className="hidden border-r border-line bg-surface-2 lg:sticky lg:top-0 lg:block lg:h-dvh">
            {sidebarContent}
          </aside>

          {/* Mobile slide-over navigation */}
          {mobileNavOpen && (
            <div className="fixed inset-0 z-40 flex lg:hidden">
              <div
                aria-hidden="true"
                onClick={() => setMobileNavOpen(false)}
                className="fixed inset-0 bg-fg/20"
              />
              <aside className="relative z-10 h-dvh w-64 max-w-[82vw] border-r border-line bg-surface-2">
                {sidebarContent}
              </aside>
            </div>
          )}

          {/* Main pure-white working surface */}
          <div className="flex min-h-dvh min-w-0 flex-col bg-surface-1">
            <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface-1 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Open analytics navigation"
                  onClick={() => setMobileNavOpen(true)}
                  className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:hidden"
                >
                  <MenuIcon size={15} />
                </button>
                <Heading tabIndex={-1} className="truncate text-body font-title text-fg outline-none">
                  {sectionTitle}
                </Heading>

                {section === "overview" && (
                  <div
                    role="tablist"
                    aria-label="Reporting window"
                    className="hidden items-center gap-0.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-1 sm:flex"
                  >
                    {WINDOWS.map((w) => {
                      const active = windowKey === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setWindowKey(w.id);
                            setCustomRange(null);
                          }}
                          className={
                            "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-12px)] px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                            (active ? "text-surface-1" : "text-fg-muted hover:text-fg")
                          }
                        >
                          {active && (
                            <motion.span
                              layoutId={reduced ? undefined : `${uid}-win-pill`}
                              transition={expressive}
                              aria-hidden="true"
                              className="absolute inset-0 rounded-[calc(var(--radius-surface)-12px)] bg-fg"
                            />
                          )}
                          <span className="relative z-10">{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {topActions && <div className="flex shrink-0 items-center gap-1">{topActions}</div>}
            </header>

            <div className="mx-auto grid w-full max-w-4xl min-w-0 gap-8 px-4 py-7 sm:px-8 sm:py-9">
              {/* Mobile window switcher when in Overview */}
              {section === "overview" && (
                <div className="flex flex-wrap items-center justify-between gap-2 sm:hidden">
                  <div
                    role="tablist"
                    aria-label="Reporting window"
                    className="inline-flex items-center gap-0.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-1"
                  >
                    {WINDOWS.map((w) => {
                      const active = windowKey === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setWindowKey(w.id);
                            setCustomRange(null);
                          }}
                          className={
                            "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-12px)] px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                            (active ? "bg-fg text-surface-1" : "text-fg-muted hover:text-fg")
                          }
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                  {activeModelObj && (
                    <button
                      type="button"
                      onClick={() => setSelectedModel(null)}
                      className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1 rounded-[calc(var(--radius-surface)-8px)] border border-line px-2 text-caption text-fg-muted hover:text-fg"
                    >
                      <span>{activeModelObj.name}</span>
                      <XIcon size={11} />
                    </button>
                  )}
                </div>
              )}

              {/* ===================== OVERVIEW ===================== */}
              {section === "overview" && (
                <div className="grid min-w-0 gap-8">
                  {/* Standing KPI strip: three quiet figures separated by hairlines */}
                  <section aria-label="Key figures" className="grid min-w-0 gap-5 border-b border-line pb-7 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-line">
                    <div className="grid min-w-0 gap-1 sm:pr-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-caption text-fg-muted">
                          {activeModelObj ? `${activeModelObj.name} spend` : "Total spend"}
                        </span>
                        {activeModelObj && (
                          <button
                            type="button"
                            onClick={() => setSelectedModel(null)}
                            className="matter-target relative hidden cursor-pointer items-center gap-1 rounded-control px-1.5 py-0.5 text-caption text-fg-subtle hover:bg-surface-2 hover:text-fg sm:inline-flex"
                          >
                            <span>Clear</span>
                            <XIcon size={10} />
                          </button>
                        )}
                      </div>
                      <p className="flex items-baseline text-h1 font-title tabular-nums text-fg">
                        <span>$</span>
                        <RollingNumber value={totals.spend} />
                      </p>
                      <span className="text-caption text-fg-subtle">{totals.spanLabel}</span>
                    </div>

                    <div className="grid min-w-0 gap-1 sm:px-6">
                      <span className="text-caption text-fg-muted">Tokens processed</span>
                      <p className="flex items-baseline gap-0.5 text-h1 font-title tabular-nums text-fg">
                        <RollingNumber value={Math.round(totals.tokensM)} />
                        <span className="text-h3 font-normal text-fg-subtle">M</span>
                      </p>
                      <span className="text-caption text-fg-muted">{totals.cachePct}% cache hit rate</span>
                    </div>

                    <div className="grid min-w-0 gap-1 sm:pl-6">
                      <span className="text-caption text-fg-muted">Agent runs</span>
                      <p className="text-h1 font-title tabular-nums text-fg">
                        <RollingNumber value={totals.runs} />
                      </p>
                      <span className="text-caption tabular-nums text-fg-subtle">{totals.p50} median latency</span>
                    </div>
                  </section>

                  {/* Hero working surface: interactive brushed RangeChart */}
                  <section aria-label="Daily usage trend" className="grid min-w-0 gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="grid gap-0.5">
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <h2 className="text-body font-title text-fg">
                            {metric === "spend" ? "Daily spend" : "Daily token volume"}
                          </h2>
                          {hoveredDayIdx !== null && series[hoveredDayIdx] && (() => {
                            const pt = series[hoveredDayIdx]!;
                            const avg = Math.max(1, Math.round(series.reduce((a, s) => a + s.spend, 0) / series.length));
                            const diffPct = Math.round(((pt.spend - avg) / avg) * 100);
                            return (
                              <span className="font-mono text-caption tabular-nums text-data-blue-text">
                                {pt.label} · ${pt.spend} · {(pt.tokensK / 1000).toFixed(1)}M tok ({diffPct >= 0 ? `+${diffPct}%` : `${diffPct}%`} vs avg)
                              </span>
                            );
                          })()}
                        </div>
                        <p className="text-caption text-fg-muted">
                          Hover any bar to inspect that day, or brush a stretch to filter live.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isBrushed && (
                          <button
                            type="button"
                            onClick={() => setCustomRange(null)}
                            className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                          >
                            Reset range
                          </button>
                        )}
                        <div
                          role="tablist"
                          aria-label="Chart metric"
                          className="inline-flex items-center gap-0.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-1"
                        >
                          {(
                            [
                              { id: "spend", label: "Spend ($)" },
                              { id: "tokens", label: "Tokens (M)" },
                            ] as const
                          ).map((tab) => {
                            const active = metric === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setMetric(tab.id)}
                                className={
                                  "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-12px)] px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                  (active ? "text-fg" : "text-fg-muted hover:text-fg")
                                }
                              >
                                {active && (
                                  <motion.span
                                    layoutId={reduced ? undefined : `${uid}-metric-pill`}
                                    transition={expressive}
                                    aria-hidden="true"
                                    className="absolute inset-0 rounded-[calc(var(--radius-surface)-12px)] bg-surface-1"
                                  />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-4 sm:p-5">
                      <RangeChart
                        label={metric === "spend" ? "Daily spend in USD" : "Daily token volume in millions"}
                        bars={chartBars}
                        segments={chartSegments}
                        axis={chartAxis}
                        value={activeRange}
                        onValueChange={(next) => setCustomRange(next)}
                        onBarHover={setHoveredDayIdx}
                        formatBarValue={(v) => (metric === "spend" ? `$${v}` : `${v}M tok`)}
                        unit={metric === "spend" ? "USD" : "M tokens"}
                      />
                    </div>
                  </section>

                  {/* Model mix: interactive pure-2D proportion bar with hover readout + click-to-filter rows */}
                  <section aria-label="Spend by model" className="grid min-w-0 gap-4">
                    {(() => {
                      const focusModelId = hoveredModel ?? selectedModel;
                      const focusModel = MODELS.find((m) => m.id === focusModelId) ?? null;
                      const baseSpend = totals.spend / (activeModelObj ? activeModelObj.share : 1);
                      const baseTokens = totals.tokensM / (activeModelObj ? activeModelObj.share : 1);
                      const focusSpend = focusModel ? Math.max(1, Math.round(baseSpend * focusModel.share)) : 0;
                      const focusTokens = focusModel ? Math.max(0.1, Math.round(baseTokens * focusModel.share * 10) / 10) : 0;

                      /* Compute horizontal center (%) of the hovered/focused segment for the gliding callout pill. */
                      let focusCenterPct = 50;
                      if (focusModel) {
                        let acc = 0;
                        for (const m of MODELS) {
                          if (m.id === focusModel.id) {
                            focusCenterPct = Math.max(14, Math.min(86, (acc + m.share / 2) * 100));
                            break;
                          }
                          acc += m.share;
                        }
                      }

                      return (
                        <>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="text-body font-title text-fg">Model mix</h2>
                            <span className="font-mono text-caption tabular-nums text-fg-subtle">
                              {focusModel
                                ? `${focusModel.name} · $${focusSpend} (${Math.round(focusModel.share * 100)}%) · ${focusTokens}M tok`
                                : "Hover or click a bar to inspect"}
                            </span>
                          </div>

                          <div className="grid min-w-0 gap-4 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-4 sm:p-5">
                            {/* Interactive 4-segment bar with floating hover callout */}
                            <div
                              className="relative pt-1"
                              onPointerLeave={() => setHoveredModel(null)}
                            >
                              {hoveredModel && focusModel && (
                                <div
                                  aria-hidden="true"
                                  style={{ left: `${focusCenterPct}%` }}
                                  className="pointer-events-none absolute -top-8 z-10 -translate-x-1/2"
                                >
                                  <motion.div
                                    layout={reduced ? false : "position"}
                                    initial={reduced ? false : { opacity: 0, y: 4, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1, transition: expressive }}
                                    className="whitespace-nowrap rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 py-1 text-caption font-title tabular-nums text-fg"
                                  >
                                    <span>{focusModel.name}</span>
                                    <span className="px-1.5 text-fg-subtle">·</span>
                                    <span>${focusSpend}</span>
                                    <span className="pl-1.5 font-normal text-fg-subtle">{Math.round(focusModel.share * 100)}%</span>
                                  </motion.div>
                                </div>
                              )}

                              <div role="group" aria-label="Model spend proportion bar" className="flex h-6 w-full min-w-0 items-center gap-1">
                                {MODELS.map((m, idx) => {
                                  const isFocused = focusModelId === m.id;
                                  const isSelected = selectedModel === m.id;
                                  const dimmed = focusModelId !== null && !isFocused;
                                  const segSpend = Math.max(1, Math.round(baseSpend * m.share));
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      aria-label={`${m.name}: $${segSpend} (${Math.round(m.share * 100)}%)`}
                                      aria-pressed={isSelected}
                                      onPointerEnter={() => setHoveredModel(m.id)}
                                      onFocus={() => setHoveredModel(m.id)}
                                      onBlur={() => setHoveredModel((cur) => (cur === m.id ? null : cur))}
                                      onClick={() => setSelectedModel(isSelected ? null : m.id)}
                                      style={{ flexGrow: m.share }}
                                      className="flex h-6 min-w-6 cursor-pointer items-center rounded-[calc(var(--radius-surface)-12px)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                    >
                                      <motion.span
                                        aria-hidden="true"
                                        initial={reduced ? false : { scaleX: 0 }}
                                        animate={{
                                          scaleX: 1,
                                          scaleY: isFocused ? 1.4 : 1,
                                          opacity: dimmed ? 0.25 : 1,
                                          transition: { ...expressive, delay: idx * stagger },
                                        }}
                                        className={"block h-2.5 w-full origin-left rounded-[calc(var(--radius-surface)-12px)] " + m.barClass}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="grid min-w-0 divide-y divide-line">
                              {MODELS.map((m) => {
                                const isSelected = selectedModel === m.id;
                                const isFocused = focusModelId === m.id;
                                const dimmed = focusModelId !== null && !isFocused;
                                const modelSpend = Math.max(1, Math.round(baseSpend * m.share));
                                const modelTokens = Math.max(0.1, Math.round(baseTokens * m.share * 10) / 10);
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onPointerEnter={() => setHoveredModel(m.id)}
                                    onPointerLeave={() => setHoveredModel((cur) => (cur === m.id ? null : cur))}
                                    onFocus={() => setHoveredModel(m.id)}
                                    onBlur={() => setHoveredModel((cur) => (cur === m.id ? null : cur))}
                                    onClick={() => setSelectedModel(isSelected ? null : m.id)}
                                    className={
                                      "matter-target relative -mx-2 flex min-h-11 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] px-2 py-2 text-left transition-[background-color,opacity] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                      (isFocused ? "bg-surface-2" : "hover:bg-surface-2/60") +
                                      (dimmed ? " opacity-55" : "")
                                    }
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      <motion.span
                                        aria-hidden="true"
                                        animate={{ scaleY: isFocused ? 1.25 : 1, scaleX: isFocused ? 1.25 : 1 }}
                                        transition={expressive}
                                        className={"h-5 w-1 shrink-0 rounded-pill " + m.barClass}
                                      />
                                      <div className="grid min-w-0">
                                        <span className="truncate text-small font-title text-fg">{m.name}</span>
                                        <span className="truncate text-caption text-fg-subtle">{m.family}</span>
                                      </div>
                                    </div>

                                    <div className="flex shrink-0 items-baseline gap-4 font-mono text-caption tabular-nums">
                                      <span className="hidden text-fg-subtle sm:inline">{modelTokens}M tok</span>
                                      <span className="text-fg-subtle">{Math.round(m.share * 100)}%</span>
                                      <span className="min-w-[3.5rem] text-right font-title text-fg">${modelSpend}</span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </section>

                  {/* Workspace breakdown: sortable hairline list with spring reordering & hover share meters */}
                  <section aria-label="Spend by workspace" className="grid min-w-0 gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-body font-title text-fg">Workspaces</h2>
                      <div className="flex items-center gap-1 text-caption">
                        <span className="pr-1 text-fg-subtle">Sort by</span>
                        {(["cost", "tokens", "runs"] as const).map((k) => {
                          const active = sortBy === k;
                          return (
                            <button
                              key={k}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSortBy(k)}
                              className={
                                "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2 font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                (active ? "text-fg" : "text-fg-muted hover:text-fg")
                              }
                            >
                              {active && (
                                <motion.span
                                  layoutId={reduced ? undefined : `${uid}-sort-pill`}
                                  transition={expressive}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-[calc(var(--radius-surface)-8px)] bg-surface-2"
                                />
                              )}
                              <span className="relative z-10">
                                {k === "cost" ? "Cost" : k === "tokens" ? "Tokens" : "Runs"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                      {(() => {
                        const wsTotal = Math.max(1, workspaceRows.reduce((a, w) => a + w.cost, 0));
                        return workspaceRows.map((ws) => {
                          const isHover = hoveredWorkspace === ws.id;
                          const share = ws.cost / wsTotal;
                          return (
                            <motion.div
                              key={ws.id}
                              layout={reduced ? false : "position"}
                              transition={expressive}
                              onPointerEnter={() => setHoveredWorkspace(ws.id)}
                              onPointerLeave={() => setHoveredWorkspace((cur) => (cur === ws.id ? null : cur))}
                              className={
                                "relative grid min-w-0 gap-2 px-4 py-3.5 transition-colors duration-(--dur-instant) ease-matter " +
                                (isHover ? "bg-surface-2/60" : "bg-surface-1")
                              }
                            >
                              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
                                <div className="flex min-w-0 items-center gap-3">
                                  <motion.span
                                    aria-hidden="true"
                                    animate={{ scale: isHover ? 1.07 : 1 }}
                                    transition={expressive}
                                    className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1"
                                  >
                                    <ToolLogo brand={ws.brand} />
                                  </motion.span>
                                  <div className="grid min-w-0">
                                    <span className="truncate text-small font-title text-fg">{ws.name}</span>
                                    <span className="truncate text-caption text-fg-subtle">{ws.detail}</span>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-baseline gap-4 font-mono text-caption tabular-nums">
                                  <span className="hidden text-fg-subtle md:inline">{ws.runs.toLocaleString()} runs</span>
                                  <span className="hidden text-fg-muted sm:inline">{ws.cachePct}% cached</span>
                                  <span className="text-fg-muted">{ws.tokensM}M</span>
                                  <span className="min-w-[3.5rem] text-right font-title text-fg">${ws.cost}</span>
                                </div>
                              </div>

                              <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-pill bg-surface-2">
                                <motion.span
                                  initial={false}
                                  animate={{
                                    scaleX: Math.max(0.04, share),
                                    opacity: isHover ? 1 : 0.45,
                                    transition: expressive,
                                  }}
                                  className={"block h-full w-full origin-left rounded-pill " + (isHover ? "bg-data-blue" : "bg-fg")}
                                />
                              </div>
                            </motion.div>
                          );
                        });
                      })()}
                    </div>
                  </section>
                </div>
              )}

              {/* ===================== MODELS ===================== */}
              {section === "models" && (
                <div className="grid min-w-0 gap-6">
                  <div className="grid gap-1">
                    <p className="text-body text-fg-muted">
                      Latency, prompt caching, and token economics per model. Click any row to inspect its input/cached/output split.
                    </p>
                  </div>

                  <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                    {MODELS.map((m) => {
                      const isOpen = openModelId === m.id;
                      const splitParts: { key: "input" | "cached" | "output"; label: string; pct: number; barClass: string; hint: string }[] = [
                        { key: "input", label: "Input", pct: m.split.input, barClass: "bg-fg", hint: m.inputRate },
                        { key: "cached", label: "Cached", pct: m.split.cached, barClass: m.barClass, hint: "90% cache discount" },
                        ...(m.split.output > 0
                          ? [{ key: "output" as const, label: "Output", pct: m.split.output, barClass: "bg-fg-subtle", hint: m.outputRate }]
                          : []),
                      ];
                      const activeSplit = splitParts.find((p) => p.key === hoveredSplit) ?? null;

                      const detailBlock = (
                        <div
                          className="mt-3 grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3"
                          onPointerLeave={() => setHoveredSplit(null)}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 text-caption">
                            <span className="font-title text-fg">
                              {activeSplit ? `${activeSplit.label} · ${activeSplit.pct}% (${activeSplit.hint})` : "Token split"}
                            </span>
                            <div className="flex flex-wrap items-baseline gap-3 font-mono tabular-nums text-fg-muted">
                              {splitParts.map((part) => (
                                <span
                                  key={part.key}
                                  className={
                                    "transition-colors duration-(--dur-instant) ease-matter " +
                                    (hoveredSplit === part.key
                                      ? "font-title text-fg"
                                      : "text-fg-muted")
                                  }
                                >
                                  {part.label} {part.pct}%
                                </span>
                              ))}
                            </div>
                          </div>

                          <div role="group" aria-label={`${m.name} token split bar`} className="flex h-6 w-full min-w-0 items-center gap-1">
                            {splitParts.map((part, idx) => {
                              const isPartHover = hoveredSplit === part.key;
                              const dimmed = hoveredSplit !== null && !isPartHover;
                              return (
                                <button
                                  key={part.key}
                                  type="button"
                                  aria-label={`${part.label}: ${part.pct}% (${part.hint})`}
                                  onPointerEnter={() => setHoveredSplit(part.key)}
                                  onFocus={() => setHoveredSplit(part.key)}
                                  onBlur={() => setHoveredSplit((cur) => (cur === part.key ? null : cur))}
                                  style={{ flexGrow: part.pct }}
                                  className="flex h-6 min-w-6 cursor-pointer items-center rounded-[calc(var(--radius-surface)-12px)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                >
                                  <motion.span
                                    aria-hidden="true"
                                    initial={reduced ? false : { scaleX: 0 }}
                                    animate={{
                                      scaleX: 1,
                                      scaleY: isPartHover ? 1.45 : 1,
                                      opacity: dimmed ? 0.28 : 1,
                                      transition: { ...expressive, delay: idx * stagger },
                                    }}
                                    className={"block h-2 w-full origin-left rounded-[calc(var(--radius-surface)-12px)] " + part.barClass}
                                  />
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-fg-subtle">
                            <span className="font-mono tabular-nums">
                              Input {m.inputRate} · Output {m.outputRate}
                            </span>
                            <span className="font-mono tabular-nums">
                              p50 {m.p50} · p95 {m.p95}
                            </span>
                          </div>
                        </div>
                      );

                      return (
                        <div key={m.id} className="grid min-w-0 px-4 py-3.5 sm:px-5">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenModelId(isOpen ? null : m.id)}
                            className="matter-target group relative -mx-2 flex w-[calc(100%+1rem)] min-w-0 cursor-pointer flex-wrap items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:flex-nowrap"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span aria-hidden="true" className={"h-6 w-1 shrink-0 rounded-pill " + m.barClass} />
                              <div className="grid min-w-0">
                                <span className="truncate text-small font-title text-fg">{m.name}</span>
                                <span className="truncate text-caption text-fg-subtle">{m.family}</span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-4">
                              <div className="hidden w-24 sm:block">
                                <Sparkline
                                  label={`${m.name} 12-day volume`}
                                  values={m.trend}
                                  hue={m.hue}
                                  height={24}
                                  surface="surface-1"
                                />
                              </div>
                              <div className="grid justify-items-end font-mono text-caption tabular-nums">
                                <span className="font-title text-fg">{m.p50} p50</span>
                                <span className="text-fg-muted">{m.cachePct}% cached</span>
                              </div>
                              <motion.span
                                aria-hidden="true"
                                animate={{ rotate: isOpen ? 90 : 0 }}
                                transition={expressive}
                                className="inline-flex shrink-0 text-fg-subtle group-hover:text-fg"
                              >
                                <ChevronRightIcon size={13} />
                              </motion.span>
                            </div>
                          </button>

                          {isOpen && reduced ? (
                            detailBlock
                          ) : (
                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.div
                                  key={`${m.id}-split`}
                                  initial={{ opacity: 0, y: -6, scale: 0.99 }}
                                  animate={{ opacity: 1, y: 0, scale: 1, transition: expressive }}
                                  exit={{ opacity: 0, y: -4, scale: 0.99, transition: exit }}
                                  style={{ transformOrigin: "top center" }}
                                >
                                  {detailBlock}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ===================== BUDGETS ===================== */}
              {section === "budgets" && (
                <div className="grid min-w-0 gap-8">
                  <section aria-label="Monthly spend cap" className="grid min-w-0 gap-5 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div className="grid gap-0.5">
                        <h2 className="text-body font-title text-fg">Monthly spend cap</h2>
                        <p className="text-caption text-fg-muted">
                          Hard ceiling across all studio workspaces. Projected month-end: ${projectedMonthSpend.toLocaleString()}.
                        </p>
                      </div>
                      <p className="flex items-baseline text-h2 font-title tabular-nums text-fg">
                        <span>$</span>
                        <RollingNumber value={monthlyCap} />
                        <span className="pl-1 text-caption font-normal text-fg-subtle">/ mo</span>
                      </p>
                    </div>

                    <Slider
                      label="Ceiling"
                      min={500}
                      max={3000}
                      step={100}
                      value={monthlyCap}
                      onValueChange={setMonthlyCap}
                      minLabel="$500"
                      maxLabel="$3,000"
                      formatValue={(v) => `$${v.toLocaleString()}`}
                      showValue={false}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-caption">
                      <span className={"inline-flex items-center gap-1.5 " + (nearCap ? "font-title text-fg" : "text-fg-muted")}>
                        {nearCap && <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark" />}
                        {nearCap
                          ? `Cap nearly reached (${capUsedPct}% used) — raise ceiling or enable Haiku routing.`
                          : `${capUsedPct}% of monthly cap used ($${(monthlyCap - currentMonthSpend).toLocaleString()} remaining).`}
                      </span>
                      <button
                        type="button"
                        onClick={() => toast({ title: `Saved $${monthlyCap.toLocaleString()}/mo budget cap` })}
                        className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3 font-title text-surface-1 transition-opacity duration-(--dur-instant) ease-matter hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        Save cap
                      </button>
                    </div>
                  </section>

                  <section aria-label="Guardrails" className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                    <div className="px-5 py-4">
                      <Switch
                        label="Alert #ops at 75% of cap"
                        description="Posts a spend digest to Slack before hitting the ceiling."
                        checked={alert75}
                        onCheckedChange={setAlert75}
                      />
                    </div>
                    <div className="px-5 py-4">
                      <Switch
                        label="Pause background sweeps at 90%"
                        description="Keeps interactive chat running while holding scheduled audits."
                        checked={pause90}
                        onCheckedChange={setPause90}
                      />
                    </div>
                    <div className="px-5 py-4">
                      <Switch
                        label="Route nightly audits to Claude Haiku"
                        description="Cuts projected monthly spend by ~$124 with identical lint accuracy."
                        checked={autoHaiku}
                        onCheckedChange={setAutoHaiku}
                      />
                    </div>
                  </section>

                  <section aria-label="Live allowance" className="grid min-w-0 gap-3">
                    <h2 className="text-body font-title text-fg">Studio allowance</h2>
                    <div className="grid place-items-center rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-2 p-6">
                      <AgentUsage title="Monthly allowance" windows={usageWindows} />
                    </div>
                  </section>
                </div>
              )}

              {/* ===================== INVOICES ===================== */}
              {section === "invoices" && (
                <div className="grid min-w-0 gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-body text-fg-muted">
                      Click any billing cycle to inspect its itemized model usage or copy its receipt ID.
                    </p>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      <DownloadIcon size={12} className="text-fg-subtle" />
                      <span>Download ledger CSV</span>
                    </button>
                  </div>

                  <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                    {INVOICES.map((inv) => {
                      const isOpen = openInvoiceId === inv.id;
                      const isCopied = copiedId === inv.id;
                      const drawer = (
                        <div className="mt-3 grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
                          <div className="grid min-w-0 divide-y divide-line">
                            {inv.lines.map((line) => (
                              <div key={line.label} className="flex flex-wrap items-baseline justify-between gap-2 py-2 first:pt-0 last:pb-0 text-caption">
                                <span className="text-fg">{line.label}</span>
                                <div className="flex items-baseline gap-3 font-mono tabular-nums">
                                  <span className="text-fg-subtle">{line.usage}</span>
                                  <span className="min-w-[3rem] text-right font-title text-fg">${line.amount}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-caption">
                            <span className="inline-flex items-center gap-1.5 text-fg-subtle">
                              <ShieldIcon size={12} className="text-success-mark" />
                              <span>Visa ending 4242 · Auto-pay active</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyId(inv.id)}
                              className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 font-mono text-caption text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                              {isCopied ? <CheckIcon size={11} className="text-success-mark" /> : <CopyIcon size={11} className="text-fg-subtle" />}
                              <span>{isCopied ? "Copied" : inv.id}</span>
                            </button>
                          </div>
                        </div>
                      );

                      return (
                        <div key={inv.id} className="grid min-w-0 px-4 py-3.5 sm:px-5">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenInvoiceId(isOpen ? null : inv.id)}
                            className="matter-target group relative -mx-2 flex w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                          >
                            <div className="grid min-w-0 gap-0.5">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="text-small font-title text-fg">{inv.period}</span>
                                <span className="font-mono text-caption text-fg-subtle">{inv.id}</span>
                              </div>
                              <span className="text-caption text-fg-subtle">
                                {inv.issued} · {inv.tokensM}M tokens · {inv.runs.toLocaleString()} runs
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <span
                                className={
                                  "hidden items-center gap-1.5 text-caption font-title sm:inline-flex " +
                                  (inv.status === "Paid" ? "text-fg" : "text-data-blue-text")
                                }
                              >
                                {inv.status === "Paid" && <StatusDot tone="success" />}
                                {inv.status}
                              </span>
                              <span className="font-mono text-small font-title tabular-nums text-fg">
                                ${inv.total.toLocaleString()}
                              </span>
                              <motion.span
                                aria-hidden="true"
                                animate={{ rotate: isOpen ? 90 : 0 }}
                                transition={expressive}
                                className="inline-flex shrink-0 text-fg-subtle group-hover:text-fg"
                              >
                                <ChevronRightIcon size={13} />
                              </motion.span>
                            </div>
                          </button>

                          {isOpen && reduced ? (
                            drawer
                          ) : (
                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.div
                                  key={`${inv.id}-drawer`}
                                  initial={{ opacity: 0, y: -6, scale: 0.99 }}
                                  animate={{ opacity: 1, y: 0, scale: 1, transition: expressive }}
                                  exit={{ opacity: 0, y: -4, scale: 0.99, transition: exit }}
                                  style={{ transformOrigin: "top center" }}
                                >
                                  {drawer}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </LayoutGroup>
    </Toaster>
  );
}
