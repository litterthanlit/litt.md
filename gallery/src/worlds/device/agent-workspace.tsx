/**
 * AgentWorkspace, the Device body: a full-bleed Device hardware agent workstation modeled on litterthanlit/components.
 *
 * - Bright light-glass screen (`bg-cut`) inside a machined aluminium frame (`data-part="frame"`), parted by 1px
 *   hairlines: FileBrowser with cobalt screen-blue selection & Quick Look split pane, components-style CommandMenu
 *   (`⌘K`) with tactile micro-keycaps & tiny smoked-black LCD status pill, recessed AgentIndicators well plate,
 *   compact smoked-LCD agent gate readout, hairline tape timeline with thin red playhead, and a circular matte-black
 *   click-wheel D-pad in an aluminium collar.
 * - Strict Device material contract: monochrome aluminium greys & crisp glass, red (`bg-signal`) for playhead/REC/fault,
 *   orange (`bg-accent`) strictly inside `data-part="light"` when waiting on operator approval, and screen blue
 *   (`bg-select text-select-ink`) on active rows. Zero data hues, zero green, zero orange fills/borders/text.
 * - R4: silent and still at rest. Web Audio voices and indicator mechanisms run only in response to a hand.
 */
import type { AgentWorkspaceProps } from "@/blocks/agent-workspace";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ParallelAgents, type ParallelAgent } from "@/components/parallel-agents";
/** The four channels of the standalone dispatch. */
const DISPATCH_AGENTS: ParallelAgent[] = [
  { name: "Planner", hue: "sky", state: "working", line: "Map route graph · 14 files", progress: 0.7 },
  { name: "Coder", hue: "violet", state: "waiting", line: "Approve write: src/session.ts", progress: 0.45 },
  { name: "Verifier", hue: "bubblegum", state: "queued", line: "Hold before suite run", progress: 0.1 },
  { name: "Indexer", hue: "amber", state: "failed", line: "Timeout on AST cache", progress: 0 },
];

/** The phases a Device agent passes through, in the order the workstation lists them, with the word a screen reader hears. */
type AgentPhase = "thinking" | "searching" | "reading" | "reasoning" | "running" | "writing";
const AGENT_PHASES: readonly { phase: AgentPhase; words: string }[] = [
  { phase: "thinking", words: "Thinking" },
  { phase: "searching", words: "Searching" },
  { phase: "reading", words: "Reading" },
  { phase: "reasoning", words: "Reasoning" },
  { phase: "running", words: "Running" },
  { phase: "writing", words: "Writing" },
];
import { Button } from "@/components/button";
import { CommandMenu, CommandPanel, useCommandShortcut, type CommandGroup, type CommandItem } from "@/components/command-menu";
import { FileBrowser, WaveformGlyph, WaveformPreview, type FileItem, type FileStatus } from "@/components/file-browser";
import { Gauge } from "@/components/gauge";
import { CodeIcon, FileIcon, PlayIcon, RetryIcon, SearchIcon, SlidersIcon, TerminalIcon } from "@/components/icons";
import { SevenSegment } from "@/components/seven-segment";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { Progress } from "@/components/progress";
import { Toaster, toast } from "@/components/toast";
import { useMotionDial } from "@/motion";
import { useSound, type VoiceName } from "@/motion/sound";

type ViewMode = "files" | "command" | "agents";
type GateStatus = "waiting" | "running" | "done" | "paused";

type DiffRow = {
  kind: "ctx" | "add" | "rem";
  text: string;
};

type SessionFile = FileItem & {
  kind: "code" | "audio";
  folder: string;
  spec: string;
  phase: AgentPhase;
  seed: number;
  playhead?: number;
  diff?: DiffRow[];
  gatePending?: boolean;
};

const MECHANISM_META: Record<AgentPhase, { deviceName: string; line: string }> = {
  thinking: { deviceName: "Segments", line: "Mapping component tree" },
  searching: { deviceName: "Tuner", line: "Searching 12 sources" },
  reading: { deviceName: "Meters", line: "Reading take_1191.wav" },
  reasoning: { deviceName: "Matrix", line: "Weighing 3 layout cuts" },
  running: { deviceName: "Chase", line: "Running 8 verify steps" },
  writing: { deviceName: "Reels", line: "Editing button.tsx" },
};

