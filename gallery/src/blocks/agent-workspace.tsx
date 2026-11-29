/**
 * FlatAgentWorkspace, a Flat block (skills/litt-md/taste/litt-principles.md, Flat): an end-to-end agent workspace
 * composing PromptBox, AgentShapes, ToolUse, AgentDiff, AgentTimeline, ToolConnectors, and AgentUsage on one calm grey
 * ground.
 *
 * - Ground, then paper, then part: white Flat papers (.litt-paper, rounded-surface, zero cast) sit directly on the
 *   grey ground in a two-column desktop grid that collapses cleanly to one column on narrow viewports.
 * - Live state across every panel: submitting any prompt in PromptBox (or pressing Replay run) steps AgentShapes
 *   through pure 2D Flat phases, walks AgentTimeline down its ink rail, lights up whichever tools are toggled on in
 *   ToolConnectors inside ToolUse, surfaces the monochrome AgentDiff ready to Apply or Revert, and rolls AgentUsage's
 *   allowance figure up as tokens are spent.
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
import { RetryIcon } from "@/components/icons";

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
    detail: "branch: flat-agent-workspace\nfiles: 3 modified (+69 -10)",
  },
  linear: {
    brand: "linear",
    tool: "Linear",
    action: "Link diff to LIN-48",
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

const PHASE_SCRIPT: { phase: AgentShapePhase; label: string }[] = [
  { phase: "searching", label: "Inspecting Flat tokens and frames" },
  { phase: "building", label: "Rebuilding 2D marks and diff" },
  { phase: "running", label: "Verifying light, dark and 390px" },
  { phase: "writing", label: "Summarizing patch for review" },
];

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
  const [connectedIds, setConnectedIds] = useState<string[]>(["figma", "github", "linear"]);

  /* stage: 0..3 while running, 4 when finished. */
  const [stage, setStage] = useState(autoRun ? 0 : 4);
  const [running, setRunning] = useState(autoRun);
  const [applied, setApplied] = useState(false);
  const [runsCompleted, setRunsCompleted] = useState(0);
  const [usageWindow, setUsageWindow] = useState("5h");
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const startRun = (nextPrompt: string) => {
    clearTimers();
    setActivePrompt(nextPrompt);
    setApplied(false);
    setRunning(true);
    setStage(0);

    [1, 2, 3].forEach((nextStage, idx) => {
      timers.current.push(window.setTimeout(() => setStage(nextStage), (idx + 1) * 1150));
    });
    timers.current.push(
      window.setTimeout(() => {
        setStage(4);
        setRunning(false);
        setRunsCompleted((c) => c + 1);
      }, 4 * 1150),
    );
  };

  useEffect(() => {
    if (autoRun) startRun(DEFAULT_PROMPT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  const stopRun = () => {
    clearTimers();
    setRunning(false);
  };

  const modelLabel = MODELS.find((m) => m.value === model)?.label ?? model;

  /* Tool calls reflect whichever integrations are switched ON in ToolConnectors. */
  const activeToolKeys = CONNECTORS.map((c) => c.id).filter((id) => connectedIds.includes(id));
  const toolKeys = activeToolKeys.length > 0 ? activeToolKeys : ["github"];
  const toolItems: ToolUseItem[] = toolKeys.map((id, idx) => {
    const spec = TOOL_SPECS[id] ?? TOOL_SPECS.github;
    const status =
      stage >= 4
        ? "done"
        : idx < stage
          ? "done"
          : idx === stage
            ? running
              ? "running"
              : "queued"
            : "queued";
    return {
      id,
      brand: spec.brand,
      tool: spec.tool,
      action: spec.action,
      status,
      meta: status === "done" ? spec.meta : undefined,
      detail: spec.detail,
    };
  });

  const timelineSteps: AgentTimelineStep[] = [
    {
      id: "inspect",
      title: "Inspect Flat tokens",
      summary: `${toolKeys.length} connected ${toolKeys.length === 1 ? "tool" : "tools"} active`,
      status: stage > 0 ? "done" : running ? "active" : "pending",
      time: stage > 0 ? "0.4s" : running ? "Now" : undefined,
      detail: "Checked Flat v1.22 paper, ink and block contrast tokens across light and dark.",
    },
    {
      id: "build",
      title: "Edit components",
      summary: "3 files touched (+63 -21)",
      status: stage > 1 ? "done" : stage === 1 && running ? "active" : "pending",
      time: stage > 1 ? "1.6s" : stage === 1 && running ? "Now" : undefined,
      detail: "Rewrote all 8 AgentShapes marks into pure 2D pills and tiles; sharpened WorkingLoader.",
    },
    {
      id: "verify",
      title: "Verify screenshots",
      summary: "Light, dark, 390px & 320px",
      status: stage > 2 ? "done" : stage === 2 && running ? "active" : "pending",
      time: stage > 2 ? "1.1s" : stage === 2 && running ? "Now" : undefined,
      detail: "0px horizontal overflow, 1.0x tile scale, zero flat-words or lint failures.",
    },
    {
      id: "apply",
      title: applied ? "Patch applied" : "Review & apply patch",
      summary: applied ? "Ready for pull request" : "Waiting for your Apply",
      status: applied ? "done" : stage >= 3 ? "active" : "pending",
      time: applied ? "Done" : stage >= 3 ? "Now" : undefined,
      detail: applied ? "All 3 file hunks applied cleanly to branch." : "Inspect hunks in Agent diff and press Apply.",
    },
  ];

  const extraPct5h = runsCompleted * 4;
  const extraPctWeek = runsCompleted * 2;
  const used5h = Math.min(96, 42 + extraPct5h);
  const usedWeek = Math.min(96, 68 + extraPctWeek);
  const usageWindows: UsageWindow[] = [
    {
      id: "5h",
      label: "5h",
      usedPct: used5h,
      summary: `${84 + runsCompleted * 8}k of 200k tokens`,
      reset: "Resets in 2h 14m",
      items: [
        { label: "Coding", amount: `${49 + runsCompleted * 5}k`, share: 58 },
        { label: "Tool calls", amount: `${22 + runsCompleted * 2}k`, share: 26 },
        { label: "Search", amount: `${13 + runsCompleted}k`, share: 16 },
      ],
    },
    {
      id: "week",
      label: "Week",
      usedPct: usedWeek,
      summary: `${612 + runsCompleted * 18}k of 900k tokens`,
      reset: "Resets Mon 00:00",
      items: [
        { label: "Coding", amount: `${368 + runsCompleted * 10}k`, share: 60 },
        { label: "Tool calls", amount: `${152 + runsCompleted * 5}k`, share: 25 },
        { label: "Search", amount: `${92 + runsCompleted * 3}k`, share: 15 },
      ],
    },
  ];

  const activePhase = PHASE_SCRIPT[Math.min(stage, PHASE_SCRIPT.length - 1)]!;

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
          <RetryIcon size={13} />
          {running ? "Stop run" : "Replay run"}
        </button>
      </div>

      {/* Main two-column workspace: left flow + right rail */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Left primary column */}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {running ? (
            <AgentShapes
              phase={activePhase.phase}
              label={activePhase.label}
              step={Math.min(stage + 1, 4)}
              steps={4}
              paused={!running}
              className="max-w-none!"
            />
          ) : (
            <section
              aria-label="Latest agent summary"
              data-part="paper"
              className="litt-paper grid grid-cols-1 gap-2 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border"
            >
              <div className="flex min-w-0 items-baseline justify-between gap-3">
                <p className="min-w-0 truncate text-body font-title text-fg">{activePrompt}</p>
                <span className="shrink-0 rounded-pill bg-block px-2.5 py-0.5 text-caption font-normal text-fg-muted">
                  {modelLabel}
                </span>
              </div>
              <p className="text-small text-fg-muted">
                {applied
                  ? "Patch applied cleanly across 3 files. Every check and 390px/320px reflow frame passed with zero overflow."
                  : "Finished inspecting tokens, rebuilding the 2D Flat marks, and verifying dark mode. Review the diff below or ask for another pass."}
              </p>
            </section>
          )}

          <ToolUse title="Using tools" items={toolItems} defaultOpenId={toolItems[0]?.id ?? null} className="max-w-none!" />

          <AgentDiff
            title="File changes"
            files={PATCH_FILES}
            defaultOpenId="shapes"
            applied={applied}
            onApply={() => setApplied(true)}
            onRevert={() => setApplied(false)}
            className="max-w-none!"
          />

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
        </div>

        {/* Right rail: timeline, connectors, usage */}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <AgentTimeline title="Run timeline" steps={timelineSteps} defaultOpenId="build" className="max-w-none!" />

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
