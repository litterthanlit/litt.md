"use client";
/**
 * AgentWorkspace, the Press body of the one agent workspace screen: Press's world-native full-bleed workspace (`#press/agent-workspace`).
 *
 * Built strictly from Press's warm-stone instrument grammar (taste/matter-principles.md, Press):
 * - Warm stone ground (`--canvas`), raised top-lit plates (`--surface-1`, `--highlight`, `--block-lift`),
 *   recessed trays (`--tray`, `--tray-shade`), carved slots (`--slot`, `--slot-shade`) and cut-in fields (`--cut`, `--cut-shade`).
 * - Zero button outlines: interactive keys are raised top-lit stone blocks or Press Blue 4 primary blocks (`bg-accent`)
 *   that sink `--press-depth` under the hand (`--block-press`), with a subtle shimmering sheen on primary hover.
 * - Four tactile Press-native agentic loaders (`PressLoader`: `keys`, `carriage`, `steps`, `draft`) driving live sweeps,
 *   end-to-end PR #194 shipping, inline diff patching, concurrent parallel workers, and chat runs.
 * - Pinned top studio briefing with a recessed quick-links tray where only the active item rises as a top-lit block,
 *   above wide scrollable review plates with scroll-spy, real company brand marks, `AutonomyGate`, `⌘K` quick dispatch,
 *   `?` keyboard shortcuts sheet, and a slide-in Context & Studio Memory panel.
 */
import { AgentWorkspaceFlatBody } from "@/worlds/flat/agent-workspace";
import { AgentWorkspaceDeviceBody } from "@/worlds/device/agent-workspace";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AutonomyGate } from "@/components/autonomy-gate";
import { CommandMenu, type CommandGroup, type CommandItem } from "@/components/command-menu";
import { ContextBudget, type ContextSource } from "@/components/context-budget";
import {
  ActivityIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  EditIcon,
  FileIcon,
  GitBranchIcon,
  HomeIcon,
  LayersIcon,
  MailIcon,
  MessageIcon,
  PlayIcon,
  PlusIcon,
  RetryIcon,
  SearchIcon,
  ShieldIcon,
  SidebarIcon,
  SlidersIcon,
  StatusDot,
  StopIcon,
  TerminalIcon,
  UndoIcon,
  XIcon,
  ZapIcon,
} from "@/components/icons";
import { Kbd } from "@/components/kbd";
import { Menu, MenuItem } from "@/components/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover";
import { PressLoader, type PressLoaderVariant } from "@/components/press-loader";
import { RollingNumber } from "@/components/stat";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { ToolLogo, type ToolBrand } from "@/components/tool-call";
import { byWorld, useExit, useMaterial, useMotionDial, useTransition } from "@/motion";

/* ---------- Press Tactile Button & Surface Primitives ---------- */

const PRESS_RAISED_PLATE =
  "rounded-surface bg-surface-1 text-fg shadow-[var(--highlight),var(--block-lift)] forced-colors:border";

const PRESS_KEY_BASE =
  "matter-target relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-control bg-block font-title text-fg select-none " +
  "shadow-[var(--highlight),var(--block-lift)] transition-[background-color,color,box-shadow,transform] duration-(--dur-instant) ease-matter " +
  "hover:bg-surface-2 active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const PRESS_KEY_SECONDARY = PRESS_KEY_BASE + " h-8 justify-center px-3 text-caption";
const PRESS_KEY_SM = PRESS_KEY_BASE + " h-7 justify-center px-2.5 text-caption";
const PRESS_KEY_START = PRESS_KEY_BASE + " h-8 min-w-0 flex-1 justify-start px-2.5 text-small";

const PRESS_KEY_ICON_BASE =
  "matter-target relative grid shrink-0 cursor-pointer place-items-center rounded-control bg-block text-fg-muted select-none " +
  "shadow-[var(--highlight),var(--block-lift)] transition-[background-color,color,box-shadow,transform] duration-(--dur-instant) ease-matter " +
  "hover:bg-surface-2 hover:text-fg active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const PRESS_KEY_ICON = PRESS_KEY_ICON_BASE + " size-8";
const PRESS_KEY_ICON_SM = PRESS_KEY_ICON_BASE + " size-7";

/** Top-lit Press primary Blue 4 block (or raised stone secondary) with a tasteful satin light-sweep hover. */
function PressActionKey({
  primary = true,
  disabled = false,
  onClick,
  children,
  className = "",
  type = "button",
}: {
  primary?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={
        "group matter-target relative inline-flex h-8 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-control px-3.5 text-small font-title select-none " +
        "transition-[background-color,color,box-shadow,transform,opacity] duration-(--dur-instant) ease-matter " +
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
        (disabled
          ? "cursor-not-allowed bg-tray text-fg-subtle shadow-(--tray-shade) "
          : primary
            ? "cursor-pointer bg-accent text-accent-fg shadow-[var(--highlight),var(--block-lift)] hover:bg-accent-hover active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] "
            : "cursor-pointer bg-block text-fg shadow-[var(--highlight),var(--block-lift)] hover:bg-surface-2 active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] ") +
        className
      }
    >
      {!disabled && primary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[68%] -translate-x-[155%] bg-[linear-gradient(108deg,transparent_15%,color-mix(in_oklab,var(--accent-fg)_28%,transparent)_50%,transparent_85%)] motion-safe:transition-transform motion-safe:duration-(--dur-expressive) ease-expressive group-hover:translate-x-[235%]"
        />
      )}
      {!disabled && !primary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[68%] -translate-x-[155%] bg-[linear-gradient(108deg,transparent_18%,color-mix(in_oklab,var(--accent)_14%,transparent)_50%,transparent_84%)] motion-safe:transition-transform motion-safe:duration-(--dur-expressive) ease-expressive group-hover:translate-x-[235%]"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}

/* ---------- Authentic Company Brand Marks ---------- */

function BrandLogo({ brand, colored = true }: { brand: ToolBrand; colored?: boolean }) {
  if (!colored) return <ToolLogo brand={brand} />;
  if (brand === "figma") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5.75 1.5h2.25v4.33H5.75a2.17 2.17 0 0 1 0-4.33Z" className="fill-data-rose" />
        <path d="M8 1.5h2.25a2.17 2.17 0 0 1 0 4.33H8V1.5Z" className="fill-data-amber" />
        <path d="M5.75 5.83H8v4.34H5.75a2.17 2.17 0 0 1 0-4.34Z" className="fill-data-violet" />
        <circle cx="10.17" cy="8" r="2.17" className="fill-data-sky" />
        <path d="M5.75 10.17H8v2.16a2.17 2.17 0 1 1-2.25-2.16Z" className="fill-data-teal" />
      </svg>
    );
  }
  if (brand === "slack") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="4.5" y="2" width="2.1" height="4.8" rx="1.05" className="fill-data-sky" />
        <rect x="2" y="4.7" width="2.1" height="2.1" rx="1.05" className="fill-data-sky" />
        <rect x="9.2" y="4.5" width="4.8" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.2" y="2" width="2.1" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.4" y="9.2" width="2.1" height="4.8" rx="1.05" className="fill-data-amber" />
        <rect x="11.9" y="9.2" width="2.1" height="2.1" rx="1.05" className="fill-data-amber" />
        <rect x="2" y="9.4" width="4.8" height="2.1" rx="1.05" className="fill-data-rose" />
        <rect x="4.7" y="11.9" width="2.1" height="2.1" rx="1.05" className="fill-data-rose" />
      </svg>
    );
  }
  if (brand === "linear") {
    return (
      <span className="inline-flex text-[color-mix(in_oklab,var(--data-blue)_60%,var(--data-violet))]">
        <ToolLogo brand="linear" />
      </span>
    );
  }
  return <ToolLogo brand={brand} />;
}

function SourceMark({ source }: { source: ReviewItem["source"] }) {
  if (source === "mail") return <MailIcon size={14} className="text-accent-text" />;
  if (source === "zap") return <ZapIcon size={14} className="text-data-sky-text" />;
  return <BrandLogo brand={source} colored />;
}

/* ---------- Data Types & Studio Sample Content ---------- */

type DiffLine = { type: "ctx" | "add" | "del"; text: string };
type DiffFile = { id: string; path: string; added: number; removed: number; lines: DiffLine[] };
type CommandRun = { id: string; cmd: string; status: "passed" | "running" | "waiting" | "failed"; duration: string; output: string[] };

type ReviewKind = "diff" | "issue" | "email" | "automation";
type ReviewStatus = "pending" | "done" | "snoozed" | "dismissed";

type ReviewItem = {
  id: string;
  kind: ReviewKind;
  source: ToolBrand | "mail" | "zap";
  sourceTag: string;
  title: string;
  actionLabel: string;
  status: ReviewStatus;
  snoozedUntil?: string;
  rationale?: string;
  files?: DiffFile[];
  issueId?: string;
  issueTitle?: string;
  issueChanges?: { field: string; from: string; to: string }[];
  issueNote?: string;
  recipient?: string;
  subject?: string;
  draftBody?: string;
  automationName?: string;
  automationSchedule?: string;
  automationSources?: string;
  automationRule?: string;
};

type PrStage = "draft" | "opening" | "checking" | "ready" | "confirm-merge" | "merging" | "merged";
type PrCheck = { id: string; name: string; cmd: string; status: "pending" | "running" | "passed"; duration: string; output: string[] };

type RunStep = { id: string; title: string; summary: string; status: "done" | "active" | "pending"; time: string };
type ActivityTask = {
  id: string;
  title: string;
  subtitle: string;
  status: "waiting" | "running" | "done" | "denied";
  loader: PressLoaderVariant;
  when: string;
  duration: string;
  tools: ToolBrand[];
  steps: RunStep[];
  commands: CommandRun[];
  approval?: { title: string; command: string; scope: string };
};

type ParallelWorker = {
  id: string;
  name: string;
  branch: string;
  task: string;
  loader: PressLoaderVariant;
  status: "idle" | "running" | "done" | "stopped";
  progress: number;
  note?: string;
};

type AutomationAutonomy = "ask" | "draft" | "auto";
type StudioAutomation = {
  id: string;
  name: string;
  schedule: string;
  description: string;
  sources: ToolBrand[];
  enabled: boolean;
  autonomy: AutomationAutonomy;
  lastRun: string;
};

type ChatTurn = {
  id: string;
  request: string;
  stages: { id: string; loader: PressLoaderVariant; label: string; title: string; time: string }[];
  answer: string;
  live?: boolean;
};

type Thread = {
  id: string;
  title: string;
  group: "pinned" | "recent";
  turns: ChatTurn[];
};

const INITIAL_PR_FILES: DiffFile[] = [
  {
    id: "f-loader",
    path: "components/press-loader.tsx",
    added: 64,
    removed: 12,
    lines: [
      { type: "ctx", text: 'const TRAY = "rounded-surface bg-tray shadow-(--tray-shade)";' },
      { type: "del", text: 'const OLD_LOADER = "inline-flex items-center text-fg-subtle";' },
      { type: "add", text: 'const KEY = "bg-block shadow-[var(--highlight),var(--block-lift)]"; // weighted Press stone key' },
    ],
  },
  {
    id: "f-workspace",
    path: "blocks/agent-workspace.tsx",
    added: 38,
    removed: 9,
    lines: [
      { type: "ctx", text: '<PressLoader variant="steps" label="Running CI checks on PR #194"' },
      { type: "add", text: "  step={passedCount + 1} steps={checks.length} paused={false} />" },
    ],
  },
  {
    id: "f-page",
    path: "gallery/pages/20-press-loader.tsx",
    added: 22,
    removed: 4,
    lines: [
      { type: "ctx", text: 'worlds: ["press"],' },
      { type: "add", text: 'lede: "Four tactile Press agentic loaders built from recessed trays and carved slots.",' },
    ],
  },
];

const INITIAL_PR_CHECKS: PrCheck[] = [
  {
    id: "chk-tokens",
    name: "Tokens & depth ladder",
    cmd: "node skills/matter-ui/scripts/check.mjs",
    status: "pending",
    duration: "1.1s",
    output: ["1645 contrast pairs passed in Light and Dark", "Depth ladder: every top-lit shadow verified", "All checks passed."],
  },
  {
    id: "chk-verify",
    name: "Typecheck & lint:matter",
    cmd: "npm run verify --prefix gallery",
    status: "pending",
    duration: "2.4s",
    output: ["tsc --noEmit: 0 errors", "lint:matter: 0 rule failures across 531 files", "gen-registry: 291 items updated"],
  },
  {
    id: "chk-build",
    name: "Production bundle",
    cmd: "npx --prefix gallery vite build gallery",
    status: "pending",
    duration: "1.8s",
    output: ["Built 20-press-loader.js and 30-agent-workspace.js", "Zero horizontal overflow at 390px and 320px"],
  },
];

const PREFLIGHT_CMD: CommandRun = {
  id: "pre-1",
  cmd: "node skills/matter-ui/scripts/check.mjs && npm run verify --prefix gallery",
  status: "passed",
  duration: "3.2s",
  output: ["Depth ladder verified · zero button outlines", "1645 contrast pairs passed", "Ready to open PR #194"],
};