const INITIAL_FILES: SessionFile[] = [
  {
    id: "button",
    name: "button.tsx",
    kind: "code",
    folder: "gallery/src/worlds/device",
    meta: "+38 -11",
    spec: "TypeScript · 2px key skirt · awaiting approval",
    phase: "writing",
    seed: 101,
    gatePending: true,
    diff: [
      { kind: "ctx", text: "const { play } = useSound();" },
      { kind: "rem", text: "- if (!quiet && e.button === 0) play(\"key-down\");" },
      { kind: "add", text: "+ if (!quiet && !e.defaultPrevented && e.button === 0) play(\"key-down\");" },
      { kind: "add", text: "+ if (!quiet && !e.repeat && (e.key === \"Enter\" || e.key === \" \")) play(\"key-down\");" },
    ],
  },
  {
    id: "command-menu",
    name: "command-menu.tsx",
    kind: "code",
    folder: "gallery/src/components",
    meta: "+94 -18",
    spec: "TypeScript · hairline screen · cobalt bar · LCD footer",
    phase: "running",
    seed: 204,
    diff: [
      { kind: "ctx", text: "const isDevice = material === \"device\";" },
      { kind: "add", text: "+ \"[&>[data-ring]]:bg-select\"" },
      { kind: "add", text: "+ <span data-part=\"lcd\" className=\"bg-field text-field-ink\">" },
    ],
  },
  {
    id: "file-browser",
    name: "file-browser.tsx",
    kind: "code",
    folder: "gallery/src/components",
    meta: "+248",
    spec: "TypeScript · Quick Look split pane · micro-keycaps",
    phase: "reasoning",
    seed: 309,
    diff: [
      { kind: "add", text: "+ export function FileBrowser<T extends FileItem>(props) {" },
      { kind: "add", text: "+   clipPath: `inset(${y}px 6px ... round var(--radius-control))`" },
      { kind: "ctx", text: "  /* Parted by 1px hairlines on light glass */" },
    ],
  },
  {
    id: "take-1191",
    name: "take_1191.wav",
    kind: "audio",
    folder: "Library / Session 12",
    meta: "0:03",
    lengthSec: 3,
    spec: "0:03 · 48 kHz · 24 bit · Mono",
    phase: "reading",
    seed: 1191,
    playhead: 0.14,
  },
  {
    id: "agent-indicator",
    name: "agent-indicator.tsx",
    kind: "code",
    folder: "gallery/src/components",
    meta: "+62 -14",
    spec: "TypeScript · 6 hardware mechanisms · recessed wells",
    phase: "searching",
    seed: 412,
    diff: [
      { kind: "ctx", text: "const MECHANISMS = [Segments, Tuner, Meters, Matrix, Chase, Reels];" },
      { kind: "add", text: "+ <AgentStatus agents={[{ name: \"Builder\", hue: \"violet\", state: \"working\", line: phase }]} />" },
    ],
  },
  {
    id: "take-1192",
    name: "take_1192.wav",
    kind: "audio",
    folder: "Library / Session 12",
    meta: "0:07",
    lengthSec: 7,
    spec: "0:07 · 48 kHz · 24 bit · Mono",
    phase: "thinking",
    seed: 1192,
    playhead: 0.36,
  },
];

const VIEW_TABS: { id: ViewMode; label: string }[] = [
  { id: "files", label: "Files" },
  { id: "command", label: "Command" },
  { id: "agents", label: "Agents" },
];

const VIEW_TITLES: Record<ViewMode, string> = {
  files: "File Browser",
  command: "Command Menu",
  agents: "Agent Deck",
};

const KEY_BASE =
  "matter-target relative inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-control text-caption font-title select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Deterministic tick heights for the hairline tape timeline. */
function tickLevel(i: number) {
  let x = Math.imul((i + 7) ^ 0x9e3779b1, 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return 0.25 + (((x ^ (x >>> 16)) >>> 0) / 4294967296) * 0.75;
}

/** Recessed hardware signal lamp: orange only when waiting on operator OK, red for active/running, else off. */
function SignalLamp({ status }: { status: GateStatus }) {
  const tone =
    status === "waiting"
      ? "bg-accent"
      : status === "running"
        ? "bg-signal"
        : status === "done"
          ? "bg-lamp-on"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-2 shrink-0 rounded-pill shadow-(--lamp-recess) forced-colors:border " + tone}
    />
  );
}

