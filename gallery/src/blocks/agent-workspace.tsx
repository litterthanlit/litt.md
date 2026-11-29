/**
 * FlatAgentWorkspace, a Flat block (skills/litt-md/taste/litt-principles.md, Flat): an end-to-end agent workspace
 * composing PromptBox, AgentShapes, ToolUse, AgentDiff, AgentTimeline, ToolConnectors, and AgentUsage on one calm grey
 * ground.
 *
 * - One run, one story. A run is a script (RUN): each step names its timeline entry, its mark and sentence, the tools it
 *   calls and the tokens it spends. Every panel reads the same step, so the status, the tool calls, the timeline and the
 *   usage always agree. The tools are the connectors switched on when the run starts, kept with the run, so a switch
 *   flipped later changes the next run, never one already done. The diff is the run's last product: it fills in as the
 *   Edit step writes each file, and Apply is offered only once the run is done; Apply finishes the timeline.
 * - Nothing moves under your hand. The status paper keeps one height whether it shows the run or its summary (both are
 *   drawn in one cell, the hidden one inert), and the prompt sits right under it, above everything that grows.
 * - One dress code. Every paper is white on the grey ground with the same padding and a title with one quiet count. The
 *   ink means one thing, what is happening now (the running call, the current step, the run's own mark), besides the
 *   one action waiting on you (Apply) and the fills that say how far (progress, usage). Only one detail opens by
 *   default, the first file of the diff.
 * - Zero fake window chrome, zero status dots, zero multi-hue clutter. Needs data-material="flat" on <html>.
 */
import { useEffect, useRef, useState } from "react";
import { AgentDiff, type AgentDiffFile } from "@/components/agent-diff";
import { AgentShapes, type AgentShapePhase } from "@/components/agent-shapes";
import { AgentTimeline, type AgentTimelineStep } from "@/components/agent-timeline";
import { AgentUsage, type UsageWindow } from "@/components/agent-usage";
import { PromptBox, type PromptContextChip, type PromptModelOption } from "@/components/prompt-box";
import { ToolConnectors, type ToolConnectorItem } from "@/components/tool-connectors";
import { ToolUse, type ToolBrand, type ToolUseItem } from "@/components/tool-use";
import { RetryIcon, StopIcon } from "@/components/icons";

const MODELS: PromptModelOption[] = [
  { value: "sonnet", label: "Sonnet" },
  { value: "opus", label: "Opus" },
];

const DEFAULT_PROMPT = "Rebuild AgentShapes in pure 2D Flat marks and verify dark mode";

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

const TOOL_SPECS: Record<string, { brand: ToolBrand; tool: string; action: string; meta: string; detail: string }> = {
  figma: {
    brand: "figma",
    tool: "Figma",
    action: "Read Flat token frames",
    meta: "0.4s",
    detail: "radius.surface: 16px\ncolors: --fg (ink), --block (grey)\nzero 3D shading",
  },
  github: {
    brand: "github",
    tool: "GitHub",
    action: "Compare branch against main",
    meta: "0.9s",
    detail: "branch: flat-agent-workspace\nfiles: 3 modified (+63 -21)",
  },
  linear: {
    brand: "linear",
    tool: "Linear",
    action: "Link the patch to LIN-48",
    meta: "0.3s",
    detail: "issue: LIN-48 Pure 2D Flat shapes\nstate: In Review",
  },
  slack: {
    brand: "slack",
    tool: "Slack",
    action: "Post preview to #design-reviews",
    meta: "0.5s",
    detail: "channel: #design-reviews\nattachments: light + dark frames",
  },
};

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

type RunStep = {
  id: string;
  /** The timeline's heading and its line under it. */
  title: string;
  summary: string;
  detail: string;
  /** How long it took, once done. */
  took: string;
  /** The run's mark and sentence while this step is the current one. */
  phase: AgentShapePhase;
  label: string;
  /** The connectors this step calls, of those switched on when the run started. */
  tools: string[];
  /** Thousands of tokens it spends. */
  tokens: number;
};