const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "pr-press-loaders",
    kind: "diff",
    source: "github",
    sourceTag: "PR #194",
    title: "Add Press-native tactile agentic loaders",
    actionLabel: "Open pull request",
    status: "pending",
    rationale: "Replaces generic spinners with four tactile Press mechanisms — weighted keys, carriage slot, step detents, and calibrated drafting slots.",
    files: INITIAL_PR_FILES,
  },
  {
    id: "lin-press-workspace",
    kind: "issue",
    source: "linear",
    sourceTag: "LIN-438",
    title: "Press workspace depth & pinned tray",
    actionLabel: "Approve update",
    status: "pending",
    issueId: "LIN-438",
    issueTitle: "Cool-gray ground with top-lit plates and recessed quick-links tray",
    issueChanges: [
      { field: "Owner", from: "Unassigned", to: "Dana Kim" },
      { field: "Milestone", from: "Next", to: "Release 0.7" },
      { field: "Status", from: "In review", to: "Ready to ship" },
    ],
    issueNote: "Active quick link rises out of one recessed tray as a top-lit block; zero button outlines anywhere on screen.",
  },
  {
    id: "mail-press-proof",
    kind: "email",
    source: "mail",
    sourceTag: "Draft",
    title: "Reply to Mara on Press loader kinetics",
    actionLabel: "Send letter",
    status: "pending",
    recipient: "mara@monograph.co",
    subject: "Re: Press loader feel and shadow weight",
    draftBody:
      "Hi Mara,\n\nThe new PressLoader tray feels right at home on Press's cool gray. Weighted keys handle thinking, the carriage shuttle handles builds, and step detents track CI checks.\n\nEverything runs on a single rAF loop and pauses cleanly under reduced motion.\n\nBest,",
  },
  {
    id: "auto-depth-audit",
    kind: "automation",
    source: "zap",
    sourceTag: "Nightly",
    title: "Nightly shadow & outline audit",
    actionLabel: "Enable rule",
    status: "pending",
    automationName: "Nightly Press craft audit",
    automationSchedule: "Weekdays at 7:00 AM",
    automationSources: "GitHub, Linear, Figma",
    automationRule: "Check every Press plate for zero button outlines, concentric radii, and Light/Dark shadow contrast, then post a brief to your queue.",
  },
];

const INITIAL_ACTIVITIES: ActivityTask[] = [
  {
    id: "release-gate",
    title: "Publish Release 0.7 & merge PR #194",
    subtitle: "Paused at step 3 of 5 · Waiting for your approval",
    status: "waiting",
    loader: "steps",
    when: "Just now",
    duration: "2.3s",
    tools: ["github"],
    steps: [
      { id: "s1", title: "Verify depth ladder & contrast", summary: "1,645 pairs · Light & Dark", status: "done", time: "0.9s" },
      { id: "s2", title: "Confirm PR #194 checks", summary: "GitHub · 23 checks passed", status: "done", time: "1.4s" },
      { id: "s3", title: "Squash & merge PR #194", summary: "Paused · Needs approval", status: "active", time: "Waiting" },
      { id: "s4", title: "Regenerate registry & docs", summary: "Queued · gen:registry + gen:llms", status: "pending", time: "" },
      { id: "s5", title: "Post summary to Linear", summary: "Queued · LIN-438", status: "pending", time: "" },
    ],
    commands: [
      {
        id: "c1",
        cmd: "node skills/matter-ui/scripts/check.mjs",
        status: "passed",
        duration: "0.9s",
        output: ["Depth ladder verified", "1645 contrast pairs passed", "All checks passed."],
      },
      {
        id: "c2",
        cmd: "gh pr checks 194",
        status: "passed",
        duration: "1.4s",
        output: ["23/23 checks passing on feat/press-loaders"],
      },
    ],
    approval: {
      title: "Approval required before merging to main",
      command: "gh pr merge 194 --squash --delete-branch && npm run gen:llms",
      scope: "Merges PressLoader and AgentWorkspace into main, deletes branch feat/press-loaders, and updates registry docs.",
    },
  },
  {
    id: "halo-build-fix",
    title: "Fix Halo production font build",
    subtitle: "Swapped @fontsource/inter to Geist and verified deploy",
    status: "done",
    loader: "carriage",
    when: "18m ago",
    duration: "4.6s",
    tools: ["github", "linear"],
    steps: [
      { id: "h1", title: "Read failing deploy log", summary: "Missing @fontsource/inter/400.css", status: "done", time: "0.8s" },
      { id: "h2", title: "Patch layout imports", summary: "src/app/layout.tsx (+2 −3)", status: "done", time: "1.6s" },
      { id: "h3", title: "Rebuild and verify", summary: "Clean bundle · 0 errors", status: "done", time: "2.2s" },
    ],
    commands: [
      {
        id: "hc1",
        cmd: "npm run build --prefix halo-web",
        status: "passed",
        duration: "2.2s",
        output: ["Compiled 212 files in 2.1s", "Zero missing font references"],
      },
    ],
  },
];

const INITIAL_WORKERS: ParallelWorker[] = [
  {
    id: "w-ui",
    name: "UI worker",
    branch: "feat/press-loaders",
    task: "Tuning weighted key depression & carriage groove depth",
    loader: "keys",
    status: "idle",
    progress: 0,
  },
  {
    id: "w-qa",
    name: "QA worker",
    branch: "feat/press-loaders",
    task: "Auditing 320px reflow, Light/Dark shadows & zero dead gaps",
    loader: "carriage",
    status: "idle",
    progress: 0,
  },
  {
    id: "w-docs",
    name: "Docs worker",
    branch: "feat/press-loaders",
    task: "Syncing CHANGELOG.md, registry.lock.json & llms.txt",
    loader: "draft",
    status: "idle",
    progress: 0,
  },
];

const WORKER_BAR: Record<string, string> = {
  "w-ui": "bg-data-blue",
  "w-qa": "bg-data-sky",
  "w-docs": "bg-data-teal",
};

const INITIAL_AUTOMATIONS: StudioAutomation[] = [
  {
    id: "auto-morning",
    name: "Morning studio briefing",
    schedule: "Weekdays · 8:00 AM",
    description: "Sweep GitHub, Linear, Figma and Mail into your pinned Queue.",
    sources: ["github", "linear", "figma"],
    enabled: true,
    autonomy: "draft",
    lastRun: "Today · 8:00 AM",
  },
  {
    id: "auto-ci",
    name: "PR check watcher",
    schedule: "On every push",
    description: "Run contrast, depth-ladder and reflow checks, opening inline diffs when anything drifts.",
    sources: ["github"],
    enabled: true,
    autonomy: "ask",
    lastRun: "12m ago · Passed",
  },
  {
    id: "auto-triage",
    name: "Linear issue triage",
    schedule: "Hourly",
    description: "Assign owners and milestone tags to incoming studio bugs before queuing for approval.",
    sources: ["linear", "slack"],
    enabled: false,
    autonomy: "draft",
    lastRun: "Paused",
  },
];

const CONNECTORS: { id: string; brand: ToolBrand; name: string; scope: string }[] = [
  { id: "figma", brand: "figma", name: "Figma", scope: "Token frames and stone depth specs" },
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui · pull requests and checks" },
  { id: "linear", brand: "linear", name: "Linear", scope: "Release triage and milestones" },
  { id: "notion", brand: "notion", name: "Notion", scope: "Release notes and studio briefs" },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews" },
];

const CONTEXT_SOURCES: ContextSource[] = [
  { id: "press-spec", label: "Press principles & depth ladder", tokens: 18400 },
  { id: "press-loader", label: "components/press-loader.tsx", tokens: 11200 },
  { id: "pr-194", label: "PR #194 diff & CI trace", tokens: 24600 },
  { id: "lin-438", label: "Linear · LIN-438 & notes", tokens: 14100 },
];

const INITIAL_THREADS: Thread[] = [
  {
    id: "halo-recovery",
    title: "Halo deploy recovery",
    group: "pinned",
    turns: [
      {
        id: "t-1",
        request: "Why did the Halo build fail on main, and is PressLoader ready to ship alongside it?",
        stages: [
          { id: "st-1", loader: "keys", label: "Thinking through build error", title: "Read deploy logs", time: "0.8s" },
          { id: "st-2", loader: "carriage", label: "Inspecting layout imports", title: "Check font imports", time: "1.1s" },
          { id: "st-3", loader: "draft", label: "Drafting verification summary", title: "Summarize readiness", time: "0.7s" },
        ],
        answer:
          "The Halo failure was a leftover @fontsource/inter import after switching to Geist. That fix is verified and green, and PR #194 (PressLoader + AgentWorkspace) passes all 1,645 contrast pairs and depth checks with zero button outlines.",
      },
    ],
  },
  {
    id: "loader-kinetics",
    title: "Press loader kinetics",
    group: "recent",
    turns: [
      {
        id: "t-2",
        request: "How do the four PressLoader mechanisms divide agent states?",
        stages: [
          { id: "st-4", loader: "keys", label: "Reviewing PressLoader variants", title: "Map mechanisms", time: "0.6s" },
        ],
        answer:
          "Keys handle thinking and reasoning, Carriage handles builds and execution, Steps tracks multi-stage CI or sweeps in Blue 4 detents, and Draft animates calibrated slots while streaming prose or patching diffs.",
      },
    ],
  },
];

const SWEEP_STAGES: { id: string; loader: PressLoaderVariant; label: string; title: string }[] = [
  { id: "sw-1", loader: "keys", label: "Checking Figma token frames", title: "Figma" },
  { id: "sw-2", loader: "carriage", label: "Reading GitHub PR #194 checks", title: "GitHub" },
  { id: "sw-3", loader: "steps", label: "Syncing Linear milestone LIN-438", title: "Linear" },
  { id: "sw-4", loader: "draft", label: "Preparing studio queue", title: "Queue" },
];

const SHORTCUT_GROUPS = [
  {
    heading: "Navigate",
    items: [
      { keys: ["1"], label: "Queue" },
      { keys: ["2"], label: "Runs & workers" },
      { keys: ["3"], label: "Autonomy" },
      { keys: ["4"], label: "Apps & usage" },
      { keys: ["J", "K"], label: "Next / previous item" },
    ],
  },
  {
    heading: "Actions",
    items: [
      { keys: ["⌘K"], label: "Command menu" },
      { keys: ["S"], label: "Run or stop sweep" },
      { keys: ["C"], label: "New session" },
      { keys: ["I"], label: "Context & memory" },
      { keys: ["?"], label: "Toggle shortcuts" },
    ],
  },
] as const;

type View =
  | { kind: "home" }
  | { kind: "activity" }
  | { kind: "automations" }
  | { kind: "connectors" }
  | { kind: "thread"; id: string };

export type AgentWorkspaceProps = {
  /** Heading level for the workspace's primary title ("h1" when it is the whole page, "h2" inside another page). */
  headingAs?: "h1" | "h2";
  /** Quiet utility actions in the top corner: a world switcher, a theme toggle. */
  topActions?: ReactNode;
  className?: string;
};

/**
 * The agent workspace: one full-bleed screen, carried into each world. Press draws cool-gray trays and raised plates,
 * Depth a pure-white canvas with hairline cards, Device a machined workstation with a screen, a tape and a click wheel.
 * The props, the heading level and the corner actions are the same in all three.
 */
export function AgentWorkspace(props: AgentWorkspaceProps) {
  const Body = byWorld(useMaterial(), { press: AgentWorkspacePressBody, flat: AgentWorkspaceFlatBody, device: AgentWorkspaceDeviceBody });
  return <Body {...props} />;
}

/* ---------- Press body (the default) ---------- */

