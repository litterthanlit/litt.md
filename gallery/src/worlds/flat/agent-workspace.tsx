/**
 * AgentWorkspace, the Flat body: a full-bleed pure-white agent studio interface with generous spacing, a whisper-soft
 * left sidebar, and Matter UI's own signature agent craft — standing RollingNumber counts, compact UI-sized AgentMark and
 * WorkingLoader, vertical ink step list, end-to-end PR shipping (Open PR, live CI checks, inline merge approval,
 * merged receipt), an Activity & Process view with mid-run approval gates and monochrome command traces, continuous Chat,
 * and unified Connectors & Usage.
 *
 * - Edge-to-edge sidebar (`bg-surface-2`, `border-r border-line`): New chat, Home (live pending count), Activity
 *   (waiting/running task count), Connectors, Pinned, Spaces, Recents, and workspace usage link at the foot.
 * - Top-right Sweep & Steps popover: `Last sweep · 3.8s` trigger (`Sweeping 2/4` while active) holding `Run sweep` /
 *   `Stop`, a compact `AgentMark` row, and vertical `WorkSteps`.
 * - Home (default): pure white canvas (`matter-paper bg-surface-1`) with a sticky standing `RollingNumber` briefing synced
 *   to four hairline action cards — starting with an interactive PR #188 lifecycle (Open PR → live CI checks → inline
 *   Squash & merge approval → Merged receipt), plus LIN-422 triage, editable letter to Mara, and nightly audit.
 * - Activity: executed and live background tasks filterable by All / Waiting / Running / Done, featuring a mid-run
 *   approval gate that pauses and resumes a multi-step pipeline live with `WorkSteps` and monochrome `CommandTrace`.
 * - Chat: continuous pure-white thread where live runs show compact inline `AgentStatus` rows, expandable
 *   `WorkSteps`, and command traces above the streamed prose, hairline file diff, and pinned composer.
 * - Connectors & Usage: one calm pure-white settings sheet with 8px Flat switches and a live Usage breakdown.
 *
 * Needs data-material="flat" on <html>.
 */
import type { AgentWorkspaceProps } from "@/blocks/agent-workspace";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";
import { Plan } from "@/components/plan";
import { CommandMenu, useCommandShortcut, type CommandGroup, type CommandItem } from "@/components/command-menu";
import { ContextMeter } from "@/components/context-meter";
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
import { RollingNumber } from "@/components/stat";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { ToolLogo, type ToolBrand } from "@/components/tool-call";
import { AgentStatus } from "@/components/agent-status";
import { useExit, useMotionDial, useTransition } from "@/motion";

/** What an agent is doing, in the order a run usually passes through it. */
type WorkPhase = "thinking" | "searching" | "organizing" | "reasoning" | "planning" | "building" | "running" | "writing";

const PHASE_AGENT: Record<WorkPhase, AgentId> = {
  thinking: "vesper",
  searching: "crocus",
  organizing: "oriel",
  reasoning: "admiral",
  planning: "dawn",
  building: "rill",
  running: "moss",
  writing: "equinox",
};

/** One row for the step the agent is on: its mark, the step in words, and "3 of 8" when the run has steps. */
function PhaseLine({
  phase,
  label,
  step,
  steps,
  paused = false,
  className = "",
}: {
  phase: WorkPhase;
  label: string;
  step?: number;
  steps?: number;
  paused?: boolean;
  className?: string;
}) {
  const counted = step !== undefined && steps !== undefined && steps > 0;
  const state: AgentMarkState = paused ? "idle" : phase;
  return (
    <div role="status" aria-label={counted ? `${label}, step ${step} of ${steps}` : label} className={"flex w-full min-w-0 items-center gap-3 text-fg " + className}>
      <AgentMark agent={PHASE_AGENT[phase]} size={28} state={state} decorative />
      <span aria-hidden="true" className="min-w-0 flex-1 truncate text-small font-title">
        {label}
      </span>
      {counted && (
        <span aria-hidden="true" className="shrink-0 text-small whitespace-nowrap text-fg-muted tabular-nums">
          {step} of {steps}
        </span>
      )}
    </div>
  );
}

/* ---------- Shared workspace data ---------- */

const MODELS = [
  { value: "sonnet", label: "Sonnet" },
  { value: "opus", label: "Opus" },
];

type ContextChip = { id: string; label: string };

const INITIAL_CHIPS: ContextChip[] = [
  { id: "tokens", label: "tokens.css" },
  { id: "shapes", label: "agent-mark.tsx" },
];

type ConnectorItem = {
  id: string;
  brand: ToolBrand;
  name: string;
  scope: string;
  connected: boolean;
};

const CONNECTORS: ConnectorItem[] = [
  { id: "figma", brand: "figma", name: "Figma", scope: "Token frames and spacing specs", connected: true },
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui · pull requests and diffs", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Release triage and milestones", connected: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Issue drafts and studio notes", connected: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews", connected: false },
];

const ON_AT_START = CONNECTORS.filter((c) => c.connected).map((c) => c.id);

/** How a stage's working mark was once drawn; kept as the data names it. */
type LoaderStyle = "shimmer" | "wave" | "spinner" | "typing";

/** One working agent as a single AgentStatus row, for a chat turn or a PR check that is running. */
function WorkingRow({ label, seconds }: { label: string; seconds?: number }) {
  return <AgentStatus agents={[{ name: "Agent", hue: "sky", state: "working", line: label, time: seconds === undefined ? undefined : `0:${String(seconds % 60).padStart(2, "0")}` }]} className="max-w-none" />;
}

/** One step of a run as the workspace keeps it: a title, a line about it, how it stands and when. */
type WorkStep = {
  id: string;
  title: string;
  summary?: string;
  status: "done" | "active" | "pending" | "failed";
  time?: string;
  detail?: string;
};

/** A run's steps as a titled Plan with the count said once at the end of the title row. */
function WorkSteps({ title, meta, steps, className = "" }: { title: string; meta?: string; steps: WorkStep[]; className?: string }) {
  return (
    <div className={"grid gap-2 " + className}>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-small font-title text-fg">{title}</span>
        {meta ? <span className="text-caption font-normal tabular-nums text-fg-subtle">{meta}</span> : null}
      </div>
      <Plan
        bare
        label={title}
        steps={steps.map((s) => ({
          id: s.id,
          label: s.title,
          status: s.status === "active" ? "running" : s.status,
          detail: s.summary,
          time: s.time || undefined,
        }))}
      />
    </div>
  );
}

/* Sweep blueprint: drives AgentMark, AgentStatus rows and WorkSteps in lockstep. */
type SweepStage = {
  id: string;
  phase: WorkPhase;
  loader: LoaderStyle;
  title: string;
  summary: string;
  label: string;
  detail: string;
  time: string;
  tool?: string;
};

const SWEEP_STAGES: SweepStage[] = [
  {
    id: "figma",
    phase: "searching",
    loader: "wave",
    title: "Inspect token frames",
    summary: "Figma · 12 tokens checked",
    label: "Checking Figma token frames",
    detail: "Spacing, hairline, and type tokens match skills/matter-ui/assets/tokens.css with zero drift.",
    time: "0.7s",
    tool: "figma",
  },
  {
    id: "github",
    phase: "organizing",
    loader: "spinner",
    title: "Compare PR #188",
    summary: "GitHub · 3 files, +63 −21",
    label: "Reviewing PR #188 diff",
    detail: "Verified pure 2D Flat marks in agent-mark.tsx and bolder 6px ring in working-loader.tsx.",
    time: "1.1s",
    tool: "github",
  },
  {
    id: "linear",
    phase: "building",
    loader: "wave",
    title: "Triage LIN-422",
    summary: "Linear · Ready to ship",
    label: "Updating release triage",
    detail: "Matched open milestone notes to Dana Kim and moved LIN-422 from Triage to Ready to ship.",
    time: "0.9s",
    tool: "linear",
  },
  {
    id: "mail",
    phase: "writing",
    loader: "typing",
    title: "Draft letter to Mara",
    summary: "Mail · 68 words ready",
    label: "Drafting reply to Mara",
    detail: "Summarized the spring issue type scale and pure-white spacing choices for mara@monograph.co.",
    time: "1.1s",
  },
];

/** A file of a patch: its counts and the hunk lines shown when it opens. */
type AgentDiffFile = {
  id: string;
  path: string;
  added: number;
  removed: number;
  lines?: { type: "add" | "del" | "ctx"; text: string }[];
};

const PATCH_FILES: AgentDiffFile[] = [
  {
    id: "shapes",
    path: "components/agent-mark.tsx",
    added: 48,
    removed: 14,
    lines: [
      { type: "ctx", text: 'const INK = "var(--fg)";' },
      { type: "del", text: 'const ISOMETRIC = "rotateX(-35.26deg) rotateY(45deg)";' },
      { type: "add", text: 'const BLOCK = "var(--block)"; // pure 2D Flat two-tone' },
    ],
  },
  {
    id: "loader",
    path: "components/working-loader.tsx",
    added: 12,
    removed: 4,
    lines: [
      { type: "del", text: '<svg viewBox="0 0 40 40" strokeWidth={5}>' },
      { type: "add", text: '<svg viewBox="0 0 40 40" strokeWidth={6}>' },
    ],
  },
  {
    id: "takes",
    path: "play-object/takes.ts",
    added: 3,
    removed: 3,
    lines: [
      { type: "ctx", text: "flat: [" },
      { type: "add", text: '  "prompt-box", "tool-permissions", "agent-diff",' },
    ],
  },
];

const DEFAULT_ANSWER =
  "Checked your connected apps and updated the files. Three files changed — expand any file below to inspect the monochrome diff, then apply when it feels right.";

/* ---------- Review items (matter studio voice) ---------- */

type ReviewKind = "diff" | "issue" | "email" | "automation";
type ReviewStatus = "pending" | "done" | "snoozed" | "dismissed";

type IssueField = { label: string; before: string; after: string };

type ReviewItem = {
  id: string;
  kind: ReviewKind;
  source: "mail" | "zap" | ToolBrand;
  sourceTag: string;
  title: string;
  actionLabel: string;
  doneMessage: string;
  status: ReviewStatus;
  snoozeUntil?: string;
  rationale?: string;
  checksSummary?: string;
  files?: AgentDiffFile[];
  issueKey?: string;
  issueTitle?: string;
  issueFields?: IssueField[];
  issueComment?: string;
  to?: string;
  subject?: string;
  draftBody?: string;
  autoName?: string;
  autoSchedule?: string;
  autoSources?: string;
  autoPrompt?: string;
};

const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "shapes-diff",
    kind: "diff",
    source: "github",
    sourceTag: "PR #188",
    title: "Rebuild AgentMark in pure 2D",
    actionLabel: "Merge & apply",
    doneMessage: "Merged PR #188 and applied 3 file changes",
    status: "pending",
    rationale: "Removed 3D isometric transforms and unified all eight phase marks into flat 2D pills and tiles.",
    checksSummary: "Light · Dark · 320px — Passed",
    files: PATCH_FILES,
  },
  {
    id: "release-triage",
    kind: "issue",
    source: "linear",
    sourceTag: "LIN-422",
    title: "Flat workspace spacing and tokens",
    actionLabel: "Approve update",
    doneMessage: "Updated LIN-422 and assigned to Dana Kim",
    status: "pending",
    issueKey: "LIN-422",
    issueTitle: "Full-bleed white sheet and hairline rhythm",
    issueFields: [
      { label: "Owner", before: "Unassigned", after: "Dana Kim" },
      { label: "Milestone", before: "Next", after: "Release 0.6" },
      { label: "Status", before: "Triage", after: "Ready to ship" },
    ],
    issueComment:
      "Whitespace carries the separation now — removed the heavy grey canvas and nested boxes so each view sits directly on white paper.",
  },
  {
    id: "mara-letter",
    kind: "email",
    source: "mail",
    sourceTag: "Draft",
    title: "Reply to Mara on the spring issue",
    actionLabel: "Send letter",
    doneMessage: "Sent reply to mara@monograph.co",
    status: "pending",
    to: "mara@monograph.co",
    subject: "Re: Spring issue spacing and type notes",
    draftBody:
      "Hi Mara,\n\nThanks for sending the proof. Two quick notes before Friday:\n\n1. Let the opening figure stand at 48px on its own line with generous air below it.\n2. Keep the body pure white with 1px hairlines — no grey backing behind the quotes.\n\nHappy to walk through the final pass tomorrow morning.\n\nBest,\nNick",
  },
  {
    id: "nightly-audit",
    kind: "automation",
    source: "zap",
    sourceTag: "Nightly",
    title: "Nightly contrast and corner audit",
    actionLabel: "Enable check",
    doneMessage: "Enabled nightly contrast and corner audit",
    status: "pending",
    autoName: "Nightly studio sweep",
    autoSchedule: "Weekdays at 7:00 AM",
    autoSources: "Figma, GitHub, Linear",
    autoPrompt:
      "Verify contrast, concentric corners, and 320px reflow on every open branch and queue anything needing attention on Home.",
  },
];

/* ---------- Chat sessions ---------- */

type Turn = {
  id: string;
  request: string;
  stages: SweepStage[];
  answer: string;
  live: boolean;
};

type Thread = {
  id: string;
  title: string;
  group: "pinned" | "space" | "recent";
  turns: Turn[];
  files: AgentDiffFile[];
  applied: boolean;
};

const stagesFor = (tools: string[]): SweepStage[] => SWEEP_STAGES.filter((s) => !s.tool || tools.includes(s.tool));