/** One run, start to finish. Every panel reads its current step from this list. */
const RUN: RunStep[] = [
  {
    id: "inspect",
    title: "Inspect Flat tokens",
    summary: "Read the token frames and the issue",
    detail: "Checked Flat v1.22 paper, ink and block contrast tokens across light and dark.",
    took: "0.7s",
    phase: "searching",
    label: "Inspecting Flat tokens and frames",
    tools: ["figma", "linear"],
    tokens: 3,
  },
  {
    id: "build",
    title: "Edit components",
    summary: "3 files touched (+63 -21)",
    detail: "Rewrote all 8 AgentShapes marks into pure 2D pills and tiles; sharpened WorkingLoader.",
    took: "1.6s",
    phase: "building",
    label: "Rebuilding the 2D marks",
    tools: ["github"],
    tokens: 4,
  },
  {
    id: "verify",
    title: "Verify screenshots",
    summary: "Light, dark, 390px & 320px",
    detail: "0px horizontal overflow, 1.0x tile scale, zero flat-words or lint failures.",
    took: "1.1s",
    phase: "running",
    label: "Verifying light, dark and 390px",
    tools: [],
    tokens: 2,
  },
  {
    id: "share",
    title: "Write the summary",
    summary: "A note for review",
    detail: "Summed up the patch and shared light and dark frames for review.",
    took: "0.6s",
    phase: "writing",
    label: "Summarizing the patch for review",
    tools: ["slack"],
    tokens: 1,
  },
];

/** How long each step of the scripted run takes. A demo's pace, not an animation. */
const STEP_MS = 1150;
/** The 5h window's tokens before any run, and its cap, in thousands. */
const BASE_5H = 84;
const CAP_5H = 200;
const BASE_WEEK = 612;
const CAP_WEEK = 900;

const connectedAtStart = () => CONNECTORS.filter((c) => c.connected).map((c) => c.id);

export type FlatAgentWorkspaceProps = {
  /** Start mid-run or settled on a completed run. Default false (settled and ready to inspect or replay). */
  autoRun?: boolean;
  className?: string;
};

