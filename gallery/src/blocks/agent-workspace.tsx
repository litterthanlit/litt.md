/**
 * FlatAgentWorkspace, a Flat block (skills/litt-md/taste/litt-principles.md, Flat): an agent workspace laid out as an
 * app, not a board of cards. Three regions on the grey ground:
 *
 * - Sessions, at the left on the ground itself: the project, New session and every session as a row (the open one in
 *   a white pill), with Usage at the foot. A session is real: it keeps its own thread, and picking one shows it.
 * - The thread, in the middle, one white sheet that scrolls: each prompt is a turn (its own paper melts into the sheet) (AgentRun: your request in a grey bubble, the agent thinking, the
 *   steps it ran folded into "Thought for", its answer streaming in), scrolled to the newest, with the composer
 *   (PromptBox) pinned under it. Sending a prompt adds a turn and plays it; while it plays the composer says so and waits.
 * - What the agent made, at the right: Changes (AgentDiff: the session's latest files, Apply and Revert once its turn has
 *   finished) and Tools (ToolConnectors). The tools a turn calls are the connectors that are on when it is sent, so a
 *   switch changes the next turn, never one already told.
 *
 * On a laptop the regions sit side by side in one window of a fixed height, each scrolling on its own; on a phone they
 * stack (the thread and its composer first) and the page scrolls. Nothing is cast and nothing is outlined; the ink is the
 * open session's text, the one action waiting on you (Apply, Send) and what is happening now.
 * Needs data-material="flat" on <html>.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AgentDiff, type AgentDiffFile } from "@/components/agent-diff";
import { AgentRun, type AgentRunStep } from "@/components/agent-run";
import { AgentUsage, type UsageWindow } from "@/components/agent-usage";
import { PlusIcon } from "@/components/icons";
import { PromptBox, type PromptContextChip, type PromptModelOption } from "@/components/prompt-box";
import { Segmented } from "@/components/segmented";
import { ToolConnectors, type ToolConnectorItem } from "@/components/tool-connectors";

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
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews", connected: false },
];

/** A turn's steps, in order. A step with a tool runs only when that connector was on as the turn was sent. */
const PLAN: (AgentRunStep & { tool?: string })[] = [
  { id: "figma", tool: "figma", label: "Read the token frames in Figma", detail: "12 tokens", duration: "0.6s" },
  { id: "linear", tool: "linear", label: "Open LIN-48 in Linear", detail: "In review", duration: "0.4s" },
  { id: "edit", label: "Edit 3 components", detail: "+63 −21", duration: "1.2s" },
  { id: "github", tool: "github", label: "Compare the branch on GitHub", detail: "3 files", duration: "0.6s" },
  { id: "check", label: "Check light, dark and 320px", detail: "0 issues", duration: "0.9s" },
  { id: "slack", tool: "slack", label: "Post the preview to Slack", detail: "#design-reviews", duration: "0.5s" },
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
      { type: "ctx", text: "const INK = \"var(--fg)\";" },
      { type: "del", text: "const ISOMETRIC = \"rotateX(-35.26deg) rotateY(45deg)\";" },
      { type: "add", text: "const BLOCK = \"var(--block)\"; // pure 2D Flat two-tone" },
    ],
  },
  {
    id: "loader",
    path: "components/working-loader.tsx",
    added: 12,
    removed: 4,
    lines: [
      { type: "del", text: "<svg viewBox=\"0 0 40 40\" strokeWidth={5}>" },
      { type: "add", text: "<svg viewBox=\"0 0 40 40\" strokeWidth={6}>" },
    ],
  },
  {
    id: "takes",
    path: "play-object/takes.ts",
    added: 3,
    removed: 3,
    lines: [
      { type: "ctx", text: "flat: [" },
      { type: "add", text: "  \"prompt-box\", \"tool-connectors\", \"agent-diff\"," },
    ],
  },
];

const ANSWER =
  "I rebuilt the eight marks as flat 2D pills and tiles and checked them in light, dark and at 320px. Three files changed: review them in Changes and apply them when they look right.";

type Turn = { id: string; request: string; steps: AgentRunStep[]; answer: string; live: boolean };
type Session = { id: string; title: string; when: string; turns: Turn[]; files: AgentDiffFile[]; applied: boolean };

const ON_AT_START = CONNECTORS.filter((c) => c.connected).map((c) => c.id);