function AgentWorkspacePressBody({ headingAs = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  return (
    <div data-body="press" className="contents">
      <Toaster>
        <PressWorkspaceInner headingAs={headingAs} topActions={topActions} className={className} />
      </Toaster>
    </div>
  );
}

function PressWorkspaceInner({ headingAs = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const newRuleId = useId();
  const composerId = useId();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState<View>({ kind: "home" });
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [filterMode, setFilterMode] = useState<"pending" | "snoozed">("pending");
  const [activeReviewId, setActiveReviewId] = useState<string>(INITIAL_REVIEWS[0]!.id);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);

  /* PR #194 interactive lifecycle */
  const [prStage, setPrStage] = useState<PrStage>("draft");
  const [prChecks, setPrChecks] = useState<PrCheck[]>(INITIAL_PR_CHECKS);
  const [prFiles, setPrFiles] = useState<DiffFile[]>(INITIAL_PR_FILES);
  const [prPatchNotes, setPrPatchNotes] = useState<Record<string, string>>({});
  const prTimersRef = useRef<number[]>([]);

  /* Studio sweep popover */
  const [sweeping, setSweeping] = useState(false);
  const [sweepOpen, setSweepOpen] = useState(false);
  const [sweepIndex, setSweepIndex] = useState(0);
  const [sweepSeconds, setSweepSeconds] = useState(0);
  const sweepTimersRef = useRef<number[]>([]);

  /* Runs, Parallel Workers & Automations */
  const [activities, setActivities] = useState<ActivityTask[]>(INITIAL_ACTIVITIES);
  const [openActivityId, setOpenActivityId] = useState<string | null>(INITIAL_ACTIVITIES[0]!.id);
  const [workers, setWorkers] = useState<ParallelWorker[]>(INITIAL_WORKERS);
  const [workersRunning, setWorkersRunning] = useState(false);
  const workerTimersRef = useRef<number[]>([]);
  const [automations, setAutomations] = useState<StudioAutomation[]>(INITIAL_AUTOMATIONS);

  /* Connectors & Usage */
  const [connectedIds, setConnectedIds] = useState<string[]>(["figma", "github", "linear", "notion"]);
  const [usageWindow, setUsageWindow] = useState<"5h" | "week">("5h");

  /* Chat threads */
  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [prompt, setPrompt] = useState("");
  const [threadRunning, setThreadRunning] = useState(false);

  /* Command menu, Shortcuts sheet, Context drawer */
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdOpenedBy, setCmdOpenedBy] = useState<"keyboard" | "pointer">("keyboard");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [contextIds, setContextIds] = useState<string[]>(CONTEXT_SOURCES.map((s) => s.id));
  const [studioRules, setStudioRules] = useState<string[]>([
    "Press buttons carry top-lit shadows, never outlines.",
    "Use PressLoader mechanisms for live agent work.",
    "Pause all rAF loops automatically under reduced motion.",
  ]);
  const [newRuleText, setNewRuleText] = useState("");

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const scrollLockUntilRef = useRef(0);

  const pendingReviews = useMemo(() => reviews.filter((r) => r.status === "pending"), [reviews]);
  const snoozedReviews = useMemo(() => reviews.filter((r) => r.status === "snoozed"), [reviews]);
  const visibleReviews = filterMode === "snoozed" ? snoozedReviews : pendingReviews;
  const waitingActivities = useMemo(() => activities.filter((a) => a.status === "waiting"), [activities]);
  const runningActivities = useMemo(() => activities.filter((a) => a.status === "running"), [activities]);
  const contextTokens = useMemo(
    () => CONTEXT_SOURCES.filter((s) => contextIds.includes(s.id)).reduce((sum, s) => sum + s.tokens, 0),
    [contextIds],
  );
  const contextPct = Math.round((contextTokens / 128000) * 100);
  const activeThread = view.kind === "thread" ? threads.find((t) => t.id === view.id) ?? threads[0]! : undefined;

  const clearPrTimers = () => {
    prTimersRef.current.forEach((id) => window.clearTimeout(id));
    prTimersRef.current = [];
  };
  const clearSweepTimers = () => {
    sweepTimersRef.current.forEach((id) => window.clearTimeout(id));
    sweepTimersRef.current = [];
  };
  const clearWorkerTimers = () => {
    workerTimersRef.current.forEach((id) => window.clearTimeout(id));
    workerTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearPrTimers();
      clearSweepTimers();
      clearWorkerTimers();
    };
  }, []);

  /* Sweep timer */
  useEffect(() => {
    if (!sweeping) return;
    const id = window.setInterval(() => setSweepSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [sweeping]);

  const stopSweep = () => {
    clearSweepTimers();
    setSweeping(false);
  };

  const startSweep = () => {
    clearSweepTimers();
    setSweeping(true);
    setSweepOpen(true);
    setSweepIndex(0);
    setSweepSeconds(0);
    SWEEP_STAGES.forEach((_, idx) => {
      const id = window.setTimeout(() => setSweepIndex(idx), idx * 950);
      sweepTimersRef.current.push(id);
    });
    const finishId = window.setTimeout(() => {
      setSweeping(false);
      toast({ title: "Studio sweep complete", description: "4 items ready in your queue." });
    }, SWEEP_STAGES.length * 950 + 250);
    sweepTimersRef.current.push(finishId);
  };

  /* PR #194 lifecycle */
  const openPullRequest = () => {
    clearPrTimers();
    setPrStage("opening");
    setPrChecks(INITIAL_PR_CHECKS.map((c) => ({ ...c, status: "pending" })));
    prTimersRef.current.push(
      window.setTimeout(() => {
        setPrStage("checking");
        setPrChecks((prev) => prev.map((c, i) => (i === 0 ? { ...c, status: "running" } : c)));
      }, 1100),
    );
    INITIAL_PR_CHECKS.forEach((_, idx) => {
      prTimersRef.current.push(
        window.setTimeout(() => {
          setPrChecks((prev) =>
            prev.map((c, i) =>
              i <= idx ? { ...c, status: "passed" } : i === idx + 1 ? { ...c, status: "running" } : c,
            ),
          );
        }, 2100 + idx * 1050),
      );
    });
    prTimersRef.current.push(
      window.setTimeout(() => {
        setPrStage("ready");
        toast({ title: "PR #194 ready to merge", description: "All 3 Press checks passed." });
      }, 2100 + INITIAL_PR_CHECKS.length * 1050 + 180),
    );
  };

  const confirmMergePr = () => {
    clearPrTimers();
    setPrStage("merging");
    prTimersRef.current.push(
      window.setTimeout(() => {
        setPrStage("merged");
        toast({ title: "PR #194 merged into main", description: "Commit 6a4f12e landed · branch deleted." });
      }, 1250),
    );
  };

  const resetPrFlow = () => {
    clearPrTimers();
    setPrStage("draft");
    setPrChecks(INITIAL_PR_CHECKS.map((c) => ({ ...c, status: "pending" })));
  };

  const patchDiffLine = (fileId: string, lineIndex: number, note: string) => {
    setPrFiles((prev) =>
      prev.map((file) => {
        if (file.id !== fileId) return file;
        const lines = [...file.lines];
        lines.splice(lineIndex + 1, 0, { type: "add", text: `// Patched: ${note}` });
        return { ...file, added: file.added + 1, lines };
      }),
    );
    setPrPatchNotes((prev) => ({ ...prev, [fileId]: note }));
    toast({ title: "Patch applied", description: note });
  };

  /* Review queue helpers */
  const updateReview = (id: string, fn: (r: ReviewItem) => ReviewItem) =>
    setReviews((prev) => prev.map((r) => (r.id === id ? fn(r) : r)));

  const completeReview = (item: ReviewItem) => {
    setBusyReviewId(item.id);
    window.setTimeout(() => {
      updateReview(item.id, (r) => ({ ...r, status: "done" }));
      setBusyReviewId(null);
      toast({
        title: `${item.actionLabel} completed`,
        description: item.title,
        action: { label: "Undo", onClick: () => updateReview(item.id, (r) => ({ ...r, status: "pending" })) },
      });
    }, 500);
  };

  const snoozeReview = (item: ReviewItem, until: string) => {
    updateReview(item.id, (r) => ({ ...r, status: "snoozed", snoozedUntil: until }));
    toast({ title: `Snoozed until ${until}`, description: item.title });
  };

  const dismissReview = (item: ReviewItem) => {
    updateReview(item.id, (r) => ({ ...r, status: "dismissed" }));
    toast({
      title: "Dismissed from queue",
      description: item.title,
      action: { label: "Undo", onClick: () => updateReview(item.id, (r) => ({ ...r, status: "pending" })) },
    });
  };

  const focusReviewCard = (id: string) => {
    const target = reviews.find((r) => r.id === id);
    if (!target) return;
    if (target.status === "snoozed") setFilterMode("snoozed");
    else if (target.status === "pending") setFilterMode("pending");
    else updateReview(id, (r) => ({ ...r, status: "pending" }));
    scrollLockUntilRef.current = Date.now() + 700;
    setActiveReviewId(id);
    setCollapsedIds((prev) => ({ ...prev, [id]: false }));
    window.requestAnimationFrame(() => {
      cardRefs.current[id]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  useEffect(() => {
    if (view.kind !== "home" || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockUntilRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topId = visible[0]?.target.getAttribute("data-review-id");
        if (topId) setActiveReviewId(topId);
      },
      { rootMargin: "-185px 0px -60% 0px", threshold: 0.05 },
    );
    visibleReviews.forEach((item) => {
      const el = cardRefs.current[item.id];
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [view.kind, visibleReviews]);

  /* Parallel Workers */
  const spawnParallelWorkers = () => {
    clearWorkerTimers();
    setWorkersRunning(true);
    setWorkers(INITIAL_WORKERS.map((w) => ({ ...w, status: "running", progress: 14 })));
    const steps = [
      { ms: 700, prog: [42, 36, 30] },
      { ms: 1450, prog: [74, 68, 61] },
      { ms: 2250, prog: [100, 92, 86] },
      { ms: 2850, prog: [100, 100, 100] },
    ];
    steps.forEach(({ ms, prog }, sIdx) => {
      workerTimersRef.current.push(
        window.setTimeout(() => {
          setWorkers((prev) =>
            prev.map((w, i) => {
              if (w.status === "stopped") return w;
              const nextP = prog[i] ?? 100;
              return {
                ...w,
                progress: nextP,
                status: nextP >= 100 ? "done" : "running",
                note: nextP >= 100 ? "Ready" : undefined,
              };
            }),
          );
          if (sIdx === steps.length - 1) {
            setWorkersRunning(false);
            toast({ title: "All 3 workers finished", description: "Branch feat/press-loaders verified." });
          }
        }, ms),
      );
    });
  };

  const steerWorker = (id: string, instruction: string) => {
    setWorkers((prev) => prev.map((w) => (w.id === id ? { ...w, task: instruction } : w)));
    toast({ title: "Redirected worker", description: instruction });
  };

  const stopWorker = (id: string) => {
    setWorkers((prev) => prev.map((w) => (w.id === id ? { ...w, status: "stopped" } : w)));
  };

  /* Activity Approval Gate */
  const approveActivityTask = (id: string) => {
    setActivities((prev) =>
      prev.map((task) =>
        task.id !== id
          ? task
          : {
              ...task,
              status: "running",
              subtitle: "Running step 3 of 5 · Merging PR #194",
            },
      ),
    );
    window.setTimeout(() => {
      setActivities((prev) =>
        prev.map((task) =>
          task.id !== id
            ? task
            : {
                ...task,
                status: "done",
                subtitle: "Merged into main & regenerated registry docs",
                duration: "4.1s",
                steps: task.steps.map((s) => ({ ...s, status: "done", time: s.time || "0.9s" })),
              },
        ),
      );
      toast({ title: "Release 0.7 shipped", description: "PR #194 merged into main." });
    }, 1600);
  };

  const denyActivityTask = (id: string) => {
    setActivities((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "denied", subtitle: "Stopped at approval gate" } : t)),
    );
  };

  const rerunActivityTask = (id: string) => {
    const seed = INITIAL_ACTIVITIES.find((a) => a.id === id);
    if (!seed) return;
    setActivities((prev) => prev.map((t) => (t.id === id ? seed : t)));
  };

  /* Chat helpers */
  const startNewChat = () => {
    const id = `session-${Date.now()}`;
    const fresh: Thread = { id, title: "New session", group: "recent", turns: [] };
    setThreads((prev) => [fresh, ...prev]);
    setView({ kind: "thread", id });
    setPrompt("");
  };

  const discussInChat = (item: ReviewItem) => {
    const id = `discuss-${item.id}`;
    if (!threads.some((t) => t.id === id)) {
      const seeded: Thread = {
        id,
        title: item.title,
        group: "recent",
        turns: [
          {
            id: `turn-${item.id}`,
            request: `Walk me through "${item.title}" before I approve it.`,
            stages: [
              { id: "d1", loader: "keys", label: "Reviewing diff & metadata", title: "Inspect item", time: "0.7s" },
              { id: "d2", loader: "draft", label: "Summarizing impact", title: "Draft summary", time: "0.6s" },
            ],
            answer:
              item.rationale ??
              item.issueNote ??
              item.automationRule ??
              "Draft is verified against Press depth and contrast rules and ready for your sign-off.",
          },
        ],
      };
      setThreads((prev) => [seeded, ...prev]);
    }
    setView({ kind: "thread", id });
  };

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !activeThread) return;
    const turn: ChatTurn = {
      id: `turn-${Date.now()}`,
      request: trimmed,
      stages: [
        { id: "s1", loader: "keys", label: "Thinking through your request", title: "Analyze request", time: "0.9s" },
        { id: "s2", loader: "carriage", label: "Inspecting Press components", title: "Read workspace", time: "1.0s" },
        { id: "s3", loader: "draft", label: "Drafting response", title: "Write answer", time: "0.8s" },
      ],
      answer:
        "Checked the active Press components and tokens. All raised plates use top-lit shadows without button outlines, and PressLoader handles thinking, execution, verification and drafting in cool-gray trays.",
      live: true,
    };
    setThreadRunning(true);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, title: t.turns.length === 0 ? trimmed.slice(0, 34) : t.title, turns: [...t.turns, turn] }
          : t,
      ),
    );
    setPrompt("");
  };

  /* Command menu groups */
  const commandGroups: CommandGroup[] = useMemo(
    () => [
      {
        id: "actions",
        heading: "Quick dispatch",
        items: [
          { id: "act-sweep", label: "Run studio sweep", icon: <RetryIcon size={15} />, shortcut: "S" },
          {
            id: "act-pr",
            label: prStage === "draft" ? "Open pull request #194" : "Inspect pull request #194",
            icon: <GitBranchIcon size={15} />,
          },
          { id: "act-workers", label: "Run 3 parallel workers", icon: <PlayIcon size={15} /> },
          { id: "act-chat", label: "Start new session", icon: <PlusIcon size={15} />, shortcut: "C" },
          {
            id: "act-context",
            label: contextOpen ? "Close Context & memory" : "Open Context & memory",
            icon: <SlidersIcon size={15} />,
            shortcut: "I",
          },
          { id: "act-shortcuts", label: "Show keyboard shortcuts", icon: <SlidersIcon size={15} />, shortcut: "?" },
        ],
      },
      {
        id: "views",
        heading: "Workspace",
        items: [
          { id: "nav-home", label: "Queue", icon: <HomeIcon size={15} />, shortcut: "1" },
          { id: "nav-activity", label: "Runs & parallel workers", icon: <ActivityIcon size={15} />, shortcut: "2" },
          { id: "nav-automations", label: "Autonomy & rules", icon: <ZapIcon size={15} />, shortcut: "3" },
          { id: "nav-connectors", label: "Apps & usage", icon: <LayersIcon size={15} />, shortcut: "4" },
        ],
      },
    ],
    [contextOpen, prStage],
  );

  const handleCommandSelect = (item: CommandItem) => {
    if (item.id === "act-sweep") {
      setView({ kind: "home" });
      startSweep();
    } else if (item.id === "act-pr") {
      setView({ kind: "home" });
      if (prStage === "draft") openPullRequest();
    } else if (item.id === "act-workers") {
      setView({ kind: "activity" });
      spawnParallelWorkers();
    } else if (item.id === "act-chat") startNewChat();
    else if (item.id === "act-context") setContextOpen((v) => !v);
    else if (item.id === "act-shortcuts") setShortcutsOpen(true);
    else if (item.id === "nav-home") setView({ kind: "home" });
    else if (item.id === "nav-activity") setView({ kind: "activity" });
    else if (item.id === "nav-automations") setView({ kind: "automations" });
    else if (item.id === "nav-connectors") setView({ kind: "connectors" });
  };

  /* Global keyboard shortcuts */
  const shortcutRef = useRef({
    cmdOpen,
    shortcutsOpen,
    contextOpen,
    sweeping,
    viewKind: view.kind,
    reviews,
    activeReviewId,
    startSweep,
    stopSweep,
    startNewChat,
    focusReviewCard,
  });
  shortcutRef.current = {
    cmdOpen,
    shortcutsOpen,
    contextOpen,
    sweeping,
    viewKind: view.kind,
    reviews,
    activeReviewId,
    startSweep,
    stopSweep,
    startNewChat,
    focusReviewCard,
  };

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)) return;

      const s = shortcutRef.current;
      if (e.key === "Escape") {
        if (s.shortcutsOpen) {
          e.preventDefault();
          setShortcutsOpen(false);
        } else if (s.contextOpen) {
          e.preventDefault();
          setContextOpen(false);
        }
        return;
      }
      if (s.cmdOpen) return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
        return;
      }
      if (s.shortcutsOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === "1") {
        e.preventDefault();
        setView({ kind: "home" });
      } else if (lower === "2") {
        e.preventDefault();
        setView({ kind: "activity" });
      } else if (lower === "3") {
        e.preventDefault();
        setView({ kind: "automations" });
      } else if (lower === "4") {
        e.preventDefault();
        setView({ kind: "connectors" });
      } else if (lower === "s") {
        e.preventDefault();
        if (s.sweeping) s.stopSweep();
        else s.startSweep();
      } else if (lower === "c") {
        e.preventDefault();
        s.startNewChat();
      } else if (lower === "i") {
        e.preventDefault();
        setContextOpen((o) => !o);
      } else if ((lower === "j" || lower === "k") && s.viewKind === "home") {
        const list = s.reviews.filter((r) => r.status === "pending");
        if (list.length === 0) return;
        e.preventDefault();
        const cur = list.findIndex((r) => r.id === s.activeReviewId);
        const nextIdx = cur === -1 ? 0 : (cur + (lower === "j" ? 1 : -1) + list.length) % list.length;
        s.focusReviewCard(list[nextIdx]!.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const Heading = headingAs;
  const activeSweepStage = SWEEP_STAGES[Math.min(sweepIndex, SWEEP_STAGES.length - 1)]!;
  const usagePct = usageWindow === "5h" ? 42 : 68;

  return (
    <div
      className={
        "grid min-h-dvh w-full min-w-0 grid-cols-1 bg-canvas text-fg " +
        (sidebarOpen ? "lg:grid-cols-[15.5rem_minmax(0,1fr)] " : "lg:grid-cols-1 ") +
        className
      }
    >
      <CommandMenu
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        groups={commandGroups}
        onSelect={handleCommandSelect}
        openedBy={cmdOpenedBy}
      />

      <PressShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Left Recessed Warm-Stone Sidebar */}
      {sidebarOpen && (
        <aside className="hidden min-w-0 border-r border-line bg-tray lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <div className="flex items-center justify-between gap-2 px-3 pt-3.5 pb-2.5">
            <button
              type="button"
              onClick={startNewChat}
              className={PRESS_KEY_START}
            >
              <PlusIcon size={14} className="shrink-0 text-fg-muted" />
              <span className="truncate">New session</span>
            </button>

            <button
              type="button"
              aria-label="Hide sidebar"
              onClick={() => setSidebarOpen(false)}
              className={PRESS_KEY_ICON}
            >
              <SidebarIcon size={15} />
            </button>
          </div>

          <nav aria-label="Workspace" className="grid flex-1 content-start gap-5 overflow-y-auto px-3 py-2">
            <ul className="grid min-w-0">
              <li className="grid">
                <PressSidebarRow
                  active={view.kind === "home"}
                  icon={<HomeIcon size={14} />}
                  label="Queue"
                  meta={pendingReviews.length > 0 ? String(pendingReviews.length) : undefined}
                  onClick={() => setView({ kind: "home" })}
                />
              </li>
              <li className="grid">
                <PressSidebarRow
                  active={view.kind === "activity"}
                  icon={<ActivityIcon size={14} />}
                  label="Runs"
                  meta={
                    runningActivities.length > 0 || workersRunning
                      ? "Running"
                      : waitingActivities.length > 0
                        ? `${waitingActivities.length} waiting`
                        : String(activities.length)
                  }
                  metaTone={
                    runningActivities.length > 0 || workersRunning
                      ? "blue"
                      : waitingActivities.length > 0
                        ? "amber"
                        : "muted"
                  }
                  onClick={() => setView({ kind: "activity" })}
                />
              </li>
              <li className="grid">
                <PressSidebarRow
                  active={view.kind === "automations"}
                  icon={<ZapIcon size={14} />}
                  label="Autonomy"
                  meta={`${automations.filter((a) => a.enabled).length}/${automations.length}`}
                  onClick={() => setView({ kind: "automations" })}
                />
              </li>
              <li className="grid">
                <PressSidebarRow
                  active={view.kind === "connectors"}
                  icon={<LayersIcon size={14} />}
                  label="Apps"
                  meta={`${connectedIds.length}/${CONNECTORS.length}`}
                  onClick={() => setView({ kind: "connectors" })}
                />
              </li>
            </ul>

            <div className="grid min-w-0 gap-1">
              <p className="px-2.5 pb-1 text-caption font-title text-fg-subtle">Sessions</p>
              <ul className="grid min-w-0">
                {threads.map((t) => (
                  <li key={t.id} className="grid">
                    <PressSidebarRow
                      active={view.kind === "thread" && view.id === t.id}
                      label={t.title}
                      onClick={() => setView({ kind: "thread", id: t.id })}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="grid gap-1.5 border-t border-line px-3 py-3">
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="matter-target relative flex min-h-8 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-control px-2.5 text-left text-caption text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span>Shortcuts</span>
              <Kbd>?</Kbd>
            </button>
            <button
              type="button"
              onClick={() => setView({ kind: "connectors" })}
              className="matter-target relative grid w-full min-w-0 cursor-pointer gap-1.5 rounded-control bg-surface-1 px-2.5 py-2 text-left shadow-[var(--highlight),var(--block-lift)] transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="flex items-center justify-between gap-2 text-caption">
                <span className="font-title text-fg">matter press</span>
                <span className="tabular-nums text-fg-subtle">42% used</span>
              </span>
              <span className="block h-1.5 w-full overflow-hidden rounded-pill bg-slot shadow-(--slot-shade)">
                <span className="block h-full w-[42%] rounded-pill bg-accent" />
              </span>
            </button>
          </div>
        </aside>
      )}

      {/* Main Warm-Stone Right Pane */}
      <div className="flex min-h-dvh min-w-0 flex-col bg-canvas">
        {/* Top Utility Bar */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-8">
          <div className="flex min-w-0 items-center gap-1.5">
            {!sidebarOpen && (
              <div className="hidden items-center gap-1.5 lg:flex">
                <button
                  type="button"
                  aria-label="Show sidebar"
                  onClick={() => setSidebarOpen(true)}
                  className={PRESS_KEY_ICON}
                >
                  <SidebarIcon size={15} />
                </button>
                <button type="button" onClick={startNewChat} className={PRESS_KEY_SECONDARY}>
                  <PlusIcon size={13} />
                  <span>New session</span>
                </button>
              </div>
            )}

            <nav aria-label="Workspace navigation" className="flex min-w-0 flex-wrap items-center gap-1 lg:hidden">
              {(
                [
                  ["home", "Queue", <HomeIcon key="h" size={14} />],
                  ["activity", "Runs", <ActivityIcon key="a" size={14} />],
                  ["automations", "Autonomy", <ZapIcon key="z" size={14} />],
                  ["connectors", "Apps", <LayersIcon key="l" size={14} />],
                ] as const
              ).map(([kind, label, icon]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setView({ kind })}
                  aria-current={view.kind === kind ? "page" : undefined}
                  className={
                    "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control px-2.5 text-caption transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                    (view.kind === kind
                      ? "bg-block font-title text-fg shadow-[var(--highlight),var(--block-lift)]"
                      : "text-fg-muted hover:text-fg")
                  }
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Open quick dispatch command menu"
              onClick={() => {
                setCmdOpenedBy("pointer");
                setCmdOpen(true);
              }}
              className={PRESS_KEY_SECONDARY}
            >
              <SearchIcon size={12} className="shrink-0 text-fg-muted" />
              <span className="hidden sm:inline">Command</span>
              <Kbd>⌘K</Kbd>
            </button>

            <button
              type="button"
              aria-pressed={contextOpen}
              onClick={() => setContextOpen((v) => !v)}
              className={
                contextOpen
                  ? "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3 text-caption font-title text-accent-fg shadow-[var(--highlight),var(--block-lift)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  : PRESS_KEY_SECONDARY
              }
            >
              <SlidersIcon size={12} className="shrink-0" />
              <span>Context</span>
              <span className={"font-normal tabular-nums " + (contextOpen ? "opacity-80" : "text-fg-subtle")}>
                {contextPct}%
              </span>
            </button>

            <Popover open={sweepOpen} onOpenChange={setSweepOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={
                    sweeping
                      ? "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-control bg-accent px-3 text-caption font-title text-accent-fg shadow-[var(--highlight),var(--block-lift)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      : PRESS_KEY_SECONDARY
                  }
                >
                  {sweeping ? (
                    <>
                      <span>Sweeping</span>
                      <span className="font-normal tabular-nums opacity-85">
                        {Math.min(SWEEP_STAGES.length, sweepIndex + 1)}/{SWEEP_STAGES.length}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckIcon size={12} className="shrink-0 text-success-mark" />
                      <span>Last sweep</span>
                      <span className="font-normal tabular-nums text-fg-subtle">3.2s</span>
                    </>
                  )}
                  <ChevronDownIcon
                    size={12}
                    className={"shrink-0 transition-transform duration-(--dur-instant) ease-matter " + (sweepOpen ? "rotate-180" : "")}
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent label="Studio sweep" align="end" size="lg" sideOffset={8}>
                <div className="grid min-w-0 gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-caption tabular-nums text-fg-subtle">
                      {sweeping ? `Running · ${sweepSeconds}s` : "Checked 3m ago"}
                    </span>
                    <PressActionKey
                      primary={!sweeping}
                      onClick={sweeping ? stopSweep : startSweep}
                      className="h-7 px-2.5 text-caption"
                    >
                      {sweeping ? <StopIcon size={10} /> : <RetryIcon size={11} />}
                      <span>{sweeping ? "Stop" : "Run sweep"}</span>
                    </PressActionKey>
                  </div>

                  <PressLoader
                    size="sm"
                    variant={sweeping ? activeSweepStage.loader : "steps"}
                    label={sweeping ? activeSweepStage.label : "All 4 connected apps synced"}
                    step={sweeping ? sweepIndex + 1 : SWEEP_STAGES.length}
                    steps={SWEEP_STAGES.length}
                    seconds={sweeping ? sweepSeconds : 3}
                    paused={!sweeping}
                  />

                  <ul className="grid gap-1 rounded-control bg-tray p-1.5 shadow-(--tray-shade)">
                    {SWEEP_STAGES.map((st, idx) => {
                      const done = !sweeping || idx < sweepIndex;
                      const current = sweeping && idx === sweepIndex;
                      return (
                        <li
                          key={st.id}
                          className={
                            "flex items-center justify-between gap-2 rounded-control px-2.5 py-1.5 text-caption " +
                            (current
                              ? "bg-block font-title text-fg shadow-[var(--highlight),var(--block-lift)]"
                              : "text-fg-muted")
                          }
                        >
                          <span className="truncate">{st.label}</span>
                          <span className={done ? "font-title text-fg" : current ? "font-title text-accent-text" : "text-fg-subtle"}>
                            {done ? "Done" : current ? "Now" : "Queued"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </PopoverContent>
            </Popover>

            {topActions}
          </div>
        </div>

        {/* VIEW 1: QUEUE — PINNED BRIEFING & RECESSED QUICK-LINKS TRAY + WIDE RAISED PLATES */}
        {view.kind === "home" && (
          <div className="flex min-w-0 flex-1 flex-col">
            <header
              aria-label="Studio briefing"
              className="z-20 border-b border-line bg-canvas sm:sticky sm:top-0"
            >
              <div className="mx-auto w-full max-w-[74rem] px-5 pt-4 pb-4 sm:px-10 lg:px-12">
                <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
                  <div className="grid min-w-0 gap-1">
                    <p className="text-caption text-fg-subtle">matter press · Tuesday</p>
                    <Heading
                      tabIndex={headingAs === "h1" ? -1 : undefined}
                      className="flex flex-wrap items-baseline gap-x-2.5 text-fg outline-none"
                    >
                      {sweeping ? (
                        <span className="text-h1 font-title text-fg">Sweeping apps</span>
                      ) : pendingReviews.length > 0 ? (
                        <>
                          <span className="inline-flex items-baseline text-figure-lg font-label leading-none tabular-nums text-fg">
                            <RollingNumber value={pendingReviews.length} />
                          </span>
                          <span className="text-h1 font-title text-fg-muted">ready for you</span>
                        </>
                      ) : (
                        <span className="text-h1 font-title text-fg">All clear</span>
                      )}
                    </Heading>
                    <p className="text-small text-fg-muted">
                      {sweeping
                        ? activeSweepStage.label
                        : pendingReviews.length > 0
                          ? "From GitHub, Linear, Figma and Mail."
                          : "Everything from your connected apps is handled."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {(snoozedReviews.length > 0 || pendingReviews.length < INITIAL_REVIEWS.length) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {snoozedReviews.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFilterMode((m) => (m === "snoozed" ? "pending" : "snoozed"))}
                            className={PRESS_KEY_SM}
                          >
                            <ClockIcon size={12} />
                            <span className="tabular-nums">
                              {filterMode === "snoozed" ? "Back to queue" : `${snoozedReviews.length} later`}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReviews(INITIAL_REVIEWS);
                            setFilterMode("pending");
                            setActiveReviewId(INITIAL_REVIEWS[0]!.id);
                          }}
                          className="matter-target relative inline-flex h-7 cursor-pointer items-center rounded-control px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          Reset queue
                        </button>
                      </div>
                    )}

                    <div className="hidden items-center gap-2 text-caption text-fg-subtle lg:flex">
                      <span className="inline-flex items-center gap-1">
                        <Kbd>J</Kbd>
                        <Kbd>K</Kbd>
                        <span className="ml-0.5">navigate</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setShortcutsOpen(true)}
                        className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <Kbd>?</Kbd>
                        <span>shortcuts</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Recessed Cool-Gray Quick-Links Tray: only the active item rises as a top-lit block */}
                <nav
                  aria-label="Review queue"
                  className="mt-4 grid min-w-0 grid-cols-1 gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) sm:grid-cols-2 xl:grid-cols-4"
                >
                  {reviews.map((item) => {
                    const isActive =
                      !sweeping &&
                      item.id === activeReviewId &&
                      (item.status === "pending" || (filterMode === "snoozed" && item.status === "snoozed"));
                    const isDone = item.status === "done";
                    const isSnoozed = item.status === "snoozed";
                    const isDismissed = item.status === "dismissed";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => focusReviewCard(item.id)}
                        className={
                          "matter-target relative flex min-h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition-[background-color,color,box-shadow,transform] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                          (isActive
                            ? "bg-block text-fg shadow-[var(--highlight),var(--block-lift)]"
                            : "bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={
                            "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius-control)-2px)] " +
                            (isDone
                              ? "text-success-mark"
                              : isActive
                                ? "bg-transparent"
                                : "bg-surface-1")
                          }
                        >
                          {isDone ? (
                            <CheckIcon size={13} />
                          ) : isSnoozed ? (
                            <ClockIcon size={13} className="text-fg-subtle" />
                          ) : (
                            <SourceMark source={item.source} />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-caption">
                          <span
                            className={
                              isDone || isDismissed
                                ? "font-normal text-fg-subtle line-through"
                                : isActive
                                  ? "font-title text-fg"
                                  : "font-title text-fg-muted"
                            }
                          >
                            {item.title}
                          </span>
                        </span>
                        <span
                          className={
                            "shrink-0 px-1 text-caption " +
                            (isDone
                              ? "font-title text-fg"
                              : isActive
                                ? "font-title text-fg"
                                : "font-normal text-fg-subtle")
                          }
                        >
                          {isSnoozed ? "Later" : isDismissed ? "Skipped" : item.sourceTag}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </header>

            {/* Wide scrollable raised stone review plates */}
            <div className="mx-auto w-full max-w-[74rem] flex-1 px-5 pt-7 pb-24 sm:px-10 lg:px-12">
              <section aria-label="Items to review" className="grid min-w-0 content-start gap-6">
                <AnimatePresence initial={false}>
                  {visibleReviews.map((item) => {
                    const isPrCard = item.id === "pr-press-loaders";
                    const isActive = !sweeping && item.id === activeReviewId;
                    const collapsed = Boolean(collapsedIds[item.id]);
                    const isBusy = busyReviewId === item.id;
                    const headerTag = isPrCard
                      ? prStage === "draft"
                        ? "Branch ready"
                        : prStage === "opening"
                          ? "Opening PR…"
                          : prStage === "checking"
                            ? "PR #194 · Checks"
                            : prStage === "ready" || prStage === "confirm-merge"
                              ? "PR #194 · Ready"
                              : prStage === "merging"
                                ? "Merging…"
                                : "PR #194 · Merged"
                      : item.sourceTag;

                    return (
                      <motion.article
                        key={item.id}
                        data-review-id={item.id}
                        ref={(el) => {
                          cardRefs.current[item.id] = el;
                        }}
                        initial={reduced ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        onPointerDown={() => setActiveReviewId(item.id)}
                        onFocusCapture={() => setActiveReviewId(item.id)}
                        aria-label={item.title}
                        className={PRESS_RAISED_PLATE + " grid min-w-0 scroll-mt-48 overflow-hidden"}
                      >
                        <div className={"flex min-w-0 items-center justify-between gap-3 px-6 py-4 " + (collapsed ? "" : "border-b border-line")}>
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="grid size-7 shrink-0 place-items-center rounded-control bg-surface-1 shadow-[var(--highlight),var(--block-lift)]"
                            >
                              {isPrCard && prStage === "merged" ? (
                                <CheckIcon size={14} className="text-success-mark" />
                              ) : (
                                <SourceMark source={item.source} />
                              )}
                            </span>
                            <p title={item.title} className="min-w-0 flex-1 truncate text-body font-title text-fg">{item.title}</p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={
                                "hidden rounded-control bg-tray px-2 py-0.5 text-caption font-title shadow-(--tray-shade) sm:inline " +
                                (isPrCard && prStage === "merged" ? "text-fg" : "text-fg-muted")
                              }
                            >
                              {headerTag}
                            </span>
                            <button
                              type="button"
                              aria-expanded={!collapsed}
                              aria-label={collapsed ? `Expand ${item.title}` : `Collapse ${item.title}`}
                              onClick={() => setCollapsedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                              className={PRESS_KEY_ICON_SM}
                            >
                              <ChevronDownIcon
                                size={14}
                                className={"transition-transform duration-(--dur-instant) ease-matter " + (collapsed ? "-rotate-90" : "")}
                              />
                            </button>
                          </div>
                        </div>

                        {!collapsed && (
                          <>
                            <div className="grid min-w-0 gap-4 px-6 py-5">
                              {isPrCard && (
                                <PressPrBody
                                  files={prFiles}
                                  patchNotes={prPatchNotes}
                                  rationale={item.rationale}
                                  stage={prStage}
                                  checks={prChecks}
                                  onPatchLine={patchDiffLine}
                                  onConfirmMerge={confirmMergePr}
                                  onCancelMerge={() => setPrStage("ready")}
                                />
                              )}

                              {item.kind === "issue" && (
                                <div className="grid min-w-0 gap-4">
                                  <p className="text-small font-title text-fg">
                                    {item.issueId} · {item.issueTitle}
                                  </p>
                                  <dl className="m-0 grid gap-2 rounded-control bg-tray p-4 shadow-(--tray-shade) sm:grid-cols-3">
                                    {item.issueChanges?.map((c) => (
                                      <div key={c.field} className="grid gap-1">
                                        <dt className="text-caption text-fg-subtle">{c.field}</dt>
                                        <dd className="m-0 flex flex-wrap items-baseline gap-1.5 text-small">
                                          <span className="text-fg-muted">{c.from}</span>
                                          <span aria-hidden="true" className="text-fg-subtle">→</span>
                                          <span className="font-title text-fg">{c.to}</span>
                                        </dd>
                                      </div>
                                    ))}
                                  </dl>
                                  {item.issueNote && <p className="text-small text-fg-muted">{item.issueNote}</p>}
                                </div>
                              )}

                              {item.kind === "email" && (
                                <div className="grid min-w-0 gap-3">
                                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-caption text-fg-muted">
                                    <span>To: <span className="font-title text-fg">{item.recipient}</span></span>
                                    <span>{item.subject}</span>
                                  </div>
                                  <textarea
                                    aria-label={`Draft email to ${item.recipient}`}
                                    rows={5}
                                    value={item.draftBody ?? ""}
                                    onChange={(e) => updateReview(item.id, (r) => ({ ...r, draftBody: e.target.value }))}
                                    className="w-full min-w-0 resize-y rounded-control bg-cut p-3.5 text-small leading-relaxed text-fg shadow-(--cut-shade) focus-visible:outline-2 focus-visible:outline-focus"
                                  />
                                </div>
                              )}

                              {item.kind === "automation" && (
                                <div className="grid min-w-0 gap-3">
                                  <dl className="m-0 grid gap-3 rounded-control bg-tray p-4 shadow-(--tray-shade) sm:grid-cols-3">
                                    <div className="grid gap-1">
                                      <dt className="text-caption text-fg-subtle">Name</dt>
                                      <dd className="m-0 text-small font-title text-fg">{item.automationName}</dd>
                                    </div>
                                    <div className="grid gap-1">
                                      <dt className="text-caption text-fg-subtle">Schedule</dt>
                                      <dd className="m-0 text-small font-title text-fg">{item.automationSchedule}</dd>
                                    </div>
                                    <div className="grid gap-1">
                                      <dt className="text-caption text-fg-subtle">Sources</dt>
                                      <dd className="m-0 text-small font-title text-fg">{item.automationSources}</dd>
                                    </div>
                                  </dl>
                                  <p className="text-small text-fg-muted">{item.automationRule}</p>
                                </div>
                              )}
                            </div>

                            {/* Raised Plate Action Footer — ZERO button outlines */}
                            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-2 px-6 py-3.5">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                {filterMode === "snoozed" ? (
                                  <PressActionKey primary={isActive} onClick={() => updateReview(item.id, (r) => ({ ...r, status: "pending" }))}>
                                    Move back to queue
                                  </PressActionKey>
                                ) : isPrCard ? (
                                  prStage === "draft" ? (
                                    <PressActionKey primary={isActive} onClick={openPullRequest}>
                                      <GitBranchIcon size={13} />
                                      <span>Open pull request</span>
                                    </PressActionKey>
                                  ) : prStage === "opening" || prStage === "checking" || prStage === "merging" ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        clearPrTimers();
                                        setPrStage(prStage === "merging" ? "ready" : "draft");
                                      }}
                                      className={PRESS_KEY_SECONDARY}
                                    >
                                      <StopIcon size={10} />
                                      <span>Stop</span>
                                    </button>
                                  ) : prStage === "ready" ? (
                                    <>
                                      <PressActionKey primary={isActive} onClick={() => setPrStage("confirm-merge")}>
                                        <CheckIcon size={13} />
                                        <span>Squash &amp; merge</span>
                                      </PressActionKey>
                                      <button
                                        type="button"
                                        onClick={() => setView({ kind: "activity" })}
                                        className={PRESS_KEY_SECONDARY}
                                      >
                                        View in Runs
                                      </button>
                                    </>
                                  ) : prStage === "confirm-merge" ? (
                                    <span className="text-caption text-fg-muted">Confirm merge in the approval tray above</span>
                                  ) : (
                                    <>
                                      <PressActionKey primary onClick={() => setView({ kind: "activity" })}>
                                        View in Runs
                                      </PressActionKey>
                                      <button type="button" onClick={resetPrFlow} className={PRESS_KEY_SECONDARY}>
                                        <UndoIcon size={12} />
                                        <span>Replay PR flow</span>
                                      </button>
                                    </>
                                  )
                                ) : (
                                  <PressActionKey primary={isActive} disabled={isBusy} onClick={() => completeReview(item)}>
                                    {isBusy ? "Applying…" : item.actionLabel}
                                  </PressActionKey>
                                )}

                                {filterMode === "pending" && (!isPrCard || prStage === "draft" || prStage === "ready") && (
                                  <Menu
                                    label={`Snooze ${item.title}`}
                                    align="start"
                                    trigger={
                                      <button type="button" aria-label={`Snooze ${item.title}`} className={PRESS_KEY_ICON}>
                                        <ClockIcon size={15} />
                                      </button>
                                    }
                                  >
                                    <MenuItem shortcut="6:00 PM" onSelect={() => snoozeReview(item, "today at 6:00 PM")}>
                                      Later today
                                    </MenuItem>
                                    <MenuItem shortcut="9:00 AM" onSelect={() => snoozeReview(item, "tomorrow at 9:00 AM")}>
                                      Tomorrow
                                    </MenuItem>
                                  </Menu>
                                )}

                                {(!isPrCard || prStage !== "merged") && (
                                  <button
                                    type="button"
                                    aria-label={`Discuss ${item.title} in session`}
                                    onClick={() => discussInChat(item)}
                                    className={PRESS_KEY_ICON}
                                  >
                                    <MessageIcon size={14} />
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                aria-label={`Dismiss ${item.title}`}
                                onClick={() => dismissReview(item)}
                                className={PRESS_KEY_ICON}
                              >
                                <XIcon size={14} />
                              </button>
                            </div>
                          </>
                        )}
                      </motion.article>
                    );
                  })}
                </AnimatePresence>

                {visibleReviews.length === 0 && !sweeping && (
                  <div className={PRESS_RAISED_PLATE + " grid min-h-64 place-items-center p-10 text-center"}>
                    <div className="grid max-w-[34ch] justify-items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-control bg-surface-1 text-success-mark shadow-[var(--highlight),var(--block-lift)]">
                        <CheckIcon size={18} />
                      </span>
                      <p className="text-body font-title text-fg">Everything is clear</p>
                      <p className="text-small text-fg-muted">
                        Your connected apps are caught up. Run a fresh sweep or inspect runs.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        <PressActionKey primary onClick={startSweep}>
                          <RetryIcon size={12} />
                          <span>Run sweep</span>
                        </PressActionKey>
                        <button type="button" onClick={() => setView({ kind: "activity" })} className={PRESS_KEY_SECONDARY}>
                          Open Runs
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* VIEW 2: RUNS — PARALLEL WORKERS WITH LIVE PRESSLOADERS & APPROVAL GATE */}
        {view.kind === "activity" && (
          <section aria-label="Agent runs and parallel workers" className="mx-auto w-full max-w-[68rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-6">
              <div className="grid gap-1">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Runs
                </Heading>
                <p className="text-body text-fg-muted">
                  {waitingActivities.length > 0
                    ? `${activities.length} runs tracked · ${waitingActivities.length} waiting for approval.`
                    : `${activities.length} runs tracked · All gates resolved.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PressActionKey primary disabled={workersRunning} onClick={spawnParallelWorkers}>
                  <PlayIcon size={12} />
                  <span>{workersRunning ? "Running 3 workers…" : "Run 3 workers"}</span>
                </PressActionKey>
                <button type="button" onClick={() => setView({ kind: "home" })} className={PRESS_KEY_SECONDARY}>
                  Back to queue
                </button>
              </div>
            </div>

            {/* Parallel Workers Plate showcasing keys, carriage & draft PressLoaders live */}
            <div className={PRESS_RAISED_PLATE + " mb-8 overflow-hidden"}>
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
                <div className="grid gap-0.5">
                  <p className="text-body font-title text-fg">Parallel workers</p>
                  <p className="text-caption text-fg-muted">
                    {workersRunning
                      ? `${workers.filter((w) => w.status === "running").length} active on feat/press-loaders`
                      : "Concurrent UI, QA, and Docs workers with live PressLoader instruments"}
                  </p>
                </div>
                <PressActionKey primary={!workersRunning} disabled={workersRunning} onClick={spawnParallelWorkers} className="px-3 text-caption">
                  <PlayIcon size={11} />
                  <span>{workersRunning ? "Running…" : "Run 3 workers"}</span>
                </PressActionKey>
              </div>

              <div className="grid gap-3 p-5">
                {workers.map((worker) => (
                  <PressWorkerRow
                    key={worker.id}
                    worker={worker}
                    onSteer={(text) => steerWorker(worker.id, text)}
                    onStop={() => stopWorker(worker.id)}
                  />
                ))}
              </div>
            </div>

            {/* Activity Task Plates */}
            <div className="grid gap-4">
              {activities.map((task) => {
                const isOpen = openActivityId === task.id;
                return (
                  <article key={task.id} aria-label={task.title} className={PRESS_RAISED_PLATE + " overflow-hidden"}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenActivityId(isOpen ? null : task.id)}
                      className="matter-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 px-6 py-4 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={
                            "grid size-8 shrink-0 place-items-center rounded-control bg-surface-1 shadow-[var(--highlight),var(--block-lift)] " +
                            (task.status === "waiting"
                              ? "text-data-amber-text"
                              : task.status === "running"
                                ? "text-accent-text"
                                : "text-fg")
                          }
                        >
                          {task.status === "waiting" ? (
                            <ShieldIcon size={14} />
                          ) : task.status === "running" ? (
                            <ActivityIcon size={14} />
                          ) : task.tools[0] ? (
                            <BrandLogo brand={task.tools[0]} colored />
                          ) : (
                            <CheckIcon size={14} className="text-success-mark" />
                          )}
                        </span>
                        <div className="grid min-w-0 flex-1 gap-0.5">
                          <span title={task.title} className="truncate text-body font-title text-fg">{task.title}</span>
                          <span title={task.subtitle} className="truncate text-caption text-fg-muted">{task.subtitle}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-caption font-title text-fg"
                        >
                          <StatusDot tone={task.status === "waiting" ? "warning" : task.status === "running" ? "info" : task.status === "denied" ? "danger" : "success"} />
                          {task.status === "waiting" ? "Needs approval" : task.status === "running" ? "Running" : task.status === "denied" ? "Stopped" : "Done"}
                        </span>
                        <span className="hidden text-caption tabular-nums text-fg-subtle sm:inline">{task.duration}</span>
                        <ChevronRightIcon
                          size={13}
                          className={"transition-transform duration-(--dur-instant) ease-matter " + (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")}
                        />
                      </div>
                    </button>

                    {task.status === "running" && (
                      <div className="border-t border-line px-6 py-3.5">
                        <PressLoader variant="steps" label={task.subtitle} step={3} steps={5} seconds={3} paused={false} />
                      </div>
                    )}

                    {task.status === "waiting" && task.approval && (
                      <div className="grid gap-3 border-t border-line bg-tray px-6 py-4 shadow-(--tray-shade)">
                        <div className="flex items-center gap-2 text-small font-title text-fg">
                          <ShieldIcon size={14} className="shrink-0 text-data-amber-text" />
                          <span>{task.approval.title}</span>
                        </div>
                        <div className="rounded-control bg-cut px-3 py-2 font-mono text-caption text-fg shadow-(--cut-shade) whitespace-pre-wrap [overflow-wrap:anywhere]">
                          {task.approval.command}
                        </div>
                        <p className="text-caption text-fg-muted">{task.approval.scope}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          <PressActionKey primary onClick={() => approveActivityTask(task.id)}>
                            <CheckIcon size={13} />
                            <span>Approve &amp; continue</span>
                          </PressActionKey>
                          <button type="button" onClick={() => denyActivityTask(task.id)} className={PRESS_KEY_SECONDARY}>
                            Deny
                          </button>
                        </div>
                      </div>
                    )}

                    {isOpen && (
                      <div className="grid gap-4 border-t border-line px-6 py-4">
                        <ul className="grid gap-1.5 rounded-control bg-tray p-2 shadow-(--tray-shade)">
                          {task.steps.map((s, idx) => (
                            <li
                              key={s.id}
                              className={
                                "flex items-center justify-between gap-3 rounded-control px-3 py-2 text-caption " +
                                (s.status === "active"
                                  ? "bg-block font-title text-fg shadow-[var(--highlight),var(--block-lift)]"
                                  : "text-fg-muted")
                              }
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span className="tabular-nums text-fg-subtle">{idx + 1}.</span>
                                <span className="truncate font-title text-fg">{s.title}</span>
                                <span className="hidden truncate text-fg-subtle sm:inline">· {s.summary}</span>
                              </span>
                              <span className="shrink-0 tabular-nums text-fg-subtle">{s.time || "Queued"}</span>
                            </li>
                          ))}
                        </ul>

                        {task.commands.length > 0 && <PressCommandTrace label="Executed commands" commands={task.commands} />}

                        {(task.status === "done" || task.status === "denied") && (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-caption text-fg-subtle">{task.when}</span>
                            <button type="button" onClick={() => rerunActivityTask(task.id)} className={PRESS_KEY_SM}>
                              <RetryIcon size={11} />
                              <span>{task.id === "release-gate" ? "Reset gate" : "Re-run"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* VIEW 3: AUTONOMY — PRESS AUTONOMYGATE + SCHEDULED RULES */}
        {view.kind === "automations" && (
          <section aria-label="Autonomy and scheduled rules" className="mx-auto w-full max-w-[68rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-8">
              <div className="grid gap-1">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Autonomy
                </Heading>
                <p className="text-body text-fg-muted">
                  Set how much authority the studio agent holds and govern scheduled workflows.
                </p>
              </div>
              <button type="button" onClick={() => setView({ kind: "home" })} className={PRESS_KEY_SECONDARY}>
                Back to queue
              </button>
            </div>

            <div className="grid gap-8">
              <div className={PRESS_RAISED_PLATE + " p-6"}>
                <AutonomyGate label="Studio autonomy stance" defaultMode="confirm" actionBudget={12} initialUsed={4} />
              </div>

              <div className="grid gap-4">
                <h2 className="text-body font-title text-fg">Scheduled rules</h2>
                {automations.map((auto) => (
                  <article key={auto.id} className={PRESS_RAISED_PLATE + " grid gap-4 p-5"}>
                    <Switch
                      align="end"
                      checked={auto.enabled}
                      onCheckedChange={(checked) => {
                        setAutomations((prev) => prev.map((a) => (a.id === auto.id ? { ...a, enabled: checked } : a)));
                        toast({ title: `${auto.name} ${checked ? "enabled" : "paused"}` });
                      }}
                      className="min-w-0"
                      label={
                        <span className="grid min-w-0 flex-1 gap-1">
                          <span className="text-body font-title text-fg">{auto.name}</span>
                          <span className="text-small font-normal text-fg-muted">{auto.description}</span>
                          <span className="text-caption font-normal text-fg-subtle">
                            {auto.schedule} · {auto.lastRun}
                          </span>
                        </span>
                      }
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <div className="flex items-center gap-1.5">
                        {auto.sources.map((b) => (
                          <span key={b} className="grid size-6 place-items-center rounded-control bg-surface-1 shadow-[var(--highlight),var(--block-lift)]">
                            <BrandLogo brand={b} colored={auto.enabled} />
                          </span>
                        ))}
                      </div>
                      <Segmented
                        legend={`Autonomy for ${auto.name}`}
                        size="sm"
                        value={auto.autonomy}
                        onValueChange={(v) =>
                          setAutomations((prev) =>
                            prev.map((a) => (a.id === auto.id ? { ...a, autonomy: v as AutomationAutonomy } : a)),
                          )
                        }
                        options={[
                          { value: "ask", label: "Ask first" },
                          { value: "draft", label: "Draft only" },
                          { value: "auto", label: "Auto-run" },
                        ]}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* VIEW 4: APPS & USAGE — REAL COMPANY BRANDS + PRESS SWITCH + CUT-IN QUOTA SLOT */}
        {view.kind === "connectors" && (
          <section aria-label="Apps and usage" className="mx-auto w-full max-w-[60rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-8">
              <div className="grid gap-1">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Apps
                </Heading>
                <p className="text-body text-fg-muted">
                  Connected instruments the agent reads during sweeps and runs.
                </p>
              </div>
              <button type="button" onClick={() => setView({ kind: "home" })} className={PRESS_KEY_SECONDARY}>
                Back to queue
              </button>
            </div>

            <div className={PRESS_RAISED_PLATE + " divide-y divide-line overflow-hidden"}>
              {CONNECTORS.map((item) => {
                const on = connectedIds.includes(item.id);
                return (
                  <div key={item.id} className="px-6 py-4">
                    <Switch
                      align="end"
                      checked={on}
                      onCheckedChange={(checked) => {
                        setConnectedIds((prev) => (checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)));
                        toast({ title: `${item.name} ${checked ? "connected" : "disconnected"}` });
                      }}
                      className="min-w-0"
                      label={
                        <span className="flex min-w-0 flex-1 items-center gap-3.5">
                          <span
                            aria-hidden="true"
                            className={
                              "grid size-9 shrink-0 place-items-center rounded-control transition-[background-color,opacity,box-shadow] duration-(--dur-instant) ease-matter " +
                              (on
                                ? "bg-surface-1 shadow-[var(--highlight),var(--block-lift)]"
                                : "bg-tray text-fg-subtle opacity-65 shadow-(--tray-shade)")
                            }
                          >
                            <BrandLogo brand={item.brand} colored={on} />
                          </span>
                          <span className="grid min-w-0 flex-1 gap-0.5">
                            <span className="truncate text-small font-title text-fg">{item.name}</span>
                            <span className="truncate text-caption font-normal text-fg-muted">{item.scope}</span>
                          </span>
                        </span>
                      }
                    />
                  </div>
                );
              })}
            </div>

            <div className={PRESS_RAISED_PLATE + " mt-8 grid gap-5 p-6"}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-0.5">
                  <h2 className="text-body font-title text-fg">Usage</h2>
                  <p className="text-caption tabular-nums text-fg-muted">
                    {usageWindow === "5h" ? "84k of 200k tokens · Resets in 2h 14m" : "612k of 900k tokens · Resets Monday"}
                  </p>
                </div>
                <Segmented
                  legend="Usage window"
                  size="sm"
                  value={usageWindow}
                  onValueChange={(v) => setUsageWindow(v as "5h" | "week")}
                  options={[
                    { value: "5h", label: "5h" },
                    { value: "week", label: "Week" },
                  ]}
                />
              </div>

              <div className="grid gap-2.5">
                <p className="flex items-baseline gap-2">
                  <span className="inline-flex items-baseline text-figure font-title leading-none tabular-nums text-fg">
                    <RollingNumber value={usagePct} />
                    <span>%</span>
                  </span>
                  <span className="text-small text-fg-muted">of window used</span>
                </p>
                <div
                  role="progressbar"
                  aria-label="Token usage"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={usagePct}
                  className="h-2.5 w-full overflow-hidden rounded-control bg-slot p-0.5 shadow-(--slot-shade)"
                >
                  <motion.span
                    aria-hidden="true"
                    initial={reduced ? false : { scaleX: 0 }}
                    animate={{ scaleX: usagePct / 100 }}
                    transition={enter}
                    className="block h-full w-full origin-left rounded-[calc(var(--radius-control)-2px)] bg-accent"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* VIEW 5: SESSION / CHAT WITH LIVE PRESSLOADERS */}
        {view.kind === "thread" && activeThread && (
          <section aria-label={activeThread.title} className="mx-auto flex w-full max-w-[56rem] flex-1 flex-col px-5 pt-8 pb-8 sm:px-10 lg:px-12 lg:pt-10">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-4 pb-6">
              <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h2 font-title text-fg outline-none">
                {activeThread.title}
              </Heading>
              <button type="button" onClick={() => setView({ kind: "home" })} className={PRESS_KEY_SECONDARY}>
                Back to queue
              </button>
            </div>

            <div className="grid flex-1 content-start gap-6 pb-8">
              {activeThread.turns.length === 0 ? (
                <div className={PRESS_RAISED_PLATE + " grid gap-3 p-6"}>
                  <p className="text-body font-title text-fg">Start a Press session</p>
                  <p className="text-small text-fg-muted">
                    Ask the agent to inspect a diff, run checks, or draft release notes — PressLoader steps live through each phase.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {["Audit PressLoader reduced motion", "Summarize PR #194 changes", "Check contrast in Dark mode"].map((q) => (
                      <button key={q} type="button" onClick={() => sendPrompt(q)} className={PRESS_KEY_SECONDARY}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeThread.turns.map((turn) => (
                  <PressChatTurn
                    key={turn.id}
                    turn={turn}
                    onDone={() => {
                      setThreadRunning(false);
                      setThreads((prev) =>
                        prev.map((t) =>
                          t.id === activeThread.id
                            ? { ...t, turns: t.turns.map((x) => (x.id === turn.id ? { ...x, live: false } : x)) }
                            : t,
                        ),
                      );
                    }}
                  />
                ))
              )}
            </div>

            {/* Cut-in Warm-Stone Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(prompt);
              }}
              className={PRESS_RAISED_PLATE + " sticky bottom-4 grid gap-3 p-3.5"}
            >
              <label htmlFor={composerId} className="sr-only">
                Message the agent
              </label>
              <textarea
                id={composerId}
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt(prompt);
                  }
                }}
                placeholder="Ask matter press to inspect, build, or verify…"
                className="w-full min-w-0 resize-none rounded-control bg-cut px-3.5 py-2.5 text-small text-fg shadow-(--cut-shade) placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-focus"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption text-fg-subtle">Enter to send · Shift+Enter for newline</span>
                <PressActionKey type="submit" primary disabled={threadRunning || !prompt.trim()}>
                  <ArrowUpIcon size={13} />
                  <span>{threadRunning ? "Working…" : "Send"}</span>
                </PressActionKey>
              </div>
            </form>
          </section>
        )}
      </div>

      {/* Slide-in Context & Memory Plate */}
      <AnimatePresence>
        {contextOpen && (
          <>
            <motion.div
              key="press-ctx-scrim"
              aria-hidden="true"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1, transition: enter }}
              exit={reduced ? undefined : { opacity: 0, transition: exit }}
              onClick={() => setContextOpen(false)}
              className="fixed inset-0 z-30 bg-[color-mix(in_oklab,var(--fg)_18%,transparent)]"
            />
            <motion.aside
              key="press-ctx-drawer"
              aria-label="Context and studio memory"
              initial={reduced ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0, transition: enter }}
              exit={reduced ? undefined : { opacity: 0, x: 24, transition: exit }}
              className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[24rem] flex-col bg-surface-1 text-fg shadow-[var(--highlight),var(--shadow-modal)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2">
                  <SlidersIcon size={14} className="shrink-0 text-fg-muted" />
                  <p className="truncate text-small font-title text-fg">Context &amp; memory</p>
                </div>
                <button type="button" aria-label="Close context panel" onClick={() => setContextOpen(false)} className={PRESS_KEY_ICON}>
                  <XIcon size={14} />
                </button>
              </div>

              <div className="grid flex-1 content-start gap-6 overflow-y-auto px-5 py-5">
                <ContextBudget
                  title="Active window"
                  sources={CONTEXT_SOURCES}
                  capacity={128000}
                  includedIds={contextIds}
                  onIncludedChange={setContextIds}
                  className="max-w-none!"
                />

                <div className="grid gap-3 border-t border-line pt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-small font-title text-fg">Studio memory</p>
                    <span className="text-caption tabular-nums text-fg-subtle">{studioRules.length} rules</span>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const t = newRuleText.trim();
                      if (!t) return;
                      setStudioRules((prev) => [t, ...prev]);
                      setNewRuleText("");
                    }}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <label htmlFor={newRuleId} className="sr-only">
                      Pin a studio rule
                    </label>
                    <input
                      id={newRuleId}
                      type="text"
                      value={newRuleText}
                      onChange={(e) => setNewRuleText(e.target.value)}
                      placeholder="Pin a Press studio rule…"
                      className="h-8 min-w-0 flex-1 rounded-control bg-cut px-2.5 text-caption text-fg shadow-(--cut-shade) placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-focus"
                    />
                    <PressActionKey type="submit" primary disabled={!newRuleText.trim()} className="px-2.5 text-caption">
                      Pin
                    </PressActionKey>
                  </form>
                  <ul className="grid gap-1.5 rounded-control bg-tray p-2 shadow-(--tray-shade)">
                    {studioRules.map((rule, idx) => (
                      <li
                        key={`${idx}-${rule.slice(0, 10)}`}
                        className="flex items-start justify-between gap-2 rounded-well bg-surface-1 px-3 py-2 text-caption text-fg shadow-[var(--highlight),var(--block-lift)]"
                      >
                        <span className="min-w-0 flex-1 leading-relaxed">{rule}</span>
                        <button
                          type="button"
                          aria-label={`Remove rule ${idx + 1}`}
                          onClick={() => setStudioRules((prev) => prev.filter((_, i) => i !== idx))}
                          className="grid size-5 shrink-0 cursor-pointer place-items-center text-fg-subtle hover:text-fg"
                        >
                          <XIcon size={11} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Subcomponents ---------- */

function PressSidebarRow({
  active,
  icon,
  label,
  meta,
  metaTone = "muted",
  onClick,
}: {
  active: boolean;
  icon?: ReactNode;
  label: string;
  meta?: string;
  metaTone?: "muted" | "amber" | "blue";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={
        "matter-target relative flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-1.5 text-left transition-[background-color,color,box-shadow] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (active
          ? "bg-block font-title text-fg shadow-[var(--highlight),var(--block-lift)]"
          : "bg-transparent font-normal text-fg-muted hover:bg-surface-2 hover:text-fg")
      }
    >
      {icon && <span aria-hidden="true" className={"shrink-0 " + (active ? "text-fg" : "text-fg-subtle")}>{icon}</span>}
      <span className="min-w-0 flex-1 truncate text-small">{label}</span>
      {meta && (
        <span
          className={
            "shrink-0 text-caption tabular-nums " +
            (metaTone === "amber"
              ? "font-title text-data-amber-text"
              : metaTone === "blue"
                ? "font-title text-accent-text"
                : "font-normal text-fg-subtle")
          }
        >
          {meta}
        </span>
      )}
    </button>
  );
}

function PressPrBody({
  files,
  patchNotes,
  rationale,
  stage,
  checks,
  onPatchLine,
  onConfirmMerge,
  onCancelMerge,
}: {
  files: DiffFile[];
  patchNotes: Record<string, string>;
  rationale?: string;
  stage: PrStage;
  checks: PrCheck[];
  onPatchLine: (fileId: string, lineIndex: number, note: string) => void;
  onConfirmMerge: () => void;
  onCancelMerge: () => void;
}) {
  const [openFileId, setOpenFileId] = useState<string | null>(files[0]?.id ?? null);
  const [targetLine, setTargetLine] = useState<{ fileId: string; idx: number } | null>(null);
  const [comment, setComment] = useState("");
  const [patching, setPatching] = useState(false);

  const passedCount = checks.filter((c) => c.status === "passed").length;
  const totalAdded = files.reduce((s, f) => s + f.added, 0);
  const totalRemoved = files.reduce((s, f) => s + f.removed, 0);

  const applyPatch = (fileId: string, idx: number, text: string) => {
    if (!text.trim()) return;
    setPatching(true);
    window.setTimeout(() => {
      onPatchLine(fileId, idx, text.trim());
      setPatching(false);
      setTargetLine(null);
      setComment("");
    }, 650);
  };

  if (stage === "merged") {
    return (
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-tray px-4 py-3.5 shadow-(--tray-shade)">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-control bg-surface-1 text-success-mark shadow-[var(--highlight),var(--block-lift)]">
              <CheckIcon size={14} />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <p className="text-small font-title text-fg">Merged into main</p>
              <p className="truncate text-caption text-fg-muted">
                PR #194 · {files.length} files (+{totalAdded} −{totalRemoved}) · Branch feat/press-loaders deleted
              </p>
            </div>
          </div>
          <span className="rounded-control bg-surface-1 px-2 py-0.5 font-mono text-caption font-title text-data-teal-text shadow-[var(--highlight),var(--block-lift)]">
            6a4f12e
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-caption text-fg">
          <GitBranchIcon size={13} className="shrink-0 text-accent-text" />
          <span className="truncate">feat/press-loaders</span>
          <span aria-hidden="true" className="text-fg-subtle">→</span>
          <span className="font-title">main</span>
        </span>
        <span className="flex shrink-0 items-baseline gap-2 font-mono text-caption tabular-nums">
          <span className="text-fg-muted">{files.length} files</span>
          {/* status-ok: diff count */}
          <span className="font-title text-success">+{totalAdded}</span>
          {/* status-ok: diff count */}
          <span className="text-danger">−{totalRemoved}</span>
        </span>
      </div>

      {stage === "opening" && (
        <PressLoader variant="carriage" label="Opening pull request #194 on GitHub" detail="Pushing 3 files to origin/feat/press-loaders" paused={false} />
      )}
      {stage === "checking" && (
        <div className="grid gap-3">
          <PressLoader
            variant="steps"
            label="Running CI checks on PR #194"
            detail="Tokens, depth ladder, typecheck & bundle"
            step={Math.min(checks.length, passedCount + 1)}
            steps={checks.length}
            paused={false}
          />
          <PressCommandTrace
            commands={checks.map((c) => ({
              id: c.id,
              cmd: `${c.name} · ${c.cmd}`,
              status: c.status === "pending" ? "waiting" : c.status,
              duration: c.status === "passed" ? c.duration : c.status === "running" ? "Now" : "—",
              output: c.output,
            }))}
          />
        </div>
      )}
      {stage === "merging" && (
        <PressLoader variant="draft" label="Squashing & merging PR #194 into main" detail="Deleting remote branch feat/press-loaders" paused={false} />
      )}
      {stage === "confirm-merge" && (
        <div className="grid gap-3 rounded-control bg-tray p-4 shadow-(--tray-shade)">
          <div className="flex items-center gap-2 text-small font-title text-fg">
            <ShieldIcon size={14} className="shrink-0 text-data-amber-text" />
            <span>Confirm squash &amp; merge into main</span>
          </div>
          <div className="rounded-control bg-cut px-3 py-2 font-mono text-caption text-fg shadow-(--cut-shade) whitespace-pre-wrap [overflow-wrap:anywhere]">
            gh pr merge 194 --squash --delete-branch
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PressActionKey primary onClick={onConfirmMerge}>
              <CheckIcon size={13} />
              <span>Confirm merge</span>
            </PressActionKey>
            <button type="button" onClick={onCancelMerge} className={PRESS_KEY_SECONDARY}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {rationale && <p className="text-small leading-relaxed text-fg-muted">{rationale}</p>}

      {/* Expandable Cut-in Diffs with Click-to-Comment Live Patching */}
      <ul className="grid min-w-0">
        {files.map((file, idx) => {
          const isOpen = openFileId === file.id;
          return (
            <li key={file.id} className="grid min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenFileId(isOpen ? null : file.id)}
                className={
                  "matter-target relative flex min-h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-1.5 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (idx > 0 ? "border-t border-line" : "")
                }
              >
                <FileIcon size={13} className="shrink-0 text-fg-subtle" />
                <span className="min-w-0 flex-1 font-mono text-caption font-title text-fg whitespace-pre-wrap [overflow-wrap:anywhere]">{file.path}</span>
                {patchNotes[file.id] && (
                  <span className="rounded-control bg-surface-2 px-1.5 py-0.5 text-caption font-title text-fg">
                    Patched
                  </span>
                )}
                <span className="flex shrink-0 items-baseline gap-1.5 font-mono text-caption tabular-nums">
                  {/* status-ok: diff count */}
                  <span className="font-title text-success">+{file.added}</span>
                  {/* status-ok: diff count */}
                  <span className="text-danger">−{file.removed}</span>
                </span>
                <ChevronRightIcon
                  size={13}
                  className={"shrink-0 transition-transform duration-(--dur-instant) ease-matter " + (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")}
                />
              </button>

              {isOpen && (
                <div className="mt-1 mb-2 overflow-hidden rounded-control bg-cut py-1.5 font-mono text-caption shadow-(--cut-shade)">
                  {file.lines.map((line, i) => {
                    const isTargeting = targetLine?.fileId === file.id && targetLine.idx === i;
                    return (
                      <div key={i} className="grid min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setTargetLine(isTargeting ? null : { fileId: file.id, idx: i });
                            setComment("");
                          }}
                          className={
                            "group flex w-full min-w-0 cursor-pointer items-baseline gap-2 px-3 py-1 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 " +
                            (line.type === "add"
                              ? "bg-surface-1 text-fg"
                              : line.type === "del"
                                ? "text-fg-subtle line-through"
                                : "text-fg-muted")
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={
                              "w-3 shrink-0 select-none " +
                              (line.type === "add" ? /* status-ok: diff sign */ "font-title text-success" : line.type === "del" ? /* status-ok: diff sign */ "text-danger" : "text-fg-subtle")
                            }
                          >
                            {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
                          </span>
                          <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{line.text}</span>
                          <span className="hidden shrink-0 items-center gap-1 font-sans text-caption text-fg-subtle opacity-0 transition-opacity duration-(--dur-instant) ease-matter group-hover:opacity-100 sm:inline-flex">
                            <EditIcon size={11} />
                            <span>Comment</span>
                          </span>
                        </button>

                        {isTargeting && (
                          <div className="grid gap-2 border-y border-line bg-tray px-3 py-2.5 font-sans">
                            {patching ? (
                              <PressLoader size="sm" variant="draft" label={`Patching ${file.path}`} paused={false} />
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  aria-label={`Inline review comment for ${file.path}`}
                                  value={comment}
                                  onChange={(e) => setComment(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") applyPatch(file.id, i, comment);
                                  }}
                                  placeholder="Leave an inline instruction to patch live…"
                                  className="h-8 min-w-[12rem] flex-1 rounded-control bg-cut px-2.5 text-caption text-fg shadow-(--cut-shade) placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-focus"
                                />
                                <PressActionKey primary disabled={!comment.trim()} onClick={() => applyPatch(file.id, i, comment)} className="px-3 text-caption">
                                  Patch
                                </PressActionKey>
                                <button
                                  type="button"
                                  onClick={() => applyPatch(file.id, i, "Tighten key shadow contrast")}
                                  className={PRESS_KEY_SECONDARY}
                                >
                                  Quick tweak
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <p className="px-3 pt-1.5 font-sans text-caption text-fg-subtle">
                    Click any line to leave an inline review comment and patch live.
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {stage === "draft" && <PressCommandTrace label="Pre-flight check" commands={[PREFLIGHT_CMD]} />}
      {(stage === "ready" || stage === "confirm-merge") && (
        <PressCommandTrace
          label="All 3 checks passed"
          commands={checks.map((c) => ({
            id: c.id,
            cmd: `${c.name} · ${c.cmd}`,
            status: "passed",
            duration: c.duration,
            output: c.output,
          }))}
        />
      )}
    </div>
  );
}

function PressCommandTrace({ label, commands }: { label?: string; commands: CommandRun[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="grid min-w-0 gap-2">
      {label && <p className="text-caption text-fg-subtle">{label}</p>}
      <ul className="grid min-w-0 overflow-hidden rounded-control bg-tray shadow-(--tray-shade)">
        {commands.map((run, idx) => {
          const isOpen = openId === run.id;
          return (
            <li key={run.id} className="grid min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : run.id)}
                className={
                  "matter-target relative flex min-h-9 w-full min-w-0 cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (idx > 0 ? "border-t border-line" : "")
                }
              >
                <TerminalIcon size={13} className="shrink-0 text-fg-subtle" />
                <span className="min-w-0 flex-1 font-mono text-caption text-fg whitespace-pre-wrap [overflow-wrap:anywhere]">{run.cmd}</span>
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 text-caption font-title text-fg"
                >
                  <StatusDot tone={run.status === "failed" ? "danger" : run.status === "running" ? "info" : run.status === "waiting" ? "warning" : "success"} />
                  {run.status === "passed" ? "Passed" : run.status === "running" ? "Running" : run.status === "waiting" ? "Waiting" : "Stopped"}
                </span>
                <span className="hidden shrink-0 font-mono text-caption tabular-nums text-fg-subtle sm:inline">{run.duration}</span>
                <ChevronRightIcon
                  size={12}
                  className={"shrink-0 transition-transform duration-(--dur-instant) ease-matter " + (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")}
                />
              </button>
              {isOpen && run.output.length > 0 && (
                <div className="border-t border-line bg-cut px-3.5 py-2.5 font-mono text-caption text-fg-muted shadow-(--cut-shade)">
                  {run.output.map((line, i) => (
                    <div key={i} className="whitespace-pre-wrap break-words">{line}</div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PressWorkerRow({
  worker,
  onSteer,
  onStop,
}: {
  worker: ParallelWorker;
  onSteer: (instruction: string) => void;
  onStop: () => void;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const [steering, setSteering] = useState(false);
  const [text, setText] = useState("");
  const barColor = WORKER_BAR[worker.id] ?? "bg-accent";

  return (
    <div className="grid min-w-0 gap-2.5 rounded-control bg-tray p-3.5 shadow-(--tray-shade)">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {worker.status === "running" ? (
            <PressLoader size="sm" variant={worker.loader} label={worker.name} paused={false} className="bg-surface-1! shadow-[var(--highlight),var(--block-lift)]!" />
          ) : (
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={
                  "grid size-6 shrink-0 place-items-center rounded-control bg-block shadow-[var(--highlight),var(--block-lift)] " +
                  (worker.status === "done" ? "text-success-mark" : "text-fg-muted")
                }
              >
                {worker.status === "done" ? <CheckIcon size={12} /> : <GitBranchIcon size={12} />}
              </span>
              <span className="text-small font-title text-fg">{worker.name}</span>
            </span>
          )}
          <span className="hidden truncate font-mono text-caption text-fg-subtle sm:inline">{worker.branch}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={
              "inline-flex items-center gap-1.5 text-caption tabular-nums " +
              (worker.status === "done" || worker.status === "stopped" || worker.status === "running" ? "font-title text-fg" : "text-fg-subtle")
            }
          >
            {worker.status === "done" && <StatusDot tone="success" />}
            {worker.status === "stopped" && <StatusDot tone="danger" />}
            {worker.status === "running" ? `${worker.progress}%` : worker.status === "done" ? "Ready" : worker.status === "stopped" ? "Stopped" : "Standby"}
          </span>
          {worker.status === "running" && (
            <>
              <button type="button" onClick={() => setSteering((s) => !s)} className={PRESS_KEY_SM}>
                Steer
              </button>
              <button type="button" aria-label={`Stop ${worker.name}`} onClick={onStop} className={PRESS_KEY_ICON_SM}>
                <StopIcon size={10} />
              </button>
            </>
          )}
        </div>
      </div>

      <p className="truncate text-caption text-fg-muted">{worker.task}</p>

      {(worker.status === "running" || worker.status === "done") && (
        <div className="h-1.5 w-full overflow-hidden rounded-pill bg-slot shadow-(--slot-shade)">
          <motion.span
            aria-hidden="true"
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: Math.max(0.05, worker.progress / 100) }}
            transition={enter}
            className={"block h-full w-full origin-left rounded-pill " + barColor}
          />
        </div>
      )}

      {steering && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onSteer(text.trim());
            setSteering(false);
            setText("");
          }}
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <input
            type="text"
            aria-label={`Steer ${worker.name}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Redirect ${worker.name}…`}
            className="h-8 min-w-[10rem] flex-1 rounded-control bg-cut px-2.5 text-caption text-fg shadow-(--cut-shade) placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-focus"
          />
          <PressActionKey type="submit" primary disabled={!text.trim()} className="px-3 text-caption">
            Send
          </PressActionKey>
        </form>
      )}
    </div>
  );
}

function PressChatTurn({ turn, onDone }: { turn: ChatTurn; onDone: () => void }) {
  const { reduced } = useMotionDial();
  const [working, setWorking] = useState(Boolean(turn.live));
  const [stepIdx, setStepIdx] = useState(turn.live ? 0 : turn.stages.length);
  const [openSteps, setOpenSteps] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!turn.live) return;
    if (reduced) {
      setWorking(false);
      setStepIdx(turn.stages.length);
      onDoneRef.current();
      return;
    }
    setWorking(true);
    setStepIdx(0);
    const timers: number[] = [];
    turn.stages.forEach((_, idx) => {
      timers.push(window.setTimeout(() => setStepIdx(idx), idx * 950));
    });
    timers.push(
      window.setTimeout(() => {
        setStepIdx(turn.stages.length);
        setWorking(false);
        onDoneRef.current();
      }, turn.stages.length * 950 + 250),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [turn.live, turn.stages, reduced]);

  const activeStage = turn.stages[Math.min(stepIdx, Math.max(0, turn.stages.length - 1))] ?? turn.stages[0]!;

  return (
    <div className="grid gap-3.5">
      <div className="ml-auto max-w-[82%] rounded-surface bg-block px-4 py-2.5 text-body text-fg shadow-[var(--highlight),var(--block-lift)]">
        {turn.request}
      </div>

      <div className={PRESS_RAISED_PLATE + " grid gap-3 p-5"}>
        {working ? (
          <PressLoader
            variant={activeStage.loader}
            label={activeStage.label}
            step={stepIdx + 1}
            steps={turn.stages.length}
            paused={false}
          />
        ) : (
          <>
            <button
              type="button"
              aria-expanded={openSteps}
              onClick={() => setOpenSteps((o) => !o)}
              className="matter-target relative inline-flex h-7 w-fit cursor-pointer items-center gap-1.5 rounded-control px-1.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
            >
              <ChevronRightIcon size={12} className={"transition-transform duration-(--dur-instant) ease-matter " + (openSteps ? "rotate-90" : "")} />
              <span>Completed {turn.stages.length} steps</span>
            </button>
            {openSteps && (
              <ul className="grid gap-1 rounded-control bg-tray p-2 shadow-(--tray-shade)">
                {turn.stages.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 px-2 py-1 text-caption text-fg-muted">
                    <span className="font-title text-fg">{s.title}</span>
                    <span className="tabular-nums text-fg-subtle">{s.time}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-body leading-relaxed text-fg">{turn.answer}</p>
          </>
        )}
      </div>
    </div>
  );
}

function PressShortcutsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div
            key="press-scrim"
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, transition: exit }}
            onClick={onClose}
            className="fixed inset-0 bg-[color-mix(in_oklab,var(--fg)_22%,transparent)]"
          />
          <motion.div
            key="press-shortcuts"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="relative z-10 grid w-full max-w-[33rem] overflow-hidden rounded-surface bg-surface-1 text-fg shadow-[var(--highlight),var(--shadow-modal)] forced-colors:border"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3.5">
              <div className="grid gap-0.5">
                <p className="text-small font-title text-fg">Keyboard shortcuts</p>
                <p className="text-caption text-fg-muted">Toggle anytime with ? or close with Esc</p>
              </div>
              <button type="button" aria-label="Close keyboard shortcuts" onClick={onClose} className={PRESS_KEY_ICON}>
                <XIcon size={14} />
              </button>
            </div>
            <div className="grid gap-6 p-5 sm:grid-cols-2">
              {SHORTCUT_GROUPS.map((group) => (
                <div key={group.heading} className="grid content-start gap-2.5">
                  <p className="text-caption font-title text-fg-subtle">{group.heading}</p>
                  <ul className="grid gap-2">
                    {group.items.map((item) => (
                      <li key={item.label} className="flex items-center justify-between gap-3">
                        <span className="text-caption text-fg">{item.label}</span>
                        <span className="flex shrink-0 items-center gap-1">
                          {item.keys.map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