/** Flat's end-to-end agent workspace: PromptBox, pure 2D AgentShapes, ToolUse, AgentDiff, AgentTimeline, ToolConnectors, and AgentUsage. */
export function FlatAgentWorkspace({ autoRun = false, className = "" }: FlatAgentWorkspaceProps) {
  const [prompt, setPrompt] = useState("");
  const [activePrompt, setActivePrompt] = useState(DEFAULT_PROMPT);
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<PromptContextChip[]>(INITIAL_CHIPS);
  const [connectedIds, setConnectedIds] = useState<string[]>(connectedAtStart);

  /* The run: its step (0..RUN.length-1 while it runs, RUN.length once done), whether it runs or was stopped, and the
     connectors it took with it when it started. It opens settled on one finished run. */
  const [stage, setStage] = useState(autoRun ? 0 : RUN.length);
  const [running, setRunning] = useState(autoRun);
  const [stopped, setStopped] = useState(false);
  const [runTools, setRunTools] = useState<string[]>(connectedAtStart);
  const [applied, setApplied] = useState(false);
  /* Thousands of tokens spent before this run, and runs finished so far (the first is the one it opens on). */
  const [spentBefore, setSpentBefore] = useState(0);
  const [usageWindow, setUsageWindow] = useState("5h");
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const startRun = (nextPrompt: string) => {
    clearTimers();
    /* What this run spent so far stays spent. */
    setSpentBefore((before) => before + spentIn(stage, running || stopped));
    setActivePrompt(nextPrompt);
    setRunTools(connectedIds);
    setApplied(false);
    setStopped(false);
    setRunning(true);
    setStage(0);
    RUN.forEach((_, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setStage(i + 1);
          if (i + 1 === RUN.length) setRunning(false);
        }, (i + 1) * STEP_MS),
      );
    });
  };

  useEffect(() => {
    if (autoRun) startRun(DEFAULT_PROMPT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  const stopRun = () => {
    clearTimers();
    setRunning(false);
    setStopped(true);
  };

  const done = stage >= RUN.length;
  const modelLabel = MODELS.find((m) => m.value === model)?.label ?? model;
  const current = RUN[Math.min(stage, RUN.length - 1)]!;

  /* The tool calls: each step's tools that were on when the run started, in the run's order. */
  const toolItems: ToolUseItem[] = RUN.flatMap((step, i) =>
    step.tools
      .filter((id) => runTools.includes(id))
      .map((id) => {
        const spec = TOOL_SPECS[id]!;
        const status: ToolUseItem["status"] = i < stage ? "done" : i === stage && running ? "running" : "queued";
        return {
          id,
          brand: spec.brand,
          tool: spec.tool,
          action: spec.action,
          status,
          meta: status === "done" ? spec.meta : i === stage && stopped ? "Stopped" : undefined,
          detail: spec.detail,
        };
      }),
  );

  /* The timeline: the run's steps, then the one that waits on you. */
  const timelineSteps: AgentTimelineStep[] = [
    ...RUN.map((step, i): AgentTimelineStep => {
      const status = i < stage ? "done" : i === stage && running ? "active" : "pending";
      return {
        id: step.id,
        title: step.title,
        summary: step.summary,
        status,
        time: status === "done" ? step.took : status === "active" ? "Now" : i === stage && stopped ? "Stopped" : undefined,
        detail: step.detail,
      };
    }),
    {
      id: "apply",
      title: applied ? "Patch applied" : "Review & apply patch",
      summary: applied ? "Ready for a pull request" : done ? "Waiting for your Apply" : "After the run",
      status: applied ? "done" : done ? "active" : "pending",
      time: applied ? "Done" : done ? "Now" : undefined,
      detail: applied ? "All 3 file hunks applied cleanly to the branch." : "Read the hunks in File changes and press Apply.",
    },
  ];

  /* The diff fills in as the Edit step writes each file; Apply comes once the run is done. */
  const buildAt = RUN.findIndex((s) => s.id === "build");
  const written = stage > buildAt ? PATCH_FILES.length : stage === buildAt && (running || stopped) ? 1 : 0;
  const files = PATCH_FILES.slice(0, written);

  /* Usage counts what this run spends as it spends it. */
  const spent = spentBefore + spentIn(stage, running || stopped);
  const used5h = BASE_5H + spent;
  const usedWeek = BASE_WEEK + spent;
  const usageWindows: UsageWindow[] = [
    {
      id: "5h",
      label: "5h",
      usedPct: Math.min(100, (used5h / CAP_5H) * 100),
      summary: `${used5h}k of ${CAP_5H}k tokens`,
      reset: "Resets in 2h 14m",
      items: [
        { label: "Coding", amount: `${Math.round(used5h * 0.58)}k`, share: 58 },
        { label: "Tool calls", amount: `${Math.round(used5h * 0.26)}k`, share: 26 },
        { label: "Search", amount: `${Math.round(used5h * 0.16)}k`, share: 16 },
      ],
    },
    {
      id: "week",
      label: "Week",
      usedPct: Math.min(100, (usedWeek / CAP_WEEK) * 100),
      summary: `${usedWeek}k of ${CAP_WEEK}k tokens`,
      reset: "Resets Mon 00:00",
      items: [
        { label: "Coding", amount: `${Math.round(usedWeek * 0.6)}k`, share: 60 },
        { label: "Tool calls", amount: `${Math.round(usedWeek * 0.25)}k`, share: 25 },
        { label: "Search", amount: `${Math.round(usedWeek * 0.15)}k`, share: 15 },
      ],
    },
  ];

  /* The run in figures, along the foot of its summary: what it did, as the panels below show it. */
  const facts = [
    `${Math.min(stage, RUN.length)} of ${RUN.length} steps`,
    `${toolItems.filter((t) => t.status === "done").length} tool calls`,
    `${files.length} ${files.length === 1 ? "file" : "files"}`,
    `${spentIn(stage, true)}k tokens`,
  ];
  const timelineMeta = running ? `Step ${stage + 1} of ${RUN.length}` : stopped ? "Stopped" : applied ? "Done" : "Your turn";

  const summary = applied
    ? "Patch applied cleanly across 3 files. Every check and the 390px and 320px frames passed with zero overflow."
    : stopped
      ? `Stopped at “${current.title}”. Nothing was applied; replay the run or ask for another pass.`
      : "Finished inspecting tokens, rebuilding the 2D Flat marks and verifying dark mode. Review the file changes and apply them.";

  return (
    <div className={"grid w-full min-w-0 grid-cols-1 gap-4 " + className}>
      {/* Minimal workspace header straight on the grey ground */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <p className="text-body font-title text-fg">litt.md</p>
          <span className="truncate rounded-pill bg-surface-1 px-3 py-1 font-mono text-caption font-normal text-fg-muted">
            flat-agent-workspace
          </span>
        </div>

        <button
          type="button"
          onClick={() => (running ? stopRun() : startRun(activePrompt))}
          className="litt-target relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill bg-surface-1 px-3.5 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-litt hover:bg-block motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
        >
          {running ? <StopIcon size={13} /> : <RetryIcon size={13} />}
          {running ? "Stop run" : "Replay run"}
        </button>
      </div>

      {/* Main two-column workspace: the run on the left, its record on the right */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {/* The run's status: the live mark while it runs, its summary after. Both share one cell, so the paper keeps
              its height and nothing under it moves when a run starts or ends. */}
          <div className="grid min-w-0 grid-cols-1 *:col-start-1 *:row-start-1">
            <div inert={!running} aria-hidden={!running} className={"grid min-w-0 " + (running ? "" : "invisible")}>
              <AgentShapes
                phase={current.phase}
                label={current.label}
                step={Math.min(stage + 1, RUN.length)}
                steps={RUN.length}
                paused={!running}
                className="max-w-none!"
              />
            </div>
            <section
              aria-label="Latest run"
              inert={running}
              aria-hidden={running}
              data-part="paper"
              className={
                "litt-paper grid grid-cols-1 content-between gap-4 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border " +
                (running ? "invisible" : "")
              }
            >
              <div className="grid min-w-0 gap-2">
                <div className="flex min-w-0 items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate text-body font-title text-fg">{activePrompt}</p>
                  <span className="shrink-0 text-caption font-normal text-fg-muted">{modelLabel}</span>
                </div>
                <p className="text-small text-fg-muted">{summary}</p>
              </div>
              <ul aria-label="This run" className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-caption font-normal text-fg-muted tabular-nums">
                {facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </section>
          </div>

          <PromptBox
            value={prompt}
            onValueChange={setPrompt}
            placeholder="Ask the agent for another pass..."
            models={MODELS}
            model={model}
            onModelChange={setModel}
            context={chips}
            onRemoveContext={(id) => setChips((prev) => prev.filter((c) => c.id !== id))}
            running={running}
            status={running ? `Running on ${modelLabel}` : undefined}
            onSubmit={(text) => {
              setPrompt("");
              startRun(text);
            }}
            onStop={stopRun}
            className="max-w-none!"
          />

          {toolItems.length > 0 && <ToolUse title="Using tools" items={toolItems} defaultOpenId={null} className="max-w-none!" />}

          {files.length > 0 && (
            <AgentDiff
              title="File changes"
              files={files}
              defaultOpenId="shapes"
              applied={applied}
              onApply={done ? () => setApplied(true) : undefined}
              onRevert={done ? () => setApplied(false) : undefined}
              className="max-w-none!"
            />
          )}
        </div>

        {/* The run's record: timeline, the connectors the next run will use, usage */}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <AgentTimeline title="Run timeline" meta={timelineMeta} steps={timelineSteps} defaultOpenId={null} className="max-w-none!" />

          <ToolConnectors
            title="Connectors"
            items={CONNECTORS}
            connectedIds={connectedIds}
            onConnectedChange={setConnectedIds}
            className="max-w-none!"
          />

          <AgentUsage
            compact
            title="Usage"
            windows={usageWindows}
            windowId={usageWindow}
            onWindowChange={setUsageWindow}
            className="max-w-none!"
          />
        </div>
      </div>
    </div>
  );
}

/** Thousands of tokens a run has spent at `stage`: every step before it, all of them once done. A run that never began spent nothing. */
function spentIn(stage: number, began: boolean): number {
  if (!began && stage < RUN.length) return 0;
  return RUN.slice(0, stage).reduce((sum, s) => sum + s.tokens, 0);
}

