/**
 * FlatAgentWorkspace, a Flat block: a full-bleed pure-white agent studio interface with generous spacing, a whisper-soft
 * left sidebar, and litt's own signature agent craft — standing RollingNumber counts, pure 2D AgentShapes, WorkingLoader,
 * and the vertical ink AgentTimeline dissolved directly into the white workspace instead of stacked as demo cards.
 *
 * - Edge-to-edge sidebar (`bg-surface-2`, `border-r border-line`): New chat, Home (live pending count), Connectors,
 *   Pinned, Spaces, Recents, and workspace usage link at the foot.
 * - Home (default): pure white canvas (`bg-surface-1`) with generous margins and wide air between columns.
 *   - Left sticky column: standing RollingNumber figure (`4 ready`), quiet sweep summary, Run sweep trigger, clean
 *     synced review queue, and a live vertical AgentTimeline showing the sweep steps along an ink rail.
 *   - Right stream: four distinct hairline cards on pure white (PR #188 inline monochrome diff, LIN-422 release triage,
 *     inline-editable letter to Mara, and Nightly contrast & corner audit). Clicking Run sweep reveals a live pure-white
 *     sweep stage combining AgentShapes (2D Flat geometric phase marks) and WorkingLoader (diagonal square wave) synced
 *     in real time with the left AgentTimeline rail.
 * - Chat: continuous pure-white thread where live runs show AgentShapes, WorkingLoader, and AgentTimeline inline,
 *   folding cleanly once complete above the streamed prose, hairline file diff, and pinned composer.
 * - Connectors & Usage: one calm pure-white settings sheet with divided app switches and a live Usage breakdown.
 *
 * Needs data-material="flat" on <html>.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { AgentDiffFile } from "@/components/agent-diff";
import { AgentShapes, type AgentShapePhase } from "@/components/agent-shapes";
import { AgentTimeline, type AgentTimelineStep } from "@/components/agent-timeline";
import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  FileIcon,
  HomeIcon,
  LayersIcon,
  MailIcon,
  MessageIcon,
  PlusIcon,
  RetryIcon,
  SidebarIcon,
  StopIcon,
  XIcon,
  ZapIcon,
} from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover";
import { RollingNumber } from "@/components/rolling-number";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { WorkingLoader, type LoaderStyle } from "@/components/working-loader";
import { useExit, useMotionDial, useTransition } from "@/motion";

/* ---------- Shared workspace data ---------- */

const MODELS = [
  { value: "sonnet", label: "Sonnet" },
  { value: "opus", label: "Opus" },
];

type ContextChip = { id: string; label: string };

const INITIAL_CHIPS: ContextChip[] = [
  { id: "tokens", label: "tokens.css" },
  { id: "shapes", label: "agent-shapes.tsx" },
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
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/litt.md · pull requests and diffs", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Release triage and milestones", connected: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Issue drafts and studio notes", connected: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews", connected: false },
];

const ON_AT_START = CONNECTORS.filter((c) => c.connected).map((c) => c.id);

/* Sweep blueprint: drives AgentShapes, WorkingLoader, and AgentTimeline in lockstep. */
type SweepStage = {
  id: string;
  phase: AgentShapePhase;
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
    detail: "Spacing, hairline, and type tokens match skills/litt-md/assets/tokens.css with zero drift.",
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
    detail: "Verified pure 2D Flat marks in agent-shapes.tsx and bolder 6px ring in working-loader.tsx.",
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

const PATCH_FILES: AgentDiffFile[] = [
  {
    id: "shapes",
    path: "components/agent-shapes.tsx",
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
      { type: "add", text: '  "prompt-box", "tool-connectors", "agent-diff",' },
    ],
  },
];

const DEFAULT_ANSWER =
  "Checked your connected apps and updated the files. Three files changed — expand any file below to inspect the monochrome diff, then apply when it feels right.";

