/**
 * DeviceAgentWorkspace: a full-bleed Device multi-agent hardware console built from anodized aluminium plates,
 * black bezels, smoked LCD glass, recessed wells, 2px-skirt keys, hardware signal lamps, mechanical AgentIndicator,
 * TapeProgress reels, SevenSegment counters, Gauge context dial, and Web Audio tactile feedback.
 *
 * Rules (litt.md, Device):
 * - Plate, well, bezel, glass: every surface carries its Device `data-part` kind (`plate`, `well`, `bezel`, `lcd`,
 *   `chip`, `key`, `light`, `lettering`). Corners nest strictly on litt's scale (`rounded-surface` 8px around `p-1`
 *   4px padding and `rounded-control` 4px inside).
 * - Monochrome aluminium & black LCD glass with Device's three hardware signals only where they belong:
 *   red (`bg-signal`) in a lamp for RUN/FAULT, orange (`bg-accent`) in a lamp only when waiting on operator OK,
 *   and screen blue (`bg-select text-select-ink`) on the selected row inside LCD glass. Zero data hues, zero green,
 *   zero orange fills/borders/text.
 * - No motion and no sound on initial load (R4): mechanisms hold crisp rest states until a hand presses a key,
 *   selects a channel, flips a switch, or submits a command.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AgentDispatch } from "@/components/agent-dispatch";
import { AgentIndicator, type AgentPhase } from "@/components/agent-indicator";
import { Button } from "@/components/button";
import { Gauge } from "@/components/gauge";
import { CheckIcon, CopyIcon, PlayIcon, RetryIcon, StopIcon, TerminalIcon } from "@/components/icons";
import { SevenSegment } from "@/components/seven-segment";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { TapeProgress } from "@/components/tape-progress";
import { Toaster, toast } from "@/components/toast";
import { useMotionDial } from "@/motion";
import { useSound, type VoiceName } from "@/motion/sound";

type ViewMode = "console" | "logs" | "deck";
type ChStatus = "running" | "waiting" | "paused" | "fault";

type LcdLine = {
  id: string;
  tag: string;
  text: string;
  note: string;
};

type ConsoleChannel = {
  id: string;
  slot: string;
  name: string;
  status: ChStatus;
  phase: AgentPhase;
  task: string;
  target: string;
  level: number;
  progress: number;
  tokensK: number;
  timecode: string;
  lines: LcdLine[];
};

type LogEntry = {
  id: string;
  timecode: string;
  slot: string;
  channel: string;
  event: string;
  detail: string;
};

const INITIAL_CHANNELS: ConsoleChannel[] = [
  {
    id: "ch1",
    slot: "01",
    name: "Planner",
    status: "running",
    phase: "reasoning",
    task: "Map route graph · 14 files",
    target: "gallery/src/gallery/route.ts",
    level: 5,
    progress: 64,
    tokensK: 428,
    timecode: "00M 42S 11F",
    lines: [
      { id: "p1", tag: "DONE", text: "Scan world routes across 6 materials", note: "146 route entries verified in 0.4s" },
      { id: "p2", tag: "DONE", text: "Check full-bleed space boundaries", note: "Matched world-site.tsx contract" },
      { id: "p3", tag: "NEXT", text: "Wire Device workspace into WorldSwitcher", note: "Adds 1-click access from every world header" },
      { id: "p4", tag: "HOLD", text: "Verify 320px reflow on all views", note: "Queued after channel 02 write completes" },
      { id: "p5", tag: "HOLD", text: "Run registry lockfile cross-check", note: "Final step before PR handoff" },
    ],
  },
  {
    id: "ch2",
    slot: "02",
    name: "Coder",
    status: "waiting",
    phase: "writing",
    task: "Approve write: 2 files (+38 -11)",
    target: "gallery/src/worlds/device/button.tsx",
    level: 3,
    progress: 48,
    tokensK: 314,
    timecode: "00M 19S 04F",
    lines: [
      { id: "d1", tag: "FILE", text: "gallery/src/worlds/device/button.tsx", note: "2px key travel skirt & Web Audio trigger" },
      { id: "d2", tag: "CTX ", text: "  const { play } = useSound();", note: "Line 68 · unchanged context" },
      { id: "d3", tag: "REM ", text: "- if (!quiet && e.button === 0) play(\"key-down\");", note: "Old check skipped synthetic keyboard triggers" },
      { id: "d4", tag: "ADD ", text: "+ if (!quiet && !e.defaultPrevented && e.button === 0) play(\"key-down\");", note: "Guards cancelled pointer events cleanly" },
      { id: "d5", tag: "ADD ", text: "+ if (!quiet && !e.repeat && (e.key === \"Enter\" || e.key === \" \")) play(\"key-down\");", note: "Restores hardware key click on keyboard press" },
      { id: "d6", tag: "GATE", text: "Operator approval required before writing disk", note: "Press APPROVE WRITE below to commit patch" },
    ],
  },
  {
    id: "ch3",
    slot: "03",
    name: "Verifier",
    status: "paused",
    phase: "reading",
    task: "Hold before suite execution",
    target: "gallery/scripts/materials.mjs",
    level: 1,
    progress: 25,
    tokensK: 162,
    timecode: "00M 08S 22F",
    lines: [
      { id: "v1", tag: "PASS", text: "typecheck · tsc --noEmit (0 errors)", note: "All 405 registry files type-checked" },
      { id: "v2", tag: "WAIT", text: "lint:litt · Device rules & corner scale", note: "Pending channel resume" },
      { id: "v3", tag: "WAIT", text: "test:materials · monochrome + lamp audit", note: "Checks OKLCH chroma <= 0.035 off-signal" },
      { id: "v4", tag: "WAIT", text: "test:sound · hand-only Web Audio gate", note: "Confirms zero audio before first hand event" },
    ],
  },
  {
    id: "ch4",
    slot: "04",
    name: "Indexer",
    status: "fault",
    phase: "searching",
    task: "Timeout on AST symbol cache",
    target: "gallery/scripts/gen-docs.mjs",
    level: 0,
    progress: 12,
    tokensK: 89,
    timecode: "00M 31S 17F",
    lines: [
      { id: "f1", tag: "ERR ", text: "AST cache lock exceeded 4000ms threshold", note: "Stale lockfile left by interrupted run" },
      { id: "f2", tag: "PATH", text: "gallery/src/generated/docs.json", note: "Safe to rebuild from source" },
      { id: "f3", tag: "ACT ", text: "Press RETRY CHANNEL to clear lock and re-index", note: "Clears fault lamp and resumes symbol scan" },
    ],
  },
];

const INITIAL_LOGS: LogEntry[] = [
  { id: "l1", timecode: "00M 42S 11F", slot: "01", channel: "Planner", event: "STEP", detail: "Mapped 146 routes across 6 worlds" },
  { id: "l2", timecode: "00M 31S 17F", slot: "04", channel: "Indexer", event: "FAULT", detail: "AST symbol cache lock timeout (4000ms)" },
  { id: "l3", timecode: "00M 19S 04F", slot: "02", channel: "Coder", event: "WAIT", detail: "Write gate open for button.tsx (+38 -11)" },
  { id: "l4", timecode: "00M 08S 22F", slot: "03", channel: "Verifier", event: "HOLD", detail: "Held verification suite pending CH 02 write" },
];

const STATUS_WORD: Record<ChStatus, string> = {
  running: "RUN",
  waiting: "WAIT",
  paused: "HOLD",
  fault: "FAULT",
};

const QUICK_CMDS = ["run checks", "inspect diff", "reset ch"];

const BARS = 8;

const KEY_BASE =
  "litt-target relative inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-control text-caption font-title font-mono select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Recessed hardware lamp: red for RUN/FAULT, orange only when WAIT (operator hand needed), else off. */
