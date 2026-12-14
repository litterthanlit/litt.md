/**
 * AgentDiff, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): compact file changes and monochrome diff
 * review on one white paper.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, no outline and nothing cast).
 * - Monochrome craft: additions read in crisp ink (`text-fg font-label`), removals read quiet (`text-fg-muted` with a
 *   clean strikethrough inside the diff well) — zero rainbow syntax clutter.
 * - Tapping any file opens its diff hunk in a quiet grey bubble on Flat's responsive transition; optional footer lets
 *   hosts wire Revert / Apply actions cleanly when reviewing a patch.
 */
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon, ChevronRightIcon, FileIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type AgentDiffLine = {
  /** Line kind: added, removed, or unchanged context. */
  type: "add" | "del" | "ctx";
  /** Source text for this line. */
  text: string;
};

export type AgentDiffFile = {
  /** Stable identifier for this file entry. */
  id: string;
  /** File path, e.g. "components/prompt-box.tsx". */
  path: string;
  /** Number of added lines. */
  added: number;
  /** Number of removed lines. */
  removed: number;
  /** Optional hunk lines shown in a quiet monochrome well when clicked. */
  lines?: AgentDiffLine[];
};

export type AgentDiffProps = {
  /** Card title, e.g. "File changes". */
  title?: string;
  /** Ordered list of changed files. */
  files: AgentDiffFile[];
  /** Controlled expanded file id, or null. Pair with `onOpenChange`. */
  openId?: string | null;
  /** Initial expanded file id when uncontrolled. Default null. */
  defaultOpenId?: string | null;
  /** Fires when the person expands or collapses a file diff. */
  onOpenChange?: (id: string | null) => void;
  /** Optional primary apply callback; renders a clean footer when provided. */
  onApply?: () => void;
  /** Optional secondary revert callback; shown beside Apply when provided. */
  onRevert?: () => void;
  /** When true, footer settles into an Applied confirmation line. */
  applied?: boolean;
  className?: string;
};

function splitPath(full: string): { dir: string; name: string } {
  const idx = full.lastIndexOf("/");
  if (idx === -1) return { dir: "", name: full };
  return { dir: full.slice(0, idx + 1), name: full.slice(idx + 1) };
}

