/**
 * FlatAgentWorkspace, a Flat block: a true full-bleed daily review and agent interface on pure white paper with a
 * whisper-soft left sidebar, generous whitespace, hairline structure, and zero heavy grey slabs or slapped-together
 * showcase cards.
 *
 * - Edge-to-edge sidebar (`bg-surface-2`, `border-r border-line`): quiet New chat, Home (live pending count),
 *   Connectors (live connected ratio), Pinned, Spaces, Recents, and workspace usage link at the foot.
 * - Home (default): pure white canvas (`bg-surface-1`) with generous top and side breathing room, a sticky left
 *   briefing column (greeting, live summary, synced review checklist) separated by wide air from a column of crisp
 *   pure-white action cards (inline editable email reply, expandable monochrome code diff, Linear triage update,
 *   inline editable Slack reply, and suggested weekly automation). Only the active card's primary action takes the
 *   ink fill; Snooze opens Flat's floating Menu, every action confirms in a Flat ink Toast with Undo, and Discuss
 *   opens that item directly in Chat.
 * - Chat: one continuous pure-white conversation canvas with borderless streamed assistant turns, inline collapsible
 *   reasoning steps, an inline hairline file diff when files changed, and a crisp pinned composer.
 * - Connectors & Usage: one calm pure-white settings document pairing a divided app list (monochrome ToolLogo +
 *   tactile Switch) with a clean Usage section (RollingNumber + Segmented period switch + thin monochrome bar).
 *
 * Needs data-material="flat" on <html>.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { AgentDiffFile } from "@/components/agent-diff";
import type { AgentRunStep } from "@/components/agent-run";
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
  SidebarIcon,
  StopIcon,
  XIcon,
  ZapIcon,
} from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { RollingNumber } from "@/components/rolling-number";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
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
  { id: "figma", brand: "figma", name: "Figma", scope: "Read frame tokens and component specs", connected: true },
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/litt.md · pull requests and diffs", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Issues, launch triage and assignments", connected: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Launch notes, meeting prep and FAQs", connected: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-evals and #launch-spring", connected: false },
];

const ON_AT_START = CONNECTORS.filter((c) => c.connected).map((c) => c.id);

const PLAN: (AgentRunStep & { tool?: string })[] = [
  { id: "figma", tool: "figma", label: "Read token frames in Figma", detail: "12 tokens", duration: "0.5s" },
  { id: "linear", tool: "linear", label: "Check LIN-422 in Linear", detail: "In progress", duration: "0.4s" },
  { id: "edit", label: "Edit 3 components", detail: "+63 −21", duration: "0.9s" },
  { id: "github", tool: "github", label: "Compare branch on GitHub", detail: "3 files", duration: "0.5s" },
  { id: "notion", tool: "notion", label: "Check launch notes in Notion", detail: "Updated", duration: "0.4s" },
  { id: "check", label: "Verify light, dark and 320px", detail: "0 issues", duration: "0.7s" },
  { id: "slack", tool: "slack", label: "Draft update for #design-evals", detail: "Ready", duration: "0.4s" },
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
  "I checked your connected apps and prepared the updated changes. Three files were modified — expand any file below to review the diff, then apply when it looks right.";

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
  to?: string;
  cc?: string;
  subject?: string;
  draftBody?: string;
  files?: AgentDiffFile[];
  issueKey?: string;
  issueTitle?: string;
  issueFields?: IssueField[];
  issueComment?: string;
  channel?: string;
  contextLine?: string;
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
    actionLabel: "Send",
    doneMessage: "Sent reply to priya@northwind.io",
    status: "pending",
    to: "priya@northwind.io",
    cc: "dana@litt.design",
    subject: "Re: Follow up questions from yesterday's demo",
    draftBody:
      "Hi Priya,\n\nThanks for the great questions. Quick answers:\n\n1. SSO: Okta SAML 2.0 with SCIM provisioning is included on Business.\n2. Retention: Audit logs stay for 90 days and can be exported anytime.\n3. Pricing: Starts at $180/mo for 10 seats, billed monthly or annually.\n\nHappy to jump on a 20-minute call with your systems lead before Friday.\n\nBest,\nNick",
  },
  {
    id: "launch-triage",
    kind: "issue",
    source: "linear",
    sourceTag: "LIN-422",
    title: "Two launch decisions are blocking Thursday's review",
    actionLabel: "Apply changes",
    doneMessage: "Updated LIN-422 and assigned to Dana Kim",
    status: "pending",
    issueKey: "LIN-422",
    issueTitle: "Pricing page for spring launch",
    issueFields: [
      { label: "Assignee", before: "Unassigned", after: "Dana Kim" },
      { label: "Due", before: "None", after: "Thu, May 12" },
      { label: "Status", before: "Triage", after: "In progress" },
      { label: "Priority", before: "No priority", after: "High" },
    ],
    issueComment:
      "Assigning to Dana per #launch-spring: beta opens to 50 teams and expands weekly as Priya proposed; we'll confirm in Thursday's review.",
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
      "Summary so far:\n- Accuracy fell from 89% to 85% on Nov 5 after PR #3841 merged.\n- Ravi reproduced the dip on a clean branch; likely prompt-cache drift.\n\nSuggest holding the rollout until Priya confirms the eval set diff.",
  },
  {
    id: "shapes-diff",
    kind: "diff",
    source: "github",
    sourceTag: "PR #188",
    title: "AgentShapes 2D rewrite is ready to apply",
    actionLabel: "Apply patch",
    doneMessage: "Applied 3 file changes to AgentShapes",
    status: "pending",
    files: PATCH_FILES,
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
  group: "pinned" | "space" | "recent";
  turns: Turn[];
  files: AgentDiffFile[];
  applied: boolean;
};

const INITIAL_THREADS: Thread[] = [
  {
    id: "spring-launch",
    title: "Spring launch plan",
    group: "pinned",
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
          "Two items block Thursday's review: LIN-422 (pricing page owner and due date) and the eval accuracy dip in #design-evals. Both are queued on Home with ready drafts.",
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
    turns: [
      {
        id: "wp-1",
        request: "What needs my sign-off before Friday?",
        steps: [
          { id: "mail", label: "Scan customer threads", detail: "1 waiting", duration: "0.4s" },
          { id: "gh", label: "Check PR reviews assigned to you", detail: "1 ready", duration: "0.5s" },
        ],
        answer:
          "1) Reply to Priya at Northwind on SSO and pricing. 2) Apply the LIN-422 assignment to Dana. 3) Review the 2D AgentShapes rewrite in PR #188.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "space-design",
    title: "Design systems",
    group: "space",
    turns: [
      {
        id: "sd-1",
        request: "Summarize what changed in Flat this week",
        steps: [
          { id: "fig", label: "Inspect token frames in Figma", detail: "12 tokens", duration: "0.5s" },
          { id: "gh", label: "Read merged PRs on GitHub", detail: "4 PRs", duration: "0.5s" },
        ],
        answer:
          "Four updates landed: pure 2D marks in AgentShapes, the monochrome diff review pattern, the PromptBox composer, and the daily review workspace.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "space-customers",
    title: "Customers",
    group: "space",
    turns: [
      {
        id: "sc-1",
        request: "Which pilot teams are waiting on a reply?",
        steps: [{ id: "mail", label: "Check open pilot threads", detail: "1 waiting", duration: "0.4s" }],
        answer:
          "Northwind is waiting on answers to three questions from yesterday's demo (SSO, retention, and Business pricing). A draft reply is ready on Home.",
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
    turns: [
      {
        id: "t1",
        request: "Rebuild AgentShapes in pure 2D Flat marks and verify dark mode",
        steps: stepsFor(ON_AT_START),
        answer:
          "I rebuilt the eight marks as flat 2D shapes and checked them in light, dark and at 320px. Three files changed — review the diff below and apply when it looks right.",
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
    turns: [
      {
        id: "nf-1",
        request: "Draft answers to Priya's three questions on SSO, audit logs, and pricing",
        steps: [
          { id: "not", label: "Check security FAQ in Notion", detail: "Okta SAML 2.0", duration: "0.5s" },
          { id: "draft", label: "Write concise email reply", detail: "84 words", duration: "0.6s" },
        ],
        answer:
          "Drafted a reply to priya@northwind.io with Dana on Cc. You can edit and send it directly from Home.",
        live: false,
      },
    ],
    files: [],
    applied: false,
  },
  {
    id: "pricing-launch",
    title: "Pricing page for launch",
    group: "recent",
    turns: [
      {
        id: "pl-1",
        request: "Prepare the LIN-422 triage update for Dana",
        steps: [{ id: "lin", label: "Read LIN-422 in Linear", detail: "Triage", duration: "0.4s" }],
        answer: "Queued the assignee, due date, status, and priority changes for LIN-422 on Home.",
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

const WORD_MS = 28;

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
  /** Quiet utility actions rendered in the top-right corner of the main white canvas (e.g. Home/Flat link and theme toggle). */
  topActions?: ReactNode;
  className?: string;
};