/** Full-bleed Device hardware agent workstation built directly from components-repo patterns: light-glass FileBrowser, CommandMenu (⌘K), recessed AgentIndicators, and bottom tape + click-wheel deck. */
function DeviceWorkspaceInner({ headingAs = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const { play } = useSound();

  const [view, setView] = useState<ViewMode>("files");
  const [files, setFiles] = useState<SessionFile[]>(INITIAL_FILES);
  const [selectedFileId, setSelectedFileId] = useState<string>("button");
  const [previewing, setPreviewing] = useState<boolean>(true);
  const [fileStatus, setFileStatus] = useState<FileStatus | null>(null);

  const [phase, setPhase] = useState<AgentPhase>("writing");
  const [gateStatus, setGateStatus] = useState<GateStatus>("waiting");
  const [streaming, setStreaming] = useState<boolean>(false);
  const [tokensK, setTokensK] = useState<number>(314);
  const [progress, setProgress] = useState<number>(48);

  /* Command Menu state (inline Command view + global ⌘K dialog) */
  const [cmdOpen, setCmdOpen] = useState<boolean>(false);
  const [cmdOpenedBy, setCmdOpenedBy] = useState<"keyboard" | "pointer">("keyboard");
  const [cmdQuery, setCmdQuery] = useState<string>("");
  const [cmdStatus, setCmdStatus] = useState<{ text: string; detail?: string } | null>(null);

  /* Hardware switches & deck sliders */
  const [autoReads, setAutoReads] = useState<boolean>(true);
  const [strictSandbox, setStrictSandbox] = useState<boolean>(true);
  const [ctxLimit, setCtxLimit] = useState<number>(64);
  const [maxParallel, setMaxParallel] = useState<number>(3);

  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useCommandShortcut(() => {
    setCmdOpenedBy("keyboard");
    setCmdOpen((o) => !o);
  });

  const selectedIdx = Math.max(0, files.findIndex((f) => f.id === selectedFileId));
  const selectedFile = files[selectedIdx] ?? files[0]!;
  const phaseIdx = Math.max(0, AGENT_PHASES.findIndex((p) => p.phase === phase));
  const phaseInfo = MECHANISM_META[phase];
  const ctxLoad = Math.min(96, Math.round((tokensK / (ctxLimit * 9)) * 100));

  function pulseMechanism(ms: number, onEnd?: () => void) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (reduced) {
      onEnd?.();
      return;
    }
    setStreaming(true);
    timerRef.current = window.setTimeout(() => {
      setStreaming(false);
      onEnd?.();
    }, ms);
  }

  function selectFile(id: string) {
    const next = files.find((f) => f.id === id);
    if (!next) return;
    setSelectedFileId(id);
    setPhase(next.phase);
    setFileStatus(null);
  }

  function stepFile(delta: number) {
    const next = files[(selectedIdx + delta + files.length) % files.length]!;
    play("notch", { pitch: 0.94 + (((selectedIdx + delta + files.length) % files.length) / Math.max(1, files.length - 1)) * 0.14 });
    selectFile(next.id);
  }

  function stepView(delta: number) {
    const idx = VIEW_TABS.findIndex((t) => t.id === view);
    const next = VIEW_TABS[(idx + delta + VIEW_TABS.length) % VIEW_TABS.length]!;
    play("notch");
    setView(next.id);
  }

  function approveWrite() {
    play("key-down");
    setGateStatus("running");
    setPhase("running");
    setTokensK((t) => t + 42);
    setProgress(84);
    setFiles((prev) =>
      prev.map((f) =>
        f.id === "button"
          ? {
              ...f,
              gatePending: false,
              spec: "TypeScript · 2px key skirt · patch written",
              diff: [
                { kind: "ctx", text: "const { play } = useSound();" },
                { kind: "add", text: "+ if (!quiet && !e.defaultPrevented && e.button === 0) play(\"key-down\");" },
                { kind: "add", text: "+ if (!quiet && !e.repeat && (e.key === \"Enter\" || e.key === \" \")) play(\"key-down\");" },
                { kind: "ctx", text: "/* Committed cleanly · 0 lint findings */" },
              ],
            }
          : f,
      ),
    );
    setFileStatus({ text: "Approved", detail: "button.tsx" });
    setCmdStatus({ text: "Approved", detail: "button.tsx" });
    toast({ title: "Approved write on button.tsx" });
    pulseMechanism(1100, () => {
      setGateStatus("done");
      setProgress(100);
    });
  }

  function resetSession() {
    play("key-up");
    setFiles(INITIAL_FILES);
    setSelectedFileId("button");
    setPhase("writing");
    setGateStatus("waiting");
    setStreaming(false);
    setTokensK(314);
    setProgress(48);
    setFileStatus({ text: "Reset", detail: "Session 12" });
    setCmdStatus({ text: "Reset", detail: "Session 12" });
  }

  function stepTask() {
    if (gateStatus === "waiting") {
      approveWrite();
      return;
    }
    play("key-down");
    setGateStatus("running");
    setTokensK((t) => t + 18);
    setProgress((p) => Math.min(100, p + 16));
    setCmdStatus({ text: "Stepped", detail: selectedFile.name });
    pulseMechanism(850, () => setGateStatus("done"));
  }

  const fileItems = useMemo(
    () =>
      files.map((f) => ({
        ...f,
        icon: f.kind === "audio" ? <WaveformGlyph seed={f.seed} /> : <CodeIcon size={15} />,
      })),
    [files],
  );

  const commandGroups: CommandGroup[] = useMemo(
    () => [
      {
        id: "actions",
        heading: "Actions",
        items: [
          {
            id: "act-approve",
            label: gateStatus === "waiting" ? "Approve write on button.tsx" : "Step active verification",
            icon: <PlayIcon size={15} />,
            shortcut: "↵",
          },
          {
            id: "act-quicklook",
            label: previewing ? "Close Quick Look preview" : "Open Quick Look preview",
            icon: <FileIcon size={15} />,
            shortcut: "Space",
          },
          {
            id: "act-reset",
            label: "Reset session state",
            icon: <RetryIcon size={15} />,
            shortcut: "R",
          },
          {
            id: "act-agents",
            label: "Open Agent Deck & limits",
            icon: <SlidersIcon size={15} />,
            shortcut: "G A",
          },
        ],
      },
      {
        id: "files",
        heading: "Session files",
        items: files.map((f) => ({
          id: `file-${f.id}`,
          label: f.name,
          icon: f.kind === "audio" ? <WaveformGlyph seed={f.seed} /> : <CodeIcon size={15} />,
          shortcut: f.meta,
        })),
      },
      {
        id: "phases",
        heading: "Indicators",
        items: AGENT_PHASES.map(({ phase: p, words }) => ({
          id: `phase-${p}`,
          label: `${words} · ${MECHANISM_META[p].deviceName}`,
          icon: <TerminalIcon size={15} />,
        })),
      },
    ],
    [files, gateStatus, previewing],
  );

  function handleCommandSelect(item: CommandItem) {
    if (item.id === "act-approve") {
      stepTask();
      return;
    }
    if (item.id === "act-quicklook") {
      setPreviewing((p) => !p);
      setView("files");
      setCmdStatus({ text: previewing ? "Closed" : "Preview", detail: selectedFile.name });
      return;
    }
    if (item.id === "act-reset") {
      resetSession();
      return;
    }
    if (item.id === "act-agents") {
      setView("agents");
      setCmdStatus({ text: "Opened", detail: "Agent Deck" });
      return;
    }
    if (item.id.startsWith("file-")) {
      const fid = item.id.slice(5);
      selectFile(fid);
      setPreviewing(true);
      setView("files");
      setCmdStatus({ text: "Loaded", detail: item.label });
      return;
    }
    if (item.id.startsWith("phase-")) {
      const p = item.id.slice(6) as AgentPhase;
      setPhase(p);
      setCmdStatus({ text: "Switched", detail: MECHANISM_META[p].deviceName });
      pulseMechanism(900);
    }
  }

  const Heading = headingAs;
  const gateWord = gateStatus === "waiting" ? "WAIT" : gateStatus === "running" ? "RUN" : gateStatus === "done" ? "DONE" : "HOLD";
  const countNum = String(selectedIdx + 1).padStart(2, "0");
  const countTotal = String(files.length).padStart(2, "0");

  return (
    <Toaster>
      <div data-body="device" className={"flex min-h-dvh w-full min-w-0 flex-col bg-canvas text-fg " + className}>
        {/* Quiet top header strip */}
        <header className="sticky top-0 z-20 border-b border-line bg-canvas px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex w-full max-w-wide flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <SignalLamp status={gateStatus} />
                <Heading tabIndex={-1} className="text-small font-title text-fg outline-none">
                  matter · field-01
                </Heading>
              </div>

              {/* Quiet minimal 3-mode switcher */}
              <div
                role="tablist"
                aria-label="Workspace view"
                className="inline-flex items-center gap-1"
              >
                {VIEW_TABS.map((tab) => {
                  const isActive = view === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setView(tab.id);
                        play("notch");
                      }}
                      className={
                        "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                        (isActive ? "bg-fg text-canvas" : "text-fg-subtle hover:bg-surface-2 hover:text-fg")
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  play("key-down");
                  setCmdOpenedBy(e.detail === 0 ? "keyboard" : "pointer");
                  setCmdOpen(true);
                }}
                className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-control border border-line bg-cut px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
              >
                <SearchIcon size={13} className="text-fg-subtle" />
                <span>Command</span>
                <kbd className="rounded-control bg-surface-1 px-1 py-0.5 text-caption font-normal tabular-nums text-fg-subtle">⌘K</kbd>
              </button>
              {topActions}
            </div>
          </div>
        </header>

        {/* Main Slab chassis: brushed-metal rim wrapping one continuous sheet of pale glass */}
        <div className="mx-auto grid w-full max-w-wide grid-cols-1 min-w-0 flex-1 content-start px-3 py-4 sm:px-6 sm:py-6">
          <div
            data-part="frame"
            className="grid grid-cols-1 min-w-0 rounded-surface in-[[data-material=device]]:rounded-plate p-2 shadow-(--frame-edge) forced-colors:border"
            style={{ background: "var(--frame)" }}
          >
            <div
              data-part="screen"
              data-slab-screen=""
              className="relative grid grid-cols-1 min-w-0 overflow-hidden rounded-surface in-[[data-material=device]]:rounded-[calc(var(--radius-plate)-8px)] text-fg shadow-(--cut-shade)"
              style={{ background: "var(--slab-glass)" }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ background: "var(--glass-sheen)" }}
              />

              {/* ======================== STAGE BODY ======================== */}
              <div className="relative z-1 grid grid-cols-1 min-w-0 p-5 sm:p-7">
                {/* ---------- FILES VIEW (Default: FileBrowser + AgentIndicators + Gate) ---------- */}
                {view === "files" && (
                  <div className="grid grid-cols-1 min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)]">
                    {/* Left primary: frameless FileBrowser right on the Slab glass */}
                    <section aria-labelledby={`${uid}-files-hd`} className="grid grid-cols-1 min-w-0 gap-3">
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                        <span id={`${uid}-files-hd`} className="text-small font-title text-fg">
                          Session files
                        </span>
                        <span className="text-caption text-fg-subtle">
                          ↑ ↓ select · space preview
                        </span>
                      </div>

                      <FileBrowser
                        path={["Library", "Session 12"]}
                        items={fileItems}
                        value={selectedFile.id}
                        onChange={selectFile}
                        previewing={previewing}
                        onPreviewChange={setPreviewing}
                        onOpen={(item) => {
                          setPreviewing(true);
                          setFileStatus({ text: "Opened", detail: item.name });
                        }}
                        status={fileStatus}
                        noun="file"
                        bezel={false}
                        renderPreview={(item) => {
                          if (item.kind === "audio") {
                            return (
                              <WaveformPreview
                                seed={item.seed}
                                name={item.name}
                                spec={item.spec}
                                playhead={item.playhead}
                              />
                            );
                          }
                          return (
                            <div className="grid grid-cols-1 min-w-0 content-between gap-3.5 p-4">
                              <div className="grid grid-cols-1 min-w-0 gap-2">
                                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                                  <span className="truncate text-small font-title text-fg">{item.name}</span>
                                  <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{item.meta}</span>
                                </div>
                                <span className="truncate text-caption text-fg-subtle">{item.spec}</span>

                                <div className="mt-1 grid grid-cols-1 min-w-0 gap-1 border-t border-line pt-2.5 font-mono text-caption">
                                  {(item.diff ?? []).map((row, idx) => (
                                    <div
                                      key={idx}
                                      className={
                                        "min-w-0 rounded-control px-2 py-1 [overflow-wrap:anywhere] " +
                                        (row.kind === "add"
                                          ? "border-l-2 border-fg bg-surface-1 text-fg"
                                          : row.kind === "rem"
                                            ? "border-l-2 border-signal bg-surface-1/60 text-fg-subtle"
                                            : "text-fg-subtle")
                                      }
                                    >
                                      {row.text}
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5 text-caption text-fg-subtle">
                                <span>{item.gatePending ? "Gate · awaiting approval on CH 02" : "Clean · synced to workspace"}</span>
                                <span className="shrink-0 tabular-nums">{item.folder.split("/").pop()}</span>
                              </div>
                            </div>
                          );
                        }}
                      />
                    </section>

                    {/* Right companion column: AgentIndicators recessed wells + compact LCD gate directly on Slab glass */}
                    <div className="grid grid-cols-1 min-w-0 gap-6 lg:border-l lg:border-line lg:pl-7">
                      {/* AgentIndicators (recessed aluminium wells sitting cleanly on the glass, after image_2.png) */}
                      <section aria-labelledby={`${uid}-indicators-hd`} className="grid grid-cols-1 min-w-0 gap-3.5">
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <span id={`${uid}-indicators-hd`} className="text-small font-title text-fg">
                            Agent indicators
                          </span>
                          <span className="text-caption tabular-nums text-fg-subtle">
                            {phaseIdx + 1} / {AGENT_PHASES.length}
                          </span>
                        </div>

                        {/* Active mechanism beside horizontal smoked-glass LCD readout */}
                        <div
                          data-part="well"
                          className="flex min-w-0 items-stretch gap-2 rounded-surface in-[[data-material=device]]:rounded-well bg-tray p-1 text-small shadow-(--tray-shade) forced-colors:border"
                        >
                          <div
                            data-part="lcd"
                            className="flex min-w-0 flex-1 flex-col justify-between rounded-control in-[[data-material=device]]:rounded-key bg-field px-3 py-1.5 text-field-ink shadow-(--lcd-edge) forced-colors:border"
                            style={{ backgroundImage: "var(--lcd)" }}
                          >
                            <span className="flex items-center justify-between gap-2 text-caption tabular-nums text-field-ink-subtle">
                              <span className="truncate">{phaseInfo.deviceName}</span>
                              <span className="shrink-0">
                                {phaseIdx + 1}/{AGENT_PHASES.length}
                              </span>
                            </span>
                            <span className="truncate text-small font-title text-field-ink">{phaseInfo.line}</span>
                          </div>
                        </div>

                        {/* 3x2 recessed mechanism wells */}
                        <div role="radiogroup" aria-label="Agent indicator phase" className="grid grid-cols-2 gap-x-2.5 gap-y-3 sm:grid-cols-3">
                          {AGENT_PHASES.map(({ phase: p, words }) => {
                            const on = p === phase;
                            return (
                              <button
                                key={p}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => {
                                  setPhase(p);
                                  play("notch");
                                  pulseMechanism(950);
                                }}
                                className="matter-target relative flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-surface in-[[data-material=device]]:rounded-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                              >
                                <span
                                  data-part="well"
                                  className="grid w-full place-items-center rounded-surface in-[[data-material=device]]:rounded-well bg-tray p-1 text-caption shadow-(--tray-shade) forced-colors:border"
                                >
                                  <span className={"py-2 text-caption " + (on && streaming ? "text-fg" : "text-fg-muted")}>{words}</span>
                                </span>
                                <span className="flex max-w-full items-center gap-1.5">
                                  <span
                                    aria-hidden="true"
                                    data-part="light"
                                    className={
                                      "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
                                      (on ? "bg-lamp-on" : "bg-lamp-off")
                                    }
                                  />
                                  <span
                                    data-part="lettering"
                                    className={
                                      "matter-legend truncate text-caption font-label " +
                                      (on ? "text-fg" : "text-legend-quiet")
                                    }
                                  >
                                    {words}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Quiet Hairline Gate & Guardrails */}
                      <section aria-labelledby={`${uid}-gate-hd`} className="grid grid-cols-1 min-w-0 gap-3.5 border-t border-line pt-5">
                        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                          <span id={`${uid}-gate-hd`} className="flex items-center gap-2 text-small font-title text-fg">
                            <SignalLamp status={gateStatus} />
                            <span>
                              {gateStatus === "waiting"
                                ? "Write gate · CH 02"
                                : gateStatus === "running"
                                  ? "Running verification"
                                  : "Synced · CH 02"}
                            </span>
                          </span>
                          <span className="text-caption tabular-nums text-fg-subtle">
                            {tokensK}k · {progress}%
                          </span>
                        </div>

                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <Button variant="primary" size="sm" icon={<PlayIcon size={13} />} onClick={stepTask}>
                            {gateStatus === "waiting" ? "Approve write" : "Step task"}
                          </Button>
                          <Button variant="secondary" size="sm" onClick={resetSession}>
                            Reset
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 min-w-0 gap-2.5 border-t border-line pt-3.5">
                          <Switch label="Auto-approve reads" checked={autoReads} onCheckedChange={setAutoReads} />
                          <Switch label="Strict sandbox" checked={strictSandbox} onCheckedChange={setStrictSandbox} />
                        </div>
                      </section>
                    </div>
                  </div>
                )}

                {/* ---------- COMMAND VIEW (Full components-style CommandMenu showcase) ---------- */}
                {view === "command" && (
                  <div className="grid grid-cols-1 min-w-0 justify-items-center gap-4 py-2">
                    <div className="flex w-full max-w-xl min-w-0 flex-wrap items-center justify-between gap-2">
                      <span className="text-small font-title text-fg">
                        Command palette · <span className="tabular-nums text-fg-subtle">⌘K</span>
                      </span>
                      <span className="text-caption text-fg-subtle">
                        Type to filter · ↵ runs · esc clears
                      </span>
                    </div>

                    <div
                      data-part="screen"
                      className="w-full max-w-xl min-w-0 overflow-hidden rounded-surface border border-line bg-cut text-fg shadow-float forced-colors:border"
                    >
                      <CommandPanel
                        groups={commandGroups}
                        query={cmdQuery}
                        onQueryChange={(q) => {
                          setCmdQuery(q);
                          setCmdStatus(null);
                        }}
                        onSelect={handleCommandSelect}
                        status={cmdStatus}
                        initialSource="pointer"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- AGENTS VIEW (ParallelAgents + Smoked LCD Telemetry + Reels + Voice Audition + Limits) ---------- */}
                {view === "agents" && (
                  <div className="grid grid-cols-1 min-w-0 items-start gap-7 lg:grid-cols-2">
                    <div className="grid grid-cols-1 min-w-0 gap-6">
                      <ParallelAgents title="Standalone dispatch · 4 ch" agents={DISPATCH_AGENTS} done={0} total={4} className="max-w-none" />

                      <section aria-labelledby={`${uid}-lcd-hd`} className="grid grid-cols-1 min-w-0 gap-3 border-t border-line pt-5">
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <span id={`${uid}-lcd-hd`} className="text-small font-title text-fg">
                            Session telemetry · CH 02
                          </span>
                          <span className="text-caption tabular-nums text-fg-subtle">
                            {progress}% · {ctxLimit}k cap
                          </span>
                        </div>
                        <div data-part="well" className="rounded-surface in-[[data-material=device]]:rounded-well bg-tray p-1.5 shadow-(--tray-shade) forced-colors:border">
                          <div
                            data-part="lcd"
                            className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key bg-field px-3 py-2.5 text-field-ink shadow-(--lcd-edge) forced-colors:border"
                            style={{ backgroundImage: "var(--lcd)" }}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                data-part="chip"
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-control bg-chip px-2 py-0.5 text-caption font-label tabular-nums text-chip-ink"
                              >
                                <SignalLamp status={gateStatus} />
                                <span>{gateWord}</span>
                              </span>
                              <span className="truncate text-caption tabular-nums text-field-ink-subtle">00M 19S 04F</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                              <SevenSegment value={tokensK} digits={4} label="Session kilotokens" className="text-caption" />
                              <span className="text-caption tabular-nums text-field-ink-subtle">k</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section aria-labelledby={`${uid}-reels-hd`} className="grid grid-cols-1 min-w-0 gap-3 border-t border-line pt-5">
                        <div className="flex items-center justify-between gap-2">
                          <span id={`${uid}-reels-hd`} className="text-small font-title text-fg">
                            Transport · Reel
                          </span>
                          <span className="text-caption tabular-nums text-fg-subtle">
                            {progress}%
                          </span>
                        </div>
                        <Progress
                          label="Session progress"
                          hideLabel
                          value={progress}
                          max={100}
                          status={progress >= 100 ? "done" : "active"}
                          message={selectedFile.spec}
                        />
                      </section>
                    </div>

                    <div className="grid grid-cols-1 min-w-0 gap-6 lg:border-l lg:border-line lg:pl-7">
                      <section aria-labelledby={`${uid}-voices-hd`} className="grid grid-cols-1 min-w-0 gap-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span id={`${uid}-voices-hd`} className="text-small font-title text-fg">
                            Voice audition · Web Audio
                          </span>
                          <span className="text-caption text-fg-subtle">
                            Hand-triggered only
                          </span>
                        </div>

                        <div
                          data-part="well"
                          className="grid grid-cols-2 gap-1 rounded-surface in-[[data-material=device]]:rounded-well bg-tray p-1.5 shadow-(--tray-shade) sm:grid-cols-4 forced-colors:border"
                        >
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
                              onClick={() => play(v.voice)}
                              className={KEY_BASE + " h-10 bg-block px-2.5 text-fg shadow-(--key-lift)"}
                            >
                              {v.label}
                            </button>
                          ))}
                        </div>
                      </section>

                      <section aria-labelledby={`${uid}-limits-hd`} className="grid grid-cols-1 min-w-0 gap-5 border-t border-line pt-5">
                        <div className="flex items-center justify-between gap-2">
                          <span id={`${uid}-limits-hd`} className="text-small font-title text-fg">
                            Hardware limits
                          </span>
                          <span className="text-caption tabular-nums text-fg-subtle">
                            {ctxLoad}% load
                          </span>
                        </div>

                        <div className="justify-self-center">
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

              {/* ======================== SIGNATURE CONTINUOUS WAVEFORM TAPE ======================== */}
              <div
                data-part="tape"
                className="relative z-1 flex h-11 min-w-0 items-center px-6 sm:px-8"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line" />
                <div role="tablist" aria-label="Session timeline" className="relative z-10 grid w-full grid-cols-6 items-center">
                  {files.map((f, i) => {
                    const isCurrent = f.id === selectedFile.id;
                    const barCount = 10;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Jump to ${f.name}`}
                        onClick={() => {
                          play("notch", { pitch: 0.94 + (i / Math.max(1, files.length - 1)) * 0.14 });
                          selectFile(f.id);
                        }}
                        className="matter-target relative flex h-9 cursor-pointer items-center justify-around px-0.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
                      >
                        {Array.from({ length: barCount }, (_, b) => {
                          const edge = b === 0 || b === barCount - 1 ? 0.55 : 1;
                          const h = Math.round(2 + tickLevel(i * 13 + b) * edge * 12);
                          const inked = i < selectedIdx || (i === selectedIdx && b < barCount / 2);
                          return (
                            <span
                              key={b}
                              aria-hidden="true"
                              className={
                                "block w-[1.5px] rounded-pill " +
                                (inked ? "bg-fg" : "bg-fg opacity-20")
                              }
                              style={{ height: h }}
                            />
                          );
                        })}
                        {isCurrent && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-1 left-1/2 w-[1.5px] -translate-x-1/2 bg-signal"
                          >
                            <span className="absolute -left-[2px] top-0 size-1.5 rounded-pill bg-signal" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ======================== PRINTED-ON-GLASS BOTTOM READOUT & CLICK WHEEL ======================== */}
              <div className="relative z-1 flex min-w-0 flex-wrap items-center justify-between gap-4 px-6 pt-3 pb-6 sm:px-8">
                <div className="grid min-w-0 gap-0.5">
                  <span className="truncate text-h1 font-title text-fg">{VIEW_TITLES[view]}</span>
                  <span className="truncate text-caption text-fg-subtle">
                    {selectedFile.name} · {selectedFile.spec}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-7">
                  {/* Printed-on-glass tabular readout: status lamp + 32px Geist numeral + muted total */}
                  <div className="flex items-center gap-3 tabular-nums">
                    <SignalLamp status={gateStatus} />
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-figure leading-none font-title text-fg">{countNum}</span>
                      <span className="text-h2 font-normal text-fg-subtle">/ {countTotal}</span>
                    </span>
                  </div>

                  {/* Circular tactile click-wheel D-pad in machined aluminium collar */}
                  <div
                    data-part="collar"
                    className="grid size-24 shrink-0 place-items-center rounded-pill bg-tray p-1.5 shadow-(--tray-shade) forced-colors:border"
                  >
                    <div
                      data-part="cap"
                      className="relative grid size-full place-items-center rounded-pill bg-dial text-dial-ink shadow-(--dial-lift) select-none forced-colors:border"
                    >
                      <button
                        type="button"
                        aria-label="Previous file"
                        onClick={() => stepFile(-1)}
                        className="absolute top-1.5 left-1/2 grid size-6 -translate-x-1/2 cursor-pointer place-items-center rounded-pill text-dial-ink opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2 fill-current">
                          <polygon points="5,2 8.5,7.5 1.5,7.5" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        aria-label="Next file"
                        onClick={() => stepFile(1)}
                        className="absolute bottom-1.5 left-1/2 grid size-6 -translate-x-1/2 cursor-pointer place-items-center rounded-pill text-dial-ink opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2 fill-current">
                          <polygon points="5,8 8.5,2.5 1.5,2.5" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        aria-label="Previous mode"
                        onClick={() => stepView(-1)}
                        className="absolute left-1.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-pill text-dial-ink opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2 fill-current">
                          <polygon points="2,5 7.5,1.5 7.5,8.5" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        aria-label="Next mode"
                        onClick={() => stepView(1)}
                        className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-pill text-dial-ink opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2 fill-current">
                          <polygon points="8,5 2.5,1.5 2.5,8.5" />
                        </svg>
                      </button>

                      {/* Center transport key */}
                      <button
                        type="button"
                        data-part="key"
                        aria-label={gateStatus === "waiting" ? "Approve write" : "Step active task"}
                        onClick={stepTask}
                        className="grid size-9 cursor-pointer place-items-center rounded-pill bg-dial text-dial-ink shadow-(--dial-lift) transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--dial-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
                      >
                        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 translate-x-px fill-current">
                          <polygon points="3,2 10,6 3,10" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Global ⌘K hardware Command Menu dialog */}
        <CommandMenu
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          groups={commandGroups}
          openedBy={cmdOpenedBy}
          onSelect={handleCommandSelect}
        />
      </div>
    </Toaster>
  );
}

/** Device's agent workstation, drawn as the one Agent workspace. */
export function AgentWorkspaceDeviceBody(props: AgentWorkspaceProps) {
  return (
    <div data-body="device" className="contents">
      <DeviceWorkspaceInner {...props} />
    </div>
  );
}