const INITIAL_THREADS: Thread[] = [
  {
    id: "release-06",
    title: "Release 0.6 notes",
    group: "pinned",
    turns: [
      {
        id: "r06-1",
        request: "Pull everything ready for Release 0.6 across Figma, GitHub, and Linear",
        stages: stagesFor(ON_AT_START).slice(0, 3),
        answer:
          "Three items are ready for Release 0.6: the pure 2D AgentMark rewrite in PR #188, the white-sheet workspace spacing update in LIN-422, and Mara's spring issue notes. All are queued on Home.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "spring-issue",
    title: "Spring issue layout",
    group: "pinned",
    turns: [
      {
        id: "si-1",
        request: "Check Mara's proof notes against our Flat type and spacing rules",
        stages: [SWEEP_STAGES[0]!, SWEEP_STAGES[3]!],
        answer:
          "The standing 48px figure and pure-white hairline layout match cleanly. I drafted a short reply to mara@monograph.co on Home.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "space-systems",
    title: "Design systems",
    group: "space",
    turns: [
      {
        id: "ss-1",
        request: "Summarize what changed in Flat this week",
        stages: [SWEEP_STAGES[0]!, SWEEP_STAGES[1]!],
        answer:
          "Pure 2D marks landed in AgentMark, WorkingLoader moved to a bolder 6px arc, and the workspace switched to a full-bleed white sheet with generous breathing room.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "shapes-2d",
    title: "Rebuild AgentMark in pure 2D",
    group: "recent",
    turns: [
      {
        id: "t1",
        request: "Rebuild AgentMark in pure 2D Flat marks and verify dark mode",
        stages: stagesFor(ON_AT_START),
        answer:
          "I rebuilt all eight marks as flat 2D pills and tiles and verified them in light, dark, and at 320px. Three files changed — review the diff below and apply when ready.",
        live: false,
      },
    ],
    files: PATCH_FILES,
    applied: false,
  },
  {
    id: "mara-thread",
    title: "Reply to Mara on the spring issue",
    group: "recent",
    turns: [
      {
        id: "mt-1",
        request: "Draft concise feedback on Mara's spring issue proof",
        stages: [SWEEP_STAGES[3]!],
        answer: "Drafted a 68-word note covering the 48px standing figure and pure-white quote layout. Ready to edit and send on Home.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
];

/* ---------- Command traces, PR checks & Activity process runs ---------- */

type CommandRun = {
  id: string;
  cmd: string;
  status: "running" | "passed" | "failed" | "waiting";
  duration: string;
  output: string[];
};

type PrStage = "draft" | "opening" | "checking" | "ready" | "confirm-merge" | "merging" | "merged";

type PrCheck = {
  id: string;
  name: string;
  status: "pending" | "running" | "passed";
  duration: string;
  cmd: string;
  output: string[];
};

const INITIAL_PR_CHECKS: PrCheck[] = [
  {
    id: "verify",
    name: "Verify tokens & lint",
    status: "pending",
    duration: "0.8s",
    cmd: "npm run verify --prefix gallery",
    output: [
      "synced src/styles/tokens.css",
      "generated src/generated/docs.json (144 files, 402 exports)",
      "0 rule failures in 529 files",
    ],
  },
  {
    id: "a11y",
    name: "Accessibility & contrast",
    status: "pending",
    duration: "0.9s",
    cmd: "node skills/matter-ui/scripts/check.mjs",
    output: [
      "1645 contrast pairs pass in both themes",
      "156 text pairs reach APCA Lc 60",
      "0 accessibility violations across 6 shards",
    ],
  },
  {
    id: "reflow",
    name: "Corners & 320px reflow",
    status: "pending",
    duration: "0.7s",
    cmd: "npm run test:reflow --prefix gallery",
    output: [
      "Mobile 390px overflow: 0",
      "Mobile 320px overflow: 0",
      "Concentric corners verified across all 5 radius steps",
    ],
  },
];

const PR_PREFLIGHT_COMMAND: CommandRun = {
  id: "preflight-verify",
  cmd: "node skills/matter-ui/scripts/check.mjs && npm run verify --prefix gallery",
  status: "passed",
  duration: "3.4s",
  output: [
    "All token, contrast, motion, and corner checks passed.",
    "gen-registry: 289 items, 398 files -> public/r (release 2026.12.01)",
    "vite build: dist/ built cleanly in 21.3s",
  ],
};

const CHAT_COMMANDS: CommandRun[] = [
  {
    id: "chat-verify",
    cmd: "npm run typecheck --prefix gallery && npm run lint:matter --prefix gallery",
    status: "passed",
    duration: "1.4s",
    output: ["tsc --noEmit: 0 errors", "lint:matter: 0 rule failures in 529 files"],
  },
  {
    id: "chat-build",
    cmd: "npx --prefix gallery vite build gallery",
    status: "passed",
    duration: "2.1s",
    output: ["dist/assets/agent-mark.js  11.4 kB", "dist/assets/working-loader.js  6.2 kB", "built cleanly"],
  },
];

type ActivityStatus = "waiting" | "running" | "done" | "denied";

type ActivityApproval = {
  title: string;
  command: string;
  scope: string;
};

type ActivityTask = {
  id: string;
  title: string;
  subtitle: string;
  status: ActivityStatus;
  phase: WorkPhase;
  loader: LoaderStyle;
  when: string;
  duration: string;
  tools: ToolBrand[];
  steps: WorkStep[];
  commands: CommandRun[];
  approval?: ActivityApproval;
};

const INITIAL_ACTIVITY: ActivityTask[] = [
  {
    id: "release-merge",
    title: "Publish Release 0.6 & merge PR #189",
    subtitle: "Paused at step 3 of 5 · Waiting for your approval",
    status: "waiting",
    phase: "planning",
    loader: "spinner",
    when: "Just now",
    duration: "2.1s",
    tools: ["github", "linear"],
    approval: {
      title: "Approval required before pushing to main",
      command: "gh pr merge 189 --squash --delete-branch && npm run gen:llms",
      scope: "Merges 8 files into main, deletes branch flat-agent-interface, and publishes updated registry docs.",
    },
    steps: [
      {
        id: "rm-1",
        title: "Verify tokens & contrast",
        summary: "1,645 pairs · Light and dark",
        status: "done",
        time: "0.9s",
        detail: "All 413 dark declarations match and all APCA Lc 60 text pairs passed.",
      },
      {
        id: "rm-2",
        title: "Confirm PR #189 checks",
        summary: "GitHub · 23 checks passed",
        status: "done",
        time: "1.2s",
        detail: "Accessibility, Reduced motion, Corners, and 320px Reflow all completed with zero warnings.",
      },
      {
        id: "rm-3",
        title: "Squash & merge PR #189",
        summary: "Paused · Needs approval",
        status: "active",
        time: "Waiting",
        detail: "Waiting for explicit approval before running gh pr merge 189 --squash --delete-branch.",
      },
      {
        id: "rm-4",
        title: "Deploy production preview",
        summary: "Vercel · Gallery & registry",
        status: "pending",
        detail: "Builds static gallery, registry JSON endpoints, and llms.txt on main.",
      },
      {
        id: "rm-5",
        title: "Mark LIN-422 shipped",
        summary: "Linear · Release 0.6",
        status: "pending",
        detail: "Links merged commit hash to LIN-422 and moves the issue to Done.",
      },
    ],
    commands: [
      {
        id: "rm-cmd-1",
        cmd: "node skills/matter-ui/scripts/check.mjs",
        status: "passed",
        duration: "0.9s",
        output: ["80 file references resolve", "1645 contrast pairs pass in both themes", "All checks passed."],
      },
      {
        id: "rm-cmd-2",
        cmd: "gh pr checks 189",
        status: "passed",
        duration: "1.2s",
        output: ["Accessibility 1/6..6/6: pass", "Corners, jump 2/2 and targets: pass", "Reflow 320px: pass (23/23)"],
      },
      {
        id: "rm-cmd-3",
        cmd: "gh pr merge 189 --squash --delete-branch",
        status: "waiting",
        duration: "—",
        output: ["Paused awaiting operator approval before merging into main."],
      },
    ],
  },
  {
    id: "verify-320",
    title: "Audit 320px reflow & concentric corners",
    subtitle: "GitHub · 3 commands passed",
    status: "done",
    phase: "running",
    loader: "wave",
    when: "8m ago",
    duration: "3.4s",
    tools: ["github", "terminal"],
    steps: [
      {
        id: "v320-1",
        title: "Build production bundle",
        summary: "Vite · 0 warnings",
        status: "done",
        time: "1.3s",
        detail: "Compiled gallery bundle and cross-checked 2,475 utility classes against registry tokens.",
      },
      {
        id: "v320-2",
        title: "Inspect 390px and 320px viewports",
        summary: "Playwright · 0px overflow",
        status: "done",
        time: "1.2s",
        detail: "Verified zero horizontal scroll, zero dead row gaps, and valid definition list nesting.",
      },
      {
        id: "v320-3",
        title: "Check concentric switch & button radii",
        summary: "8px outer · 4px inner thumb",
        status: "done",
        time: "0.9s",
        detail: "Confirmed outer - inset === inner across all five surface radius settings.",
      },
    ],
    commands: [
      {
        id: "v320-cmd-1",
        cmd: "npm run verify --prefix gallery",
        status: "passed",
        duration: "1.9s",
        output: ["typecheck: ok", "lint:matter: 0 rule failures", "lint:collisions: 0 collisions"],
      },
      {
        id: "v320-cmd-2",
        cmd: "python3 scratch/qa.py",
        status: "passed",
        duration: "1.5s",
        output: ["Desktop Light Home: overflow 0, deadGaps [], badDls 0", "Mobile 390px overflow: 0", "Mobile 320px overflow: 0"],
      },
    ],
  },
  {
    id: "morning-sweep-task",
    title: "Studio sweep across connected apps",
    subtitle: "Figma, GitHub, Linear · 4 items queued on Home",
    status: "done",
    phase: "searching",
    loader: "wave",
    when: "14m ago",
    duration: "3.8s",
    tools: ["figma", "github", "linear"],
    steps: SWEEP_STAGES.map((stage) => ({
      id: `init-sweep-${stage.id}`,
      title: stage.title,
      summary: stage.summary,
      status: "done" as const,
      time: stage.time,
      detail: stage.detail,
    })),
    commands: [
      {
        id: "ms-cmd-1",
        cmd: "matter sweep --sources figma,github,linear,mail",
        status: "passed",
        duration: "3.8s",
        output: ["figma: 12 tokens in sync", "github: PR #188 ready (+63 -21)", "linear: LIN-422 triaged", "mail: 1 draft queued"],
      },
    ],
  },
];

/* ---------- Parallel Workers / Sub-Agents ---------- */

type WorkerStatus = "idle" | "running" | "done" | "stopped";

type ParallelWorker = {
  id: string;
  name: string;
  branch: string;
  task: string;
  phase: WorkPhase;
  status: WorkerStatus;
  progress: number;
  note?: string;
};

const INITIAL_WORKERS: ParallelWorker[] = [
  {
    id: "w-ui",
    name: "UI worker",
    branch: "flat-agent-os",
    task: "Aligning 8px corners across Flat controls",
    phase: "building",
    status: "idle",
    progress: 0,
  },
  {
    id: "w-qa",
    name: "QA worker",
    branch: "flat-agent-os",
    task: "Auditing 320px reflow, contrast & dead gaps",
    phase: "searching",
    status: "idle",
    progress: 0,
  },
  {
    id: "w-docs",
    name: "Docs worker",
    branch: "flat-agent-os",
    task: "Syncing CHANGELOG.md & registry lockfile",
    phase: "writing",
    status: "idle",
    progress: 0,
  },
];

/* ---------- Automations & Autonomy Levels ---------- */

type AutonomyLevel = "ask" | "draft" | "auto";

type AutomationRule = {
  id: string;
  name: string;
  schedule: string;
  sources: ToolBrand[];
  description: string;
  enabled: boolean;
  autonomy: AutonomyLevel;
  lastRun: string;
  lastResult: string;
};

const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: "auto-sweep",
    name: "Morning studio sweep",
    schedule: "Weekdays · 7:00 AM",
    sources: ["figma", "github", "linear"],
    description: "Pulls token drift, open pull requests, and release triage into Home before you start.",
    enabled: true,
    autonomy: "draft",
    lastRun: "14m ago",
    lastResult: "4 items queued",
  },
  {
    id: "auto-audit",
    name: "Nightly contrast & corner audit",
    schedule: "Every night · 2:00 AM",
    sources: ["github", "terminal"],
    description: "Runs APCA Lc 60 contrast, concentric radius, and 320px reflow checks on every open branch.",
    enabled: true,
    autonomy: "auto",
    lastRun: "6h ago",
    lastResult: "Passed · 0 issues",
  },
  {
    id: "auto-ci-fix",
    name: "CI check fixer",
    schedule: "On failed check",
    sources: ["github"],
    description: "Inspects failing lint or reflow logs and prepares a focused patch for your review.",
    enabled: true,
    autonomy: "ask",
    lastRun: "2d ago",
    lastResult: "1 patch approved",
  },
  {
    id: "auto-release",
    name: "Release notes publisher",
    schedule: "On merge to main",
    sources: ["github", "linear", "notion"],
    description: "Summarizes merged pull requests into studio release notes and links shipped issues.",
    enabled: false,
    autonomy: "ask",
    lastRun: "Yesterday",
    lastResult: "Draft saved",
  },
];

/* ---------- Context Window, Studio Memory & Artifacts ---------- */

/** A source of the studio's context window, left in or out by the pill beside it. */
type ContextSource = { id: string; label: string; tokens: number; included?: boolean };

const STUDIO_CONTEXT_SOURCES: ContextSource[] = [
  { id: "ctx-skill", label: "skills/matter-ui/SKILL.md", tokens: 18000, included: true },
  { id: "ctx-tokens", label: "assets/tokens.css", tokens: 14000, included: true },
  { id: "ctx-workspace", label: "agent-workspace.tsx", tokens: 32000, included: true },
  { id: "ctx-claude", label: "CLAUDE.md rules", tokens: 9000, included: true },
  { id: "ctx-changelog", label: "gallery/CHANGELOG.md", tokens: 24000, included: false },
];

const INITIAL_STUDIO_RULES: string[] = [
  "Keep Flat pure white with 1px hairlines and 8px controls",
  "Never push directly to main — open a pull request after verify",
  "Verify light, dark, and 320px mobile with zero horizontal scroll",
];

type StudioArtifact = {
  id: string;
  title: string;
  meta: string;
  target: "pr" | "activity" | "thread";
};

const STUDIO_ARTIFACTS: StudioArtifact[] = [
  { id: "art-pr", title: "PR #188 monochrome diff", meta: "3 files · +63 −21", target: "pr" },
  { id: "art-qa", title: "320px reflow & corner QA", meta: "Passed · 0px overflow", target: "activity" },
  { id: "art-notes", title: "Release 0.6 notes", meta: "Pinned thread", target: "thread" },
];

/* ---------- Token usage constants ---------- */

const USED_5H = 84;
const CAP_5H = 200;
const USED_WEEK = 612;
const CAP_WEEK = 900;
const TURN_TOKENS = 10;
const WORD_MS = 24;

/* ---------- Subtle soft-blue Flat accents, authentic company brand colors & keyboard map ---------- */

const ACTIVE_LINK_SOFT_BLUE =
  "border-[color-mix(in_oklab,var(--data-blue)_42%,var(--line))] bg-surface-1 text-fg";

const REVIEW_TONE: Record<
  ReviewKind,
  { tile: string; pill: string; activeLink: string }
> = {
  diff: {
    /* GitHub authentic charcoal/ink on crisp white */
    tile: "border border-line bg-surface-1 text-fg",
    pill: "border border-line bg-surface-1 text-fg-muted",
    activeLink: ACTIVE_LINK_SOFT_BLUE,
  },
  issue: {
    /* Linear authentic indigo-blue icon inside neutral white tile */
    tile: "border border-line bg-surface-1 text-[color-mix(in_oklab,var(--data-blue)_60%,var(--data-violet))]",
    pill: "border border-line bg-surface-1 text-fg-muted",
    activeLink: ACTIVE_LINK_SOFT_BLUE,
  },
  email: {
    /* Soft blue Mail icon inside neutral white tile */
    tile: "border border-line bg-surface-1 text-data-blue-text",
    pill: "border border-line bg-surface-1 text-fg-muted",
    activeLink: ACTIVE_LINK_SOFT_BLUE,
  },
  automation: {
    /* Sky-blue zap icon inside neutral white tile */
    tile: "border border-line bg-surface-1 text-data-sky-text",
    pill: "border border-line bg-surface-1 text-fg-muted",
    activeLink: ACTIVE_LINK_SOFT_BLUE,
  },
};

/* Authentic company tile surfaces (crisp neutral hairline with colored brand mark inside — never duotone) */
const BRAND_TINT: Record<ToolBrand, string> = {
  figma: "border border-line bg-surface-1 text-fg",
  github: "border border-line bg-surface-1 text-fg",
  linear: "border border-line bg-surface-1 text-[color-mix(in_oklab,var(--data-blue)_60%,var(--data-violet))]",
  notion: "border border-line bg-surface-1 text-fg",
  slack: "border border-line bg-surface-1 text-fg",
  postgres: "border border-line bg-surface-1 text-data-blue-text",
  terminal: "border border-line bg-surface-2 text-fg",
  browser: "border border-line bg-surface-1 text-data-sky-text",
};

const WORKER_TONE: Record<string, { bar: string; chip: string }> = {
  "w-ui": { bar: "bg-data-blue", chip: "border border-line bg-surface-1 text-data-blue-text" },
  "w-qa": { bar: "bg-data-sky", chip: "border border-line bg-surface-1 text-data-sky-text" },
  "w-docs": { bar: "bg-data-teal", chip: "border border-line bg-surface-1 text-data-teal-text" },
};

const SHORTCUT_GROUPS = [
  {
    heading: "Navigate",
    items: [
      { keys: ["1"], label: "Home queue" },
      { keys: ["2"], label: "Activity & workers" },
      { keys: ["3"], label: "Automations" },
      { keys: ["4"], label: "Connectors & usage" },
      { keys: ["J", "K"], label: "Next / previous item" },
    ],
  },
  {
    heading: "Actions",
    items: [
      { keys: ["⌘K"], label: "Command menu" },
      { keys: ["S"], label: "Run or stop sweep" },
      { keys: ["C"], label: "Start new chat" },
      { keys: ["I"], label: "Context & memory" },
      { keys: ["?"], label: "Toggle shortcuts" },
    ],
  },
] as const;

/* Pure 2D Flat geometric confetti tiles (zero round dots, serene soft-blue/sky/emerald spectrum) */
const CONFETTI_PIECES = [
  { x: -124, y: -92, r: -34, color: "bg-data-blue", shape: "h-1.5 w-3.5 rounded-[calc(var(--radius-surface)-12px)]" },
  { x: -74, y: -128, r: 22, color: "bg-data-sky", shape: "size-2 rounded-none" },
  { x: -24, y: -140, r: -16, color: "bg-data-teal", shape: "h-1.5 w-3 rounded-[calc(var(--radius-surface)-12px)]" },
  { x: 26, y: -134, r: 38, color: "bg-data-blue", shape: "size-2 rounded-none" },
  { x: 78, y: -120, r: -24, color: "bg-data-sky", shape: "h-1.5 w-3.5 rounded-[calc(var(--radius-surface)-12px)]" },
  { x: 124, y: -86, r: 30, color: "bg-data-teal", shape: "size-2 rounded-none" },
  { x: -94, y: -54, r: 46, color: "bg-data-teal", shape: "size-2 rounded-none" },
  { x: 94, y: -50, r: -42, color: "bg-data-blue", shape: "h-1.5 w-3 rounded-[calc(var(--radius-surface)-12px)]" },
  { x: -44, y: -86, r: 14, color: "bg-data-sky", shape: "h-1.5 w-3 rounded-[calc(var(--radius-surface)-12px)]" },
  { x: 46, y: -82, r: -20, color: "bg-data-violet", shape: "h-1.5 w-3.5 rounded-[calc(var(--radius-surface)-12px)]" },
] as const;

/* ---------- Helpers ---------- */

/** Renders authentic company colors using semantic tokens (monochrome when disconnected). */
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
  return <ToolLogo brand={brand} />;
}

function SourceMark({ source }: { source: ReviewItem["source"] }) {
  if (source === "mail") return <MailIcon size={14} />;
  if (source === "zap") return <ZapIcon size={14} />;
  return <BrandLogo brand={source} colored />;
}

/** Primary / important Flat action button with a subtle, tasteful shimmering blue-sky gradient hover. */
function MagicButton({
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
        "group matter-target relative inline-flex h-8 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] px-3.5 text-small font-title transition-[background-color,border-color,color,opacity,transform] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (disabled
          ? "cursor-not-allowed bg-surface-3 text-fg-subtle "
          : primary
            ? "cursor-pointer bg-fg text-surface-1 motion-safe:active:scale-[var(--press-scale)] "
            : "cursor-pointer border border-line bg-surface-1 text-fg hover:border-[color-mix(in_oklab,var(--data-blue)_36%,var(--line))] motion-safe:active:scale-[var(--press-scale)] ") +
        className
      }
    >
      {!disabled && primary && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,color-mix(in_oklab,var(--data-blue)_32%,transparent)_0%,color-mix(in_oklab,var(--data-sky)_26%,transparent)_52%,color-mix(in_oklab,var(--data-violet)_26%,transparent)_100%)] opacity-0 transition-opacity duration-(--dur-responsive) ease-responsive group-hover:opacity-100"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[68%] -translate-x-[155%] bg-[linear-gradient(108deg,transparent_14%,color-mix(in_oklab,var(--surface-1)_30%,transparent)_48%,color-mix(in_oklab,var(--data-sky)_34%,transparent)_56%,transparent_86%)] motion-safe:transition-transform motion-safe:duration-(--dur-expressive) ease-expressive group-hover:translate-x-[235%]"
          />
        </>
      )}
      {!disabled && !primary && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,color-mix(in_oklab,var(--data-blue)_8%,transparent)_0%,color-mix(in_oklab,var(--data-sky)_11%,transparent)_55%,color-mix(in_oklab,var(--data-blue)_7%,transparent)_100%)] opacity-0 transition-opacity duration-(--dur-responsive) ease-responsive group-hover:opacity-100"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[68%] -translate-x-[155%] bg-[linear-gradient(108deg,transparent_18%,color-mix(in_oklab,var(--data-blue)_18%,transparent)_50%,transparent_84%)] motion-safe:transition-transform motion-safe:duration-(--dur-expressive) ease-expressive group-hover:translate-x-[235%]"
          />
        </>
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}

function splitPath(full: string): { dir: string; name: string } {
  const idx = full.lastIndexOf("/");
  if (idx === -1) return { dir: "", name: full };
  return { dir: full.slice(0, idx + 1), name: full.slice(idx + 1) };
}

type View =
  | { kind: "home" }
  | { kind: "activity" }
  | { kind: "automations" }
  | { kind: "connectors" }
  | { kind: "thread"; id: string };

/**
 * Full-bleed Flat agent studio: whisper-soft sidebar, pure-white canvas with generous air, standing RollingNumber count,
 * live AgentMark + WorkingLoader + vertical WorkSteps sweep, hairline review cards, continuous Chat, and Connectors.
 */
export function AgentWorkspaceFlatBody({ headingAs = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  return (
    <div data-body="flat" className="contents">
      <Toaster>
        <WorkspaceInner headingAs={headingAs} topActions={topActions} className={className} />
      </Toaster>
    </div>
  );
}

function WorkspaceInner({
  headingAs,
  topActions,
  className,
}: {
  headingAs: "h1" | "h2";
  topActions?: ReactNode;
  className: string;
}) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState<View>({ kind: "home" });
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [activeReviewId, setActiveReviewId] = useState<string>(INITIAL_REVIEWS[0]!.id);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [filterMode, setFilterMode] = useState<"pending" | "snoozed">("pending");
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);

  /* Live sweep state: drives the top-right sweep popover (AgentMark + WorkSteps) */
  const [sweepOpen, setSweepOpen] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [sweepIndex, setSweepIndex] = useState(SWEEP_STAGES.length);
  const [sweepElapsed, setSweepElapsed] = useState(0);
  const sweepTimers = useRef<number[]>([]);
  const sweepTicker = useRef<number | null>(null);

  /* Interactive PR #188 lifecycle state (Open PR -> Live checks -> Inline merge approval -> Merged receipt) */
  const [prStage, setPrStage] = useState<PrStage>("draft");
  const [prFiles, setPrFiles] = useState<AgentDiffFile[]>(PATCH_FILES);
  const [prPatchNotes, setPrPatchNotes] = useState<Record<string, string>>({});
  const [prChecks, setPrChecks] = useState<PrCheck[]>(INITIAL_PR_CHECKS);
  const [prReceiptDismissed, setPrReceiptDismissed] = useState(false);
  const prTimers = useRef<number[]>([]);

  /* Activity / Process runs & Parallel Workers state */
  const [activities, setActivities] = useState<ActivityTask[]>(INITIAL_ACTIVITY);
  const [activityFilter, setActivityFilter] = useState<string>("all");
  const [openActivityId, setOpenActivityId] = useState<string | null>(INITIAL_ACTIVITY[0]!.id);
  const activityTimers = useRef<number[]>([]);
  const [workers, setWorkers] = useState<ParallelWorker[]>(INITIAL_WORKERS);
  const workerTimers = useRef<number[]>([]);

  /* Automations & Autonomy levels */
  const [automations, setAutomations] = useState<AutomationRule[]>(INITIAL_AUTOMATIONS);

  /* Context, Studio Memory & Artifacts Drawer + ⌘K Command Menu */
  const [contextOpen, setContextOpen] = useState(false);
  const [contextIds] = useState<string[]>(() =>
    STUDIO_CONTEXT_SOURCES.filter((s) => s.included !== false).map((s) => s.id),
  );
  const [studioRules, setStudioRules] = useState<string[]>(INITIAL_STUDIO_RULES);
  const [newRuleText, setNewRuleText] = useState("");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdOpenedBy, setCmdOpenedBy] = useState<"keyboard" | "pointer">("keyboard");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [celebrateTick, setCelebrateTick] = useState(0);

  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<ContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(ON_AT_START);
  const [usageWindow, setUsageWindow] = useState("5h");
  const [turnsSent, setTurnsSent] = useState(0);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const composerInputId = useId();
  const newRuleInputId = useId();

  useCommandShortcut(() => {
    setShortcutsOpen(false);
    setCmdOpenedBy("keyboard");
    setCmdOpen((open) => !open);
  });

  const clearSweepTimers = useCallback(() => {
    sweepTimers.current.forEach((id) => window.clearTimeout(id));
    sweepTimers.current = [];
    if (sweepTicker.current !== null) {
      window.clearInterval(sweepTicker.current);
      sweepTicker.current = null;
    }
  }, []);

  const clearPrTimers = useCallback(() => {
    prTimers.current.forEach((id) => window.clearTimeout(id));
    prTimers.current = [];
  }, []);

  const clearActivityTimers = useCallback(() => {
    activityTimers.current.forEach((id) => window.clearTimeout(id));
    activityTimers.current = [];
  }, []);

  const clearWorkerTimers = useCallback(() => {
    workerTimers.current.forEach((id) => window.clearTimeout(id));
    workerTimers.current = [];
  }, []);

  useEffect(
    () => () => {
      clearSweepTimers();
      clearPrTimers();
      clearActivityTimers();
      clearWorkerTimers();
    },
    [clearSweepTimers, clearPrTimers, clearActivityTimers, clearWorkerTimers],
  );

  const logActivity = useCallback((task: ActivityTask) => {
    setActivities((all) => [task, ...all.filter((t) => t.id !== task.id)]);
  }, []);

  /* ---------- Inline Diff Comment -> Live Agent Patch ---------- */

  const patchDiffLine = useCallback(
    (fileId: string, lineIndex: number, comment: string) => {
      const trimmed = comment.trim();
      if (!trimmed) return;
      const targetFile = prFiles.find((f) => f.id === fileId);
      if (!targetFile) return;
      const suggestedCode = trimmed.toLowerCase().includes("radius") || trimmed.includes("8px")
        ? 'const RADIUS = "calc(var(--radius-surface) - 8px)"; // patched per review'
        : `// review: ${trimmed}`;

      setPrFiles((all) =>
        all.map((f) => {
          if (f.id !== fileId) return f;
          const nextLines = [...(f.lines ?? [])];
          nextLines.splice(lineIndex + 1, 0, { type: "add", text: suggestedCode });
          return { ...f, added: f.added + 1, lines: nextLines };
        }),
      );
      setPrPatchNotes((prev) => ({ ...prev, [fileId]: trimmed }));
      setTurnsSent((n) => n + 1);
      logActivity({
        id: `patch-${fileId}-${Date.now()}`,
        title: `Patched ${targetFile.path} from inline comment`,
        subtitle: `PR #188 · "${trimmed}"`,
        status: "done",
        phase: "building",
        loader: "spinner",
        when: "Just now",
        duration: "1.1s",
        tools: ["github"],
        steps: [
          {
            id: `pt-1-${Date.now()}`,
            title: `Apply review comment on ${targetFile.path}`,
            summary: trimmed,
            status: "done",
            time: "0.6s",
          },
          {
            id: `pt-2-${Date.now()}`,
            title: "Re-verify lint & types",
            summary: "0 errors · +1 line",
            status: "done",
            time: "0.5s",
          },
        ],
        commands: [
          {
            id: `pt-cmd-${Date.now()}`,
            cmd: `matter patch ${targetFile.path} --note "${trimmed}"`,
            status: "passed",
            duration: "1.1s",
            output: [`+ ${suggestedCode}`, "typecheck & lint: 0 errors"],
          },
        ],
      });
      toast({ title: `Patched ${targetFile.path}`, description: trimmed });
    },
    [logActivity, prFiles],
  );

  /* ---------- Parallel Background Workers ---------- */

  const workersRunning = workers.some((w) => w.status === "running");

  const spawnParallelWorkers = useCallback(() => {
    clearWorkerTimers();
    if (reduced) {
      setWorkers(INITIAL_WORKERS.map((w) => ({ ...w, status: "done", progress: 100, note: "Completed" })));
      toast({ title: "3 parallel workers completed" });
      return;
    }
    setWorkers(INITIAL_WORKERS.map((w) => ({ ...w, status: "running", progress: 22, note: undefined })));

    const schedule: Array<[number, string, Partial<ParallelWorker>]> = [
      [750, "w-ui", { progress: 64 }],
      [900, "w-qa", { progress: 55 }],
      [1100, "w-docs", { progress: 48 }],
      [1650, "w-ui", { status: "done", progress: 100, note: "8px radii aligned" }],
      [2100, "w-qa", { progress: 84 }],
      [2450, "w-qa", { status: "done", progress: 100, note: "0px overflow at 320px" }],
      [2850, "w-docs", { progress: 88 }],
      [3300, "w-docs", { status: "done", progress: 100, note: "CHANGELOG & lock synced" }],
    ];

    schedule.forEach(([ms, id, patch]) => {
      workerTimers.current.push(
        window.setTimeout(() => {
          setWorkers((all) =>
            all.map((w) => (w.id === id && w.status === "running" ? { ...w, ...patch } : w)),
          );
        }, ms),
      );
    });

    workerTimers.current.push(
      window.setTimeout(() => {
        setTurnsSent((n) => n + 1);
        logActivity({
          id: `workers-${Date.now()}`,
          title: "Parallel run converged · 3 workers finished",
          subtitle: "UI, QA & Docs workers on flat-agent-os",
          status: "done",
          phase: "organizing",
          loader: "wave",
          when: "Just now",
          duration: "3.3s",
          tools: ["github", "terminal"],
          steps: INITIAL_WORKERS.map((w) => ({
            id: `wk-${w.id}-${Date.now()}`,
            title: w.name,
            summary: w.task,
            status: "done",
            time: "1.1s",
          })),
          commands: [
            {
              id: `wk-cmd-${Date.now()}`,
              cmd: "matter workers run --parallel ui,qa,docs --branch flat-agent-os",
              status: "passed",
              duration: "3.3s",
              output: [
                "[ui]   8px radii aligned (1.6s)",
                "[qa]   0px overflow at 320px, 0 dead gaps (2.4s)",
                "[docs] CHANGELOG & registry.lock.json synced (3.3s)",
              ],
            },
          ],
        });
        toast({ title: "3 parallel workers finished on flat-agent-os" });
      }, 3450),
    );
  }, [clearWorkerTimers, logActivity, reduced]);

  const stopWorker = (id: string) => {
    setWorkers((all) => all.map((w) => (w.id === id ? { ...w, status: "stopped", note: "Stopped" } : w)));
    toast({ title: "Worker stopped" });
  };

  const steerWorker = (id: string, instruction: string) => {
    const trimmed = instruction.trim();
    if (!trimmed) return;
    setWorkers((all) =>
      all.map((w) =>
        w.id === id ? { ...w, task: trimmed, status: "running", progress: Math.max(35, w.progress), note: "Steered" } : w,
      ),
    );
    toast({ title: "Updated worker instruction", description: trimmed });
  };

  /* ---------- Automations & Autonomy Controls ---------- */

  const toggleAutomation = (id: string, enabled: boolean) => {
    const item = automations.find((a) => a.id === id);
    setAutomations((all) => all.map((a) => (a.id === id ? { ...a, enabled } : a)));
    if (item) toast({ title: `${item.name} ${enabled ? "enabled" : "paused"}` });
  };

  const setAutomationAutonomy = (id: string, autonomy: AutonomyLevel) => {
    const item = automations.find((a) => a.id === id);
    setAutomations((all) => all.map((a) => (a.id === id ? { ...a, autonomy } : a)));
    const label = autonomy === "ask" ? "Ask first" : autonomy === "draft" ? "Draft only" : "Auto-run";
    if (item) toast({ title: `${item.name} · ${label}` });
  };

  const runAutomationNow = (item: AutomationRule) => {
    setAutomations((all) =>
      all.map((a) => (a.id === item.id ? { ...a, lastRun: "Just now", lastResult: "Triggered manually" } : a)),
    );
    const id = `auto-run-${item.id}-${Date.now()}`;
    logActivity({
      id,
      title: item.name,
      subtitle: `${item.autonomy === "ask" ? "Ask first" : item.autonomy === "draft" ? "Draft only" : "Auto-run"} · Triggered from Automations`,
      status: "done",
      phase: "running",
      loader: "wave",
      when: "Just now",
      duration: "1.8s",
      tools: item.sources,
      steps: [
        {
          id: `${id}-1`,
          title: `Run ${item.name}`,
          summary: item.schedule,
          status: "done",
          time: "1.8s",
          detail: item.description,
        },
      ],
      commands: [
        {
          id: `${id}-cmd`,
          cmd: `matter automation run ${item.id} --mode ${item.autonomy}`,
          status: "passed",
          duration: "1.8s",
          output: [`Executed ${item.name} (${item.autonomy})`, "Completed with 0 errors"],
        },
      ],
    });
    setOpenActivityId(id);
    setView({ kind: "activity" });
    toast({ title: `Ran ${item.name}` });
  };

  /* ---------- Context Window & Studio Memory ---------- */

  const contextTokensUsed = STUDIO_CONTEXT_SOURCES.filter((s) => contextIds.includes(s.id)).reduce(
    (sum, s) => sum + s.tokens,
    0,
  );
  const contextPct = Math.min(100, Math.round((contextTokensUsed / 128000) * 100));

  const addStudioRule = () => {
    const trimmed = newRuleText.trim();
    if (!trimmed) return;
    setStudioRules((all) => [trimmed, ...all]);
    setNewRuleText("");
    toast({ title: "Pinned rule to studio memory" });
  };

  const removeStudioRule = (idx: number) => {
    setStudioRules((all) => all.filter((_, i) => i !== idx));
  };

  const activeSweepStages = stagesFor(connectedIds);

  const stopSweep = useCallback(() => {
    clearSweepTimers();
    setSweeping(false);
    setSweepIndex(activeSweepStages.length);
  }, [activeSweepStages.length, clearSweepTimers]);

  const startSweep = () => {
    clearSweepTimers();
    const list = activeSweepStages;
    if (reduced || list.length === 0) {
      setSweeping(false);
      setSweepIndex(list.length);
      setReviews(INITIAL_REVIEWS);
      setPrStage("draft");
      setPrChecks(INITIAL_PR_CHECKS);
      setPrReceiptDismissed(false);
      setFilterMode("pending");
      setActiveReviewId(INITIAL_REVIEWS[0]!.id);
      toast({ title: `Sweep complete · ${INITIAL_REVIEWS.length} ready` });
      return;
    }
    setSweepOpen(true);
    setSweeping(true);
    setSweepIndex(0);
    setSweepElapsed(0);
    const started = Date.now();
    sweepTicker.current = window.setInterval(() => setSweepElapsed(Math.floor((Date.now() - started) / 1000)), 250);

    let t = 0;
    list.forEach((_, idx) => {
      sweepTimers.current.push(window.setTimeout(() => setSweepIndex(idx), t));
      t += 1250;
    });
    sweepTimers.current.push(
      window.setTimeout(() => {
        clearSweepTimers();
        setSweeping(false);
        setSweepIndex(list.length);
        setReviews(INITIAL_REVIEWS);
        setPrStage("draft");
        setPrChecks(INITIAL_PR_CHECKS);
        setPrReceiptDismissed(false);
        setFilterMode("pending");
        setActiveReviewId(INITIAL_REVIEWS[0]!.id);
        setTurnsSent((n) => n + 1);
        logActivity({
          id: `sweep-${Date.now()}`,
          title: "Studio sweep across connected apps",
          subtitle: `${list.length} sources checked · ${INITIAL_REVIEWS.length} items ready`,
          status: "done",
          phase: "searching",
          loader: "wave",
          when: "Just now",
          duration: "3.8s",
          tools: ["figma", "github", "linear"],
          steps: list.map((s) => ({
            id: `sw-${s.id}-${Date.now()}`,
            title: s.title,
            summary: s.summary,
            status: "done",
            time: s.time,
            detail: s.detail,
          })),
          commands: [
            {
              id: `sw-cmd-${Date.now()}`,
              cmd: "matter sweep --sources figma,github,linear,mail",
              status: "passed",
              duration: "3.8s",
              output: list.map((s) => `${s.id}: ${s.summary}`),
            },
          ],
        });
        toast({ title: `Sweep complete · ${INITIAL_REVIEWS.length} ready for you` });
      }, t),
    );
  };

  /* ---------- Interactive PR #188 lifecycle handlers ---------- */

  const openPullRequest = () => {
    clearPrTimers();
    if (reduced) {
      setPrChecks(INITIAL_PR_CHECKS.map((c) => ({ ...c, status: "passed" })));
      setPrStage("ready");
      toast({ title: "Opened PR #188 · All 3 checks passed" });
      return;
    }
    setPrStage("opening");
    setPrChecks(INITIAL_PR_CHECKS);
    prTimers.current.push(
      window.setTimeout(() => {
        setPrStage("checking");
        setPrChecks(INITIAL_PR_CHECKS.map((c, idx) => ({ ...c, status: idx === 0 ? "running" : "pending" })));
      }, 950),
    );
    prTimers.current.push(
      window.setTimeout(() => {
        setPrChecks((all) =>
          all.map((c, idx) => ({ ...c, status: idx === 0 ? "passed" : idx === 1 ? "running" : "pending" })),
        );
      }, 1750),
    );
    prTimers.current.push(
      window.setTimeout(() => {
        setPrChecks((all) =>
          all.map((c, idx) => ({ ...c, status: idx < 2 ? "passed" : "running" })),
        );
      }, 2550),
    );
    prTimers.current.push(
      window.setTimeout(() => {
        setPrChecks((all) => all.map((c) => ({ ...c, status: "passed" })));
        setPrStage("ready");
        logActivity({
          id: "pr-188-lifecycle",
          title: "Opened PR #188 · Rebuild AgentMark in pure 2D",
          subtitle: "GitHub · 3 checks passed · Ready to merge",
          status: "done",
          phase: "building",
          loader: "spinner",
          when: "Just now",
          duration: "2.4s",
          tools: ["github"],
          steps: [
            {
              id: "pr188-open",
              title: "Open pull request #188",
              summary: "flat-agent-mark → main",
              status: "done",
              time: "0.9s",
              detail: "Pushed 3 commits (+63 −21) and opened PR #188 with monochrome diff summary.",
            },
            ...INITIAL_PR_CHECKS.map((c) => ({
              id: `pr188-${c.id}`,
              title: c.name,
              summary: "Passed",
              status: "done" as const,
              time: c.duration,
              detail: c.output.join(" · "),
            })),
          ],
          commands: [
            {
              id: "pr188-cmd-open",
              cmd: "gh pr create --base main --head flat-agent-mark --title \"Rebuild AgentMark in pure 2D\"",
              status: "passed",
              duration: "0.9s",
              output: ["https://github.com/litterthanlit/matter-ui/pull/188", "3 checks triggered on flat-agent-mark"],
            },
            ...INITIAL_PR_CHECKS.map((c) => ({
              id: `pr188-cmd-${c.id}`,
              cmd: c.cmd,
              status: "passed" as const,
              duration: c.duration,
              output: c.output,
            })),
          ],
        });
        toast({ title: "PR #188 opened · All 3 checks passed" });
      }, 3300),
    );
  };

  const confirmMergePr = () => {
    clearPrTimers();
    const finishMerge = () => {
      setPrStage("merged");
      setPrReceiptDismissed(false);
      updateReview("shapes-diff", (r) => ({ ...r, status: "done", snoozeUntil: undefined }));
      setThreads((all) => all.map((t) => (t.id === "shapes-2d" ? { ...t, applied: true } : t)));
      setTurnsSent((n) => n + 1);
      setCelebrateTick((n) => n + 1);
      logActivity({
        id: "pr-188-lifecycle",
        title: "Merged PR #188 into main",
        subtitle: "GitHub · Commit 2d679ae · Branch flat-agent-mark deleted",
        status: "done",
        phase: "building",
        loader: "wave",
        when: "Just now",
        duration: "3.5s",
        tools: ["github"],
        steps: [
          {
            id: "pr188-open",
            title: "Open pull request #188",
            summary: "flat-agent-mark → main",
            status: "done",
            time: "0.9s",
          },
          {
            id: "pr188-ci",
            title: "Run 3 CI checks",
            summary: "Verify, Accessibility, 320px Reflow",
            status: "done",
            time: "1.5s",
          },
          {
            id: "pr188-merge",
            title: "Squash & merge into main",
            summary: "2d679ae · Branch deleted",
            status: "done",
            time: "1.1s",
            detail: "Squashed 3 commits into main (+63 −21) and cleaned up remote branch flat-agent-mark.",
          },
        ],
        commands: [
          {
            id: "pr188-cmd-merge",
            cmd: "gh pr merge 188 --squash --delete-branch",
            status: "passed",
            duration: "1.1s",
            output: [
              "Squashed and merged pull request #188 (Rebuild AgentMark in pure 2D)",
              "Commit 2d679ae landed on main",
              "Deleted branch flat-agent-mark",
            ],
          },
        ],
      });
      toast({
        title: "Merged PR #188 into main",
        description: "Commit 2d679ae · Branch flat-agent-mark deleted",
      });
    };
    if (reduced) {
      finishMerge();
      return;
    }
    setPrStage("merging");
    prTimers.current.push(window.setTimeout(finishMerge, 1050));
  };

  const resetPrFlow = () => {
    clearPrTimers();
    setPrStage("draft");
    setPrChecks(INITIAL_PR_CHECKS);
    setPrReceiptDismissed(false);
    updateReview("shapes-diff", (r) => ({ ...r, status: "pending", snoozeUntil: undefined }));
    setFilterMode("pending");
    setActiveReviewId("shapes-diff");
  };

  /* ---------- Activity / Process handlers (Approval Gate, Re-run, New Pipeline) ---------- */

  const approveActivityTask = (taskId: string) => {
    const target = activities.find((t) => t.id === taskId);
    if (!target || target.status !== "waiting") return;
    setOpenActivityId(taskId);
    if (reduced) {
      setActivities((all) =>
        all.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                status: "done",
                subtitle: "Completed · Merged PR #189 and shipped Release 0.6",
                duration: "5.4s",
                approval: undefined,
                steps: t.steps.map((s) => ({ ...s, status: "done", time: s.time === "Waiting" || !s.time ? "1.1s" : s.time })),
                commands: t.commands.map((c) =>
                  c.status === "waiting"
                    ? { ...c, status: "passed", duration: "1.3s", output: ["Squashed and merged PR #189", "Registry docs rebuilt"] }
                    : c,
                ),
              },
        ),
      );
      toast({ title: "Approved & completed · Merged PR #189" });
      return;
    }

    setActivities((all) =>
      all.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              status: "running",
              phase: "building",
              subtitle: "Step 3 of 5 · Merging PR #189 into main",
              approval: undefined,
              steps: t.steps.map((s, idx) =>
                idx === 2 ? { ...s, status: "active", summary: "Running gh pr merge 189", time: "Now" } : s,
              ),
              commands: t.commands.map((c) =>
                c.status === "waiting" ? { ...c, status: "running", duration: "Now" } : c,
              ),
            },
      ),
    );

    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  phase: "running",
                  subtitle: "Step 4 of 5 · Deploying Vercel production preview",
                  steps: t.steps.map((s, idx) =>
                    idx === 2
                      ? { ...s, status: "done", summary: "Merged · Commit 2d679ae", time: "1.3s" }
                      : idx === 3
                        ? { ...s, status: "active", time: "Now" }
                        : s,
                  ),
                  commands: [
                    ...t.commands.map((c) =>
                      c.status === "running"
                        ? {
                            ...c,
                            status: "passed" as const,
                            duration: "1.3s",
                            output: ["Squashed and merged PR #189 into main", "Deleted branch flat-agent-interface"],
                          }
                        : c,
                    ),
                    {
                      id: `deploy-${taskId}`,
                      cmd: "vercel deploy --prod",
                      status: "running",
                      duration: "Now",
                      output: ["Building gallery and registry artifacts…"],
                    },
                  ],
                },
          ),
        );
      }, 1250),
    );

    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  phase: "writing",
                  subtitle: "Step 5 of 5 · Marking LIN-422 shipped",
                  steps: t.steps.map((s, idx) =>
                    idx === 3
                      ? { ...s, status: "done", summary: "Live on matterui.dev", time: "1.2s" }
                      : idx === 4
                        ? { ...s, status: "active", time: "Now" }
                        : s,
                  ),
                  commands: t.commands.map((c) =>
                    c.status === "running"
                      ? {
                          ...c,
                          status: "passed",
                          duration: "1.2s",
                          output: ["Production deployed -> https://matterui.dev", "llms-full.txt & 289 registry items synced"],
                        }
                      : c,
                  ),
                },
          ),
        );
      }, 2450),
    );

    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  status: "done",
                  subtitle: "Completed · PR #189 merged, production live, LIN-422 shipped",
                  when: "Just now",
                  duration: "5.4s",
                  steps: t.steps.map((s, idx) =>
                    idx === 4 ? { ...s, status: "done", summary: "LIN-422 -> Done", time: "0.8s" } : s,
                  ),
                },
          ),
        );
        setTurnsSent((n) => n + 1);
        setCelebrateTick((n) => n + 1);
        toast({ title: "Release 0.6 published · PR #189 merged" });
      }, 3400),
    );
  };

  const denyActivityTask = (taskId: string) => {
    setActivities((all) =>
      all.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              status: "denied",
              subtitle: "Stopped at step 3 · Approval declined",
              approval: undefined,
              steps: t.steps.map((s, idx) =>
                idx === 2 ? { ...s, status: "failed", summary: "Declined by operator", time: "Stopped" } : s,
              ),
              commands: t.commands.map((c) =>
                c.status === "waiting"
                  ? { ...c, status: "failed", duration: "Stopped", output: ["Skipped — operator declined merge approval."] }
                  : c,
              ),
            },
      ),
    );
    toast({ title: "Approval declined · Task stopped safely" });
  };

  const rerunActivityTask = (taskId: string) => {
    const original = activities.find((t) => t.id === taskId);
    if (!original) return;
    if (taskId === "release-merge") {
      setActivities((all) => all.map((t) => (t.id === taskId ? INITIAL_ACTIVITY[0]! : t)));
      setOpenActivityId(taskId);
      toast({ title: "Reset release pipeline to approval gate" });
      return;
    }
    setOpenActivityId(taskId);
    if (reduced) {
      toast({ title: `Re-ran "${original.title}"` });
      return;
    }
    setActivities((all) =>
      all.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              status: "running",
              when: "Just now",
              subtitle: `Running ${t.steps.length} steps…`,
              steps: t.steps.map((s, idx) => ({
                ...s,
                status: idx === 0 ? "active" : "pending",
                time: idx === 0 ? "Now" : "",
              })),
              commands: t.commands.map((c, idx) => ({
                ...c,
                status: idx === 0 ? "running" : "waiting",
                duration: idx === 0 ? "Now" : "—",
              })),
            },
      ),
    );
    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  status: "done",
                  subtitle: original.subtitle,
                  steps: original.steps.map((s) => ({ ...s, status: "done" })),
                  commands: original.commands.map((c) => ({ ...c, status: "passed" })),
                },
          ),
        );
        toast({ title: `Completed · ${original.title}` });
      }, 1700),
    );
  };

  const launchReleasePipeline = () => {
    const id = `run-${Date.now()}`;
    const nextTask: ActivityTask = {
      id,
      title: "Verify branch & prepare PR checks",
      subtitle: "Running 3 verification steps…",
      status: reduced ? "done" : "running",
      phase: "running",
      loader: "wave",
      when: "Just now",
      duration: reduced ? "2.6s" : "Now",
      tools: ["github", "terminal"],
      steps: [
        {
          id: `${id}-1`,
          title: "Run token & contrast checks",
          summary: "1,645 contrast pairs",
          status: reduced ? "done" : "active",
          time: reduced ? "0.9s" : "Now",
        },
        {
          id: `${id}-2`,
          title: "Typecheck & lint 529 files",
          summary: "0 errors · 0 collisions",
          status: reduced ? "done" : "pending",
          time: reduced ? "0.9s" : "",
        },
        {
          id: `${id}-3`,
          title: "Check 320px reflow & corners",
          summary: "0px overflow across mobile",
          status: reduced ? "done" : "pending",
          time: reduced ? "0.8s" : "",
        },
      ],
      commands: [
        {
          id: `${id}-cmd`,
          cmd: "node skills/matter-ui/scripts/check.mjs && npm run verify --prefix gallery",
          status: reduced ? "passed" : "running",
          duration: reduced ? "2.6s" : "Now",
          output: ["All token, contrast, motion, and corner checks passed.", "0 rule failures in 529 files."],
        },
      ],
    };
    setActivities((all) => [nextTask, ...all]);
    setActivityFilter("all");
    setOpenActivityId(id);
    if (reduced) {
      toast({ title: "Verification run passed" });
      return;
    }
    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== id
              ? t
              : {
                  ...t,
                  phase: "organizing",
                  steps: t.steps.map((s, idx) =>
                    idx === 0 ? { ...s, status: "done", time: "0.9s" } : idx === 1 ? { ...s, status: "active", time: "Now" } : s,
                  ),
                },
          ),
        );
      }, 900),
    );
    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== id
              ? t
              : {
                  ...t,
                  phase: "building",
                  steps: t.steps.map((s, idx) =>
                    idx < 2 ? { ...s, status: "done", time: "0.9s" } : { ...s, status: "active", time: "Now" },
                  ),
                },
          ),
        );
      }, 1750),
    );
    activityTimers.current.push(
      window.setTimeout(() => {
        setActivities((all) =>
          all.map((t) =>
            t.id !== id
              ? t
              : {
                  ...t,
                  status: "done",
                  subtitle: "GitHub · 3 steps passed · Ready to open PR",
                  duration: "2.6s",
                  steps: t.steps.map((s, idx) => ({ ...s, status: "done", time: idx === 2 ? "0.8s" : "0.9s" })),
                  commands: t.commands.map((c) => ({ ...c, status: "passed", duration: "2.6s" })),
                },
          ),
        );
        toast({ title: "Verification run passed · Ready to open PR" });
      }, 2600),
    );
  };

  /* Build WorkSteps steps directly from the sweep state */
  const timelineSteps: WorkStep[] = activeSweepStages.map((stage, idx) => ({
    id: stage.id,
    title: stage.title,
    summary: stage.summary,
    status: sweeping ? (idx < sweepIndex ? "done" : idx === sweepIndex ? "active" : "pending") : "done",
    time: sweeping ? (idx < sweepIndex ? stage.time : idx === sweepIndex ? "Now" : "") : stage.time,
    detail: stage.detail,
  }));

  const currentSweepStage = activeSweepStages[Math.min(sweepIndex, Math.max(0, activeSweepStages.length - 1))] ?? SWEEP_STAGES[0]!;

  const pendingReviews = reviews.filter((r) => r.status === "pending");
  const snoozedReviews = reviews.filter((r) => r.status === "snoozed");
  const doneReviews = reviews.filter((r) => r.status === "done");
  const visibleReviews =
    filterMode === "snoozed"
      ? snoozedReviews
      : reviews.filter((r) => r.status === "pending" || (r.id === "shapes-diff" && prStage === "merged" && !prReceiptDismissed));

  const waitingActivities = activities.filter((t) => t.status === "waiting");
  const runningActivities = activities.filter((t) => t.status === "running");
  const filteredActivities =
    activityFilter === "all"
      ? activities
      : activityFilter === "waiting"
        ? waitingActivities
        : activityFilter === "running"
          ? runningActivities
          : activities.filter((t) => t.status === "done" || t.status === "denied");

  useEffect(() => {
    if (visibleReviews.length > 0 && !visibleReviews.some((r) => r.id === activeReviewId)) {
      setActiveReviewId(visibleReviews[0]!.id);
    }
  }, [visibleReviews, activeReviewId]);

  useEffect(() => {
    if (filterMode === "snoozed" && snoozedReviews.length === 0) {
      setFilterMode("pending");
    }
  }, [filterMode, snoozedReviews.length]);

  const updateReview = (id: string, change: (item: ReviewItem) => ReviewItem) =>
    setReviews((all) => all.map((r) => (r.id === id ? change(r) : r)));

  const restoreReview = (id: string) => {
    if (id === "shapes-diff") {
      resetPrFlow();
      return;
    }
    updateReview(id, (r) => ({ ...r, status: "pending", snoozeUntil: undefined }));
    setFilterMode("pending");
    setActiveReviewId(id);
  };

  const completeReview = (item: ReviewItem) => {
    if (busyReviewId) return;
    const finish = () => {
      setBusyReviewId(null);
      updateReview(item.id, (r) => ({ ...r, status: "done", snoozeUntil: undefined }));
      logActivity({
        id: `review-${item.id}-${Date.now()}`,
        title: item.doneMessage,
        subtitle: `${item.sourceTag} · Completed from Home`,
        status: "done",
        phase: "writing",
        loader: "spinner",
        when: "Just now",
        duration: "0.4s",
        tools: item.source === "mail" || item.source === "zap" ? ["notion"] : [item.source],
        steps: [
          {
            id: `rev-${item.id}-1`,
            title: item.title,
            summary: item.doneMessage,
            status: "done",
            time: "0.4s",
          },
        ],
        commands: [
          {
            id: `rev-cmd-${item.id}`,
            cmd: `matter apply --item ${item.id}`,
            status: "passed",
            duration: "0.4s",
            output: [item.doneMessage],
          },
        ],
      });
      toast({
        title: item.doneMessage,
        action: { label: "Undo", onClick: () => restoreReview(item.id) },
      });
    };
    if (reduced) {
      finish();
      return;
    }
    setBusyReviewId(item.id);
    window.setTimeout(finish, 360);
  };

  const snoozeReview = (item: ReviewItem, when: string) => {
    updateReview(item.id, (r) => ({ ...r, status: "snoozed", snoozeUntil: when }));
    toast({
      title: `I'll remind you ${when}.`,
      action: { label: "Undo", onClick: () => restoreReview(item.id) },
    });
  };

  const dismissReview = (item: ReviewItem) => {
    if (item.id === "shapes-diff" && prStage === "merged") {
      setPrReceiptDismissed(true);
      return;
    }
    updateReview(item.id, (r) => ({ ...r, status: "dismissed", snoozeUntil: undefined }));
    toast({
      title: "Dismissed from queue",
      description: item.title,
      action: { label: "Undo", onClick: () => restoreReview(item.id) },
    });
  };

  const scrollLockUntilRef = useRef(0);

  const focusReviewCard = (id: string) => {
    if (sweeping) stopSweep();
    const target = reviews.find((r) => r.id === id);
    if (!target) return;
    if (target.status === "snoozed") {
      setFilterMode("snoozed");
    } else if (target.status === "pending") {
      setFilterMode("pending");
    } else {
      restoreReview(id);
    }
    scrollLockUntilRef.current = Date.now() + 700;
    setActiveReviewId(id);
    setCollapsedIds((prev) => ({ ...prev, [id]: false }));
    window.requestAnimationFrame(() => {
      cardRefs.current[id]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  /* Keep the pinned quick-links bar synced as you scroll through review cards */
  useEffect(() => {
    if (view.kind !== "home" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockUntilRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topId = visible[0]?.target.getAttribute("data-review-id");
        if (topId) setActiveReviewId(topId);
      },
      { rootMargin: "-185px 0px -60% 0px", threshold: 0.05 },
    );
    visibleReviews.forEach((item) => {
      const el = cardRefs.current[item.id];
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [view.kind, visibleReviews]);

  const discussInChat = (item: ReviewItem) => {
    if (sweeping) stopSweep();
    const id = `discuss-${item.id}`;
    const existing = threads.find((t) => t.id === id);
    if (!existing) {
      const seeded: Thread = {
        id,
        title: item.title,
        group: "recent",
        turns: [
          {
            id: `seed-${item.id}`,
            request: `Walk me through "${item.title}" before I approve it.`,
            stages: activeSweepStages.slice(0, 3),
            answer:
              item.kind === "diff"
                ? "Removed the isometric 3D rotation from AgentMark so every phase mark sits strictly in 2D Flat pills and tiles, and bumped WorkingLoader's arc to 6px. Ask if you want any file changed before merging."
                : item.kind === "email"
                  ? "Drafted a short response to mara@monograph.co covering the 48px standing figure and pure-white layout. Tell me if you want to adjust the tone or add anything else."
                  : "Pulled the latest context from your connected apps and prepared the update. Tell me what you'd like changed before I apply it.",
            live: false,
          },
        ],
        files: item.files ?? [],
        applied: false,
      };
      setThreads((all) => [seeded, ...all]);
    }
    setView({ kind: "thread", id });
  };

  /* ---------- Chat state ---------- */

  const activeThread = view.kind === "thread" ? threads.find((t) => t.id === view.id) ?? threads[0]! : undefined;
  const threadRunning = Boolean(activeThread?.turns.some((t) => t.live));

  const updateThread = useCallback(
    (id: string, change: (t: Thread) => Thread) => setThreads((all) => all.map((t) => (t.id === id ? change(t) : t))),
    [],
  );

  const startNewChat = () => {
    if (sweeping) stopSweep();
    const id = `chat-${Date.now()}`;
    setThreads((all) => [{ id, title: "New chat", group: "recent", turns: [], files: [], applied: false }, ...all]);
    setView({ kind: "thread", id });
  };

  const sendPrompt = (text: string) => {
    if (!activeThread || threadRunning || !text.trim()) return;
    const trimmed = text.trim();
    const turn: Turn = {
      id: `turn-${Date.now()}`,
      request: trimmed,
      stages: activeSweepStages,
      answer: DEFAULT_ANSWER,
      live: true,
    };
    updateThread(activeThread.id, (t) => ({
      ...t,
      title: t.turns.length === 0 ? trimmed : t.title,
      turns: [...t.turns, turn],
      applied: false,
    }));
    setPrompt("");
    setTurnsSent((n) => n + 1);
  };

  const replayTurn = (threadId: string, turnId: string) => {
    if (threadRunning) return;
    updateThread(threadId, (t) => ({
      ...t,
      turns: t.turns.map((turn) => (turn.id === turnId ? { ...turn, live: true } : turn)),
    }));
  };

  const finishTurn = useCallback(
    (threadId: string, turnId: string) =>
      updateThread(threadId, (t) => ({
        ...t,
        files: PATCH_FILES,
        turns: t.turns.map((turn) => (turn.id === turnId ? { ...turn, live: false } : turn)),
      })),
    [updateThread],
  );

  const stopTurn = () => {
    if (!activeThread) return;
    updateThread(activeThread.id, (t) => ({
      ...t,
      turns: t.turns.map((turn) => (turn.live ? { ...turn, live: false } : turn)),
    }));
  };

  const onComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!threadRunning && prompt.trim()) sendPrompt(prompt);
    }
  };

  /* ---------- Usage windows ---------- */

  const spent = turnsSent * TURN_TOKENS;
  const usedPct5h = Math.min(100, Math.round(((USED_5H + spent) / CAP_5H) * 100));
  const usedPctWeek = Math.min(100, Math.round(((USED_WEEK + spent) / CAP_WEEK) * 100));
  const activeUsage =
    usageWindow === "week"
      ? {
          pct: usedPctWeek,
          summary: `${USED_WEEK + spent}k of ${CAP_WEEK}k tokens`,
          reset: "Resets Mon 00:00",
          items: [
            { label: "Studio sweeps", amount: "294k", share: "48%" },
            { label: "Code edits", amount: `${218 + spent}k`, share: "36%" },
            { label: "Drafting", amount: "100k", share: "16%" },
          ],
        }
      : {
          pct: usedPct5h,
          summary: `${USED_5H + spent}k of ${CAP_5H}k tokens`,
          reset: "Resets in 2h 14m",
          items: [
            { label: "Studio sweeps", amount: "42k", share: "50%" },
            { label: "Code edits", amount: `${28 + spent}k`, share: "33%" },
            { label: "Drafting", amount: "14k", share: "17%" },
          ],
        };

  const pinnedThreads = threads.filter((t) => t.group === "pinned");
  const spaceThreads = threads.filter((t) => t.group === "space");
  const recentThreads = threads.filter((t) => t.group === "recent");
  const activeAutomationCount = automations.filter((a) => a.enabled).length;

  const commandGroups: CommandGroup[] = useMemo(
    () => [
      {
        id: "actions",
        heading: "Quick dispatch",
        items: [
          { id: "act-sweep", label: "Run studio sweep", icon: <RetryIcon size={15} />, shortcut: "S" },
          {
            id: "act-pr",
            label: prStage === "draft" ? "Open pull request #188" : "Inspect pull request #188",
            icon: <GitBranchIcon size={15} />,
          },
          {
            id: "act-approve",
            label: "Approve pending release gate (PR #189)",
            icon: <ShieldIcon size={15} />,
            disabled: waitingActivities.length === 0,
          },
          { id: "act-workers", label: "Run 3 parallel workers on flat-agent-os", icon: <PlayIcon size={15} /> },
          { id: "act-chat", label: "Start new chat", icon: <PlusIcon size={15} />, shortcut: "C" },
          {
            id: "act-context",
            label: contextOpen ? "Close Context & memory panel" : "Open Context & memory panel",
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
          { id: "nav-home", label: "Home queue", icon: <HomeIcon size={15} />, shortcut: "1" },
          { id: "nav-activity", label: "Activity & process runs", icon: <ActivityIcon size={15} />, shortcut: "2" },
          { id: "nav-automations", label: "Automations & autonomy", icon: <ZapIcon size={15} />, shortcut: "3" },
          { id: "nav-connectors", label: "Connectors & usage", icon: <LayersIcon size={15} />, shortcut: "4" },
        ],
      },
      {
        id: "threads",
        heading: "Threads",
        items: threads.slice(0, 5).map((t) => ({
          id: `thread:${t.id}`,
          label: t.title,
          icon: <MessageIcon size={15} />,
        })),
      },
    ],
    [contextOpen, prStage, threads, waitingActivities.length],
  );

  const handleCommandSelect = (item: CommandItem) => {
    if (item.id === "act-sweep") {
      setView({ kind: "home" });
      startSweep();
    } else if (item.id === "act-pr") {
      setView({ kind: "home" });
      if (prStage === "draft") openPullRequest();
    } else if (item.id === "act-approve") {
      setView({ kind: "activity" });
      const waiting = waitingActivities[0];
      if (waiting) approveActivityTask(waiting.id);
    } else if (item.id === "act-workers") {
      setView({ kind: "activity" });
      spawnParallelWorkers();
    } else if (item.id === "act-chat") {
      startNewChat();
    } else if (item.id === "act-context") {
      setContextOpen((v) => !v);
    } else if (item.id === "act-shortcuts") {
      setShortcutsOpen(true);
    } else if (item.id === "nav-home") {
      setView({ kind: "home" });
    } else if (item.id === "nav-activity") {
      setView({ kind: "activity" });
    } else if (item.id === "nav-automations") {
      setView({ kind: "automations" });
    } else if (item.id === "nav-connectors") {
      setView({ kind: "connectors" });
    } else if (item.id.startsWith("thread:")) {
      setView({ kind: "thread", id: item.id.slice(7) });
    }
  };

  /* Global keyboard-first studio navigation (ignored while typing in fields or when CommandMenu is open) */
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
        setShortcutsOpen((open) => !open);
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
        setContextOpen((open) => !open);
      } else if ((lower === "j" || lower === "k") && s.viewKind === "home") {
        const list = s.reviews.filter((r) => r.status === "pending");
        if (list.length === 0) return;
        e.preventDefault();
        const cur = list.findIndex((r) => r.id === s.activeReviewId);
        const delta = lower === "j" ? 1 : -1;
        const nextIdx = cur === -1 ? 0 : (cur + delta + list.length) % list.length;
        s.focusReviewCard(list[nextIdx]!.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const Heading = headingAs;
  const canSend = threadRunning || prompt.trim().length > 0;

  return (
    <div
      className={
        "grid min-h-dvh w-full min-w-0 grid-cols-1 bg-surface-1 text-fg " +
        (sidebarOpen ? "lg:grid-cols-[15rem_minmax(0,1fr)] " : "lg:grid-cols-1 ") +
        className
      }
    >
      <FlatConfetti tick={celebrateTick} />

      <CommandMenu
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        groups={commandGroups}
        onSelect={handleCommandSelect}
        openedBy={cmdOpenedBy}
      />

      <ShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Desktop edge-to-edge whisper-soft sidebar */}
      {sidebarOpen && (
        <aside className="hidden min-w-0 border-r border-line bg-surface-2 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <div className="flex items-center justify-between gap-2 px-3 pt-3.5 pb-2">
            <button
              type="button"
              onClick={startNewChat}
              className="matter-target relative inline-flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <PlusIcon size={14} className="shrink-0 text-fg-muted" />
              <span className="truncate">New chat</span>
            </button>

            <button
              type="button"
              aria-label="Hide sidebar"
              onClick={() => setSidebarOpen(false)}
              className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <SidebarIcon size={15} />
            </button>
          </div>

          <nav aria-label="Workspace" className="grid flex-1 content-start gap-5 overflow-y-auto px-2.5 py-2">
            <ul className="grid min-w-0">
              <li className="grid">
                <SidebarRow
                  active={view.kind === "home"}
                  icon={<HomeIcon size={14} />}
                  label="Home"
                  meta={pendingReviews.length > 0 ? String(pendingReviews.length) : undefined}
                  onClick={() => setView({ kind: "home" })}
                />
              </li>
              <li className="grid">
                <SidebarRow
                  active={view.kind === "activity"}
                  icon={<ActivityIcon size={14} />}
                  label="Activity"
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
                <SidebarRow
                  active={view.kind === "automations"}
                  icon={<ZapIcon size={14} />}
                  label="Automations"
                  meta={`${activeAutomationCount}/${automations.length}`}
                  onClick={() => setView({ kind: "automations" })}
                />
              </li>
              <li className="grid">
                <SidebarRow
                  active={view.kind === "connectors"}
                  icon={<LayersIcon size={14} />}
                  label="Connectors"
                  meta={`${connectedIds.length}/${CONNECTORS.length}`}
                  onClick={() => setView({ kind: "connectors" })}
                />
              </li>
            </ul>

            <div className="grid min-w-0">
              <p className="px-2.5 pb-1 text-caption font-normal text-fg-subtle">Pinned</p>
              <ul className="grid min-w-0">
                {pinnedThreads.map((t) => (
                  <li key={t.id} className="grid">
                    <SidebarRow
                      active={view.kind === "thread" && view.id === t.id}
                      label={t.title}
                      onClick={() => setView({ kind: "thread", id: t.id })}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid min-w-0">
              <p className="px-2.5 pb-1 text-caption font-normal text-fg-subtle">Spaces</p>
              <ul className="grid min-w-0">
                {spaceThreads.map((t) => (
                  <li key={t.id} className="grid">
                    <SidebarRow
                      active={view.kind === "thread" && view.id === t.id}
                      label={t.title}
                      onClick={() => setView({ kind: "thread", id: t.id })}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid min-w-0">
              <p className="px-2.5 pb-1 text-caption font-normal text-fg-subtle">Recents</p>
              <ul className="grid min-w-0">
                {recentThreads.map((t) => (
                  <li key={t.id} className="grid">
                    <SidebarRow
                      active={view.kind === "thread" && view.id === t.id}
                      label={t.title}
                      meta={t.turns.some((turn) => turn.live) ? "Working" : undefined}
                      metaTone={t.turns.some((turn) => turn.live) ? "blue" : "muted"}
                      onClick={() => setView({ kind: "thread", id: t.id })}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="mt-auto grid gap-0.5 border-t border-line px-3 py-2.5">
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="matter-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left text-caption transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="truncate font-normal text-fg-muted">Shortcuts</span>
              <Kbd>?</Kbd>
            </button>
            <button
              type="button"
              onClick={() => setView({ kind: "connectors" })}
              className="matter-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left text-caption transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="truncate font-title text-fg-muted">matter studio</span>
              <span className="shrink-0 font-normal tabular-nums text-fg-subtle">{usedPct5h}% used</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main pure-white workspace canvas */}
      <div className="matter-paper flex min-h-dvh min-w-0 flex-col bg-surface-1">
        {/* Quiet top utility corner */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-8">
          <div className="flex min-w-0 items-center gap-1.5">
            {!sidebarOpen && (
              <div className="hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  aria-label="Show sidebar"
                  onClick={() => setSidebarOpen(true)}
                  className="matter-target relative grid size-8 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <SidebarIcon size={15} />
                </button>
                <button
                  type="button"
                  onClick={startNewChat}
                  className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <PlusIcon size={13} />
                  <span>New chat</span>
                </button>
              </div>
            )}

            <nav aria-label="Workspace navigation" className="flex min-w-0 flex-wrap items-center gap-1 lg:hidden">
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                aria-current={view.kind === "home" ? "page" : undefined}
                className={
                  "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "home" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <HomeIcon size={14} />
                <span>Home</span>
                {pendingReviews.length > 0 && <span className="text-caption tabular-nums text-fg-subtle">{pendingReviews.length}</span>}
              </button>

              <button
                type="button"
                onClick={() => setView({ kind: "activity" })}
                aria-current={view.kind === "activity" ? "page" : undefined}
                className={
                  "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "activity" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <ActivityIcon size={14} />
                <span>Activity</span>
                {waitingActivities.length > 0 && (
                  <span className="text-caption font-title tabular-nums text-data-amber-text">{waitingActivities.length}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setView({ kind: "automations" })}
                aria-current={view.kind === "automations" ? "page" : undefined}
                className={
                  "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "automations" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <ZapIcon size={14} />
                <span>Rules</span>
              </button>

              <button
                type="button"
                onClick={() => setView({ kind: "connectors" })}
                aria-current={view.kind === "connectors" ? "page" : undefined}
                className={
                  "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "connectors" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <LayersIcon size={14} />
                <span>Apps</span>
              </button>

              <button
                type="button"
                onClick={startNewChat}
                className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <PlusIcon size={13} />
                <span>New</span>
              </button>
            </nav>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCmdOpenedBy("pointer");
                setCmdOpen(true);
              }}
              className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <SearchIcon size={12} className="shrink-0" />
              <span className="sr-only">Open quick dispatch </span>
              <span className="sr-only sm:not-sr-only">Command</span>
              <Kbd>⌘K</Kbd>
            </button>

            <button
              type="button"
              aria-pressed={contextOpen}
              onClick={() => setContextOpen((v) => !v)}
              className={
                "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                (contextOpen
                  ? "bg-fg text-surface-1 hover:opacity-90"
                  : "border border-line bg-surface-1 text-fg hover:bg-surface-2")
              }
            >
              <SlidersIcon size={12} className="shrink-0" />
              <span>Context</span>
              <span className={"font-normal tabular-nums " + (contextOpen ? "opacity-75" : "text-fg-subtle")}>
                {contextPct}%
              </span>
            </button>

            <Popover open={sweepOpen} onOpenChange={setSweepOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={
                    "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-[background-color,color,opacity] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                    (sweeping
                      ? "bg-fg text-surface-1 hover:opacity-90"
                      : "border border-line bg-surface-1 text-fg hover:bg-surface-2")
                  }
                >
                  {sweeping ? (
                    <>
                      <span>Sweeping</span>
                      <span className="font-normal tabular-nums opacity-75">
                        {Math.min(activeSweepStages.length, sweepIndex + 1)}/{activeSweepStages.length}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckIcon size={12} className="shrink-0 text-data-teal-text" />
                      <span>Last sweep</span>
                      <span className="font-normal tabular-nums text-fg-subtle">3.8s</span>
                    </>
                  )}
                  <ChevronDownIcon
                    size={12}
                    className={
                      "shrink-0 transition-transform duration-(--dur-instant) ease-matter " +
                      (sweeping ? "opacity-75 " : "text-fg-subtle ") +
                      (sweepOpen ? "rotate-180" : "")
                    }
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent label="Studio sweep" align="end" size="lg" sideOffset={8}>
                <div className="grid min-w-0 gap-3">
                  <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                    <span className="text-caption tabular-nums text-fg-subtle">
                      {sweeping ? `Running · ${sweepElapsed}s` : "Checked 4m ago"}
                    </span>
                    <button
                      type="button"
                      onClick={sweeping ? stopSweep : startSweep}
                      className={
                        "matter-target relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (sweeping
                          ? "border border-line bg-surface-1 text-fg hover:bg-surface-2"
                          : "bg-fg text-surface-1 hover:opacity-90")
                      }
                    >
                      {sweeping ? <StopIcon size={10} /> : <RetryIcon size={11} />}
                      <span>{sweeping ? "Stop" : "Run sweep"}</span>
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {sweeping && (
                      <motion.div
                        key="popover-sweep"
                        initial={reduced ? false : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        className="min-w-0"
                      >
                        <PhaseLine
                          phase={currentSweepStage.phase}
                          label={currentSweepStage.label}
                          step={Math.min(activeSweepStages.length, sweepIndex + 1)}
                          steps={activeSweepStages.length}
                          paused={false}
                          className="border border-line"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <WorkSteps
                    title={sweeping ? "Live sweep" : "Last sweep"}
                    meta={sweeping ? `${Math.min(activeSweepStages.length, sweepIndex + 1)} of ${activeSweepStages.length}` : "3.8s"}
                    steps={timelineSteps}
                    
                  />
                </div>
              </PopoverContent>
            </Popover>
            {topActions}
          </div>
        </div>

        {/* VIEW 1: HOME — PINNED TOP BRIEFING & QUICK LINKS + WIDE SCROLLABLE STREAM */}
        {view.kind === "home" && (
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Pinned studio briefing & quick-links jump bar */}
            <header
              aria-label="Studio briefing"
              className="z-20 border-b border-line bg-surface-1 sm:sticky sm:top-0"
            >
              <div className="mx-auto w-full max-w-[74rem] px-5 pt-4 pb-4 sm:px-10 lg:px-12">
                <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
                  <div className="grid min-w-0 gap-1">
                    <p className="text-caption text-fg-subtle">matter studio · Tuesday</p>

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
                        ? currentSweepStage.label
                        : pendingReviews.length > 0
                          ? "From Figma, GitHub, Linear and Mail."
                          : "Everything from your connected apps is handled."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {(snoozedReviews.length > 0 || doneReviews.length > 0 || pendingReviews.length < INITIAL_REVIEWS.length) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {snoozedReviews.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFilterMode((m) => (m === "snoozed" ? "pending" : "snoozed"))}
                            className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                          className="matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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

                {/* Pinned quick-links navigation bar */}
                <nav
                  aria-label="Review queue"
                  className="mt-4 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
                >
                  {reviews.map((item) => {
                    const isActive =
                      !sweeping &&
                      item.id === activeReviewId &&
                      (item.status === "pending" || (filterMode === "snoozed" && item.status === "snoozed"));
                    const isDone = item.status === "done";
                    const isSnoozed = item.status === "snoozed";
                    const isDismissed = item.status === "dismissed";
                    const tone = REVIEW_TONE[item.kind];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => focusReviewCard(item.id)}
                        className={
                          "matter-target relative flex min-h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border px-2.5 py-2 text-left transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                          (isActive
                            ? tone.activeLink
                            : "border-line bg-surface-1 text-fg-muted hover:bg-surface-2 hover:text-fg")
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={
                            "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-12px)] transition-transform duration-(--dur-instant) ease-matter " +
                            (isDone
                              ? "border border-line bg-surface-1 text-success-mark"
                              : isSnoozed || isDismissed
                                ? "bg-surface-2 text-fg-subtle"
                                : tone.tile)
                          }
                        >
                          {isDone ? (
                            <CheckIcon size={13} />
                          ) : isSnoozed ? (
                            <ClockIcon size={13} />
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
                            "shrink-0 rounded-[calc(var(--radius-surface)-12px)] px-1.5 py-0.5 text-caption " +
                            (isDone
                              ? "font-title text-fg"
                              : isSnoozed || isDismissed
                                ? "bg-surface-2 font-normal text-fg-subtle"
                                : isActive
                                  ? "font-title text-data-blue-text"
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

            {/* Wide scrollable review stream below the pinned header */}
            <div className="mx-auto w-full max-w-[74rem] flex-1 px-5 pt-7 pb-24 sm:px-10 lg:px-12">
              <section aria-label="Items to review" className="grid min-w-0 content-start gap-6">
                {filterMode === "snoozed" && (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-small font-title text-fg">Snoozed for later</p>
                    <button
                      type="button"
                      onClick={() => setFilterMode("pending")}
                      className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Back to queue
                    </button>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {visibleReviews.map((item) => {
                    const isPrCard = item.id === "shapes-diff" && item.kind === "diff";
                    const isActive = !sweeping && item.id === activeReviewId;
                    const collapsed = Boolean(collapsedIds[item.id]);
                    const isBusy = busyReviewId === item.id;
                    const tone = REVIEW_TONE[item.kind];
                    const headerTag = isPrCard
                      ? prStage === "draft"
                        ? "Branch ready"
                        : prStage === "opening"
                          ? "Opening PR…"
                          : prStage === "checking"
                            ? "PR #188 · Checks"
                            : prStage === "ready" || prStage === "confirm-merge"
                              ? "PR #188 · Ready"
                              : prStage === "merging"
                                ? "Merging…"
                                : "PR #188 · Merged"
                      : item.sourceTag;

                    return (
                      <motion.article
                        key={item.id}
                        data-review-id={item.id}
                        ref={(el) => {
                          cardRefs.current[item.id] = el;
                        }}
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -6, transition: exit }}
                        onPointerDown={() => setActiveReviewId(item.id)}
                        onFocusCapture={() => setActiveReviewId(item.id)}
                        aria-label={item.title}
                        className="grid min-w-0 scroll-mt-48 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
                      >
                        <div
                          className={
                            "flex min-w-0 items-center justify-between gap-3 bg-surface-2 px-5 py-3 " +
                            (collapsed ? "" : "border-b border-line")
                          }
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className={
                                "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-12px)] " +
                                (isPrCard && prStage === "merged"
                                  ? "border border-line bg-surface-1 text-success-mark"
                                  : tone.tile)
                              }
                            >
                              {isPrCard && prStage === "merged" ? <CheckIcon size={13} /> : <SourceMark source={item.source} />}
                            </span>
                            <p className="min-w-0 flex-1 truncate text-small font-title text-fg">{item.title}</p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={
                                "hidden rounded-[calc(var(--radius-surface)-12px)] px-2 py-0.5 text-caption font-title sm:inline " +
                                (isPrCard && prStage === "merged"
                                  ? "border border-line bg-surface-1 text-fg"
                                  : tone.pill)
                              }
                            >
                              {headerTag}
                            </span>
                            <button
                              type="button"
                              aria-expanded={!collapsed}
                              aria-label={collapsed ? `Expand ${item.title}` : `Collapse ${item.title}`}
                              onClick={() => setCollapsedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                              className="matter-target relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                            <div className="grid min-w-0 bg-surface-1 px-6 py-5">
                              {isPrCard ? (
                                <PullRequestCardBody
                                  files={prFiles}
                                  patchNotes={prPatchNotes}
                                  rationale={item.rationale}
                                  stage={prStage}
                                  checks={prChecks}
                                  onPatchLine={patchDiffLine}
                                  onConfirmMerge={confirmMergePr}
                                  onCancelMerge={() => setPrStage("ready")}
                                />
                              ) : item.kind === "diff" && item.files ? (
                                <DiffCardBody
                                  files={item.files}
                                  rationale={item.rationale}
                                  checksSummary={item.checksSummary}
                                />
                              ) : null}
                              {item.kind === "issue" && <IssueCardBody item={item} />}
                              {item.kind === "email" && (
                                <EmailCardBody
                                  item={item}
                                  onBodyChange={(next) => updateReview(item.id, (r) => ({ ...r, draftBody: next }))}
                                />
                              )}
                              {item.kind === "automation" && <AutomationCardBody item={item} />}
                            </div>

                            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-1 px-6 py-3.5">
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                {filterMode === "snoozed" ? (
                                  <MagicButton primary={isActive} onClick={() => restoreReview(item.id)}>
                                    Move back to queue
                                  </MagicButton>
                                ) : isPrCard ? (
                                  prStage === "draft" ? (
                                    <MagicButton primary={isActive} onClick={openPullRequest}>
                                      <GitBranchIcon size={13} />
                                      <span>Open pull request</span>
                                    </MagicButton>
                                  ) : prStage === "opening" || prStage === "checking" || prStage === "merging" ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        clearPrTimers();
                                        setPrStage(prStage === "merging" ? "ready" : "draft");
                                      }}
                                      className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small font-title text-fg hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                    >
                                      <StopIcon size={10} />
                                      <span>Stop</span>
                                    </button>
                                  ) : prStage === "ready" ? (
                                    <>
                                      <MagicButton primary={isActive} onClick={() => setPrStage("confirm-merge")}>
                                        <CheckIcon size={13} />
                                        <span>Squash &amp; merge</span>
                                      </MagicButton>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActivityId("pr-188-lifecycle");
                                          setView({ kind: "activity" });
                                        }}
                                        className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                      >
                                        View in Activity
                                      </button>
                                    </>
                                  ) : prStage === "confirm-merge" ? (
                                    <span className="text-caption text-fg-muted">Confirm merge above to land on main</span>
                                  ) : (
                                    <>
                                      <MagicButton
                                        primary
                                        onClick={() => {
                                          setOpenActivityId("pr-188-lifecycle");
                                          setView({ kind: "activity" });
                                        }}
                                      >
                                        View in Activity
                                      </MagicButton>
                                      <button
                                        type="button"
                                        onClick={resetPrFlow}
                                        className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                      >
                                        <UndoIcon size={12} />
                                        <span>Replay PR flow</span>
                                      </button>
                                    </>
                                  )
                                ) : (
                                  <MagicButton primary={isActive} disabled={isBusy} onClick={() => completeReview(item)}>
                                    {isBusy ? "Applying…" : item.actionLabel}
                                  </MagicButton>
                                )}

                                {filterMode === "pending" && (!isPrCard || prStage === "draft" || prStage === "ready") && (
                                  <Menu
                                    label={`Snooze ${item.title}`}
                                    align="start"
                                    trigger={
                                      <button
                                        type="button"
                                        aria-label={`Snooze ${item.title}`}
                                        className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                      >
                                        <ClockIcon size={15} />
                                      </button>
                                    }
                                  >
                                    <MenuItem shortcut="6:00 PM" onSelect={() => snoozeReview(item, "today at 6:00 PM")}>
                                      Later today
                                    </MenuItem>
                                    <MenuItem shortcut="8:00 PM" onSelect={() => snoozeReview(item, "today at 8:00 PM")}>
                                      This evening
                                    </MenuItem>
                                    <MenuItem shortcut="9:00 AM" onSelect={() => snoozeReview(item, "tomorrow at 9:00 AM")}>
                                      Tomorrow
                                    </MenuItem>
                                    <MenuItem shortcut="Mon 9:00 AM" onSelect={() => snoozeReview(item, "Monday at 9:00 AM")}>
                                      Next week
                                    </MenuItem>
                                  </Menu>
                                )}

                                {(!isPrCard || prStage !== "merged") && (
                                  <button
                                    type="button"
                                    aria-label={`Discuss ${item.title} in chat`}
                                    onClick={() => discussInChat(item)}
                                    className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                  >
                                    <MessageIcon size={14} />
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                aria-label={`Dismiss ${item.title}`}
                                onClick={() => dismissReview(item)}
                                className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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

                {/* Serene All Clear celebration state */}
                {visibleReviews.length === 0 && !sweeping && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0, transition: arrive }}
                    className="grid min-h-72 place-items-center rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-10 text-center"
                  >
                    <div className="grid max-w-[34ch] justify-items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-success-mark">
                        <CheckIcon size={18} />
                      </span>
                      <p className="text-body font-title text-fg">Everything is clear</p>
                      <p className="text-small text-fg-muted">
                        Your connected apps are caught up. Run a fresh sweep or inspect executed runs in Activity.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        <MagicButton primary onClick={startSweep}>
                          <RetryIcon size={12} />
                          <span>Run sweep</span>
                        </MagicButton>
                        <button
                          type="button"
                          onClick={() => setView({ kind: "activity" })}
                          className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3.5 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          Open Activity
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* VIEW 2: ACTIVITY — PARALLEL WORKERS, APPROVAL GATES & EXECUTED TASKS */}
        {view.kind === "activity" && (
          <section
            aria-label="Agent activity and executed tasks"
            className="mx-auto w-full max-w-[68rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-6">
              <div className="grid gap-1.5">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Activity
                </Heading>
                <p className="text-body text-fg-muted">
                  {waitingActivities.length > 0
                    ? `${activities.length} tasks tracked · ${waitingActivities.length} waiting for your approval.`
                    : runningActivities.length > 0 || workersRunning
                      ? `${activities.length} tasks tracked · Workers active right now.`
                      : `${activities.length} tasks executed across your connected apps.`}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <MagicButton primary onClick={launchReleasePipeline}>
                  <PlayIcon size={12} />
                  <span>Run check</span>
                </MagicButton>
                <button
                  type="button"
                  onClick={() => setView({ kind: "home" })}
                  className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Back to queue
                </button>
              </div>
            </div>

            {/* Parallel Background Workers Panel */}
            <div className="mb-8">
              <ParallelWorkersPanel
                workers={workers}
                running={workersRunning}
                onSpawn={spawnParallelWorkers}
                onSteer={steerWorker}
                onStop={stopWorker}
              />
            </div>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <Segmented
                legend="Filter tasks"
                size="sm"
                value={activityFilter}
                onValueChange={setActivityFilter}
                options={[
                  { value: "all", label: `All (${activities.length})` },
                  { value: "waiting", label: "Waiting" },
                  { value: "running", label: "Running" },
                  { value: "done", label: "Done" },
                ]}
              />
            </div>

            {filteredActivities.length === 0 ? (
              <div className="grid min-h-48 place-items-center rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-8 text-center">
                <div className="grid gap-1.5">
                  <p className="text-small font-title text-fg">No tasks in this view</p>
                  <p className="text-caption text-fg-muted">
                    Run a check, open a pull request on Home, or switch back to All.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid min-w-0 gap-4">
                {filteredActivities.map((task) => (
                  <ActivityTaskCard
                    key={task.id}
                    task={task}
                    open={openActivityId === task.id}
                    onToggle={() => setOpenActivityId((cur) => (cur === task.id ? null : task.id))}
                    onApprove={() => approveActivityTask(task.id)}
                    onDeny={() => denyActivityTask(task.id)}
                    onRerun={() => rerunActivityTask(task.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* VIEW 3: AUTOMATIONS & AUTONOMY CONTROLS */}
        {view.kind === "automations" && (
          <section
            aria-label="Automations and autonomy levels"
            className="mx-auto w-full max-w-[68rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-8">
              <div className="grid gap-1.5">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Automations
                </Heading>
                <p className="text-body text-fg-muted">
                  Recurring agent jobs and how much autonomy each one holds before acting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to queue
              </button>
            </div>

            <div className="grid min-w-0 gap-4">
              {automations.map((rule) => (
                <article
                  key={rule.id}
                  aria-label={rule.name}
                  className="grid min-w-0 gap-4 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-5"
                >
                  <Switch
                    align="end"
                    checked={rule.enabled}
                    onCheckedChange={(checked) => toggleAutomation(rule.id, checked)}
                    className="min-w-0"
                    label={
                      <span className="grid min-w-0 flex-1 gap-1">
                        <span className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="truncate text-small font-title text-fg">{rule.name}</span>
                          <span className="text-caption font-normal text-fg-subtle">{rule.schedule}</span>
                        </span>
                        <span className="text-caption font-normal text-fg-muted">{rule.description}</span>
                      </span>
                    }
                  />

                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="text-caption text-fg-subtle">Autonomy</span>
                      <Segmented
                        legend={`Autonomy for ${rule.name}`}
                        size="sm"
                        value={rule.autonomy}
                        onValueChange={(next) => setAutomationAutonomy(rule.id, next as AutonomyLevel)}
                        options={[
                          { value: "ask", label: "Ask first" },
                          { value: "draft", label: "Draft only" },
                          { value: "auto", label: "Auto-run" },
                        ]}
                      />
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="hidden text-caption text-fg-subtle sm:inline">
                        {rule.lastRun} · {rule.lastResult}
                      </span>
                      <button
                        type="button"
                        onClick={() => runAutomationNow(rule)}
                        className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <PlayIcon size={11} />
                        <span>Run now</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* VIEW 2: CONTINUOUS CHAT WITH LIVE AGENTSHAPES, WORKINGLOADER & AGENTTIMELINE */}
        {view.kind === "thread" && activeThread && (
          <section
            aria-label={activeThread.title}
            className="mx-auto flex w-full max-w-[56rem] flex-1 flex-col px-5 pt-8 pb-8 sm:px-10 lg:px-12 lg:pt-12"
          >
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-4 pb-8">
              <Heading
                tabIndex={headingAs === "h1" ? -1 : undefined}
                className="min-w-0 text-h1 font-title text-balance text-fg outline-none"
              >
                {activeThread.title}
              </Heading>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to queue
              </button>
            </div>

            <div className="grid flex-1 content-start gap-8 pb-10">
              {activeThread.turns.length === 0 ? (
                <div className="grid min-h-56 place-items-center py-10 text-center">
                  <div className="grid justify-items-center gap-3.5">
                    <PhaseLine
                      phase="thinking"
                      label="Ready when you are"
                      paused
                      className="w-auto! border border-line bg-surface-1 px-3.5 py-2"
                    />
                    <p className="max-w-[36ch] text-small text-fg-muted">
                      Ask the agent to inspect Figma tokens, review a diff, or draft a letter. Enabled apps in Connectors guide the run.
                    </p>
                  </div>
                </div>
              ) : (
                <ol aria-label="Conversation turns" className="grid min-w-0 gap-8">
                  {activeThread.turns.map((turn) => (
                    <li key={turn.id} className="grid min-w-0">
                      <ChatTurn
                        turn={turn}
                        onReplay={() => replayTurn(activeThread.id, turn.id)}
                        onDone={() => finishTurn(activeThread.id, turn.id)}
                      />
                    </li>
                  ))}
                </ol>
              )}

              {activeThread.files.length > 0 && !threadRunning && (
                <div className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3">
                    <p className="text-small font-title text-fg">File changes</p>
                    <span className="flex items-baseline gap-2 font-mono text-caption tabular-nums">
                      <span className="text-fg-muted">{activeThread.files.length} files</span>
                      <span className="font-title text-fg">+63</span>
                      <span className="text-fg-muted">−21</span>
                    </span>
                  </div>
                  <div className="px-5 py-3.5">
                    <DiffCardBody files={activeThread.files} />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                    <span className="text-caption text-fg-muted">
                      {activeThread.applied ? "Changes applied" : "Ready to apply"}
                    </span>
                    <div className="flex items-center gap-2">
                      {activeThread.applied ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateThread(activeThread.id, (t) => ({ ...t, applied: false }));
                            toast({ title: "Reverted file changes" });
                          }}
                          className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small font-title text-fg hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          Revert
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            updateThread(activeThread.id, (t) => ({ ...t, applied: true }));
                            toast({ title: `Applied changes to ${activeThread.files.length} files` });
                          }}
                          className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3.5 text-small font-title text-surface-1 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          Apply changes
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Clean pinned hairline composer */}
            <div className="sticky bottom-6 mt-auto rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-3.5">
              {chips.length > 0 && (
                <ul aria-label="Attached files" className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  {chips.map((chip) => (
                    <li
                      key={chip.id}
                      className="inline-flex items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] bg-surface-2 px-2 py-1 text-caption text-fg"
                    >
                      <FileIcon size={11} className="shrink-0 text-fg-muted" />
                      <span>{chip.label}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${chip.label}`}
                        onClick={() => setChips((prev) => prev.filter((c) => c.id !== chip.id))}
                        className="grid size-4 cursor-pointer place-items-center text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <XIcon size={10} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <label htmlFor={composerInputId} className="sr-only">
                Message the agent
              </label>
              <textarea
                id={composerInputId}
                rows={2}
                value={prompt}
                readOnly={threadRunning}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={onComposerKeyDown}
                placeholder={threadRunning ? "Working through your connected apps…" : "Ask for a change or follow-up…"}
                className="w-full min-w-0 resize-none rounded-none bg-transparent text-body text-fg placeholder:text-fg-subtle focus:outline-none"
              />

              <div className="mt-2 flex items-center justify-between gap-3">
                <Segmented legend="Model" size="sm" value={model} onValueChange={setModel} options={MODELS} />

                <button
                  type="button"
                  disabled={!canSend}
                  aria-label={threadRunning ? "Stop response" : "Send message"}
                  onClick={() => (threadRunning ? stopTurn() : sendPrompt(prompt))}
                  className={
                    "matter-target relative grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] transition-[background-color,color,opacity] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                    (canSend ? "cursor-pointer bg-fg text-surface-1 hover:opacity-90" : "cursor-not-allowed bg-surface-2 text-fg-subtle")
                  }
                >
                  {threadRunning ? <StopIcon size={12} /> : <ArrowUpIcon size={14} />}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* VIEW 3: UNIFIED CONNECTORS & USAGE SHEET ON PURE WHITE */}
        {view.kind === "connectors" && (
          <section
            aria-label="Connectors and usage"
            className="mx-auto w-full max-w-[60rem] flex-1 px-5 pt-8 pb-24 sm:px-10 lg:px-12 lg:pt-12"
          >
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-4 pb-8">
              <div className="grid gap-1.5">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-title text-fg outline-none">
                  Connectors
                </Heading>
                <p className="text-body text-fg-muted">
                  Apps the agent checks during studio sweeps and uses in chat runs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to queue
              </button>
            </div>

            <ul className="grid min-w-0 divide-y divide-line border-y border-line">
              {CONNECTORS.map((item) => {
                const on = connectedIds.includes(item.id);
                return (
                  <li key={item.id} className="py-4">
                    <Switch
                      align="end"
                      checked={on}
                      onCheckedChange={(checked) => {
                        const next = checked
                          ? [...connectedIds.filter((id) => id !== item.id), item.id]
                          : connectedIds.filter((id) => id !== item.id);
                        setConnectedIds(next);
                        toast({ title: `${item.name} ${checked ? "connected" : "disconnected"}` });
                      }}
                      className="min-w-0"
                      label={
                        <span className="flex min-w-0 flex-1 items-center gap-3.5">
                          <motion.span
                            aria-hidden="true"
                            animate={reduced ? undefined : { scale: on ? 1 : 0.96 }}
                            transition={enter}
                            className={
                              "grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] transition-colors duration-(--dur-instant) ease-matter " +
                              (on ? BRAND_TINT[item.brand] : "border border-line bg-surface-2 text-fg-subtle opacity-70")
                            }
                          >
                            <BrandLogo brand={item.brand} colored={on} />
                          </motion.span>
                          <span className="grid min-w-0 flex-1 gap-0.5">
                            <span className="truncate text-small font-title text-fg">{item.name}</span>
                            <span className="truncate text-caption font-normal text-fg-muted">{item.scope}</span>
                          </span>
                        </span>
                      }
                    />
                  </li>
                );
              })}
            </ul>

            <div className="mt-14 grid gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-0.5">
                  <h2 className="text-body font-title text-fg">Usage</h2>
                  <p className="text-caption tabular-nums text-fg-muted">
                    {activeUsage.summary} · {activeUsage.reset}
                  </p>
                </div>
                <Segmented
                  legend="Usage period"
                  size="sm"
                  value={usageWindow}
                  onValueChange={setUsageWindow}
                  options={[
                    { value: "5h", label: "5h" },
                    { value: "week", label: "Week" },
                  ]}
                />
              </div>

              <div className="grid gap-3">
                <p className="flex items-baseline gap-2">
                  <span className="inline-flex items-baseline text-figure font-title leading-none tabular-nums text-fg">
                    <RollingNumber value={activeUsage.pct} />
                    <span>%</span>
                  </span>
                  <span className="text-small text-fg-muted">of window used</span>
                </p>

                <div
                  role="progressbar"
                  aria-label="Token usage"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={activeUsage.pct}
                  className="relative h-1.5 w-full overflow-hidden rounded-pill bg-surface-2"
                >
                  <motion.span
                    aria-hidden="true"
                    initial={reduced ? false : { clipPath: "inset(0 100% 0 0 round 999px)" }}
                    animate={{ clipPath: `inset(0 ${(100 - Math.max(2, activeUsage.pct)).toFixed(2)}% 0 0 round 999px)` }}
                    transition={enter}
                    className="block size-full bg-fg"
                  />
                </div>
              </div>

              <ul className="grid divide-y divide-line border-t border-line text-small">
                {activeUsage.items.map((row) => (
                  <li key={row.label} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="text-fg">{row.label}</span>
                    <span className="flex items-baseline gap-3 tabular-nums">
                      <span className="font-title text-fg">{row.amount}</span>
                      <span className="w-8 text-right text-caption text-fg-subtle">{row.share}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>

      {/* Slide-in Context, Studio Memory & Artifacts Drawer */}
      <AnimatePresence>
        {contextOpen && (
          <>
            <motion.div
              key="ctx-scrim"
              aria-hidden="true"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1, transition: enter }}
              exit={reduced ? undefined : { opacity: 0, transition: exit }}
              onClick={() => setContextOpen(false)}
              className="fixed inset-0 z-30 bg-[color-mix(in_oklab,var(--canvas)_35%,transparent)]"
            />
            <motion.aside
              key="ctx-drawer"
              aria-label="Context, memory and artifacts"
              initial={reduced ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0, transition: enter }}
              exit={reduced ? undefined : { opacity: 0, x: 24, transition: exit }}
              className="matter-paper fixed inset-y-0 right-0 z-40 flex w-full max-w-[23rem] flex-col border-l border-line bg-surface-1 text-fg"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2">
                  <SlidersIcon size={14} className="shrink-0 text-fg-muted" />
                  <p className="truncate text-small font-title text-fg">Context &amp; memory</p>
                </div>
                <button
                  type="button"
                  aria-label="Close context panel"
                  onClick={() => setContextOpen(false)}
                  className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <XIcon size={14} />
                </button>
              </div>

              <div className="grid flex-1 content-start gap-7 overflow-y-auto px-5 py-5">
                {/* Real matter ContextMeter */}
                <ContextMeter
                  title="Active window"
                  sources={STUDIO_CONTEXT_SOURCES.filter((s) => contextIds.includes(s.id)).map((s) => ({ name: s.label, tokens: s.tokens }))}
                  limit={128000}
                  className="max-w-none! p-0!"
                />

                {/* Studio Memory / Pinned Rules */}
                <div className="grid min-w-0 gap-3 border-t border-line pt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-small font-title text-fg">Studio memory</p>
                    <span className="text-caption tabular-nums text-fg-subtle">{studioRules.length} rules</span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addStudioRule();
                    }}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    <label htmlFor={newRuleInputId} className="sr-only">
                      Pin a studio rule
                    </label>
                    <input
                      id={newRuleInputId}
                      type="text"
                      value={newRuleText}
                      onChange={(e) => setNewRuleText(e.target.value)}
                      placeholder="Pin a rule for the agent…"
                      className="h-8 min-w-0 flex-1 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption text-fg placeholder:text-fg-subtle focus:border-fg focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newRuleText.trim()}
                      className={
                        "matter-target relative inline-flex h-8 shrink-0 items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-opacity duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (newRuleText.trim()
                          ? "cursor-pointer bg-fg text-surface-1 hover:opacity-90"
                          : "cursor-not-allowed bg-surface-2 text-fg-subtle")
                      }
                    >
                      Pin
                    </button>
                  </form>

                  <ul className="grid min-w-0 gap-1.5">
                    {studioRules.map((rule, idx) => (
                      <li
                        key={`${idx}-${rule.slice(0, 12)}`}
                        className="flex min-w-0 items-start justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3 py-2 text-caption text-fg"
                      >
                        <span className="min-w-0 flex-1 leading-relaxed">{rule}</span>
                        <button
                          type="button"
                          aria-label={`Remove rule ${idx + 1}`}
                          onClick={() => removeStudioRule(idx)}
                          className="grid size-5 shrink-0 cursor-pointer place-items-center text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
                        >
                          <XIcon size={11} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Artifacts */}
                <div className="grid min-w-0 gap-2.5 border-t border-line pt-5">
                  <p className="text-small font-title text-fg">Recent artifacts</p>
                  <ul className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1">
                    {STUDIO_ARTIFACTS.map((art, idx) => (
                      <li key={art.id} className="grid min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setContextOpen(false);
                            if (art.target === "pr") {
                              setView({ kind: "home" });
                              focusReviewCard("shapes-diff");
                            } else if (art.target === "activity") {
                              setOpenActivityId("verify-320");
                              setView({ kind: "activity" });
                            } else {
                              setView({ kind: "thread", id: "release-06" });
                            }
                          }}
                          className={
                            "matter-target relative flex min-h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                            (idx > 0 ? "border-t border-line" : "")
                          }
                        >
                          <span className="grid min-w-0 flex-1 gap-0.5">
                            <span className="truncate text-caption font-title text-fg">{art.title}</span>
                            <span className="truncate text-caption text-fg-muted">{art.meta}</span>
                          </span>
                          <ChevronRightIcon size={12} className="shrink-0 text-fg-subtle" />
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

/* ---------- Sidebar row ---------- */

function SidebarRow({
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
        "matter-target relative flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 py-1.5 text-left transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (active ? "bg-surface-3 font-title text-fg" : "bg-transparent font-normal text-fg-muted hover:bg-surface-3 hover:text-fg")
      }
    >
      {icon && (
        <span aria-hidden="true" className={"shrink-0 " + (active ? "text-fg" : "text-fg-subtle")}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate text-small">{label}</span>
      {meta && (
        <span
          className={
            "shrink-0 text-caption tabular-nums " +
            (metaTone === "amber"
              ? "font-title text-data-amber-text"
              : metaTone === "blue"
                ? "font-title text-data-blue-text"
                : "font-normal text-fg-subtle")
          }
        >
          {meta}
        </span>
      )}
    </button>
  );
}

/* ---------- Pure-white hairline review card bodies ---------- */

function DiffCardBody({
  files,
  patchNotes,
  rationale,
  checksSummary,
  onPatchLine,
}: {
  files: AgentDiffFile[];
  patchNotes?: Record<string, string>;
  rationale?: string;
  checksSummary?: string;
  onPatchLine?: (fileId: string, lineIndex: number, comment: string) => void;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const [openId, setOpenId] = useState<string | null>(files[0]?.id ?? null);
  const [commentTarget, setCommentTarget] = useState<{ fileId: string; lineIndex: number } | null>(null);
  const [commentText, setCommentText] = useState("");
  const [patching, setPatching] = useState(false);

  const submitPatch = (fileId: string, lineIndex: number, text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !onPatchLine) return;
    if (reduced) {
      onPatchLine(fileId, lineIndex, trimmed);
      setCommentTarget(null);
      setCommentText("");
      return;
    }
    setPatching(true);
    window.setTimeout(() => {
      onPatchLine(fileId, lineIndex, trimmed);
      setPatching(false);
      setCommentTarget(null);
      setCommentText("");
    }, 650);
  };

  return (
    <div className="grid min-w-0 gap-3.5">
      {rationale && <p className="text-small leading-relaxed text-fg-muted">{rationale}</p>}

      <ul className="grid min-w-0">
        {files.map((file) => {
          const isOpen = openId === file.id;
          const { dir, name } = splitPath(file.path);
          const patchNote = patchNotes?.[file.id];
          return (
            <li key={file.id} className="grid min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : file.id)}
                className="matter-target relative -mx-2 flex min-h-10 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <FileIcon size={13} className="shrink-0 text-fg-subtle" />
                <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                  <span className="min-w-0 truncate font-mono text-caption font-title text-fg">{name}</span>
                  {dir && <span className="hidden min-w-0 truncate font-mono text-caption font-normal text-fg-subtle sm:inline">{dir}</span>}
                </span>
                {patchNote && (
                  <span className="hidden shrink-0 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-1.5 py-0.5 text-caption font-title text-fg sm:inline">
                    Patched
                  </span>
                )}
                <span className="flex shrink-0 items-baseline gap-1.5 font-mono text-caption tabular-nums">
                  {/* status-ok: diff count */}
                  {/* status-ok: diff count */}
                  <span className="font-title text-success">+{file.added}</span>
                  {/* status-ok: diff count */}
                  {/* status-ok: diff count */}
                  <span className="font-normal text-danger">−{file.removed}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={
                    "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
                    (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")
                  }
                >
                  <ChevronRightIcon size={13} />
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && file.lines && (
                  <motion.div
                    key="hunk"
                    initial={reduced ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                    className="mt-1 mb-2 min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 py-1.5 font-mono text-caption font-normal"
                  >
                    <div className="grid min-w-0 overflow-x-auto">
                      {file.lines.map((line, i) => {
                        const isTargeting =
                          commentTarget?.fileId === file.id && commentTarget.lineIndex === i;
                        return (
                          <div key={i} className="grid min-w-0">
                            {onPatchLine ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setCommentTarget(isTargeting ? null : { fileId: file.id, lineIndex: i });
                                  setCommentText("");
                                }}
                                className={
                                  "group flex w-full min-w-0 cursor-pointer items-baseline gap-2 px-3 py-1 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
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
                                    (line.type === "add"
                                      ? /* status-ok: diff sign */ "font-title text-success"
                                      : line.type === "del"
                                        ? /* status-ok: diff sign */ "text-danger"
                                        : "text-fg-subtle")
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
                            ) : (
                              <div
                                className={
                                  "flex min-w-0 items-baseline gap-2 px-3 py-0.5 " +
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
                                    (line.type === "add"
                                      ? /* status-ok: diff sign */ "font-title text-success"
                                      : line.type === "del"
                                        ? /* status-ok: diff sign */ "text-danger"
                                        : "text-fg-subtle")
                                  }
                                >
                                  {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
                                </span>
                                <span className="min-w-0 whitespace-pre-wrap break-words">{line.text}</span>
                              </div>
                            )}

                            {isTargeting && (
                              <div className="grid min-w-0 gap-2 border-y border-line bg-surface-1 px-3 py-2.5 font-sans">
                                {patching ? (
                                  <WorkingRow label={`Patching ${name}`} />
                                ) : (
                                  <>
                                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                      <input
                                        type="text"
                                        aria-label={`Inline review comment for ${name}`}
                                        value={commentText}
                                        onChange={(e) => setCommentText(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter" && commentText.trim()) {
                                            e.preventDefault();
                                            submitPatch(file.id, i, commentText);
                                          }
                                        }}
                                        placeholder="Ask agent to change this line…"
                                        className="h-8 min-w-[10rem] flex-1 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption text-fg placeholder:text-fg-subtle focus:border-fg focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        disabled={!commentText.trim()}
                                        onClick={() => submitPatch(file.id, i, commentText)}
                                        className={
                                          "matter-target relative inline-flex h-8 shrink-0 items-center rounded-[calc(var(--radius-surface)-8px)] px-3 text-caption font-title transition-opacity duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                          (commentText.trim()
                                            ? "cursor-pointer bg-fg text-surface-1 hover:opacity-90"
                                            : "cursor-not-allowed bg-surface-2 text-fg-subtle")
                                        }
                                      >
                                        Patch line
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setCommentTarget(null)}
                                        className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-caption text-fg-subtle">Quick:</span>
                                      <button
                                        type="button"
                                        onClick={() => submitPatch(file.id, i, "Use 8px Flat radius token")}
                                        className="matter-target relative inline-flex h-6 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] bg-surface-2 px-2 text-caption text-fg-muted hover:bg-surface-3 hover:text-fg"
                                      >
                                        Use 8px radius
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {onPatchLine && !commentTarget && (
                      <p className="border-t border-line px-3 pt-1.5 font-sans text-caption text-fg-subtle">
                        Click any line to leave an inline review comment and patch live.
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      {checksSummary && (
        <p className="flex items-center gap-2 border-t border-line pt-3 text-caption text-fg-muted">
          <CheckIcon size={13} className="shrink-0 text-fg" />
          <span>{checksSummary}</span>
        </p>
      )}
    </div>
  );
}

function IssueCardBody({ item }: { item: ReviewItem }) {
  return (
    <div className="grid min-w-0">
      <p className="border-b border-line pb-3.5 text-small font-title text-fg">
        <span className="font-mono text-caption font-normal text-fg-muted">{item.issueKey}</span>
        <span className="mx-1.5 text-fg-subtle">·</span>
        {item.issueTitle}
      </p>

      {item.issueFields && (
        <dl className="grid min-w-0 gap-2.5 border-b border-line py-4 text-small">
          {item.issueFields.map((field) => (
            <div key={field.label} className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3">
              <dt className="text-caption font-normal text-fg-muted">{field.label}</dt>
              <dd className="flex min-w-0 flex-wrap items-baseline gap-1.5">
                <span className="text-small text-fg-subtle">{field.before}</span>
                <span aria-hidden="true" className="text-caption text-fg-subtle">
                  →
                </span>
                <span className="text-small font-title text-fg">{field.after}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {item.issueComment && (
        <div className="grid gap-1 pt-4">
          <p className="text-caption font-normal text-fg-subtle">Note</p>
          <p className="text-small leading-relaxed text-fg">{item.issueComment}</p>
        </div>
      )}
    </div>
  );
}

function EmailCardBody({ item, onBodyChange }: { item: ReviewItem; onBodyChange: (next: string) => void }) {
  return (
    <div className="grid min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-small">
        <span className="text-fg">{item.to}</span>
        <span className="text-caption text-fg-subtle">Editable draft</span>
      </div>

      <p className="border-b border-line py-3 text-small font-title text-fg">{item.subject}</p>

      <textarea
        aria-label={`Draft letter for ${item.subject}`}
        rows={10}
        value={item.draftBody ?? ""}
        onChange={(e) => onBodyChange(e.target.value)}
        className="w-full min-w-0 resize-none rounded-none bg-transparent pt-4 text-small leading-relaxed text-fg placeholder:text-fg-subtle focus:outline-none"
      />
    </div>
  );
}

function AutomationCardBody({ item }: { item: ReviewItem }) {
  return (
    <dl className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-4 text-small sm:grid-cols-2">
      <div className="grid min-w-0 gap-0.5 sm:col-span-2">
        <dt className="text-caption font-normal text-fg-muted">Name</dt>
        <dd className="font-title text-fg">{item.autoName}</dd>
      </div>
      <div className="grid min-w-0 gap-0.5">
        <dt className="text-caption font-normal text-fg-muted">Schedule</dt>
        <dd className="text-fg">{item.autoSchedule}</dd>
      </div>
      <div className="grid min-w-0 gap-0.5">
        <dt className="text-caption font-normal text-fg-muted">Sources</dt>
        <dd className="text-fg">{item.autoSources}</dd>
      </div>
      <div className="grid min-w-0 gap-0.5 sm:col-span-2">
        <dt className="text-caption font-normal text-fg-muted">Prompt</dt>
        <dd className="leading-relaxed text-fg">{item.autoPrompt}</dd>
      </div>
    </dl>
  );
}

/* ---------- Seamless Chat turn with live AgentMark + WorkingLoader + WorkSteps ---------- */

function ChatTurn({
  turn,
  onReplay,
  onDone,
}: {
  turn: Turn;
  onReplay: () => void;
  onDone: () => void;
}) {
  const { reduced } = useMotionDial();
  const small = useTransition("responsive");
  const leave = useExit("responsive");
  const words = turn.answer.split(/(?<=\s)/);
  const totalSec = Math.max(1, Math.round(turn.stages.length * 0.9 + 1));

  const [open, setOpen] = useState(turn.live);
  const [stepIdx, setStepIdx] = useState(turn.live ? 0 : turn.stages.length);
  const [elapsed, setElapsed] = useState(0);
  const [streamed, setStreamed] = useState(turn.live ? 0 : words.length);
  const [working, setWorking] = useState(turn.live);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!turn.live) {
      setWorking(false);
      setStepIdx(turn.stages.length);
      setStreamed(words.length);
      return;
    }
    if (reduced) {
      setWorking(false);
      setStepIdx(turn.stages.length);
      setStreamed(words.length);
      setOpen(false);
      onDoneRef.current();
      return;
    }
    setWorking(true);
    setOpen(true);
    setStepIdx(0);
    setStreamed(0);
    setElapsed(0);
    const started = Date.now();
    const tick = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 250);
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    let t = 0;
    turn.stages.forEach((_, idx) => {
      at(t, () => setStepIdx(idx));
      t += 1000;
    });
    at(t, () => {
      window.clearInterval(tick);
      setStepIdx(turn.stages.length);
      setWorking(false);
      setOpen(false);
    });
    t += 220;
    words.forEach((_, idx) => at(t + idx * WORD_MS, () => setStreamed(idx + 1)));
    at(t + words.length * WORD_MS, () => onDoneRef.current());
    return () => {
      window.clearInterval(tick);
      timers.forEach((id) => window.clearTimeout(id));
    };
    // Play live turn whenever turn.live flips true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.live, reduced]);

  const currentStage = turn.stages[Math.min(stepIdx, Math.max(0, turn.stages.length - 1))] ?? SWEEP_STAGES[0]!;
  const steps: WorkStep[] = turn.stages.map((s, idx) => ({
    id: s.id,
    title: s.title,
    summary: s.summary,
    status: working ? (idx < stepIdx ? "done" : idx === stepIdx ? "active" : "pending") : "done",
    time: working ? (idx < stepIdx ? s.time : idx === stepIdx ? "Now" : "") : s.time,
    detail: s.detail,
  }));

  const shownText = words.slice(0, streamed).join("");

  return (
    <div className="grid min-w-0 gap-4">
      <p className="ml-auto max-w-[82%] rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 px-4 py-2.5 text-body text-fg">
        {turn.request}
      </p>

      <div className="grid min-w-0 gap-3">
        {/* Compact inline WorkingLoader while the Chat turn is running */}
        <AnimatePresence initial={false}>
          {working && (
            <motion.div
              key="live-loaders"
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: small }}
              exit={reduced ? undefined : { opacity: 0, y: -4, transition: leave }}
              className="flex min-w-0 items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3.5 py-2.5"
            >
              <WorkingRow label={currentStage.label} seconds={elapsed} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quiet disclosure + Replay trigger */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="matter-target relative -mx-2 inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-small text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span>{working ? (open ? "Hide steps" : "Show steps") : `Thought for ${totalSec}s`}</span>
            <ChevronRightIcon
              size={13}
              className={"transition-transform duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "")}
            />
          </button>

          {!working && (
            <button
              type="button"
              onClick={onReplay}
              className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <RetryIcon size={11} />
              <span>Replay run</span>
            </button>
          )}
        </div>

        {/* Expanded vertical ink step list + monochrome CommandTrace right in the white thread */}
        <AnimatePresence initial={false}>
          {open && steps.length > 0 && (
            <motion.div
              key="timeline"
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: small }}
              exit={reduced ? undefined : { opacity: 0, y: -4, transition: leave }}
              className="grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-4 sm:p-5"
            >
              <WorkSteps
                title={working ? "Running steps" : "Steps taken"}
                meta={working ? `${elapsed}s` : `${totalSec}s`}
                steps={steps}
                
              />
              {!working && (
                <div className="border-t border-line pt-3.5">
                  <CommandTrace label="Executed commands" commands={CHAT_COMMANDS} />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {shownText && <p className="text-body leading-relaxed text-fg">{shownText}</p>}
      </div>
    </div>
  );
}

/* ---------- Flat Monochrome Command / Process Output Block ---------- */

function CommandTrace({ label, commands }: { label?: string; commands: CommandRun[] }) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="grid min-w-0 gap-2">
      {label && <p className="text-caption font-normal text-fg-subtle">{label}</p>}
      <ul className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1">
        {commands.map((run, idx) => {
          const isOpen = openId === run.id;
          const statusLabel =
            run.status === "running"
              ? "Running"
              : run.status === "passed"
                ? "Passed"
                : run.status === "waiting"
                  ? "Waiting"
                  : "Stopped";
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
                <span className="min-w-0 flex-1 truncate font-mono text-caption text-fg">{run.cmd}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-caption font-title text-fg">
                  <StatusDot tone={run.status === "failed" ? "danger" : run.status === "running" ? "info" : run.status === "waiting" ? "warning" : "success"} />
                  {statusLabel}
                </span>
                <span className="hidden shrink-0 font-mono text-caption tabular-nums text-fg-subtle sm:inline">
                  {run.duration}
                </span>
                <span
                  aria-hidden="true"
                  className={
                    "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
                    (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")
                  }
                >
                  <ChevronRightIcon size={12} />
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && run.output.length > 0 && (
                  <motion.div
                    key="output"
                    initial={reduced ? false : { opacity: 0, y: -3 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={reduced ? undefined : { opacity: 0, y: -3, transition: exit }}
                    className="min-w-0 overflow-x-auto border-t border-line bg-surface-2 px-3.5 py-2.5 font-mono text-caption leading-relaxed text-fg-muted"
                  >
                    {run.output.map((line, i) => (
                      <div key={i} className="min-w-0 whitespace-pre-wrap break-words">
                        {line}
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- End-to-End Pull Request Card Body (Open -> Live Checks -> Confirm Merge -> Merged) ---------- */

function PullRequestCardBody({
  files,
  patchNotes,
  rationale,
  stage,
  checks,
  onPatchLine,
  onConfirmMerge,
  onCancelMerge,
}: {
  files: AgentDiffFile[];
  patchNotes?: Record<string, string>;
  rationale?: string;
  stage: PrStage;
  checks: PrCheck[];
  onPatchLine?: (fileId: string, lineIndex: number, comment: string) => void;
  onConfirmMerge: () => void;
  onCancelMerge: () => void;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const passedCount = checks.filter((c) => c.status === "passed").length;
  const totalAdded = files.reduce((sum, f) => sum + f.added, 0);
  const totalRemoved = files.reduce((sum, f) => sum + f.removed, 0);

  if (stage === "merged") {
    return (
      <div className="grid min-w-0 gap-4">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-success-mark">
              <CheckIcon size={14} />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <p className="text-small font-title text-fg">Merged into main</p>
              <p className="truncate text-caption text-fg-muted">
                PR #188 · {files.length} files (+{totalAdded} −{totalRemoved}) · Branch flat-agent-mark deleted
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 py-0.5 font-mono text-caption font-title text-fg">
            2d679ae
          </span>
        </div>

        <CommandTrace
          commands={[
            {
              id: "merged-receipt-cmd",
              cmd: "gh pr merge 188 --squash --delete-branch",
              status: "passed",
              duration: "1.1s",
              output: [
                "Squashed and merged pull request #188 (Rebuild AgentMark in pure 2D)",
                "Commit 2d679ae landed on main",
                "Deleted branch flat-agent-mark",
              ],
            },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      {/* Branch summary line */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-caption text-fg">
          <GitBranchIcon size={13} className="shrink-0 text-data-blue-text" />
          <span className="truncate">flat-agent-mark</span>
          <span aria-hidden="true" className="text-fg-subtle">
            →
          </span>
          <span className="font-title">main</span>
        </span>
        <span className="flex shrink-0 items-baseline gap-2 font-mono text-caption tabular-nums">
          <span className="text-fg-muted">{files.length} files</span>
          {/* status-ok: diff count */}
          {/* status-ok: diff count */}
          <span className="font-title text-success">+{totalAdded}</span>
          {/* status-ok: diff count */}
          {/* status-ok: diff count */}
          <span className="text-danger">−{totalRemoved}</span>
        </span>
      </div>

      {/* Live PR progress strip while opening, checking, or merging */}
      <AnimatePresence initial={false}>
        {stage === "opening" && (
          <motion.div
            key="pr-opening"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="flex min-w-0 items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-2.5"
          >
            <WorkingRow label="Opening pull request #188 on GitHub" />
          </motion.div>
        )}

        {stage === "checking" && (
          <motion.div
            key="pr-checking"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="grid min-w-0 gap-2.5"
          >
            <PhaseLine
              phase="running"
              label="Running CI checks on PR #188"
              step={Math.min(checks.length, passedCount + 1)}
              steps={checks.length}
              paused={false}
              className="border border-line"
            />
            <CommandTrace
              commands={checks.map((c) => ({
                id: c.id,
                cmd: `${c.name} · ${c.cmd}`,
                status: c.status === "pending" ? "waiting" : c.status,
                duration: c.status === "passed" ? c.duration : c.status === "running" ? "Now" : "—",
                output: c.output,
              }))}
            />
          </motion.div>
        )}

        {stage === "merging" && (
          <motion.div
            key="pr-merging"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="flex min-w-0 items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-2.5"
          >
            <WorkingRow label="Squashing & merging PR #188 into main" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Merge Approval Gate */}
      <AnimatePresence initial={false}>
        {stage === "confirm-merge" && (
          <motion.div
            key="pr-confirm"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-4"
          >
            <div className="flex items-center gap-2 text-small font-title text-fg">
              <ShieldIcon size={14} className="shrink-0 text-data-amber-text" />
              <span>Confirm squash &amp; merge into main</span>
            </div>
            <div className="overflow-x-auto rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 py-2 font-mono text-caption text-fg">
              gh pr merge 188 --squash --delete-branch
            </div>
            <p className="text-caption text-fg-muted">
              Squashes 3 commits (+{totalAdded} −{totalRemoved}) into main and deletes remote branch flat-agent-mark.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <MagicButton primary onClick={onConfirmMerge}>
                <CheckIcon size={13} />
                <span>Confirm merge</span>
              </MagicButton>
              <button
                type="button"
                onClick={onCancelMerge}
                className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Monochrome expandable file diff with live inline review comments */}
      <DiffCardBody files={files} patchNotes={patchNotes} rationale={rationale} onPatchLine={onPatchLine} />

      {/* Pre-flight or completed CI checks trace */}
      {stage === "draft" && <CommandTrace label="Pre-flight check" commands={[PR_PREFLIGHT_COMMAND]} />}
      {(stage === "ready" || stage === "confirm-merge") && (
        <CommandTrace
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

/* ---------- Activity Task Card (Approval Gate + Live AgentMark + WorkSteps + CommandTrace) ---------- */

function ActivityTaskCard({
  task,
  open,
  onToggle,
  onApprove,
  onDeny,
  onRerun,
}: {
  task: ActivityTask;
  open: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onDeny: () => void;
  onRerun: () => void;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const doneCount = task.steps.filter((s) => s.status === "done").length;
  const activeStep = task.steps.find((s) => s.status === "active");
  const statusWord =
    task.status === "waiting"
      ? "Needs approval"
      : task.status === "running"
        ? "Running"
        : task.status === "denied"
          ? "Stopped"
          : "Done";

  return (
    <article
      aria-label={task.title}
      className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="matter-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 bg-surface-1 px-5 py-4 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className={
              "grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] " +
              (task.status === "waiting"
                ? "border border-line bg-surface-1 text-data-amber-text"
                : task.status === "running"
                  ? "border border-line bg-surface-1 text-data-blue-text"
                  : task.status === "denied"
                    ? "border border-line bg-surface-1 text-danger-mark"
                    : task.tools[0]
                      ? BRAND_TINT[task.tools[0]]
                      : "border border-line bg-surface-1 text-success-mark")
            }
          >
            {task.status === "waiting" ? (
              <ShieldIcon size={14} />
            ) : task.status === "running" ? (
              <ActivityIcon size={14} />
            ) : task.tools[0] ? (
              <BrandLogo brand={task.tools[0]} colored />
            ) : (
              <CheckIcon size={14} />
            )}
          </span>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <span className="truncate text-small font-title text-fg">{task.title}</span>
            <span className="truncate text-caption text-fg-muted">{task.subtitle}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-caption font-title text-fg">
            <StatusDot tone={task.status === "denied" ? "danger" : task.status === "waiting" ? "warning" : task.status === "running" ? "info" : "success"} />
            {statusWord}
          </span>
          <span className="hidden text-caption tabular-nums text-fg-subtle sm:inline">{task.duration}</span>
          <span
            aria-hidden="true"
            className={
              "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
              (open ? "rotate-90 text-fg" : "text-fg-subtle")
            }
          >
            <ChevronRightIcon size={13} />
          </span>
        </div>
      </button>

      {/* Live running strip */}
      <AnimatePresence initial={false}>
        {task.status === "running" && (
          <motion.div
            key="task-running"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="border-t border-line bg-surface-1 px-5 py-2.5"
          >
            <PhaseLine
              phase={task.phase}
              label={activeStep?.title ?? task.subtitle}
              step={Math.min(task.steps.length, doneCount + 1)}
              steps={task.steps.length}
              paused={false}
              className="p-0!"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mid-run Human-in-the-loop Approval Gate */}
      <AnimatePresence initial={false}>
        {task.status === "waiting" && task.approval && (
          <motion.div
            key="task-approval"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="grid min-w-0 gap-3 border-t border-line bg-surface-2 px-5 py-4"
          >
            <div className="flex items-center gap-2 text-small font-title text-fg">
              <ShieldIcon size={14} className="shrink-0 text-data-amber-text" />
              <span>{task.approval.title}</span>
            </div>
            <div className="overflow-x-auto rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 py-2 font-mono text-caption text-fg">
              {task.approval.command}
            </div>
            <p className="text-caption text-fg-muted">{task.approval.scope}</p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <MagicButton primary onClick={onApprove}>
                <CheckIcon size={13} />
                <span>Approve &amp; continue</span>
              </MagicButton>
              <button
                type="button"
                onClick={onDeny}
                className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Deny
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable full process trace: vertical ink step list + monochrome CommandTrace */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="task-trace"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
            className="grid min-w-0 gap-4 border-t border-line bg-surface-1 px-5 py-4"
          >
            <WorkSteps
              title="Process steps"
              meta={`${doneCount} of ${task.steps.length}`}
              steps={task.steps}
              
            />

            {task.commands.length > 0 && (
              <div className="border-t border-line pt-4">
                <CommandTrace label="Executed commands" commands={task.commands} />
              </div>
            )}

            {(task.status === "done" || task.status === "denied") && (
              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="text-caption text-fg-subtle">{task.when}</span>
                <button
                  type="button"
                  onClick={onRerun}
                  className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <RetryIcon size={11} />
                  <span>{task.id === "release-merge" ? "Reset approval gate" : "Re-run task"}</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

/* ---------- Parallel Background Workers Panel ---------- */

function ParallelWorkersPanel({
  workers,
  running,
  onSpawn,
  onSteer,
  onStop,
}: {
  workers: ParallelWorker[];
  running: boolean;
  onSpawn: () => void;
  onSteer: (id: string, instruction: string) => void;
  onStop: (id: string) => void;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const [steeringId, setSteeringId] = useState<string | null>(null);
  const [steerText, setSteerText] = useState("");
  const doneCount = workers.filter((w) => w.status === "done").length;

  return (
    <section
      aria-label="Parallel background workers"
      className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3">
        <div className="grid min-w-0 gap-0.5">
          <p className="text-small font-title text-fg">Parallel workers</p>
          <p className="truncate text-caption text-fg-muted">
            {running
              ? `${workers.filter((w) => w.status === "running").length} active on branch flat-agent-os`
              : doneCount === workers.length
                ? "All 3 workers converged on branch flat-agent-os"
                : "Run UI, QA, and Docs workers concurrently on flat-agent-os"}
          </p>
        </div>

        <MagicButton primary disabled={running} onClick={onSpawn} className="px-3 text-caption">
          <PlayIcon size={11} />
          <span>{running ? "Running 3 workers…" : doneCount === workers.length ? "Re-run 3 workers" : "Run 3 workers"}</span>
        </MagicButton>
      </div>

      <div className="grid min-w-0 divide-y divide-line">
        {workers.map((worker) => {
          const isSteering = steeringId === worker.id;
          const tone = WORKER_TONE[worker.id] ?? { bar: "bg-fg", chip: "bg-surface-2 text-fg-muted" };
          const statusLabel =
            worker.status === "running"
              ? `${worker.progress}%`
              : worker.status === "done"
                ? worker.note ?? "Done"
                : worker.status === "stopped"
                  ? "Stopped"
                  : "Standby";

          return (
            <div key={worker.id} className="grid min-w-0 gap-2.5 px-5 py-3.5">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {worker.status === "running" ? (
                    <PhaseLine phase={worker.phase} label={worker.name} paused={false} className="w-auto! p-0!" />
                  ) : (
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={
                          "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] " +
                          (worker.status === "done" ? "border border-line bg-surface-1 text-success-mark" : tone.chip)
                        }
                      >
                        {worker.status === "done" ? <CheckIcon size={12} /> : <GitBranchIcon size={12} />}
                      </span>
                      <span className="truncate text-small font-title text-fg">{worker.name}</span>
                    </span>
                  )}
                  <span className="hidden truncate font-mono text-caption text-fg-subtle sm:inline">{worker.branch}</span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={
                      "inline-flex items-center gap-1.5 text-caption tabular-nums " +
                      (worker.status === "stopped" || worker.status === "done" || worker.status === "running"
                        ? "font-title text-fg"
                        : "font-normal text-fg-subtle")
                    }
                  >
                    {worker.status === "stopped" && <StatusDot tone="danger" />}
                    {worker.status === "done" && <StatusDot tone="success" />}
                    {statusLabel}
                  </span>

                  {worker.status === "running" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSteeringId(isSteering ? null : worker.id);
                          setSteerText("");
                        }}
                        className="matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        Steer
                      </button>
                      <button
                        type="button"
                        aria-label={`Stop ${worker.name}`}
                        onClick={() => onStop(worker.id)}
                        className="matter-target relative grid size-7 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <StopIcon size={10} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <p className="truncate text-caption text-fg-muted">{worker.task}</p>

              {(worker.status === "running" || worker.status === "done") && (
                <div className="relative h-1 w-full overflow-hidden rounded-pill bg-surface-2">
                  <motion.span
                    aria-hidden="true"
                    initial={reduced ? false : { clipPath: "inset(0 100% 0 0 round 999px)" }}
                    animate={{ clipPath: `inset(0 ${(100 - Math.max(4, worker.progress)).toFixed(1)}% 0 0 round 999px)` }}
                    transition={enter}
                    className={"block size-full " + tone.bar}
                  />
                </div>
              )}

              {isSteering && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!steerText.trim()) return;
                    onSteer(worker.id, steerText);
                    setSteeringId(null);
                    setSteerText("");
                  }}
                  className="flex min-w-0 flex-wrap items-center gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    aria-label={`Steer ${worker.name}`}
                    value={steerText}
                    onChange={(e) => setSteerText(e.target.value)}
                    placeholder={`Redirect ${worker.name}…`}
                    className="h-8 min-w-[10rem] flex-1 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption text-fg placeholder:text-fg-subtle focus:border-fg focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!steerText.trim()}
                    className={
                      "matter-target relative inline-flex h-8 shrink-0 items-center rounded-[calc(var(--radius-surface)-8px)] px-3 text-caption font-title " +
                      (steerText.trim()
                        ? "cursor-pointer bg-fg text-surface-1 hover:opacity-90"
                        : "cursor-not-allowed bg-surface-2 text-fg-subtle")
                    }
                  >
                    Send
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Keyboard Shortcuts Sheet (? toggle) ---------- */

function ShortcutsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div
            key="shortcuts-scrim"
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, transition: exit }}
            onClick={onClose}
            className="fixed inset-0 bg-[color-mix(in_oklab,var(--canvas)_38%,transparent)]"
          />

          <motion.div
            key="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: enter }}
            exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.98, transition: exit }}
            className="matter-paper relative z-10 grid w-full max-w-[33rem] overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3.5">
              <div className="grid gap-0.5">
                <p className="text-small font-title text-fg">Keyboard shortcuts</p>
                <p className="text-caption text-fg-muted">Toggle anytime with ? or close with Esc</p>
              </div>
              <button
                type="button"
                aria-label="Close keyboard shortcuts"
                onClick={onClose}
                className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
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

/* ---------- Pure 2D Flat Geometric Confetti Burst (Merge / Approval celebration) ---------- */

function FlatConfetti({ tick }: { tick: number }) {
  const { reduced } = useMotionDial();
  const burst = useTransition("expressive");
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (tick === 0 || reduced) return;
    setBurstKey(tick);
    const id = window.setTimeout(() => setBurstKey(0), 900);
    return () => window.clearTimeout(id);
  }, [tick, reduced]);

  if (burstKey === 0 || reduced) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-[28%] z-50 flex justify-center overflow-visible"
    >
      <div className="relative size-0">
        {CONFETTI_PIECES.map((p, i) => (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.7 }}
            animate={{ x: p.x, y: p.y, rotate: p.r, opacity: 0, scale: 1 }}
            transition={burst}
            className={`absolute block ${p.color} ${p.shape}`}
          />
        ))}
      </div>
    </div>
  );
}
