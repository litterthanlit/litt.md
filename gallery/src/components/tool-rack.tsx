/**
 * ToolRack: a frameless Device agent tool & MCP permission matrix with recessed hardware selector wells.
 *
 * - Hardware patch-bay grammar: each connected tool sits between crisp 1px hairlines with a tiny recessed signal
 *   lamp (`bg-lamp-on` for Auto, orange `bg-accent` strictly for Ask/gated, `bg-lamp-off` for Off), All Geist name
 *   and Geist Mono scope, and a concentric 3-position recessed selector well (`Off` / `Ask` / `Auto`, `rounded-surface`
 *   8px around `p-1` 4px and `rounded-control` 4px keys).
 * - Quick safety controls: one-tap `Safe mode` snaps every active tool to `Ask`, while `Lock all` disarms every
 *   tool to `Off` and updates the smoked-LCD status readout cleanly.
 * - Sound & R4: silent and still at rest. Every selector toggle plays Device's `switch` / `notch` voice only in
 *   response to a real hand, with one roving radiogroup tab stop per tool.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type ToolMode = "off" | "ask" | "auto";

export type ToolPermission = {
  /** Stable identifier. */
  id: string;
  /** Short human-readable tool name in All Geist (e.g. "File write"). */
  name: string;
  /** Monospace scope or capability detail (e.g. "src/** · patch"). */
  scope: string;
  /** Current permission level. */
  mode: ToolMode;
};

export type ToolRackProps = {
  /** Header title printed in All Geist. Defaults to "Tool permissions". */
  title?: string;
  /** Initial list of tools and their modes. */
  tools?: ToolPermission[];
  /** Called whenever any tool's permission mode changes. */
  onToolsChange?: (tools: ToolPermission[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_TOOL_PERMISSIONS: ToolPermission[] = [
  { id: "read", name: "File read", scope: "repo/** · readonly", mode: "auto" },
  { id: "write", name: "File write", scope: "src/** · patch", mode: "ask" },
  { id: "shell", name: "Shell exec", scope: "npm test, check", mode: "ask" },
  { id: "git", name: "Git push", scope: "origin/feature/*", mode: "off" },
];

const MODES: { id: ToolMode; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "ask", label: "Ask" },
  { id: "auto", label: "Auto" },
];

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function ToolLamp({ mode }: { mode: ToolMode }) {
  const tone = mode === "ask" ? "bg-accent" : mode === "auto" ? "bg-lamp-on" : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-2 shrink-0 rounded-pill shadow-(--lamp-recess) forced-colors:border " + tone}
    />
  );
}

/** Frameless Device agent tool & MCP permission matrix with recessed 3-way hardware selector wells and smoked-LCD readout. */
export function ToolRack({
  title = "Tool permissions",
  tools: initialTools = DEFAULT_TOOL_PERMISSIONS,
  onToolsChange,
  className = "",
}: ToolRackProps) {
  const uid = useId();
  const { play } = useSound();

  const [tools, setTools] = useState<ToolPermission[]>(initialTools);
  const [live, setLive] = useState("");

  const autoCount = tools.filter((t) => t.mode === "auto").length;
  const askCount = tools.filter((t) => t.mode === "ask").length;
  const armedCount = autoCount + askCount;

  function setToolMode(id: string, mode: ToolMode) {
    const target = tools.find((t) => t.id === id);
    if (!target || target.mode === mode) return;
    const next = tools.map((t) => (t.id === id ? { ...t, mode } : t));
    setTools(next);
    onToolsChange?.(next);
    play("switch");
    setLive(`${target.name} set to ${mode}.`);
  }

  function applySafeMode() {
    const next = tools.map((t) => (t.mode === "auto" ? { ...t, mode: "ask" as const } : t));
    setTools(next);
    onToolsChange?.(next);
    play("key-down");
    setLive("Safe mode active: all armed tools require approval.");
  }

  function toggleLockAll() {
    const allOff = armedCount === 0;
    const next = allOff ? initialTools : tools.map((t) => ({ ...t, mode: "off" as const }));
    setTools(next);
    onToolsChange?.(next);
    play("key-down");
    setLive(allOff ? "Restored default tool permissions." : "All tools locked off.");
  }

  function onModeKeyDown(tool: ToolPermission, e: KeyboardEvent<HTMLDivElement>) {
    const idx = MODES.findIndex((m) => m.id === tool.mode);
    const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const to = fwd ? (idx + 1) % MODES.length : back ? (idx - 1 + MODES.length) % MODES.length : e.key === "Home" ? 0 : e.key === "End" ? MODES.length - 1 : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    setToolMode(tool.id, MODES[to]!.id);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  }

  return (
    <div data-body="device" className={"grid w-full max-w-lg min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="text-small font-title text-fg">
          {title}
        </span>
        <span className="text-caption tabular-nums text-fg-subtle">
          {autoCount} auto · {askCount} ask · {tools.length - armedCount} off
        </span>
      </div>

      {/* Tool rows parted by quiet 1px hairlines */}
      <div role="list" aria-labelledby={`${uid}-title`} className="divide-y divide-line">
        {tools.map((tool) => (
          <div
            key={tool.id}
            role="listitem"
            className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <ToolLamp mode={tool.mode} />
              <div className="grid min-w-0 gap-0.5">
                <span className="truncate text-small font-title text-fg">{tool.name}</span>
                <span className="truncate font-mono text-caption text-fg-subtle">{tool.scope}</span>
              </div>
            </div>

            {/* Recessed 3-position hardware selector well (8px outer, 4px padding, 4px keys) */}
            <div
              role="radiogroup"
              aria-label={`${tool.name} permission`}
              onKeyDown={(e) => onModeKeyDown(tool, e)}
              data-part="well"
              className="grid shrink-0 grid-cols-3 gap-0.5 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
            >
              {MODES.map((m) => {
                const selected = tool.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    data-part="key"
                    onClick={() => setToolMode(tool.id, m.id)}
                    className={
                      "matter-target relative inline-flex h-7 min-w-11 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 " +
                      "transition-[transform,box-shadow,background-color,color] duration-(--dur-instant) ease-matter " +
                      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                      (selected
                        ? "bg-block text-fg shadow-(--key-lift) forced-colors:border-2"
                        : "bg-transparent text-fg-muted hover:text-fg forced-colors:border")
                    }
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer hairline: quick safety keys + smoked-LCD readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex items-center gap-1.5">
          <button type="button" data-part="key" onClick={applySafeMode} className={MICRO_KEY}>
            Safe mode
          </button>
          <button type="button" data-part="key" onClick={toggleLockAll} className={MICRO_KEY}>
            {armedCount === 0 ? "Restore" : "Lock all"}
          </button>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (askCount > 0 ? "bg-accent" : armedCount > 0 ? "bg-field-ink/60" : "bg-field-ink/25")
            }
          />
          <span>
            {armedCount} armed · {askCount} gated
          </span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