function Lamp({ status }: { status: ChStatus }) {
  const fill =
    status === "waiting"
      ? "bg-accent"
      : status === "fault" || status === "running"
        ? "bg-signal"
        : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-2 shrink-0 rounded-pill shadow-(--lamp-recess) forced-colors:border " + fill}
    />
  );
}

export type DeviceAgentWorkspaceProps = {
  /** Heading level for the instrument title so gallery pages render one h1. */
  headingAs?: "h1" | "h2";
  /** Optional MuteKey, WorldSwitcher, and theme controls in the top aluminium bezel. */
  topActions?: ReactNode;
  className?: string;
};

/** Full-bleed Device hardware agent console: aluminium plates, black-bezel smoked LCD glass, 4-channel rack, transport reels, and Web Audio keys. */
export function DeviceAgentWorkspace({ headingAs = "h2", topActions, className = "" }: DeviceAgentWorkspaceProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const { play } = useSound();

  const [view, setView] = useState<ViewMode>("console");
  const [channels, setChannels] = useState<ConsoleChannel[]>(INITIAL_CHANNELS);
  const [selectedId, setSelectedId] = useState<string>("ch2");
  const [selectedLineId, setSelectedLineId] = useState<string>("d4");
  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [logFilter, setLogFilter] = useState<string>("all");
  const [command, setCommand] = useState("");
  const [liveStatus, setLiveStatus] = useState("CH 02 CODER · WAITING FOR OPERATOR OK");
  const [streaming, setStreaming] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);

  /* Hardware switches & deck sliders */
  const [autoReads, setAutoReads] = useState(true);
  const [strictSandbox, setStrictSandbox] = useState(true);
  const [ctxLimit, setCtxLimit] = useState(64);
  const [maxParallel, setMaxParallel] = useState(3);

  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const active = channels.find((c) => c.id === selectedId) ?? channels[0]!;
  const activeLine = active.lines.find((l) => l.id === selectedLineId) ?? active.lines[0];
  const waitingCount = channels.filter((c) => c.status === "waiting").length;
  const runningCount = channels.filter((c) => c.status === "running").length;
  const faultCount = channels.filter((c) => c.status === "fault").length;
  const masterStatus: ChStatus = faultCount > 0 ? "fault" : waitingCount > 0 ? "waiting" : runningCount > 0 ? "running" : "paused";

  const ctxLoad = Math.min(98, Math.round((channels.reduce((acc, c) => acc + c.tokensK, 0) / (ctxLimit * 28)) * 100));

  function pushLog(ch: ConsoleChannel, event: string, detail: string) {
    const entry: LogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timecode: ch.timecode,
      slot: ch.slot,
      channel: ch.name,
      event,
      detail,
    };
    setLogs((prev) => [entry, ...prev]);
  }

  function pulseStream(durationMs: number, onFinish?: () => void) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (reduced) {
      onFinish?.();
      return;
    }
    setStreaming(true);
    timerRef.current = window.setTimeout(() => {
      setStreaming(false);
      onFinish?.();
    }, durationMs);
  }

  function selectChannel(ch: ConsoleChannel) {
    setSelectedId(ch.id);
    setSelectedLineId(ch.lines[0]?.id ?? "");
    play("notch");
    setLiveStatus(`CH ${ch.slot} ${ch.name.toUpperCase()} · ${STATUS_WORD[ch.status]} · ${ch.task}`);
  }

  function onChannelKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = channels.findIndex((c) => c.id === active.id);
    const fwd = e.key === "ArrowDown" || e.key === "ArrowRight";
    const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
    const next = fwd ? (idx + 1) % channels.length : back ? (idx - 1 + channels.length) % channels.length : -1;
    if (next < 0) return;
    e.preventDefault();
    const target = channels[next]!;
    selectChannel(target);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
  }

  function patchChannel(id: string, updater: (c: ConsoleChannel) => ConsoleChannel) {
    setChannels((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  }

  function handlePrimaryTransport() {
    if (active.status === "waiting") {
      patchChannel(active.id, (c) => ({
        ...c,
        status: "running",
        phase: "running",
        level: 7,
        progress: Math.min(100, c.progress + 34),
        tokensK: c.tokensK + 42,
        task: "Applying verified patch to disk",
        lines: c.lines.map((l) =>
          l.tag === "GATE"
            ? { ...l, tag: "PASS", text: "Patch committed cleanly · 2 files written", note: "Verified by hardware gate" }
            : l,
        ),
      }));
      pushLog(active, "APPROVE", `Committed patch on ${active.target}`);
      setLiveStatus(`CH ${active.slot} APPROVED · WRITING PATCH`);
      toast({ title: `CH ${active.slot} ${active.name}: write approved` });
      pulseStream(1100, () => {
        patchChannel(active.id, (c) => ({
          ...c,
          progress: 100,
          level: 2,
          task: "Patch written · ready for verification",
        }));
      });
      return;
    }

    if (active.status === "fault") {
      patchChannel(active.id, (c) => ({
        ...c,
        status: "running",
        phase: "searching",
        level: 6,
        progress: 58,
        tokensK: c.tokensK + 28,
        task: "Rebuilding AST symbol cache",
        lines: [
          { id: "f1-ok", tag: "DONE", text: "Cleared stale AST cache lockfile", note: "Lock released in 18ms" },
          { id: "f2-ok", tag: "RUN ", text: "Scanning 146 component exports", note: "No errors detected" },
          { id: "f3-ok", tag: "NEXT", text: "Write fresh docs.json snapshot", note: "Completes automatically" },
        ],
      }));
      setSelectedLineId("f2-ok");
      pushLog(active, "RETRY", "Cleared fault lock and restarted AST indexer");
      setLiveStatus(`CH ${active.slot} RETRYING · FAULT CLEARED`);
      toast({ title: `CH ${active.slot} fault cleared` });
      pulseStream(900);
      return;
    }

    if (active.status === "paused") {
      patchChannel(active.id, (c) => ({
        ...c,
        status: "running",
        phase: "running",
        level: 6,
        progress: Math.min(100, c.progress + 45),
        tokensK: c.tokensK + 36,
        task: "Running Device material & audio suite",
        lines: c.lines.map((l) =>
          l.tag === "WAIT" ? { ...l, tag: "PASS", note: "Verified with 0 findings" } : l,
        ),
      }));
      pushLog(active, "RESUME", "Executed hardware verification suite");
      setLiveStatus(`CH ${active.slot} RESUMED · SUITE PASSING`);
      toast({ title: `CH ${active.slot} ${active.name} resumed` });
      pulseStream(1000);
      return;
    }

    /* Running: advance step */
    patchChannel(active.id, (c) => ({
      ...c,
      level: Math.min(8, c.level + 1),
      progress: Math.min(100, c.progress + 18),
      tokensK: c.tokensK + 24,
      task: c.progress + 18 >= 100 ? "Channel sequence complete" : "Advancing active step",
    }));
    pushLog(active, "STEP", `Advanced ${active.name} to ${Math.min(100, active.progress + 18)}%`);
    setLiveStatus(`CH ${active.slot} STEPPED · ${Math.min(100, active.progress + 18)}%`);
    pulseStream(750);
  }

  function handleHoldOrReset() {
    if (active.status === "running") {
      patchChannel(active.id, (c) => ({ ...c, status: "paused", level: 1, task: "Held by operator" }));
      pushLog(active, "HOLD", `Operator paused ${active.name}`);
      setLiveStatus(`CH ${active.slot} HELD`);
      setStreaming(false);
    } else {
      const fresh = INITIAL_CHANNELS.find((c) => c.id === active.id);
      if (!fresh) return;
      patchChannel(active.id, () => fresh);
      setSelectedLineId(fresh.lines[0]?.id ?? "");
      pushLog(active, "RESET", `Reset ${active.name} to baseline`);
      setLiveStatus(`CH ${active.slot} RESET`);
      setStreaming(false);
    }
  }

  function handleAbort() {
    patchChannel(active.id, (c) => ({
      ...c,
      status: "paused",
      level: 0,
      task: "Aborted by operator · disk untouched",
    }));
    pushLog(active, "ABORT", `Halted ${active.name} without writing`);
    setLiveStatus(`CH ${active.slot} ABORTED`);
    setStreaming(false);
    toast({ title: `CH ${active.slot} halted safely` });
  }

  function runTerminalCommand(raw: string) {
    const text = raw.trim();
    if (!text) return;
    play("key-down");
    const newId = `cmd-${Date.now()}`;
    patchChannel(active.id, (c) => ({
      ...c,
      tokensK: c.tokensK + 12,
      progress: Math.min(100, c.progress + 8),
      lines: [
        ...c.lines.slice(-5),
        {
          id: newId,
          tag: "CMD ",
          text: `> ${text} -> ok (0.3s)`,
          note: `Executed on CH ${c.slot} ${c.name} in strict sandbox`,
        },
      ],
    }));
    setSelectedLineId(newId);
    pushLog(active, "CMD", `> ${text}`);
    setLiveStatus(`CH ${active.slot} EXECUTED: ${text}`);
    setCommand("");
    pulseStream(650);
  }

  function handleCommandSubmit(e: FormEvent) {
    e.preventDefault();
    runTerminalCommand(command);
  }

  function handleCopyLogs() {
    const dump = logs.map((l) => `[${l.timecode}] CH ${l.slot} ${l.channel} ${l.event}: ${l.detail}`).join("\n");
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      void navigator.clipboard.writeText(dump).catch(() => {});
    }
    setCopiedLog(true);
    toast({ title: "Copied hardware log to clipboard" });
    window.setTimeout(() => setCopiedLog(false), 1400);
  }

  const primaryLabel =
    active.status === "waiting"
      ? "Approve write"
      : active.status === "fault"
        ? "Retry channel"
        : active.status === "paused"
          ? "Resume"
          : "Step task";

  const filteredLogs = logFilter === "all" ? logs : logs.filter((l) => l.slot === logFilter);
  const Heading = headingAs;

  return (
    <Toaster>
      <div data-body="device" className={"flex min-h-dvh w-full min-w-0 flex-col bg-canvas font-mono text-fg " + className}>
        {/* Top anodized aluminium bezel strip */}
        <header
          data-part="plate"
          className="sticky top-0 z-20 border-b border-line px-4 py-2.5 shadow-(--plate-edge) sm:px-6"
          style={{ background: "var(--plate-face)" }}
        >
          <div className="mx-auto flex w-full max-w-wide flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Lamp status={masterStatus} />
                <Heading tabIndex={-1} data-part="lettering" className="litt-legend text-caption font-label text-fg outline-none">
                  litt · field-01
                </Heading>
              </div>

              {/* Recessed 3-mode selector well */}
              <div
                data-part="well"
                role="tablist"
                aria-label="Console view"
                className="inline-flex items-center gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
              >
                {(
                  [
                    { id: "console", label: "Console" },
                    { id: "logs", label: "Logs" },
                    { id: "deck", label: "Deck" },
                  ] as const
                ).map((tab) => {
                  const isActive = view === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      data-part="key"
                      aria-selected={isActive}
                      onClick={() => {
                        setView(tab.id);
                        play("notch");
                      }}
                      className={
                        KEY_BASE +
                        " h-7 px-2.5 " +
                        (isActive
                          ? "bg-fg text-canvas shadow-(--block-press)"
                          : "bg-block text-fg shadow-(--key-lift)")
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {topActions && <div className="flex flex-wrap items-center gap-1">{topActions}</div>}
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-wide grid-cols-1 min-w-0 flex-1 content-start gap-5 px-4 py-5 sm:px-6 sm:py-6">
          {/* ===================== CONSOLE VIEW ===================== */}
          {view === "console" && (
            <div className="grid grid-cols-1 min-w-0 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]">
              {/* LEFT HARDWARE RACK: 4-Channel Bank + Transport & Context */}
              <div className="grid grid-cols-1 min-w-0 content-start gap-5">
                {/* 4-Channel Bank Plate */}
                <section
                  aria-labelledby={`${uid}-channels`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-3 rounded-surface p-3.5 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span id={`${uid}-channels`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                      Channels · 04
                    </span>
                    <span data-part="lettering" className="text-caption tabular-nums text-legend-quiet">
                      {runningCount} run · {waitingCount} wait · {faultCount} flt
                    </span>
                  </div>

                  <div
                    data-part="well"
                    role="radiogroup"
                    aria-labelledby={`${uid}-channels`}
                    onKeyDown={onChannelKeyDown}
                    className="grid grid-cols-1 min-w-0 gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
                  >
                    {channels.map((ch) => {
                      const isSel = ch.id === active.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          role="radio"
                          data-part="key"
                          aria-checked={isSel}
                          tabIndex={isSel ? 0 : -1}
                          onClick={() => selectChannel(ch)}
                          className={
                            "litt-target relative grid grid-cols-1 min-w-0 cursor-pointer gap-1.5 rounded-control px-3 py-2.5 text-left select-none " +
                            "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
                            "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
                            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                            (isSel
                              ? "bg-fg text-canvas shadow-(--block-press)"
                              : "bg-block text-fg shadow-(--key-lift)")
                          }
                        >
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <Lamp status={ch.status} />
                              <span className="shrink-0 text-caption tabular-nums opacity-75">{ch.slot}</span>
                              <span className="truncate text-small font-title">{ch.name}</span>
                            </div>
                            <span className="shrink-0 text-caption font-title tabular-nums">
                              {STATUS_WORD[ch.status]}
                            </span>
                          </div>

                          <div className="flex min-w-0 items-center justify-between gap-3">
                            <span className="truncate text-caption opacity-80">{ch.task}</span>
                            <span aria-hidden="true" className="flex shrink-0 items-end gap-0.5">
                              {Array.from({ length: BARS }).map((_, b) => (
                                <span
                                  key={b}
                                  className={
                                    "block h-2.5 w-1 rounded-none " +
                                    (b < ch.level
                                      ? isSel
                                        ? "bg-canvas"
                                        : "bg-fg"
                                      : isSel
                                        ? "bg-canvas/25"
                                        : "bg-line")
                                  }
                                />
                              ))}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Transport Reel Plate */}
                <section
                  aria-labelledby={`${uid}-transport`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-3.5 rounded-surface p-3.5 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span id={`${uid}-transport`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                      Transport · Reel
                    </span>
                    <span data-part="lettering" className="text-caption tabular-nums text-legend-quiet">
                      CH {active.slot} · {active.progress}%
                    </span>
                  </div>

                  <TapeProgress
                    label={`Channel ${active.slot} progress`}
                    hideLabel
                    value={active.progress}
                    max={100}
                    status={active.status === "fault" ? "failed" : active.progress >= 100 ? "done" : "active"}
                    message={active.task}
                  />
                </section>
              </div>

              {/* RIGHT MAIN MONITOR: Smoked LCD Glass + Hardware Action Keys + Safety & Context Plate */}
              <div className="grid grid-cols-1 min-w-0 content-start gap-5">
                <section
                  aria-labelledby={`${uid}-monitor`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-3 rounded-surface p-3.5 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  {/* Engraved monitor legend */}
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-0.5">
                    <span id={`${uid}-monitor`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                      Monitor · CH {active.slot} {active.name}
                    </span>
                    <span data-part="lettering" className="max-w-full truncate text-caption text-legend-quiet">
                      {active.target}
                    </span>
                  </div>

                  {/* Black polished bezel + smoked LCD glass */}
                  <div
                    data-part="bezel"
                    className="min-w-0 rounded-surface bg-bezel p-1 shadow-(--bezel-edge) forced-colors:border"
                  >
                    <div
                      data-part="lcd"
                      className="grid grid-cols-1 min-w-0 gap-3.5 rounded-control bg-field p-3 font-mono text-field-ink shadow-(--lcd-edge) sm:p-4"
                      style={{ backgroundImage: "var(--lcd)" }}
                    >
                      {/* LCD telemetry header */}
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2.5 border-b border-field-line pb-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                          <span
                            data-part="chip"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-control bg-chip px-2 py-0.5 text-caption font-label text-chip-ink forced-colors:border"
                          >
                            <Lamp status={active.status} />
                            <span>
                              CH {active.slot} · {STATUS_WORD[active.status]}
                            </span>
                          </span>
                          <AgentIndicator
                            phase={active.phase}
                            paused={!streaming}
                            label={`${active.name} ${active.phase}`}
                            className="text-caption"
                          />
                        </div>

                        <div className="flex min-w-0 items-center gap-3">
                          <span className="hidden text-caption tabular-nums text-field-ink-subtle sm:inline">
                            {active.timecode}
                          </span>
                          <div className="flex items-baseline gap-1">
                            <SevenSegment value={active.tokensK} digits={4} label="Channel kilotokens" className="text-caption sm:text-small" />
                            <span className="text-caption text-field-ink-subtle">k</span>
                          </div>
                        </div>
                      </div>

                      {/* Selectable monochrome lines inside LCD glass (screen blue selection) */}
                      <div role="listbox" aria-label={`Channel ${active.slot} output lines`} className="grid grid-cols-1 min-w-0 gap-1">
                        {active.lines.map((line) => {
                          const isSelected = line.id === activeLine?.id;
                          return (
                            <button
                              key={line.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedLineId(line.id);
                                play("notch");
                              }}
                              className={
                                "litt-target relative flex w-full min-w-0 cursor-pointer items-baseline gap-2.5 rounded-control px-2.5 py-2 text-left text-caption select-none " +
                                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                                (isSelected
                                  ? "bg-select text-select-ink forced-colors:border-2"
                                  : "text-field-ink hover:bg-field-ink/10")
                              }
                            >
                              <span
                                className={
                                  "shrink-0 font-title tabular-nums " +
                                  (isSelected ? "text-select-ink" : "text-field-ink-subtle")
                                }
                              >
                                {line.tag}
                              </span>
                              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{line.text}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Inspector footer inside LCD glass */}
                      {activeLine && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-field-line pt-2.5 text-caption text-field-ink-subtle">
                          <span className="min-w-0 truncate">INSPECT · {activeLine.note}</span>
                          <span className="shrink-0 tabular-nums">
                            {active.progress}% · {active.tokensK}k tok
                          </span>
                        </div>
                      )}

                      {/* Direct LCD command prompt */}
                      <form onSubmit={handleCommandSubmit} className="grid grid-cols-1 min-w-0 gap-2 border-t border-field-line pt-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                          <label htmlFor={`${uid}-cmd`} className="sr-only">
                            Command for channel {active.slot}
                          </label>
                          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-control border border-field-line bg-bezel/50 px-2.5 py-1.5">
                            <TerminalIcon size={13} className="shrink-0 text-field-ink-subtle" />
                            <input
                              id={`${uid}-cmd`}
                              type="text"
                              value={command}
                              onChange={(e) => setCommand(e.target.value)}
                              placeholder={`Dispatch command to CH ${active.slot} ${active.name}...`}
                              className="w-full min-w-0 bg-transparent text-caption text-field-ink placeholder:text-field-ink-subtle focus:outline-none"
                            />
                          </div>
                          <button
                            type="submit"
                            data-part="key"
                            className="litt-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-control bg-chip px-3 text-caption font-title text-chip-ink transition-opacity duration-(--dur-instant) ease-litt hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                          >
                            Send
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-caption text-field-ink-subtle">Quick:</span>
                          {QUICK_CMDS.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => runTerminalCommand(q)}
                              className="litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control bg-field-ink/10 px-2 text-caption text-field-ink-subtle hover:bg-field-ink/20 hover:text-field-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </form>
                    </div>
                  </div>

                  {/* Hardware Transport Action Keys on the aluminium plate below the bezel */}
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={active.status === "fault" ? <RetryIcon size={13} /> : <PlayIcon size={13} />}
                        onClick={handlePrimaryTransport}
                      >
                        {primaryLabel}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={handleHoldOrReset}>
                        {active.status === "running" ? "Hold" : "Reset"}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<StopIcon size={13} />}
                        disabled={active.status === "paused"}
                        onClick={handleAbort}
                      >
                        Abort
                      </Button>
                    </div>

                    <p aria-live="polite" data-part="lettering" className="max-w-full truncate text-caption text-legend-quiet">
                      {liveStatus}
                    </p>
                  </div>
                </section>

                {/* Context & Safety Switches Plate (balances left rack height and gives Gauge + Switches generous room) */}
                <section
                  aria-labelledby={`${uid}-safety`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-3.5 rounded-surface p-3.5 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                    <span id={`${uid}-safety`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                      Context · Safety
                    </span>
                    <span data-part="lettering" className="text-caption tabular-nums text-legend-quiet">
                      {ctxLimit}k ceiling · {maxParallel} ch max
                    </span>
                  </div>

                  <div className="grid grid-cols-1 min-w-0 items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                    <div className="justify-self-center sm:justify-self-start">
                      <Gauge
                        label="Context"
                        value={ctxLoad}
                        min={0}
                        max={100}
                        valueText={`${ctxLoad}% of ${ctxLimit}k context ceiling`}
                        figure={`${ctxLoad}%`}
                        size={160}
                      />
                    </div>

                    <div className="grid grid-cols-1 min-w-0 gap-3">
                      <Switch
                        label="Auto-approve reads"
                        checked={autoReads}
                        onCheckedChange={(v) => {
                          setAutoReads(v);
                          pushLog(active, "SWITCH", `Auto-approve reads ${v ? "ON" : "OFF"}`);
                        }}
                      />
                      <Switch
                        label="Strict sandbox"
                        checked={strictSandbox}
                        onCheckedChange={(v) => {
                          setStrictSandbox(v);
                          pushLog(active, "SWITCH", `Strict sandbox ${v ? "ON" : "OFF"}`);
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setView("deck");
                          play("notch");
                        }}
                      >
                        Tune limits
                      </Button>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ===================== LOGS VIEW ===================== */}
          {view === "logs" && (
            <section
              aria-labelledby={`${uid}-logs-title`}
              data-part="plate"
              className="grid grid-cols-1 min-w-0 gap-3.5 rounded-surface p-4 shadow-(--plate-edge) forced-colors:border"
              style={{ background: "var(--plate-face)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span id={`${uid}-logs-title`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                    Hardware event log · {filteredLogs.length}
                  </span>
                  <div
                    data-part="well"
                    role="tablist"
                    aria-label="Filter logs by channel"
                    className="inline-flex flex-wrap items-center gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
                  >
                    {["all", "01", "02", "03", "04"].map((slot) => {
                      const isSel = logFilter === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          role="tab"
                          data-part="key"
                          aria-selected={isSel}
                          onClick={() => {
                            setLogFilter(slot);
                            play("notch");
                          }}
                          className={
                            KEY_BASE +
                            " h-7 px-2 " +
                            (isSel ? "bg-fg text-canvas shadow-(--block-press)" : "bg-block text-fg shadow-(--key-lift)")
                          }
                        >
                          {slot === "all" ? "All" : `CH ${slot}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedLog ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                  onClick={handleCopyLogs}
                >
                  {copiedLog ? "Copied" : "Copy log"}
                </Button>
              </div>

              <div data-part="bezel" className="min-w-0 rounded-surface bg-bezel p-1 shadow-(--bezel-edge) forced-colors:border">
                <div
                  data-part="lcd"
                  className="grid grid-cols-1 min-w-0 divide-y divide-field-line rounded-control bg-field p-4 font-mono text-caption text-field-ink shadow-(--lcd-edge)"
                  style={{ backgroundImage: "var(--lcd)" }}
                >
                  {filteredLogs.map((entry) => (
                    <div key={entry.id} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
                        <span className="shrink-0 tabular-nums text-field-ink-subtle">{entry.timecode}</span>
                        <span
                          data-part="chip"
                          className="shrink-0 rounded-control bg-chip px-1.5 py-0.5 text-caption font-label text-chip-ink"
                        >
                          CH {entry.slot}
                        </span>
                        <span className="font-title text-field-ink">{entry.event}</span>
                        <span className="min-w-0 break-words text-field-ink-subtle">{entry.detail}</span>
                      </div>
                      <span className="shrink-0 text-field-ink-subtle">{entry.channel}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ===================== DECK VIEW ===================== */}
          {view === "deck" && (
            <div className="grid grid-cols-1 min-w-0 items-start gap-5 lg:grid-cols-2">
              <div className="grid grid-cols-1 min-w-0 justify-items-center">
                <AgentDispatch label="Standalone dispatch · 4 ch" className="max-w-none" />
              </div>

              <div className="grid grid-cols-1 min-w-0 gap-5">
                <section
                  aria-labelledby={`${uid}-voices`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-3.5 rounded-surface p-4 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span id={`${uid}-voices`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                      Voice audition · Web Audio
                    </span>
                    <span data-part="lettering" className="text-caption text-legend-quiet">
                      Hand-triggered only
                    </span>
                  </div>

                  <div data-part="well" className="grid grid-cols-2 gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) sm:grid-cols-4 forced-colors:border">
                    {(
                      [
                        { voice: "key-down", label: "Key" },
                        { voice: "notch", label: "Notch" },
                        { voice: "switch", label: "Switch" },
                        { voice: "digit", label: "Digit" },
                      ] as { voice: VoiceName; label: string }[]
                    ).map((v) => (
                      <button
                        key={v.voice}
                        type="button"
                        data-part="key"
                        onClick={() => {
                          play(v.voice);
                          setLiveStatus(`AUDITIONED VOICE · ${v.label.toUpperCase()}`);
                        }}
                        className={KEY_BASE + " h-10 px-2.5 bg-block text-fg shadow-(--key-lift)"}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section
                  aria-labelledby={`${uid}-tuning`}
                  data-part="plate"
                  className="grid grid-cols-1 min-w-0 gap-5 rounded-surface p-4 shadow-(--plate-edge) forced-colors:border"
                  style={{ background: "var(--plate-face)" }}
                >
                  <span id={`${uid}-tuning`} data-part="lettering" className="litt-legend text-caption font-label text-fg">
                    Hardware limits
                  </span>

                  <Slider
                    label="Context ceiling"
                    min={32}
                    max={200}
                    step={16}
                    value={ctxLimit}
                    onValueChange={setCtxLimit}
                    minLabel="32k"
                    maxLabel="200k"
                    formatValue={(v) => `${v}k tok`}
                  />

                  <Slider
                    label="Concurrent channels"
                    min={1}
                    max={4}
                    step={1}
                    value={maxParallel}
                    onValueChange={setMaxParallel}
                    minLabel="1 ch"
                    maxLabel="4 ch"
                    formatValue={(v) => `${v} active`}
                  />
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </Toaster>
  );
}