const SESSIONS: Session[] = [
  {
    id: "shapes",
    title: "Rebuild AgentShapes in 2D",
    when: "Now",
    turns: [
      {
        id: "t1",
        request: "Rebuild AgentShapes in pure 2D Flat marks and verify dark mode",
        steps: stepsFor(ON_AT_START),
        answer: ANSWER,
        live: false,
      },
    ],
    files: PATCH_FILES,
    applied: false,
  },
  {
    id: "usage",
    title: "Compact Usage for the rail",
    when: "2h",
    turns: [
      {
        id: "u1",
        request: "Give AgentUsage a compact mode for a narrow rail",
        steps: [
          { id: "read", label: "Read agent-usage.tsx", detail: "212 lines", duration: "0.5s" },
          { id: "edit", label: "Add the compact layout", detail: "+48 −9", duration: "1.1s" },
          { id: "check", label: "Check it at 352px", detail: "0 issues", duration: "0.7s" },
        ],
        answer: "Compact Usage shows the figure, one bar and the reset on a single line. It fits a 352px rail.",
        live: false,
      },
    ],
    files: [],
    applied: true,
  },
  {
    id: "gaps",
    title: "Fix the gaps between rows",
    when: "Yesterday",
    turns: [
      {
        id: "g1",
        request: "A pointer between two rows lands on neither. Close the gaps",
        steps: [
          { id: "find", label: "Find rows with a gap between them", detail: "4 lists", duration: "0.8s" },
          { id: "edit", label: "Grow each row into the gap", detail: "+12 −12", duration: "0.9s" },
        ],
        answer: "Each row now reaches the next, so the hover never flickers between them.",
        live: false,
      },
    ],
    files: [],
    applied: true,
  },
];

/** Tokens, in thousands: the 5h window before this visit, its cap, and what one turn spends. */
const USED_5H = 84;
const CAP_5H = 200;
const USED_WEEK = 612;
const CAP_WEEK = 900;
const TURN_TOKENS = 10;

export type FlatAgentWorkspaceProps = {
  className?: string;
};