/**
 * Full-bleed Flat agent interface: whisper-soft left sidebar, vast pure-white workspace canvas, sticky daily review
 * briefing synced to crisp bordered white action cards, continuous Chat thread, and calm Connectors & Usage settings.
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
  const [chips, setChips] = useState<ContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(ON_AT_START);
  const [usageWindow, setUsageWindow] = useState("5h");
  const [turnsSent, setTurnsSent] = useState(0);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const composerInputId = useId();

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
        turns: [
          {
            id: `seed-${item.id}`,
            request: `Walk me through "${item.title}" before I act on it.`,
            steps: stepsFor(connectedIds).slice(0, 3),
            answer:
              item.kind === "email"
                ? "Priya emailed right after yesterday's demo asking about Okta SSO, audit log retention, and Business pricing. Tell me if you want to adjust the tone or offer a different call window."
                : item.kind === "diff"
                  ? "Three files changed to remove the 3D rotation from AgentShapes and thicken WorkingLoader's stroke. Ask if you'd like any file reverted before applying."
                  : "I pulled the latest context from your connected apps and prepared the draft. Tell me what you'd like adjusted before I send it.",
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
      steps: stepsFor(connectedIds),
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
            { label: "Daily review", amount: "294k", share: "48%" },
            { label: "Code edits", amount: `${218 + spent}k`, share: "36%" },
            { label: "Drafting", amount: "100k", share: "16%" },
          ],
        }
      : {
          pct: usedPct5h,
          summary: `${USED_5H + spent}k of ${CAP_5H}k tokens`,
          reset: "Resets in 2h 14m",
          items: [
            { label: "Daily review", amount: "42k", share: "50%" },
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
      {/* Desktop full-height left sidebar: whisper-soft surface-2 with hairline edge */}
      {sidebarOpen && (
        <aside className="hidden min-w-0 border-r border-line bg-surface-2 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          {/* Top action row */}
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

          {/* Scrollable nav rail */}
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

          {/* Quiet pinned footer */}
          <div className="mt-auto border-t border-line px-3 py-2.5">
            <button
              type="button"
              onClick={() => setView({ kind: "connectors" })}
              className="litt-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1.5 text-left text-caption transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="truncate font-title text-fg-muted">litt.md</span>
              <span className="shrink-0 font-normal tabular-nums text-fg-subtle">{usedPct5h}% used</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main pure-white workspace canvas */}
      <div className="flex min-h-dvh min-w-0 flex-col bg-surface-1">
        {/* Top utility strip: ultra-quiet, edge-aligned */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-8">
          <div className="flex min-w-0 items-center gap-1.5">
            {/* Desktop sidebar re-open */}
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

            {/* Mobile compact nav (< lg) */}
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

          {topActions && <div className="flex shrink-0 items-center gap-2">{topActions}</div>}
        </div>

        {/* VIEW 1: HOME — AIRY TWO-COLUMN DAILY REVIEW ON PURE WHITE */}
        {view.kind === "home" && (
          <div className="mx-auto w-full max-w-[66rem] flex-1 px-6 pt-8 pb-24 sm:px-10 lg:px-14 lg:pt-14">
            <div className="grid min-w-0 grid-cols-1 items-start gap-12 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16 xl:gap-20">
              {/* Sticky left briefing column */}
              <section aria-label="Daily briefing" className="grid min-w-0 content-start lg:sticky lg:top-14">
                <Heading
                  tabIndex={headingAs === "h1" ? -1 : undefined}
                  className="text-h1 font-title text-balance text-fg outline-none"
                >
                  Good afternoon, Nick
                </Heading>

                <p className="mt-3 text-body leading-relaxed text-fg-muted">
                  {pendingReviews.length > 0 ? (
                    <>
                      I checked your connected apps.
                      <br />
                      <span className="tabular-nums text-fg">
                        {pendingReviews.length} {pendingReviews.length === 1 ? "thing is" : "things are"}
                      </span>{" "}
                      ready for your review.
                    </>
                  ) : (
                    "Everything from your connected apps is handled."
                  )}
                </p>

                {/* Quiet checklist — zero gaps between rows */}
                <ul aria-label="Review queue" className="mt-8 grid min-w-0">
                  {reviews.map((item) => {
                    const isActive =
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
                            "litt-target relative -mx-2.5 flex min-h-11 w-[calc(100%+1.25rem)] min-w-0 cursor-pointer items-start gap-3 rounded-[calc(var(--radius-surface)-8px)] px-2.5 py-2.5 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                            (isActive ? "bg-surface-2 text-fg" : "bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={
                              "mt-0.5 grid size-4 shrink-0 place-items-center " +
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

                {(snoozedReviews.length > 0 || doneReviews.length > 0 || pendingReviews.length < INITIAL_REVIEWS.length) && (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {snoozedReviews.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFilterMode((m) => (m === "snoozed" ? "pending" : "snoozed"))}
                        className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <ClockIcon size={12} />
                        <span className="tabular-nums">
                          {filterMode === "snoozed" ? "Back to review" : `${snoozedReviews.length} later`}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetReviews}
                      className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Reset review
                    </button>
                  </div>
                )}
              </section>

              {/* Right stream of crisp pure-white hairline cards */}
              <section aria-label="Items to review" className="grid min-w-0 content-start gap-6">
                {filterMode === "snoozed" && (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-small font-title text-fg">Snoozed for later</p>
                    <button
                      type="button"
                      onClick={() => setFilterMode("pending")}
                      className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                        aria-label={item.title}
                        className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg"
                      >
                        {/* Whisper-soft card header bar */}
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

                        {/* Pure white spacious interior */}
                        {!collapsed && (
                          <>
                            <div className="grid min-w-0 bg-surface-1 px-6 py-5">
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
                            </div>

                            {/* Quiet lightweight footer */}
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
                                    Move back to review
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => completeReview(item)}
                                    className={
                                      "litt-target relative inline-flex h-8 cursor-pointer items-center justify-center rounded-[calc(var(--radius-surface)-8px)] px-3.5 text-small font-title transition-[background-color,opacity,transform] duration-(--dur-instant) ease-litt motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                                      (isActive
                                        ? "bg-fg text-surface-1 hover:opacity-90"
                                        : "border border-line bg-surface-1 text-fg hover:bg-surface-2")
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

                {visibleReviews.length === 0 && (
                  <div className="grid min-h-64 place-items-center rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-10 text-center">
                    <div className="grid max-w-[34ch] justify-items-center gap-3">
                      <CheckIcon size={18} className="text-fg" />
                      <p className="text-body font-title text-fg">You&apos;re all caught up</p>
                      <p className="text-small text-fg-muted">
                        Every draft and update from your connected apps has been reviewed.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={resetReviews}
                          className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3.5 text-small font-title text-surface-1 transition-opacity duration-(--dur-instant) ease-litt hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          Reset review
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
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* VIEW 2: UNIFIED CONTINUOUS CHAT THREAD ON PURE WHITE */}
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
                Back to review
              </button>
            </div>

            <div className="grid flex-1 content-start gap-8 pb-10">
              {activeThread.turns.length === 0 ? (
                <div className="grid min-h-48 place-items-center py-12 text-center">
                  <p className="max-w-[38ch] text-body text-fg-muted">
                    Ask the agent to draft a reply, triage Linear issues, or update files. Your enabled apps in Connectors decide what it checks.
                  </p>
                </div>
              ) : (
                <ol aria-label="Conversation turns" className="grid min-w-0 gap-8">
                  {activeThread.turns.map((turn) => (
                    <li key={turn.id} className="grid min-w-0">
                      <ChatTurn turn={turn} onDone={() => finishTurn(activeThread.id, turn.id)} />
                    </li>
                  ))}
                </ol>
              )}

              {/* Inline hairline diff when this thread modified files */}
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

        {/* VIEW 3: UNIFIED CONNECTORS & USAGE DOCUMENT ON PURE WHITE */}
        {view.kind === "connectors" && (
          <section
            aria-label="Connectors and usage"
            className="mx-auto w-full max-w-[44rem] flex-1 px-6 pt-8 pb-24 sm:px-10 lg:pt-14"
          >
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-4 pb-8">
              <div className="grid gap-1.5">
                <Heading
                  tabIndex={headingAs === "h1" ? -1 : undefined}
                  className="text-h1 font-title text-fg outline-none"
                >
                  Connectors
                </Heading>
                <p className="text-body text-fg-muted">
                  Apps the agent checks for your daily review and uses during chat runs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView({ kind: "home" })}
                className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Back to review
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

            {/* Quiet Usage section directly on the same calm white document */}
            <div className="mt-14 grid gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-0.5">
                  <h2 className="text-body font-title text-fg">Usage</h2>
                  <p className="text-caption text-fg-muted tabular-nums">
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

function EmailCardBody({ item, onBodyChange }: { item: ReviewItem; onBodyChange: (next: string) => void }) {
  return (
    <div className="grid min-w-0">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3 text-caption text-fg-muted">
        <span>Reply</span>
        <span className="text-fg-subtle">Original</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3 text-small">
        <span className="text-fg">{item.to}</span>
        {item.cc && <span className="text-caption text-fg-muted">Cc: {item.cc}</span>}
      </div>

      <p className="border-b border-line py-3 text-small font-title text-fg">{item.subject}</p>

      <textarea
        aria-label={`Draft reply for ${item.subject}`}
        rows={12}
        value={item.draftBody ?? ""}
        onChange={(e) => onBodyChange(e.target.value)}
        className="w-full min-w-0 resize-none rounded-none bg-transparent pt-4 text-small leading-relaxed text-fg placeholder:text-fg-subtle focus:outline-none"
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
          <p className="text-caption font-normal text-fg-subtle">Comment</p>
          <p className="text-small leading-relaxed text-fg">{item.issueComment}</p>
        </div>
      )}
    </div>
  );
}

function SlackCardBody({ item, onBodyChange }: { item: ReviewItem; onBodyChange: (next: string) => void }) {
  return (
    <div className="grid min-w-0 gap-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3 text-caption text-fg-muted">
        <span className="font-title text-fg">{item.channel}</span>
        <span className="text-fg-subtle">Thread</span>
      </div>

      {item.contextLine && <p className="text-small text-fg-muted">{item.contextLine}</p>}

      <div className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 p-4">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-5 shrink-0 place-items-center rounded-pill bg-surface-2 text-caption font-title text-fg"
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

/* ---------- Seamless borderless Chat turn on pure white ---------- */

function ChatTurn({ turn, onDone }: { turn: Turn; onDone: () => void }) {
  const { reduced } = useMotionDial();
  const small = useTransition("responsive");
  const leave = useExit("responsive");
  const words = turn.answer.split(/(?<=\s)/);
  const totalSec = Math.max(1, Math.round(turn.steps.length * 0.8 + 1));

  const [open, setOpen] = useState(turn.live);
  const [revealed, setRevealed] = useState(turn.live ? 0 : turn.steps.length);
  const [doneSteps, setDoneSteps] = useState(turn.live ? 0 : turn.steps.length);
  const [streamed, setStreamed] = useState(turn.live ? 0 : words.length);
  const [working, setWorking] = useState(turn.live);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!turn.live) {
      setWorking(false);
      setRevealed(turn.steps.length);
      setDoneSteps(turn.steps.length);
      setStreamed(words.length);
      return;
    }
    if (reduced) {
      setWorking(false);
      setRevealed(turn.steps.length);
      setDoneSteps(turn.steps.length);
      setStreamed(words.length);
      setOpen(false);
      onDoneRef.current();
      return;
    }
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    let t = 500;
    turn.steps.forEach((_, idx) => {
      at(t, () => setRevealed(idx + 1));
      t += 450;
      at(t, () => setDoneSteps(idx + 1));
    });
    at(t + 200, () => {
      setWorking(false);
      setOpen(false);
    });
    t += 350;
    words.forEach((_, idx) => at(t + idx * WORD_MS, () => setStreamed(idx + 1)));
    at(t + words.length * WORD_MS, () => onDoneRef.current());
    return () => timers.forEach((id) => window.clearTimeout(id));
    // Play live turn once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.live, reduced]);

  const shownText = words.slice(0, streamed).join("");

  return (
    <div className="grid min-w-0 gap-4">
      <p className="ml-auto max-w-[82%] rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 px-4 py-2.5 text-body text-fg">
        {turn.request}
      </p>

      <div className="grid min-w-0 gap-2.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="litt-target relative -mx-2 inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-small text-fg-muted transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span>{working ? "Working through connected apps…" : `Thought for ${totalSec}s`}</span>
          <ChevronRightIcon
            size={13}
            className={"transition-transform duration-(--dur-instant) ease-litt " + (open ? "rotate-90" : "")}
          />
        </button>

        <AnimatePresence initial={false}>
          {open && revealed > 0 && (
            <motion.ol
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: small }}
              exit={reduced ? undefined : { opacity: 0, y: -4, transition: leave }}
              className="grid gap-1.5 border-l border-line pl-3.5 text-small"
            >
              {turn.steps.slice(0, revealed).map((step, idx) => {
                const finished = idx < doneSteps;
                return (
                  <li key={step.id} className="flex items-baseline justify-between gap-4">
                    <span className={finished ? "text-fg-muted" : "font-title text-fg"}>{step.label}</span>
                    <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{finished ? step.detail : "…"}</span>
                  </li>
                );
              })}
            </motion.ol>
          )}
        </AnimatePresence>

        {shownText && <p className="text-body leading-relaxed text-fg">{shownText}</p>}
      </div>
    </div>
  );
}
