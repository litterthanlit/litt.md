/**
 * FlatAgentWorkspace, a Flat block (skills/litt-md/taste/litt-principles.md, Flat): a real agent daily review and
 * workspace interface on the calm grey ground, combining Flat's agent parts where each belongs instead of stacking
 * standalone cards.
 *
 * - Collapsible left sidebar on the grey ground: New chat, Home (daily review with live pending count), Connectors,
 *   Pinned and Recent threads, and a quiet workspace usage link at the foot.
 * - Home (default): a sticky briefing column on the left (greeting, live count, and a review checklist synced to the
 *   active card) beside a stream of pure white Flat paper cards on the right — an editable email reply, an inline
 *   monochrome code diff, a Linear triage update, an editable Slack reply, and a suggested weekly automation. Only the
 *   active card's action takes the ink fill (R6); Snooze opens Flat's floating Menu, every action confirms in a Flat
 *   ink Toast with Undo, and Discuss opens that item directly in Chat.
 * - Chat: a focused single-column thread of real AgentRun turns, inline AgentDiff when files changed, and PromptBox
 *   pinned below. Sending a prompt runs a live turn using only the connectors currently switched on.
 * - Connectors: ToolConnectors beside AgentUsage, with live cross-app sync back to the sidebar and chat turns.
 *
 * Pure Flat: ground, then paper, then bubble, then ink. Zero status dots, zero borders or hairlines, zero shadows on
 * resting cards (only the floating Snooze menu and ink toast cast). Needs data-material="flat" on <html>.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AgentDiff, type AgentDiffFile } from "@/components/agent-diff";
import { AgentRun, type AgentRunStep } from "@/components/agent-run";
import { AgentUsage, type UsageWindow } from "@/components/agent-usage";
import {
  CheckCircleIcon,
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
  SidebarIcon,
  XIcon,
  ZapIcon,
} from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { PromptBox, type PromptContextChip, type PromptModelOption } from "@/components/prompt-box";
import { Toaster, toast } from "@/components/toast";
import { ToolConnectors, type ToolConnectorItem } from "@/components/tool-connectors";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { useExit, useMotionDial, useTransition } from "@/motion";

/* ---------- Shared workspace data ---------- */

const MODELS: PromptModelOption[] = [
  { value: "sonnet", label: "Sonnet" },
  { value: "opus", label: "Opus" },
];

const INITIAL_CHIPS: PromptContextChip[] = [
  { id: "tokens", label: "tokens.css" },
  { id: "shapes", label: "agent-shapes.tsx" },
];

const CONNECTORS: ToolConnectorItem[] = [
  { id: "figma", brand: "figma", name: "Figma", scope: "Read frame tokens", connected: true },
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/litt.md", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Issues & triage", connected: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Launch notes & specs", connected: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-evals", connected: false },
];

const ON_AT_START = CONNECTORS.filter((c) => c.connected).map((c) => c.id);

const PLAN: (AgentRunStep & { tool?: string })[] = [
  { id: "figma", tool: "figma", label: "Read the token frames in Figma", detail: "12 tokens", duration: "0.6s" },
  { id: "linear", tool: "linear", label: "Check LIN-422 in Linear", detail: "In progress", duration: "0.4s" },
  { id: "edit", label: "Edit 3 components", detail: "+63 −21", duration: "1.1s" },
  { id: "github", tool: "github", label: "Compare the branch on GitHub", detail: "3 files", duration: "0.6s" },
  { id: "notion", tool: "notion", label: "Check launch notes in Notion", detail: "Updated", duration: "0.5s" },
  { id: "check", label: "Verify light, dark and 320px", detail: "0 issues", duration: "0.8s" },
  { id: "slack", tool: "slack", label: "Draft update for #design-evals", detail: "Ready", duration: "0.5s" },
];

const stepsFor = (tools: string[]): AgentRunStep[] =>
  PLAN.filter((s) => !s.tool || tools.includes(s.tool)).map(({ id, label, detail, duration }) => ({ id, label, detail, duration }));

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
  "I checked your connected apps and updated the draft. Three files changed: expand any file below to review the diff, then apply when it looks right.";

/* ---------- Review briefing items ---------- */

type ReviewKind = "email" | "diff" | "issue" | "slack" | "automation";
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
  /* Email fields */
  to?: string;
  cc?: string;
  subject?: string;
  draftBody?: string;
  /* Diff fields */
  files?: AgentDiffFile[];
  /* Linear issue fields */
  issueKey?: string;
  issueTitle?: string;
  issueFields?: IssueField[];
  issueComment?: string;
  /* Slack fields */
  channel?: string;
  contextLine?: string;
  /* Automation fields */
  autoName?: string;
  autoSchedule?: string;
  autoSources?: string;
  autoPrompt?: string;
};