/** Flat's agent workspace: sessions, a thread of AgentRun turns over PromptBox, and the session's Changes and Tools. */
export function FlatAgentWorkspace({ className = "" }: FlatAgentWorkspaceProps) {
  const [sessions, setSessions] = useState<Session[]>(SESSIONS);
  const [openId, setOpenId] = useState(SESSIONS[0]!.id);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<PromptContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(ON_AT_START);
  const [pane, setPane] = useState<"changes" | "tools">("changes");
  const [usageWindow, setUsageWindow] = useState("5h");
  const [turnsSent, setTurnsSent] = useState(0);
  const thread = useRef<HTMLDivElement>(null);

  const open = sessions.find((s) => s.id === openId)!;
  const running = open.turns.some((t) => t.live);
  const modelLabel = MODELS.find((m) => m.value === model)?.label ?? model;

  const update = (id: string, change: (s: Session) => Session) => setSessions((all) => all.map((s) => (s.id === id ? change(s) : s)));

  const send = (text: string) => {
    if (running || !text.trim()) return;
    const turn: Turn = { id: `t${Date.now()}`, request: text.trim(), steps: stepsFor(connectedIds), answer: ANSWER, live: true };
    update(openId, (s) => ({
      ...s,
      title: s.turns.length === 0 ? text.trim() : s.title,
      when: "Now",
      turns: [...s.turns, turn],
      applied: false,
    }));
    setPrompt("");
    setTurnsSent((n) => n + 1);
  };

  const finished = (sessionId: string, turnId: string) =>
    update(sessionId, (s) => ({ ...s, files: PATCH_FILES, turns: s.turns.map((t) => (t.id === turnId ? { ...t, live: false } : t)) }));

  const newSession = () => {
    const id = `s${Date.now()}`;
    setSessions((all) => [{ id, title: "New session", when: "Now", turns: [], files: [], applied: false }, ...all]);
    setOpenId(id);
    setPane("changes");
  };

  /* The thread keeps to its newest turn: on a new turn, and while one grows, as long as you are near the bottom. */
  const pinned = useRef(true);
  useLayoutEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
    pinned.current = true;
  }, [openId, open.turns.length]);
  useEffect(() => {
    const el = thread.current;
    const content = el?.firstElementChild;
    if (!el || !content) return;
    const onScroll = () => (pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48);
    const ro = new ResizeObserver(() => pinned.current && (el.scrollTop = el.scrollHeight));
    el.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(content);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  const spent = turnsSent * TURN_TOKENS;
  const usageWindows: UsageWindow[] = [
    {
      id: "5h",
      label: "5h",
      usedPct: Math.min(100, ((USED_5H + spent) / CAP_5H) * 100),
      summary: `${USED_5H + spent}k of ${CAP_5H}k tokens`,
      reset: "Resets in 2h 14m",
      items: [],
    },
    {
      id: "week",
      label: "Week",
      usedPct: Math.min(100, ((USED_WEEK + spent) / CAP_WEEK) * 100),
      summary: `${USED_WEEK + spent}k of ${CAP_WEEK}k tokens`,
      reset: "Resets Mon 00:00",
      items: [],
    },
  ];

  return (
    <div
      className={
        "grid w-full min-w-0 grid-cols-1 gap-4 lg:h-[46rem] lg:grid-cols-[13rem_minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)] " + className
      }
    >
      {/* Sessions, on the ground */}
      <nav aria-label="Sessions" className="order-3 grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-3 lg:order-none">
        <div className="flex min-w-0 items-center justify-between gap-2 px-2">
          <p className="truncate text-body font-title text-fg">litt.md</p>
          <button
            type="button"
            onClick={newSession}
            aria-label="New session"
            className="litt-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-pill bg-surface-1 text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-block motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
          >
            <PlusIcon size={14} />
          </button>
        </div>

        <ul className="grid min-h-0 content-start overflow-y-auto">
          {sessions.map((s) => {
            const current = s.id === openId;
            return (
              <li key={s.id} className="grid">
                <button
                  type="button"
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpenId(s.id)}
                  className={
                    "litt-target relative grid min-w-0 cursor-pointer gap-0.5 rounded-control px-3 py-2 text-left transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                    (current ? "bg-surface-1 forced-colors:border" : "hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]")
                  }
                >
                  <span className={"truncate text-small " + (current ? "font-title text-fg" : "text-fg-muted")}>{s.title}</span>
                  <span className="text-caption font-normal text-fg-subtle tabular-nums">
                    {s.turns.some((t) => t.live) ? "Working" : s.when}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <AgentUsage compact title="Usage" windows={usageWindows} windowId={usageWindow} onWindowChange={setUsageWindow} className="max-w-none!" />
      </nav>

      {/* The thread, with the composer pinned under it */}
      <section aria-label={open.title} className="order-1 grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto] gap-3 lg:order-none">
        <div
          ref={thread}
          data-part="paper"
          className="litt-paper min-h-60 overflow-y-auto overscroll-contain rounded-surface bg-surface-1 forced-colors:border lg:min-h-0"
        >
          <ol aria-label="Turns" className="grid content-start gap-3">
            {open.turns.length === 0 && (
              <li className="grid min-h-60 place-items-center px-6 text-center">
                <p className="max-w-[32ch] text-small text-fg-muted">Ask for a change below. Each turn shows what the agent read, ran and wrote.</p>
              </li>
            )}
            {open.turns.map((t) => (
              <li key={t.id} className="grid">
                <ThreadTurn turn={t} onDone={() => finished(open.id, t.id)} />
              </li>
            ))}
          </ol>
        </div>

        <PromptBox
          value={prompt}
          onValueChange={setPrompt}
          placeholder={running ? "The agent is working…" : open.turns.length ? "Ask for another pass…" : "What should the agent do?"}
          models={MODELS}
          model={model}
          onModelChange={setModel}
          context={chips}
          onRemoveContext={(id) => setChips((prev) => prev.filter((c) => c.id !== id))}
          status={running ? `Working on ${modelLabel}` : undefined}
          onSubmit={(text) => send(text)}
          className="max-w-none!"
        />
      </section>

      {/* What the agent made: Changes and Tools */}
      <aside aria-label="Changes and tools" className="order-2 grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-3 lg:order-none">
        <Segmented
          legend="Pane"
          value={pane}
          onValueChange={setPane}
          options={[
            { value: "changes", label: open.files.length && !running ? `Changes · ${open.files.length}` : "Changes" },
            { value: "tools", label: `Tools · ${connectedIds.length}` },
          ]}
          block
        />
        <div className="min-h-0 overflow-y-auto overscroll-contain rounded-surface">
          {pane === "tools" ? (
            <ToolConnectors title="Connectors" items={CONNECTORS} connectedIds={connectedIds} onConnectedChange={setConnectedIds} className="max-w-none!" />
          ) : open.files.length && !running ? (
            <AgentDiff
              title="File changes"
              files={open.files}
              defaultOpenId={open.files[0]?.id ?? null}
              applied={open.applied}
              onApply={() => update(open.id, (s) => ({ ...s, applied: true }))}
              onRevert={() => update(open.id, (s) => ({ ...s, applied: false }))}
              className="max-w-none!"
            />
          ) : (
            <div data-part="paper" className="litt-paper grid min-h-40 place-items-center rounded-surface bg-surface-1 p-5 text-center forced-colors:border">
              <p className="max-w-[28ch] text-small text-fg-muted">
                {running ? "The changes appear here when the turn finishes." : open.applied && open.turns.length ? "This session's changes are applied." : "No changes in this session yet."}
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

/** One turn of the thread. A live turn plays as soon as it is added (AgentRun's replay, which moves no focus). */
function ThreadTurn({ turn, onDone }: { turn: Turn; onDone: () => void }) {
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    if (turn.live) setReplay(1);
    // A turn plays once, when it is added live.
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