/** Flat's agent file-changes card: one white paper, tabular line counts, and an expandable monochrome diff well. */
export function AgentDiff({
  title = "File changes",
  files,
  openId: controlledOpen,
  defaultOpenId = null,
  onOpenChange,
  onApply,
  onRevert,
  applied = false,
  className = "",
}: AgentDiffProps) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const titleId = useId();
  const [ownOpen, setOwnOpen] = useState<string | null>(defaultOpenId);
  const activeOpen = controlledOpen !== undefined ? controlledOpen : ownOpen;

  const totalAdd = files.reduce((sum, f) => sum + f.added, 0);
  const totalDel = files.reduce((sum, f) => sum + f.removed, 0);
  const hasFooter = Boolean(onApply || onRevert || applied);

  const toggle = (id: string) => {
    const next = activeOpen === id ? null : id;
    if (controlledOpen === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-depth-part="agent-diff"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5 in-[.flat-stage]:gap-2.5 in-[.flat-stage]:p-4"
      >
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p id={titleId} className="min-w-0 truncate text-body font-title text-fg">
            {title}
          </p>
          <span className="shrink-0 text-small font-normal tabular-nums text-fg-muted">
            {files.length} {files.length === 1 ? "file" : "files"}
          </span>
        </div>

        <div data-delta="" className="flex min-w-0 items-end justify-between gap-4">
          <div className="grid min-w-0 gap-0.5">
            <span className="text-caption font-normal text-fg-muted">Lines added</span>
            <span className="text-figure tabular-nums text-fg">{totalAdd}</span>
          </div>
          <div className="grid shrink-0 justify-items-end gap-0.5 text-right">
            <span className="text-caption font-normal text-fg-muted">Removed</span>
            <span className="text-small font-title tabular-nums text-fg">{totalDel}</span>
          </div>
        </div>

        {totalAdd + totalDel > 0 && (
          <span data-delta-track="" aria-hidden="true" className="hidden">
            <span style={{ flexGrow: totalAdd }} />
            <span style={{ flexGrow: totalDel }} />
          </span>
        )}

        <ul className="grid min-w-0 grid-cols-1">
          {files.map((file) => {
            const hasLines = Boolean(file.lines && file.lines.length > 0);
            const isOpen = hasLines && activeOpen === file.id;
            const { dir, name } = splitPath(file.path);

            const rowInner = (
              <>
                <span
                  aria-hidden="true"
                  className={
                    "grid size-8 shrink-0 place-items-center rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
                    "bg-block text-fg"
                  }
                >
                  <FileIcon size={14} />
                </span>

                <span className="flex min-w-0 flex-1 items-baseline gap-1 text-left">
                  <span className="min-w-0 truncate font-mono text-small font-title text-fg">{name}</span>
                  {dir && <span className="hidden min-w-0 truncate font-mono text-small font-normal text-fg-subtle @xs:inline">{dir}</span>}
                </span>

                <span data-counts="" className="flex shrink-0 items-baseline gap-1.5 font-mono text-small tabular-nums">
                  <span className="font-title text-fg">
                    +{file.added}
                    <span className="sr-only"> added</span>
                  </span>
                  <span className="font-normal text-fg-muted">
                    −{file.removed}
                    <span className="sr-only"> removed</span>
                  </span>
                </span>

                {hasLines && (
                  <span
                    aria-hidden="true"
                    className={
                      "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
                      (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")
                    }
                  >
                    <ChevronRightIcon size={13} />
                  </span>
                )}
              </>
            );

            return (
              <li key={file.id} className="grid min-w-0 grid-cols-1">
                {hasLines ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggle(file.id)}
                    className="matter-target relative -mx-2 flex min-h-11 min-w-0 w-[calc(100%+1rem)] cursor-pointer items-center gap-2.5 rounded-pill px-2 py-1.5 transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-block motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] @sm:gap-3"
                  >
                    {rowInner}
                  </button>
                ) : (
                  <div className="-mx-2 flex min-h-11 min-w-0 w-[calc(100%+1rem)] items-center gap-2.5 rounded-pill px-2 py-1.5 @sm:gap-3">
                    {rowInner}
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {isOpen && file.lines && (
                    <motion.div
                      key="diff"
                      initial={reduced ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0, transition: enter }}
                      exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                      className="mt-1 mb-1.5 min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] bg-block py-1.5 font-mono text-small font-normal"
                    >
                      <div className="grid min-w-0 grid-cols-1 overflow-x-auto">
                        {file.lines.map((line, idx) => (
                          <div
                            data-change={line.type}
                            key={idx}
                            className={
                              "flex min-w-0 items-baseline gap-2 px-3 py-0.5 font-normal " +
                              (line.type === "add"
                                ? "bg-surface-1 text-fg"
                                : line.type === "del"
                                  ? "text-fg-muted line-through"
                                  : "text-fg-muted")
                            }
                          >
                            <span aria-hidden="true" className="w-3 shrink-0 select-none">
                              {line.type === "add" ? "+" : line.type === "del" ? "−" : " "}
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

        {hasFooter && (
          <div data-review-actions="" className="flex min-w-0 items-center justify-between gap-2 pt-1">
            {applied ? (
              <span className="inline-flex items-center gap-1.5 text-small font-title text-fg">
                <CheckIcon size={14} />
                Changes applied
              </span>
            ) : (
              <span className="truncate text-small font-normal text-fg-muted">Ready to apply</span>
            )}

            <div className="flex shrink-0 items-center gap-2">
              {onRevert && (
                <button
                  type="button"
                  data-agent-action="secondary"
                  onClick={onRevert}
                  className="matter-target relative inline-flex h-9 cursor-pointer items-center justify-center rounded-pill bg-block px-3.5 text-small font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-surface-3 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
                >
                  Revert
                </button>
              )}
              {onApply && !applied && (
                <button
                  type="button"
                  data-agent-action="primary"
                  onClick={onApply}
                  className="matter-target relative inline-flex h-9 cursor-pointer items-center justify-center rounded-pill bg-fg px-4 text-small font-title text-canvas transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-90 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