const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "northwind-email",
    kind: "email",
    source: "mail",
    sourceTag: "Reply",
    title: "Northwind asked 3 questions after yesterday's demo",
    actionLabel: "Send reply",
    doneMessage: "Sent reply to priya@northwind.io",
    status: "pending",
    to: "priya@northwind.io",
    cc: "dana@litt.design",
    subject: "Re: Follow up questions from yesterday's demo",
    draftBody:
      "Hi Priya,\n\nThanks for the questions. Quick answers:\n1. SSO: Okta SAML 2.0 and SCIM provisioning are included on Business.\n2. Audit logs: Retained 90 days by default and exportable anytime.\n3. Pricing: Starts at $180/mo for 10 seats, monthly or annual.\n\nHappy to do a 20-minute call with your systems lead before Friday.\n\nBest,\nNick",
  },
  {
    id: "shapes-diff",
    kind: "diff",
    source: "github",
    sourceTag: "PR #188",
    title: "AgentShapes 2D rewrite is ready to apply",
    actionLabel: "Apply changes",
    doneMessage: "Applied 3 file changes to AgentShapes",
    status: "pending",
    files: PATCH_FILES,
  },
  {
    id: "launch-triage",
    kind: "issue",
    source: "linear",
    sourceTag: "LIN-422",
    title: "Two launch decisions are blocking Thursday's review",
    actionLabel: "Apply update",
    doneMessage: "Updated LIN-422 and assigned to Dana Kim",
    status: "pending",
    issueKey: "LIN-422",
    issueTitle: "Pricing page for spring launch",
    issueFields: [
      { label: "Assignee", before: "Unassigned", after: "Dana Kim" },
      { label: "Due", before: "None", after: "Thu, May 12" },
      { label: "Status", before: "Triage", after: "In progress" },
      { label: "Priority", before: "None", after: "High" },
    ],
    issueComment:
      "Assigning to Dana per #launch-spring: beta opens to 50 teams and expands weekly as Priya proposed. We'll confirm in Thursday's review.",
  },
  {
    id: "eval-thread",
    kind: "slack",
    source: "slack",
    sourceTag: "#design-evals",
    title: "The eval regression thread has 12 replies and no decision",
    actionLabel: "Post reply",
    doneMessage: "Posted summary to #design-evals",
    status: "pending",
    channel: "#design-evals",
    contextLine: "Eval run accuracy dipped before Thursday's deploy",
    draftBody:
      "Summary so far:\n- Accuracy dipped from 89% to 85% on Nov 5 after PR #3841 merged.\n- Ravi confirmed it reproduces on a clean branch; likely prompt-cache drift.\n\nSuggest holding the rollout until Priya confirms the eval set diff.",
  },
  {
    id: "weekly-digest",
    kind: "automation",
    source: "zap",
    sourceTag: "Weekly",
    title: "You've asked for the same launch summary 4 Mondays in a row",
    actionLabel: "Create automation",
    doneMessage: "Automation created: Monday launch digest",
    status: "pending",
    autoName: "Monday launch digest",
    autoSchedule: "Mondays at 8:00 AM",
    autoSources: "Linear, GitHub, Slack",
    autoPrompt:
      "Summarize open launch blockers, merged PRs, and any customer threads waiting more than 24 hours.",
  },
];

/* ---------- Chat sessions ---------- */

type Turn = { id: string; request: string; steps: AgentRunStep[]; answer: string; live: boolean };
type Thread = {
  id: string;
  title: string;
  group: "pinned" | "recent";
  when: string;
  turns: Turn[];
  files: AgentDiffFile[];
  applied: boolean;
};

