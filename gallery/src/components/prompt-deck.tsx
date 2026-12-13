/**
 * PromptDeck: a frameless Device agent prompt console with context chips, recessed effort selector, and smoked-LCD run readout.
 *
 * - Clean theme-native composer: borderless All Geist multiline input parted by 1px hairlines (never a dark LCD
 *   textarea!), with removable Geist Mono file context chips at the top (`rounded-control` chips with concentric
 *   remove keys) and a recessed 3-key hardware effort selector (`Fast` / `Balanced` / `Deep`) + smoked-LCD status
 *   readout + tactile Dispatch/Stop key at the foot.
 * - Direct hand response: pressing `Enter` (without Shift) or clicking `Dispatch` latches the deck into `Running`
 *   mode with a tiny red REC lamp on the smoked-LCD readout; pressing `Stop` aborts cleanly. Silent and still on
 *   load (R4).
 */
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type PromptEffort = "fast" | "balanced" | "deep";

export type PromptContextFile = {
  id: string;
  name: string;
};

export type PromptDeckProps = {
  /** Placeholder text inside the borderless composer. */
  placeholder?: string;
  /** Initial prompt draft text. */
  defaultValue?: string;
  /** Initial attached context files shown as removable Geist Mono chips. */
  defaultFiles?: PromptContextFile[];
  /** Initial effort preset. Defaults to "balanced". */
  defaultEffort?: PromptEffort;
  /** Called when the user dispatches a prompt. */
  onDispatch?: (prompt: string, effort: PromptEffort, files: PromptContextFile[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_PROMPT_FILES: PromptContextFile[] = [
  { id: "tokens", name: "tokens.css" },
  { id: "button", name: "button.tsx" },
];

const EXTRA_FILE: PromptContextFile = { id: "session", name: "session.ts" };

const EFFORTS: { id: PromptEffort; label: string }[] = [
  { id: "fast", label: "Fast" },
  { id: "balanced", label: "Balanced" },
  { id: "deep", label: "Deep" },
];

const CHIP_REMOVE_RADIUS = "rounded-[max(calc(var(--radius-control)-4px),min(calc(var(--radius-control)-2px),2px))]";

/** Frameless Device agent prompt deck with removable context chips, recessed effort well, and smoked-LCD status readout. */
export function PromptDeck({
  placeholder = "Describe the next change or verification sweep…",
  defaultValue = "Audit focus rings across Device hardware controls and fix any sub-44px coarse targets.",
  defaultFiles = DEFAULT_PROMPT_FILES,
  defaultEffort = "balanced",
  onDispatch,
  className = "",
}: PromptDeckProps) {
  const uid = useId();
  const { play } = useSound();

  const [value, setValue] = useState(defaultValue);
  const [files, setFiles] = useState<PromptContextFile[]>(defaultFiles);
  const [effort, setEffort] = useState<PromptEffort>(defaultEffort);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [lastDispatched, setLastDispatched] = useState<string | null>(null);
  const [live, setLive] = useState("");

  /* Only steps while actively dispatched by a user hand (never on mount). */
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s >= 3) {
          setRunning(false);
          setLive("Agent turn completed.");
          return 3;
        }
        return s + 1;
      });
    }, 900);
    return () => window.clearInterval(t);
  }, [running]);

  function removeFile(id: string) {
    const f = files.find((x) => x.id === id);
    if (!f) return;
    setFiles((prev) => prev.filter((x) => x.id !== id));
    play("notch");
    setLive(`Removed ${f.name} from context.`);
  }

  function attachSampleFile() {
    const pool = [...DEFAULT_PROMPT_FILES, EXTRA_FILE];
    const missing = pool.find((candidate) => !files.some((f) => f.id === candidate.id));
    if (!missing) return;
    setFiles((prev) => [...prev, missing]);
    play("key-down");
    setLive(`Attached ${missing.name}.`);
  }

  function dispatch() {
    const trimmed = value.trim();
    if (!trimmed) return;
    play("key-down");
    setStep(1);
    setRunning(true);
    setLastDispatched(trimmed);
    onDispatch?.(trimmed, effort, files);
    setLive(`Dispatched on ${effort} effort with ${files.length} attached files.`);
  }

  function stopRun() {
    play("key-up");
    setRunning(false);
    setLive("Stopped active run.");
  }

  function onTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (running) stopRun();
      else dispatch();
    }
  }

  function onEffortKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = EFFORTS.findIndex((x) => x.id === effort);
    const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const to = fwd ? (idx + 1) % EFFORTS.length : back ? (idx - 1 + EFFORTS.length) % EFFORTS.length : e.key === "Home" ? 0 : e.key === "End" ? EFFORTS.length - 1 : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = EFFORTS[to]!;
    setEffort(next.id);
    play("notch");
    setLive(`Effort set to ${next.label}.`);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  }

  const canAttach = files.length < 3;
  const lcdText = running ? `RUN · ${step}/3` : lastDispatched ? "DONE" : "READY";

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-2.5 text-fg " + className}>
      {/* Context chip strip parted by a quiet hairline */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {files.map((file) => (
            <span
              key={file.id}
              className="inline-flex h-6 max-w-full min-w-0 items-center gap-1 rounded-control border border-line bg-surface-1 pr-0.5 pl-2 font-mono text-caption text-fg forced-colors:border"
            >
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => removeFile(file.id)}
                className={
                  "relative grid size-5 shrink-0 cursor-pointer place-items-center bg-block text-fg shadow-(--key-lift) select-none " +
                  CHIP_REMOVE_RADIUS +
                  " hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border " +
                  "pointer-coarse:before:absolute pointer-coarse:before:-inset-3"
                }
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-none stroke-current [stroke-linecap:round] [stroke-width:1.6]">
                  <path d="M5 5l6 6M11 5l-6 6" />
                </svg>
              </button>
            </span>
          ))}
          {canAttach && (
            <button
              type="button"
              data-part="key"
              onClick={attachSampleFile}
              className="matter-target relative inline-flex h-6 cursor-pointer items-center rounded-control border border-line bg-cut px-2 text-caption font-title text-fg-muted select-none pointer-coarse:h-11 hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
            >
              + File
            </button>
          )}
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
              (running ? "bg-signal" : "bg-field-ink/40")
            }
          />
          <span>{lcdText}</span>
        </span>
      </div>

      {/* Borderless All Geist multiline prompt field */}
      <label htmlFor={`${uid}-input`} className="sr-only">
        Agent prompt
      </label>
      <textarea
        id={`${uid}-input`}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onTextareaKeyDown}
        className="w-full min-w-0 resize-none rounded-control border border-transparent bg-transparent px-1 py-1 text-body text-fg outline-none placeholder:text-fg-subtle focus-visible:border-focus focus-visible:shadow-(--focus-ring)"
      />

      {/* Bottom hairline deck: recessed 3-key effort well + Dispatch/Stop hardware key */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2.5 border-t border-line pt-2.5">
        <div
          role="radiogroup"
          aria-label="Reasoning effort"
          onKeyDown={onEffortKeyDown}
          data-part="well"
          className="grid grid-cols-3 gap-0.5 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
        >
          {EFFORTS.map((item) => {
            const selected = effort === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                data-part="key"
                onClick={() => {
                  setEffort(item.id);
                  play("notch");
                  setLive(`Effort set to ${item.label}.`);
                }}
                className={
                  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2.5 text-caption font-title select-none pointer-coarse:h-11 " +
                  "transition-[transform,box-shadow,background-color,color] duration-(--dur-instant) ease-matter " +
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                  (selected
                    ? "bg-block text-fg shadow-(--key-lift) forced-colors:border-2"
                    : "bg-transparent text-fg-muted hover:text-fg forced-colors:border")
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-part="key"
          disabled={!running && value.trim().length === 0}
          onClick={running ? stopRun : dispatch}
          className={
            "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
            "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
            "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
            "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
            (running ? "bg-block text-fg" : "bg-fg text-canvas")
          }
        >
          {running ? (
            <>
              <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-signal forced-colors:border" />
              <span>Stop</span>
            </>
          ) : (
            <span>Dispatch ↵</span>
          )}
        </button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