/* ---------- Review items (litt studio voice) ---------- */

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
    title: "Rebuild AgentShapes in pure 2D",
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
          "Three items are ready for Release 0.6: the pure 2D AgentShapes rewrite in PR #188, the white-sheet workspace spacing update in LIN-422, and Mara's spring issue notes. All are queued on Home.",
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
          "Pure 2D marks landed in AgentShapes, WorkingLoader moved to a bolder 6px arc, and the workspace switched to a full-bleed white sheet with generous breathing room.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "shapes-2d",
    title: "Rebuild AgentShapes in pure 2D",
    group: "recent",
    turns: [
      {
        id: "t1",
        request: "Rebuild AgentShapes in pure 2D Flat marks and verify dark mode",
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

/* ---------- Token usage constants ---------- */

const USED_5H = 84;
const CAP_5H = 200;
const USED_WEEK = 612;
const CAP_WEEK = 900;
const TURN_TOKENS = 10;
const WORD_MS = 24;

/* ---------- Helpers ---------- */

function SourceMark({ source }: { source: ReviewItem["source"] }) {
  if (source === "mail") return <MailIcon size={14} />;
  if (source === "zap") return <ZapIcon size={14} />;
  return <ToolLogo brand={source} />;
}

function splitPath(full: string): { dir: string; name: string } {
  const idx = full.lastIndexOf("/");
  if (idx === -1) return { dir: "", name: full };
  return { dir: full.slice(0, idx + 1), name: full.slice(idx + 1) };
}

type View = { kind: "home" } | { kind: "connectors" } | { kind: "thread"; id: string };

export type FlatAgentWorkspaceProps = {
  /** Heading level for the workspace's primary title ("h1" when rendered as the whole page, "h2" inside another page). */
  headingAs?: "h1" | "h2";
  /** Quiet utility actions rendered in the top-right corner of the pure-white canvas. */
  topActions?: ReactNode;
  className?: string;
};

/**
 * Full-bleed Flat agent studio: whisper-soft sidebar, pure-white canvas with generous air, standing RollingNumber count,
 * live AgentShapes + WorkingLoader + vertical AgentTimeline sweep, hairline review cards, continuous Chat, and Connectors.
 */
export function FlatAgentWorkspace({ headingAs = "h2", topActions, className = "" }: FlatAgentWorkspaceProps) {
  return (
    <Toaster>
      <WorkspaceInner headingAs={headingAs} topActions={topActions} className={className} />
    </Toaster>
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

  /* Live sweep state: drives the top-right sweep popover (AgentShapes size="sm" + AgentTimeline) */
  const [sweepOpen, setSweepOpen] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [sweepIndex, setSweepIndex] = useState(SWEEP_STAGES.length);
  const [sweepElapsed, setSweepElapsed] = useState(0);
  const sweepTimers = useRef<number[]>([]);
  const sweepTicker = useRef<number | null>(null);

  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<ContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(ON_AT_START);
  const [usageWindow, setUsageWindow] = useState("5h");
  const [turnsSent, setTurnsSent] = useState(0);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const composerInputId = useId();

  const clearSweepTimers = useCallback(() => {
    sweepTimers.current.forEach((id) => window.clearTimeout(id));
    sweepTimers.current = [];
    if (sweepTicker.current !== null) {
      window.clearInterval(sweepTicker.current);
      sweepTicker.current = null;
    }
  }, []);

  useEffect(() => clearSweepTimers, [clearSweepTimers]);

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
        setFilterMode("pending");
        setActiveReviewId(INITIAL_REVIEWS[0]!.id);
        setTurnsSent((n) => n + 1);
        toast({ title: `Sweep complete · ${INITIAL_REVIEWS.length} ready for you` });
      }, t),
    );
  };

  /* Build AgentTimeline steps directly from the sweep state */
  const timelineSteps: AgentTimelineStep[] = activeSweepStages.map((stage, idx) => ({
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
  const visibleReviews = filterMode === "snoozed" ? snoozedReviews : pendingReviews;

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
    updateReview(id, (r) => ({ ...r, status: "pending", snoozeUntil: undefined }));
    setFilterMode("pending");
    setActiveReviewId(id);
  };

  const completeReview = (item: ReviewItem) => {
    if (busyReviewId) return;
    const finish = () => {
      setBusyReviewId(null);
      updateReview(item.id, (r) => ({ ...r, status: "done", snoozeUntil: undefined }));
      if (item.id === "shapes-diff") {
        setThreads((all) => all.map((t) => (t.id === "shapes-2d" ? { ...t, applied: true } : t)));
      }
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
    updateReview(item.id, (r) => ({ ...r, status: "dismissed", snoozeUntil: undefined }));
    toast({
      title: "Dismissed from queue",
      description: item.title,
      action: { label: "Undo", onClick: () => restoreReview(item.id) },
    });
  };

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
    setActiveReviewId(id);
    setCollapsedIds((prev) => ({ ...prev, [id]: false }));
    window.requestAnimationFrame(() => {
      cardRefs.current[id]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
    });
  };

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
                ? "Removed the isometric 3D rotation from AgentShapes so every phase mark sits strictly in 2D Flat pills and tiles, and bumped WorkingLoader's arc to 6px. Ask if you want any file changed before merging."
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
      {/* Desktop edge-to-edge whisper-soft sidebar */}
      {sidebarOpen && (
        <aside className="hidden min-w-0 border-r border-line bg-surface-2 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <div className="flex items-center justify-between gap-2 px-3 pt-3.5 pb-2">
            <button
              type="button"
              onClick={startNewChat}
              className="litt-target relative inline-flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <PlusIcon size={14} className="shrink-0 text-fg-muted" />
              <span className="truncate">New chat</span>
            </button>

            <button
              type="button"
              aria-label="Hide sidebar"
              onClick={() => setSidebarOpen(false)}
              className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                      onClick={() => setView({ kind: "thread", id: t.id })}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="mt-auto border-t border-line px-3 py-2.5">
            <button
              type="button"
              onClick={() => setView({ kind: "connectors" })}
              className="litt-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left text-caption transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="truncate font-title text-fg-muted">litt studio</span>
              <span className="shrink-0 font-normal tabular-nums text-fg-subtle">{usedPct5h}% used</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main pure-white workspace canvas */}
      <div className="litt-paper flex min-h-dvh min-w-0 flex-col bg-surface-1">
        {/* Quiet top utility corner */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-8">
          <div className="flex min-w-0 items-center gap-1.5">
            {!sidebarOpen && (
              <div className="hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  aria-label="Show sidebar"
                  onClick={() => setSidebarOpen(true)}
                  className="litt-target relative grid size-8 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <SidebarIcon size={15} />
                </button>
                <button
                  type="button"
                  onClick={startNewChat}
                  className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                  "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "home" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <HomeIcon size={14} />
                <span>Home</span>
                {pendingReviews.length > 0 && <span className="text-caption tabular-nums text-fg-subtle">{pendingReviews.length}</span>}
              </button>

              <button
                type="button"
                onClick={() => setView({ kind: "connectors" })}
                aria-current={view.kind === "connectors" ? "page" : undefined}
                className={
                  "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (view.kind === "connectors" ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:text-fg")
                }
              >
                <LayersIcon size={14} />
                <span>Apps</span>
                <span className="text-caption tabular-nums text-fg-subtle">
                  {connectedIds.length}/{CONNECTORS.length}
                </span>
              </button>

              <button
                type="button"
                onClick={startNewChat}
                className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <PlusIcon size={13} />
                <span>New</span>
              </button>
            </nav>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Popover open={sweepOpen} onOpenChange={setSweepOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={
                    "litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-[background-color,color,opacity] duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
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
                      <CheckIcon size={12} className="shrink-0 text-fg-muted" />
                      <span>Last sweep</span>
                      <span className="font-normal tabular-nums text-fg-subtle">3.8s</span>
                    </>
                  )}
                  <ChevronDownIcon
                    size={12}
                    className={
                      "shrink-0 transition-transform duration-(--dur-instant) ease-litt " +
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
                        "litt-target relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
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
                        <AgentShapes
                          phase={currentSweepStage.phase}
                          label={currentSweepStage.label}
                          step={Math.min(activeSweepStages.length, sweepIndex + 1)}
                          steps={activeSweepStages.length}
                          paused={false}
                          size="sm"
                          className="border border-line"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AgentTimeline
                    title={sweeping ? "Live sweep" : "Last sweep"}
                    meta={sweeping ? `${Math.min(activeSweepStages.length, sweepIndex + 1)} of ${activeSweepStages.length}` : "3.8s"}
                    steps={timelineSteps}
                    className="max-w-none! [&>[data-part=paper]]:p-0!"
                  />
                </div>
              </PopoverContent>
            </Popover>
            {topActions}
          </div>
        </div>

        {/* VIEW 1: HOME — LITT STUDIO BRIEFING + HAIRLINE STREAM */}
        {view.kind === "home" && (
          <div className="mx-auto w-full max-w-[68rem] flex-1 px-6 pt-8 pb-24 sm:px-10 lg:px-14 lg:pt-12">
            <div className="grid min-w-0 grid-cols-1 items-start gap-12 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-16 xl:gap-20">
              {/* Sticky left column: litt's standing RollingNumber and synced review queue */}
              <section aria-label="Studio briefing" className="grid min-w-0 content-start lg:sticky lg:top-12">
                <p className="text-caption text-fg-subtle">litt studio · Tuesday</p>

                <Heading
                  tabIndex={headingAs === "h1" ? -1 : undefined}
                  className="mt-2 flex flex-wrap items-baseline gap-x-2.5 text-fg outline-none"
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

                <p className="mt-2.5 text-small text-fg-muted">
                  {sweeping
                    ? currentSweepStage.label
                    : pendingReviews.length > 0
                      ? "From Figma, GitHub, Linear and Mail."
                      : "Everything from your connected apps is handled."}
                </p>

                {/* Clean synced queue — zero dead gaps between rows */}
                <ul aria-label="Review queue" className="mt-7 grid min-w-0">
                  {reviews.map((item) => {
                    const isActive =
                      !sweeping &&
                      item.id === activeReviewId &&
                      (item.status === "pending" || (filterMode === "snoozed" && item.status === "snoozed"));
                    const isDone = item.status === "done";
                    const isSnoozed = item.status === "snoozed";
                    const isDismissed = item.status === "dismissed";
                    return (
                      <li key={item.id} className="grid">
                        <button
                          type="button"
                          aria-current={isActive ? "true" : undefined}
                          onClick={() => focusReviewCard(item.id)}
                          className={
                            "litt-target relative -mx-2.5 flex min-h-10 w-[calc(100%+1.25rem)] min-w-0 cursor-pointer items-center gap-3 rounded-[calc(var(--radius-surface)-8px)] px-2.5 py-2 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                            (isActive ? "bg-surface-2 text-fg" : "bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={
                              "grid size-4 shrink-0 place-items-center " +
                              (isDone ? "text-fg" : isActive ? "text-fg" : "text-fg-subtle")
                            }
                          >
                            {isDone ? (
                              <CheckIcon size={14} />
                            ) : isSnoozed ? (
                              <ClockIcon size={14} />
                            ) : (
                              <SourceMark source={item.source} />
                            )}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-small">
                            <span
                              className={
                                isDone || isDismissed
                                  ? "font-normal text-fg-subtle line-through"
                                  : isActive
                                    ? "font-title text-fg"
                                    : "font-normal text-fg-muted"
                              }
                            >
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 text-caption font-normal text-fg-subtle">
                            {isSnoozed ? "Later" : isDismissed ? "Skipped" : item.sourceTag}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {(snoozedReviews.length > 0 || doneReviews.length > 0 || pendingReviews.length < INITIAL_REVIEWS.length) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {snoozedReviews.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFilterMode((m) => (m === "snoozed" ? "pending" : "snoozed"))}
                        className="litt-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                      className="litt-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Reset queue
                    </button>
                  </div>
                )}
              </section>

              {/* Right column: crisp pure-white hairline review cards */}
              <section aria-label="Items to review" className="grid min-w-0 content-start gap-6">

                {filterMode === "snoozed" && (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-small font-title text-fg">Snoozed for later</p>
                    <button
                      type="button"
                      onClick={() => setFilterMode("pending")}
                      className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Back to queue
                    </button>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {visibleReviews.map((item) => {
                    const isActive = !sweeping && item.id === activeReviewId;
                    const collapsed = Boolean(collapsedIds[item.id]);
                    const isBusy = busyReviewId === item.id;
                    return (
                      <motion.article
                        key={item.id}
                        ref={(el) => {
                          cardRefs.current[item.id] = el;
                        }}
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -6, transition: exit }}
                        onPointerDown={() => setActiveReviewId(item.id)}
                        onFocusCapture={() => setActiveReviewId(item.id)}
                        aria-label={item.title}
                        className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
                      >
                        <div
                          className={
                            "flex min-w-0 items-center justify-between gap-3 bg-surface-2 px-5 py-3 " +
                            (collapsed ? "" : "border-b border-line")
                          }
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center text-fg-muted">
                              <SourceMark source={item.source} />
                            </span>
                            <p className="min-w-0 flex-1 truncate text-small font-title text-fg">{item.title}</p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="hidden text-caption text-fg-subtle sm:inline">{item.sourceTag}</span>
                            <button
                              type="button"
                              aria-expanded={!collapsed}
                              aria-label={collapsed ? `Expand ${item.title}` : `Collapse ${item.title}`}
                              onClick={() => setCollapsedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                              className="litt-target relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                              <ChevronDownIcon
                                size={14}
                                className={"transition-transform duration-(--dur-instant) ease-litt " + (collapsed ? "-rotate-90" : "")}
                              />
                            </button>
                          </div>
                        </div>

                        {!collapsed && (
                          <>
                            <div className="grid min-w-0 bg-surface-1 px-6 py-5">
                              {item.kind === "diff" && item.files && (
                                <DiffCardBody
                                  files={item.files}
                                  rationale={item.rationale}
                                  checksSummary={item.checksSummary}
                                />
                              )}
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
                                  <button
                                    type="button"
                                    onClick={() => restoreReview(item.id)}
                                    className={
                                      "litt-target relative inline-flex h-8 cursor-pointer items-center justify-center rounded-[calc(var(--radius-surface)-8px)] px-3.5 text-small font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                      (isActive
                                        ? "bg-fg text-surface-1 hover:opacity-90"
                                        : "border border-line bg-surface-1 text-fg hover:bg-surface-2")
                                    }
                                  >
                                    Move back to queue
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => completeReview(item)}
                                    className={
                                      "litt-target relative inline-flex h-8 cursor-pointer items-center justify-center rounded-[calc(var(--radius-surface)-8px)] px-3.5 text-small font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                      (isActive
                                        ? "bg-fg text-surface-1 hover:opacity-90"
                                        : "border border-line bg-surface-1 text-fg hover:bg-surface-2")
                                    }
                                  >
                                    {isBusy ? "Applying…" : item.actionLabel}
                                  </button>
                                )}

                                {filterMode === "pending" && (
                                  <Menu
                                    label={`Snooze ${item.title}`}
                                    align="start"
                                    trigger={
                                      <button
                                        type="button"
                                        aria-label={`Snooze ${item.title}`}
                                        className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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

                                <button
                                  type="button"
                                  aria-label={`Discuss ${item.title} in chat`}
                                  onClick={() => discussInChat(item)}
                                  className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                >
                                  <MessageIcon size={14} />
                                </button>
                              </div>

                              <button
                                type="button"
                                aria-label={`Dismiss ${item.title}`}
                                onClick={() => dismissReview(item)}
                                className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                      <span className="grid size-10 place-items-center rounded-pill bg-surface-2 text-fg">
                        <CheckIcon size={18} />
                      </span>
                      <p className="text-body font-title text-fg">Everything is clear</p>
                      <p className="text-small text-fg-muted">
                        Your connected apps are caught up. Run a fresh sweep or start a new chat whenever you&apos;re ready.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={startSweep}
                          className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3.5 text-small font-title text-surface-1 transition-opacity duration-(--dur-instant) ease-litt hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          <RetryIcon size={12} />
                          <span>Run sweep</span>
                        </button>
                        <button
                          type="button"
                          onClick={startNewChat}
                          className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3.5 text-small font-title text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          New chat
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* VIEW 2: CONTINUOUS CHAT WITH LIVE AGENTSHAPES, WORKINGLOADER & AGENTTIMELINE */}
        {view.kind === "thread" && activeThread && (
          <section
            aria-label={activeThread.title}
            className="mx-auto flex w-full max-w-[44rem] flex-1 flex-col px-6 pt-8 pb-8 sm:px-10 lg:pt-12"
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
                className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to queue
              </button>
            </div>

            <div className="grid flex-1 content-start gap-8 pb-10">
              {activeThread.turns.length === 0 ? (
                <div className="grid min-h-56 place-items-center py-10 text-center">
                  <div className="grid justify-items-center gap-3.5">
                    <AgentShapes
                      phase="thinking"
                      label="Ready when you are"
                      paused
                      size="sm"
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
                          className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small font-title text-fg hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                          className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3.5 text-small font-title text-surface-1 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                    "litt-target relative grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] transition-[background-color,color,opacity] duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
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
            className="mx-auto w-full max-w-[44rem] flex-1 px-6 pt-8 pb-24 sm:px-10 lg:pt-14"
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
                className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                          <span
                            aria-hidden="true"
                            className={
                              "grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 transition-colors duration-(--dur-instant) ease-litt " +
                              (on ? "text-fg" : "text-fg-subtle")
                            }
                          >
                            <ToolLogo brand={item.brand} />
                          </span>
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
    </div>
  );
}

/* ---------- Sidebar row ---------- */

function SidebarRow({
  active,
  icon,
  label,
  meta,
  onClick,
}: {
  active: boolean;
  icon?: ReactNode;
  label: string;
  meta?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={
        "litt-target relative flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2.5 py-1.5 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (active ? "bg-surface-3 font-title text-fg" : "bg-transparent font-normal text-fg-muted hover:bg-surface-3 hover:text-fg")
      }
    >
      {icon && (
        <span aria-hidden="true" className={"shrink-0 " + (active ? "text-fg" : "text-fg-subtle")}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate text-small">{label}</span>
      {meta && <span className="shrink-0 text-caption font-normal tabular-nums text-fg-subtle">{meta}</span>}
    </button>
  );
}

/* ---------- Pure-white hairline review card bodies ---------- */

function DiffCardBody({
  files,
  rationale,
  checksSummary,
}: {
  files: AgentDiffFile[];
  rationale?: string;
  checksSummary?: string;
}) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const [openId, setOpenId] = useState<string | null>(files[0]?.id ?? null);

  return (
    <div className="grid min-w-0 gap-3.5">
      {rationale && <p className="text-small leading-relaxed text-fg-muted">{rationale}</p>}

      <ul className="grid min-w-0">
        {files.map((file) => {
          const isOpen = openId === file.id;
          const { dir, name } = splitPath(file.path);
          return (
            <li key={file.id} className="grid min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : file.id)}
                className="litt-target relative -mx-2 flex min-h-10 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <FileIcon size={13} className="shrink-0 text-fg-subtle" />
                <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                  <span className="min-w-0 truncate font-mono text-caption font-title text-fg">{name}</span>
                  {dir && <span className="hidden min-w-0 truncate font-mono text-caption font-normal text-fg-subtle sm:inline">{dir}</span>}
                </span>
                <span className="flex shrink-0 items-baseline gap-1.5 font-mono text-caption tabular-nums">
                  <span className="font-title text-fg">+{file.added}</span>
                  <span className="font-normal text-fg-muted">−{file.removed}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={
                    "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-litt " +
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
                      {file.lines.map((line, i) => (
                        <div
                          key={i}
                          className={
                            "flex min-w-0 items-baseline gap-2 px-3 py-0.5 " +
                            (line.type === "add"
                              ? "bg-surface-1 text-fg"
                              : line.type === "del"
                                ? "text-fg-subtle line-through"
                                : "text-fg-muted")
                          }
                        >
                          <span aria-hidden="true" className="w-3 shrink-0 select-none">
                            {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
                          </span>
                          <span className="min-w-0 whitespace-pre-wrap break-words">{line.text}</span>
                        </div>
                      ))}
                    </div>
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

/* ---------- Seamless Chat turn with live AgentShapes + WorkingLoader + AgentTimeline ---------- */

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
  const steps: AgentTimelineStep[] = turn.stages.map((s, idx) => ({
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
              <WorkingLoader
                size="sm"
                variant={currentStage.loader}
                label={currentStage.label}
                seconds={elapsed}
                paused={false}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quiet disclosure + Replay trigger */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="litt-target relative -mx-2 inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-small text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span>{working ? (open ? "Hide steps" : "Show steps") : `Thought for ${totalSec}s`}</span>
            <ChevronRightIcon
              size={13}
              className={"transition-transform duration-(--dur-instant) ease-litt " + (open ? "rotate-90" : "")}
            />
          </button>

          {!working && (
            <button
              type="button"
              onClick={onReplay}
              className="litt-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <RetryIcon size={11} />
              <span>Replay run</span>
            </button>
          )}
        </div>

        {/* Expanded vertical ink AgentTimeline right in the white thread */}
        <AnimatePresence initial={false}>
          {open && steps.length > 0 && (
            <motion.div
              key="timeline"
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: small }}
              exit={reduced ? undefined : { opacity: 0, y: -4, transition: leave }}
              className="min-w-0 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1"
            >
              <AgentTimeline
                title={working ? "Running steps" : "Steps taken"}
                meta={working ? `${elapsed}s` : `${totalSec}s`}
                steps={steps}
                className="max-w-none!"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {shownText && <p className="text-body leading-relaxed text-fg">{shownText}</p>}
      </div>
    </div>
  );
}