const INITIAL_THREADS: Thread[] = [
  {
    id: "spring-launch",
    title: "Spring launch plan",
    group: "pinned",
    when: "Pinned",
    turns: [
      {
        id: "sl-1",
        request: "Pull the open launch blockers across Linear and GitHub before Thursday's review",
        steps: [
          { id: "lin", label: "Read open issues in Linear", detail: "14 issues", duration: "0.5s" },
          { id: "gh", label: "Check open PRs on GitHub", detail: "3 PRs", duration: "0.6s" },
          { id: "not", label: "Cross-check launch doc in Notion", detail: "2 gaps", duration: "0.5s" },
        ],
        answer:
          "Two items block Thursday's review: LIN-422 (pricing page owner & due date) and the eval accuracy dip in #design-evals. Both are queued on Home with ready drafts.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "weekly-priorities",
    title: "Weekly priorities",
    group: "pinned",
    when: "Pinned",
    turns: [
      {
        id: "wp-1",
        request: "What needs my sign-off before Friday?",
        steps: [
          { id: "mail", label: "Scan customer threads", detail: "1 waiting", duration: "0.4s" },
          { id: "gh", label: "Check PR reviews assigned to you", detail: "1 ready", duration: "0.5s" },
        ],
        answer:
          "1) Reply to Priya at Northwind on SSO and pricing. 2) Apply the 2D AgentShapes rewrite in PR #188. 3) Confirm the rollout hold in #design-evals.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "shapes-2d",
    title: "Rebuild AgentShapes in 2D",
    group: "recent",
    when: "Now",
    turns: [
      {
        id: "t1",
        request: "Rebuild AgentShapes in pure 2D Flat marks and verify dark mode",
        steps: stepsFor(ON_AT_START),
        answer:
          "I rebuilt the eight marks as flat 2D pills and tiles and checked them in light, dark and at 320px. Three files changed: review them below and apply when ready.",
        live: false,
      },
    ],
    files: PATCH_FILES,
    applied: false,
  },
  {
    id: "northwind-followup",
    title: "Northwind demo follow-up",
    group: "recent",
    when: "2h",
    turns: [
      {
        id: "nf-1",
        request: "Draft answers to Priya's three questions on SSO, audit logs, and pricing",
        steps: [
          { id: "not", label: "Check security FAQ in Notion", detail: "Okta SAML 2.0", duration: "0.5s" },
          { id: "draft", label: "Write concise email reply", detail: "82 words", duration: "0.6s" },
        ],
        answer:
          "Drafted a crisp reply to priya@northwind.io with Dana on Cc. You can edit and send it straight from Home.",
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
  className?: string;
};

/**
 * Flat's agent interface: collapsible sidebar on the grey ground, a sticky daily review briefing paired with live
 * editable Flat paper cards (Home), a real single-column Chat view (AgentRun + AgentDiff + PromptBox), and Connectors
 * & Usage (ToolConnectors + AgentUsage).
 */
export function FlatAgentWorkspace({ headingAs = "h2", className = "" }: FlatAgentWorkspaceProps) {
  return (
    <Toaster>
      <WorkspaceInner headingAs={headingAs} className={className} />
    </Toaster>
  );
}

function WorkspaceInner({ headingAs, className }: { headingAs: "h1" | "h2"; className: string }) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState<View>({ kind: "home" });
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [activeReviewId, setActiveReviewId] = useState<string>(INITIAL_REVIEWS[0]!.id);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [filterMode, setFilterMode] = useState<"pending" | "snoozed">("pending");

  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<PromptContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(ON_AT_START);
  const [usageWindow, setUsageWindow] = useState("5h");
  const [turnsSent, setTurnsSent] = useState(0);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const pendingReviews = reviews.filter((r) => r.status === "pending");
  const snoozedReviews = reviews.filter((r) => r.status === "snoozed");
  const doneReviews = reviews.filter((r) => r.status === "done");
  const visibleReviews = filterMode === "snoozed" ? snoozedReviews : pendingReviews;

  /* Keep activeReviewId pointing to a visible card whenever the queue changes. */
  useEffect(() => {
    if (visibleReviews.length > 0 && !visibleReviews.some((r) => r.id === activeReviewId)) {
      setActiveReviewId(visibleReviews[0]!.id);
    }
  }, [visibleReviews, activeReviewId]);

  /* If the user clears the snoozed list, return calmly to the pending queue. */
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
    updateReview(item.id, (r) => ({ ...r, status: "done", snoozeUntil: undefined }));
    if (item.id === "shapes-diff") {
      setThreads((all) => all.map((t) => (t.id === "shapes-2d" ? { ...t, applied: true } : t)));
    }
    toast({
      title: item.doneMessage,
      action: { label: "Undo", onClick: () => restoreReview(item.id) },
    });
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
      title: "Dismissed from review",
      description: item.title,
      action: { label: "Undo", onClick: () => restoreReview(item.id) },
    });
  };

  const resetReviews = () => {
    setReviews(INITIAL_REVIEWS);
    setFilterMode("pending");
    setActiveReviewId(INITIAL_REVIEWS[0]!.id);
    setCollapsedIds({});
  };

  const focusReviewCard = (id: string) => {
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
    const id = `discuss-${item.id}`;
    const existing = threads.find((t) => t.id === id);
    if (!existing) {
      const seeded: Thread = {
        id,
        title: item.title,
        group: "recent",
        when: "Now",
        turns: [
          {
            id: `seed-${item.id}`,
            request: `Walk me through "${item.title}" before I act on it.`,
            steps: stepsFor(connectedIds).slice(0, 3),
            answer:
              item.kind === "email"
                ? `Priya emailed right after yesterday's demo asking about Okta SSO, audit log retention, and Business pricing. Tell me if you want to adjust the tone or offer a different time window.`
                : item.kind === "diff"
                  ? `Three files changed to remove the 3D rotation from AgentShapes and thicken WorkingLoader's stroke. Ask if you'd like any part reverted before applying.`
                  : `I gathered the latest context from your connected apps and drafted the update. Tell me what you'd like changed before I send it.`,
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
  const modelLabel = MODELS.find((m) => m.value === model)?.label ?? model;

  const updateThread = (id: string, change: (t: Thread) => Thread) =>
    setThreads((all) => all.map((t) => (t.id === id ? change(t) : t)));

  const startNewChat = () => {
    const id = `chat-${Date.now()}`;
    setThreads((all) => [{ id, title: "New chat", group: "recent", when: "Now", turns: [], files: [], applied: false }, ...all]);
    setView({ kind: "thread", id });
  };

  const sendPrompt = (text: string) => {
    if (!activeThread || threadRunning || !text.trim()) return;
    const trimmed = text.trim();
    const turn: Turn = {
      id: `turn-${Date.now()}`,
      request: trimmed,
      steps: stepsFor(connectedIds),
      answer: DEFAULT_ANSWER,
      live: true,
    };
    updateThread(activeThread.id, (t) => ({
      ...t,
      title: t.turns.length === 0 ? trimmed : t.title,
      when: "Now",
      turns: [...t.turns, turn],
      applied: false,
    }));
    setPrompt("");
    setTurnsSent((n) => n + 1);
  };

  const finishTurn = (threadId: string, turnId: string) =>
    updateThread(threadId, (t) => ({
      ...t,
      files: PATCH_FILES,
      turns: t.turns.map((turn) => (turn.id === turnId ? { ...turn, live: false } : turn)),
    }));

  /* ---------- Usage windows ---------- */

  const spent = turnsSent * TURN_TOKENS;
  const usedPct5h = Math.min(100, Math.round(((USED_5H + spent) / CAP_5H) * 100));
  const usageWindows: UsageWindow[] = [
    {
      id: "5h",
      label: "5h",
      usedPct: usedPct5h,
      summary: `${USED_5H + spent}k of ${CAP_5H}k tokens`,
      reset: "Resets in 2h 14m",
      items: [
        { label: "Daily review", amount: "42k", share: 50 },
        { label: "Code edits", amount: `${28 + spent}k`, share: 33 },
        { label: "Drafting", amount: "14k", share: 17 },
      ],
    },
    {
      id: "week",
      label: "Week",
      usedPct: Math.min(100, Math.round(((USED_WEEK + spent) / CAP_WEEK) * 100)),
      summary: `${USED_WEEK + spent}k of ${CAP_WEEK}k tokens`,
      reset: "Resets Mon 00:00",
      items: [
        { label: "Daily review", amount: "294k", share: 48 },
        { label: "Code edits", amount: `${218 + spent}k`, share: 36 },
        { label: "Drafting", amount: "100k", share: 16 },
      ],
    },
  ];

  const pinnedThreads = threads.filter((t) => t.group === "pinned");
  const recentThreads = threads.filter((t) => t.group === "recent");

  const Heading = headingAs;

  return (
    <div
      className={
        "grid w-full min-w-0 grid-cols-1 gap-6 " +
        (sidebarOpen ? "lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8 " : "lg:grid-cols-1 ") +
        className
      }
    >
      {/* Mobile compact navigation bar (< lg) */}
      <nav aria-label="Workspace navigation" className="flex min-w-0 flex-wrap items-center gap-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setView({ kind: "home" })}
          aria-current={view.kind === "home" ? "page" : undefined}
          className={
            "litt-target relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-small transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
            (view.kind === "home" ? "bg-surface-1 font-title text-fg forced-colors:border" : "text-fg-muted hover:text-fg")
          }
        >
          <HomeIcon size={14} />
          <span>Home</span>
          {pendingReviews.length > 0 && <span className="text-caption tabular-nums text-fg-muted">{pendingReviews.length}</span>}
        </button>

        <button
          type="button"
          onClick={() => setView({ kind: "connectors" })}
          aria-current={view.kind === "connectors" ? "page" : undefined}
          className={
            "litt-target relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-small transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
            (view.kind === "connectors" ? "bg-surface-1 font-title text-fg forced-colors:border" : "text-fg-muted hover:text-fg")
          }
        >
          <LayersIcon size={14} />
          <span>Connectors</span>
          <span className="text-caption tabular-nums text-fg-muted">
            {connectedIds.length}/{CONNECTORS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={startNewChat}
          className="litt-target relative ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-surface-1 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <PlusIcon size={13} />
          <span>New</span>
        </button>
      </nav>

      {/* Desktop collapsible sidebar on the grey ground */}
      {sidebarOpen && (
        <aside className="hidden min-w-0 lg:sticky lg:top-6 lg:grid lg:self-start lg:gap-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <button
              type="button"
              onClick={startNewChat}
              className="litt-target relative inline-flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-control px-3 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-surface-1 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <PlusIcon size={14} />
              <span className="truncate">New chat</span>
            </button>

            <button
              type="button"
              aria-label="Hide sidebar"
              onClick={() => setSidebarOpen(false)}
              className="litt-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <SidebarIcon size={15} />
            </button>
          </div>

          <nav aria-label="Workspace" className="grid min-w-0 gap-4">
            <ul className="grid min-w-0">
              <li className="grid">
                <SidebarRow
                  active={view.kind === "home"}
                  icon={<HomeIcon size={15} />}
                  label="Home"
                  meta={pendingReviews.length > 0 ? String(pendingReviews.length) : undefined}
                  onClick={() => setView({ kind: "home" })}
                />
              </li>
              <li className="grid">
                <SidebarRow
                  active={view.kind === "connectors"}
                  icon={<LayersIcon size={15} />}
                  label="Connectors"
                  meta={`${connectedIds.length}/${CONNECTORS.length}`}
                  onClick={() => setView({ kind: "connectors" })}
                />
              </li>
            </ul>

            <div className="grid min-w-0">
              <p className="px-3 pb-1 text-caption font-label text-fg-subtle">Pinned</p>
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
              <p className="px-3 pb-1 text-caption font-label text-fg-subtle">Recents</p>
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

          {/* Quiet workspace footer: usage summary jumps cleanly to Connectors & Usage */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setView({ kind: "connectors" })}
              className="litt-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-control px-3 py-2 text-left text-caption transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="truncate font-title text-fg">litt.md</span>
              <span className="shrink-0 font-normal tabular-nums text-fg-muted">{usedPct5h}% used</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main workspace surface */}
      <div className="grid min-w-0 content-start gap-6">
        {!sidebarOpen && (
          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              aria-label="Show sidebar"
              onClick={() => setSidebarOpen(true)}
              className="litt-target relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill bg-surface-1 px-3.5 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-(--block-hover) motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
            >
              <SidebarIcon size={15} />
              <span>Sidebar</span>
            </button>
            <button
              type="button"
              onClick={startNewChat}
              className="litt-target relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <PlusIcon size={14} />
              <span>New chat</span>
            </button>
          </div>
        )}

        {/* VIEW 1: HOME — DAILY REVIEW BRIEFING */}
        {view.kind === "home" && (
          <div className="grid min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]">
            {/* Sticky briefing column on the grey ground */}
            <section aria-label="Daily briefing" className="grid min-w-0 content-start gap-5 lg:sticky lg:top-6">
              <div className="grid gap-2">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-label text-balance text-fg outline-none">
                  Good afternoon, Nick
                </Heading>
                <p className="text-body text-fg-muted">
                  {pendingReviews.length > 0 ? (
                    <>
                      I checked your connected apps.{" "}
                      <span className="tabular-nums text-fg">
                        {pendingReviews.length} {pendingReviews.length === 1 ? "thing is" : "things are"}
                      </span>{" "}
                      ready for your review.
                    </>
                  ) : (
                    "Everything from your connected apps is handled."
                  )}
                </p>
              </div>

              {/* Interactive review checklist — zero gaps between rows */}
              <ul aria-label="Review queue" className="grid min-w-0">
                {reviews.map((item) => {
                  const isActive = item.id === activeReviewId && (item.status === "pending" || (filterMode === "snoozed" && item.status === "snoozed"));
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
                          "litt-target relative flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-surface px-3 py-2.5 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                          (isActive
                            ? "bg-surface-1 text-fg forced-colors:border"
                            : "bg-transparent text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] hover:text-fg")
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={
                            "mt-0.5 grid size-5 shrink-0 place-items-center " +
                            (isDone ? "text-fg" : isActive ? "text-fg" : "text-fg-subtle")
                          }
                        >
                          {isDone ? (
                            <CheckCircleIcon size={16} />
                          ) : isSnoozed ? (
                            <ClockIcon size={15} />
                          ) : (
                            <SourceMark source={item.source} />
                          )}
                        </span>
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span
                            className={
                              "text-small leading-snug " +
                              (isDone || isDismissed
                                ? "font-normal text-fg-subtle line-through"
                                : isActive
                                  ? "font-title text-fg"
                                  : "font-normal text-fg-muted")
                            }
                          >
                            {item.title}
                          </span>
                          {isSnoozed && item.snoozeUntil && (
                            <span className="text-caption font-normal text-fg-subtle">Snoozed · {item.snoozeUntil}</span>
                          )}
                          {isDismissed && <span className="text-caption font-normal text-fg-subtle">Dismissed</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Quiet queue filters, shown only when items are snoozed or finished */}
              {(snoozedReviews.length > 0 || doneReviews.length > 0 || pendingReviews.length < INITIAL_REVIEWS.length) && (
                <div className="flex flex-wrap items-center gap-2">
                  {snoozedReviews.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterMode((m) => (m === "snoozed" ? "pending" : "snoozed"))}
                      className={
                        "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-caption font-title transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (filterMode === "snoozed"
                          ? "bg-surface-1 text-fg forced-colors:border"
                          : "bg-transparent text-fg-muted hover:bg-surface-1 hover:text-fg")
                      }
                    >
                      <ClockIcon size={12} />
                      <span className="tabular-nums">
                        {filterMode === "snoozed" ? "Back to review" : `${snoozedReviews.length} snoozed`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetReviews}
                    className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-pill px-3 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Reset review
                  </button>
                </div>
              )}
            </section>

            {/* Right action cards stream: pure white Flat paper cards on the grey ground */}
            <section aria-label="Items to review" className="grid min-w-0 content-start gap-4">
              {filterMode === "snoozed" && (
                <div className="flex items-center justify-between gap-3 px-1">
                  <p className="text-small font-title text-fg">Snoozed for later</p>
                  <button
                    type="button"
                    onClick={() => setFilterMode("pending")}
                    className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-pill px-3 text-caption font-title text-fg-muted hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Back to review
                  </button>
                </div>
              )}

              <AnimatePresence initial={false}>
                {visibleReviews.map((item) => {
                  const isActive = item.id === activeReviewId;
                  const collapsed = Boolean(collapsedIds[item.id]);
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
                      data-part="paper"
                      aria-label={item.title}
                      className="litt-paper grid min-w-0 gap-4 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border"
                    >
                      {/* Card Header */}
                      <div className="flex min-w-0 items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-pill bg-block text-fg"
                          >
                            <SourceMark source={item.source} />
                          </span>
                          <p className="min-w-0 flex-1 truncate text-body font-title text-fg">{item.title}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="hidden text-caption font-normal text-fg-muted sm:inline">{item.sourceTag}</span>
                          <button
                            type="button"
                            aria-expanded={!collapsed}
                            aria-label={collapsed ? `Expand ${item.title}` : `Collapse ${item.title}`}
                            onClick={() => setCollapsedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                            className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-pill text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-block hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                          >
                            <ChevronDownIcon
                              size={14}
                              className={"transition-transform duration-(--dur-instant) ease-litt " + (collapsed ? "-rotate-90" : "")}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Card Body */}
                      {!collapsed && (
                        <>
                          {item.kind === "email" && (
                            <EmailCardBody
                              item={item}
                              onBodyChange={(next) => updateReview(item.id, (r) => ({ ...r, draftBody: next }))}
                            />
                          )}
                          {item.kind === "diff" && item.files && <DiffCardBody files={item.files} />}
                          {item.kind === "issue" && <IssueCardBody item={item} />}
                          {item.kind === "slack" && (
                            <SlackCardBody
                              item={item}
                              onBodyChange={(next) => updateReview(item.id, (r) => ({ ...r, draftBody: next }))}
                            />
                          )}
                          {item.kind === "automation" && <AutomationCardBody item={item} />}

                          {/* Card Action Footer: ONE ink fill on the active card, quiet grey pills on all others */}
                          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              {filterMode === "snoozed" ? (
                                <button
                                  type="button"
                                  onClick={() => restoreReview(item.id)}
                                  className={
                                    "litt-target relative inline-flex h-9 cursor-pointer items-center justify-center rounded-pill px-4 text-small font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                                    (isActive ? "bg-fg text-canvas hover:opacity-90" : "bg-block text-fg hover:bg-(--block-hover)")
                                  }
                                >
                                  Move back to review
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => completeReview(item)}
                                  className={
                                    "litt-target relative inline-flex h-9 cursor-pointer items-center justify-center rounded-pill px-4 text-small font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                                    (isActive ? "bg-fg text-canvas hover:opacity-90" : "bg-block text-fg hover:bg-(--block-hover)")
                                  }
                                >
                                  {item.actionLabel}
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
                                      className="litt-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill bg-block text-fg-muted transition-[background-color,color,transform] duration-(--dur-instant) ease-litt hover:bg-(--block-hover) hover:text-fg motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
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
                                className="litt-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill bg-block text-fg-muted transition-[background-color,color,transform] duration-(--dur-instant) ease-litt hover:bg-(--block-hover) hover:text-fg motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
                              >
                                <MessageIcon size={14} />
                              </button>
                            </div>

                            <button
                              type="button"
                              aria-label={`Dismiss ${item.title}`}
                              onClick={() => dismissReview(item)}
                              className="litt-target relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill text-fg-subtle transition-[background-color,color,transform] duration-(--dur-instant) ease-litt hover:bg-block hover:text-fg motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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

              {/* Calm all-clear state */}
              {visibleReviews.length === 0 && (
                <div
                  data-part="paper"
                  className="litt-paper grid min-h-60 place-items-center rounded-surface bg-surface-1 p-8 text-center forced-colors:border"
                >
                  <div className="grid max-w-[34ch] justify-items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-pill bg-block text-fg">
                      <CheckIcon size={18} />
                    </span>
                    <p className="text-body font-title text-fg">You&apos;re all caught up</p>
                    <p className="text-small text-fg-muted">
                      Every draft and update from your connected apps has been reviewed. Start a new chat or replay the queue anytime.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={resetReviews}
                        className="litt-target relative inline-flex h-9 cursor-pointer items-center rounded-pill bg-fg px-4 text-small font-title text-canvas transition-[opacity,transform] duration-(--dur-instant) ease-litt hover:opacity-90 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
                      >
                        Reset review
                      </button>
                      <button
                        type="button"
                        onClick={startNewChat}
                        className="litt-target relative inline-flex h-9 cursor-pointer items-center rounded-pill bg-block px-4 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-(--block-hover) motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
                      >
                        New chat
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* VIEW 2: CHAT THREAD — FOCUSED SINGLE COLUMN */}
        {view.kind === "thread" && activeThread && (
          <section aria-label={activeThread.title} className="mx-auto grid w-full max-w-2xl min-w-0 content-start gap-4">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-3">
              <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="min-w-0 text-h1 font-label text-balance text-fg outline-none">
                {activeThread.title}
              </Heading>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-pill px-3 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to review
              </button>
            </div>

            {activeThread.turns.length === 0 ? (
              <div
                data-part="paper"
                className="litt-paper grid min-h-48 place-items-center rounded-surface bg-surface-1 p-6 text-center forced-colors:border"
              >
                <p className="max-w-[36ch] text-small text-fg-muted">
                  Ask the agent to draft a reply, check Linear or GitHub, or edit files. Enabled connectors decide which apps it checks.
                </p>
              </div>
            ) : (
              <ol aria-label="Conversation turns" className="grid min-w-0 gap-4">
                {activeThread.turns.map((turn) => (
                  <li key={turn.id} className="grid min-w-0">
                    <ThreadTurn turn={turn} onDone={() => finishTurn(activeThread.id, turn.id)} />
                  </li>
                ))}
              </ol>
            )}

            {activeThread.files.length > 0 && !threadRunning && (
              <AgentDiff
                title="File changes"
                files={activeThread.files}
                defaultOpenId={activeThread.files[0]?.id ?? null}
                applied={activeThread.applied}
                onApply={() => {
                  updateThread(activeThread.id, (t) => ({ ...t, applied: true }));
                  toast({ title: `Applied changes to ${activeThread.files.length} files` });
                }}
                onRevert={() => {
                  updateThread(activeThread.id, (t) => ({ ...t, applied: false }));
                  toast({ title: "Reverted file changes" });
                }}
                className="max-w-none!"
              />
            )}

            <PromptBox
              value={prompt}
              onValueChange={setPrompt}
              placeholder={threadRunning ? "Working through your connected apps…" : "Ask for a change or draft…"}
              models={MODELS}
              model={model}
              onModelChange={setModel}
              context={chips}
              onRemoveContext={(id) => setChips((prev) => prev.filter((c) => c.id !== id))}
              status={threadRunning ? `Working on ${modelLabel}` : undefined}
              onSubmit={(text) => sendPrompt(text)}
              className="max-w-none!"
            />
          </section>
        )}

        {/* VIEW 3: CONNECTORS & USAGE */}
        {view.kind === "connectors" && (
          <section aria-label="Connectors and usage" className="grid min-w-0 content-start gap-6">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-3">
              <div className="grid gap-1">
                <Heading tabIndex={headingAs === "h1" ? -1 : undefined} className="text-h1 font-label text-fg outline-none">
                  Connectors
                </Heading>
                <p className="text-body text-fg-muted">
                  Apps the agent checks for your daily review and uses during chat runs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-pill px-3 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-1 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to review
              </button>
            </div>

            <div className="grid min-w-0 grid-cols-1 items-start gap-5 md:grid-cols-2">
              <ToolConnectors
                title="Connected apps"
                items={CONNECTORS}
                connectedIds={connectedIds}
                onConnectedChange={(next) => {
                  const added = next.find((id) => !connectedIds.includes(id));
                  const removed = connectedIds.find((id) => !next.includes(id));
                  setConnectedIds(next);
                  const changed = CONNECTORS.find((c) => c.id === (added ?? removed));
                  if (changed) {
                    toast({ title: `${changed.name} ${added ? "connected" : "disconnected"}` });
                  }
                }}
                className="max-w-none!"
              />
              <AgentUsage
                title="Usage"
                windows={usageWindows}
                windowId={usageWindow}
                onWindowChange={setUsageWindow}
                className="max-w-none!"
              />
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
        "litt-target relative flex min-h-10 min-w-0 cursor-pointer items-center gap-2.5 rounded-control px-3 py-2 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (active
          ? "bg-surface-1 font-title text-fg forced-colors:border"
          : "bg-transparent font-normal text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] hover:text-fg")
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

/* ---------- Bespoke Flat paper card bodies ---------- */

function EmailCardBody({ item, onBodyChange }: { item: ReviewItem; onBodyChange: (next: string) => void }) {
  return (
    <div className="grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 p-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-caption">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-pill bg-surface-1 px-2.5 py-1 text-fg">
          <span className="font-normal text-fg-subtle">To</span>
          <span className="truncate font-title">{item.to}</span>
        </span>
        {item.cc && (
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-pill bg-surface-1 px-2.5 py-1 text-fg-muted">
            <span className="font-normal text-fg-subtle">Cc</span>
            <span className="truncate">{item.cc}</span>
          </span>
        )}
      </div>

      <p className="text-small font-title text-fg">{item.subject}</p>

      <textarea
        aria-label={`Draft reply for ${item.subject}`}
        rows={11}
        value={item.draftBody ?? ""}
        onChange={(e) => onBodyChange(e.target.value)}
        className="w-full min-w-0 resize-none rounded-none bg-transparent text-small leading-relaxed text-fg placeholder:text-fg-subtle focus:outline-none"
      />
    </div>
  );
}

function DiffCardBody({ files }: { files: AgentDiffFile[] }) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const [openId, setOpenId] = useState<string | null>(files[0]?.id ?? null);

  return (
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
              className="litt-target relative -mx-2 flex min-h-11 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center gap-2.5 rounded-pill px-2 py-1.5 text-left transition-colors duration-(--dur-instant) ease-litt hover:bg-block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-pill bg-block text-fg">
                <FileIcon size={13} />
              </span>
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
                  className="mt-1 mb-2 min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] bg-block py-1.5 font-mono text-caption font-normal"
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
  );
}

function IssueCardBody({ item }: { item: ReviewItem }) {
  return (
    <div className="grid min-w-0 gap-3.5 rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 p-4">
      <p className="text-small font-title text-fg">
        <span className="font-mono text-caption font-normal text-fg-muted">{item.issueKey}</span>{" "}
        <span className="mx-1 text-fg-subtle">·</span>
        {item.issueTitle}
      </p>

      {item.issueFields && (
        <dl className="grid min-w-0 gap-2 text-small">
          {item.issueFields.map((field) => (
            <div key={field.label} className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-2">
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
        <div className="grid gap-1 pt-1">
          <p className="text-caption font-normal text-fg-subtle">Comment</p>
          <p className="text-small leading-relaxed text-fg">{item.issueComment}</p>
        </div>
      )}
    </div>
  );
}

function SlackCardBody({ item, onBodyChange }: { item: ReviewItem; onBodyChange: (next: string) => void }) {
  return (
    <div className="grid min-w-0 gap-2.5">
      {item.contextLine && <p className="text-small text-fg-muted">{item.contextLine}</p>}

      <div className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 p-4">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-6 shrink-0 place-items-center rounded-pill bg-surface-1 text-caption font-title text-fg"
          >
            N
          </span>
          <span className="text-small font-title text-fg">Nick</span>
          <span className="text-caption font-normal text-fg-subtle">Draft, not posted</span>
        </div>

        <textarea
          aria-label={`Draft message for ${item.channel}`}
          rows={5}
          value={item.draftBody ?? ""}
          onChange={(e) => onBodyChange(e.target.value)}
          className="w-full min-w-0 resize-none rounded-none bg-transparent text-small leading-relaxed text-fg placeholder:text-fg-subtle focus:outline-none"
        />
      </div>
    </div>
  );
}

function AutomationCardBody({ item }: { item: ReviewItem }) {
  return (
    <dl className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 p-4 text-small">
      <div className="grid min-w-0 gap-0.5">
        <dt className="text-caption font-normal text-fg-muted">Name</dt>
        <dd className="font-title text-fg">{item.autoName}</dd>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="grid min-w-0 gap-0.5">
          <dt className="text-caption font-normal text-fg-muted">Schedule</dt>
          <dd className="text-fg">{item.autoSchedule}</dd>
        </div>
        <div className="grid min-w-0 gap-0.5">
          <dt className="text-caption font-normal text-fg-muted">Sources</dt>
          <dd className="text-fg">{item.autoSources}</dd>
        </div>
      </div>
      <div className="grid min-w-0 gap-0.5">
        <dt className="text-caption font-normal text-fg-muted">Prompt</dt>
        <dd className="leading-relaxed text-fg">{item.autoPrompt}</dd>
      </div>
    </dl>
  );
}

/* ---------- Live AgentRun turn wrapper ---------- */

function ThreadTurn({ turn, onDone }: { turn: Turn; onDone: () => void }) {
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    if (turn.live) setReplay(1);
    // A turn plays once, when added live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <AgentRun
      title={turn.request}
      request={turn.request}
      steps={turn.steps}
      answer={turn.answer}
      replay={replay}
      onComplete={turn.live ? onDone : undefined}
      className="max-w-none!"
    />
  );
}
