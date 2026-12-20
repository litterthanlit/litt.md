/**
 * Composer, Depth's body (skills/matter-ui/taste/anatomies.md, Composer): where a person asks an agent or a crew for
 * something. The loud thing is what you write.
 *
 * - Paper on the grey ground. The ask is body text in ink in a borderless field that grows with it: no frame inside the
 *   composer. A focus ring shows around it from the keyboard.
 * - Under it one quiet row: the context chips in grey (a name, removable, the X showing on hover or focus), then the
 *   caller's tools (the model picker is a ghost button), then Send, the one primary, with ⌘↵ shown. While the agent
 *   answers, Send is Stop.
 * - ⌘↵ or Ctrl+Enter sends; Enter breaks the line. Send is off until there is something to send.
 * - The agent's colour is not here: a chip is a name.
 * - The contract (text area, keys, files, count, live regions) is composer.tsx's.
 */
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/button";
import { Kbd } from "@/components/kbd";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { FileIcon, PaperclipIcon, StopIcon, XIcon } from "@/components/icons";

const PAPER =
  "matter-paper group/box relative grid w-full min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg transition-[box-shadow] duration-(--dur-instant) ease-matter sm:p-5 " +
  "data-[dragging]:shadow-(--focus-ring) data-[disabled]:bg-surface-2 forced-colors:border";

/* No frame inside the composer: the ask sits on the paper, and the focus ring goes around the words from the keyboard. */
const AREA =
  "field-sizing-content block max-h-40 min-h-13 -mx-1.5 w-[calc(100%+12px)] min-w-0 resize-none overflow-y-hidden rounded-control border-0 bg-transparent px-1.5 py-0 text-body text-fg " +
  "outline-none placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

const DROP =
  "pointer-events-none absolute inset-0 bg-surface-1 text-body text-fg-muted opacity-0 transition-opacity duration-(--dur-instant) ease-matter group-data-[dragging]/box:opacity-100";

/** Depth, the composer: the ask on its own paper, quiet chips, the tools and a primary Send with ⌘↵. */
export function ComposerFlatBody({ className, disabled, dragging, big, suggestions, drop, chips, label, areaId, area, attach, tools, count, send, hint, status, coarse }: ComposerBodyProps) {
  const size = big ? "md" : "sm";
  return (
    <div data-body="flat" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>
      {suggestions}

      <div role="group" aria-label={label} data-depth-part="composer" data-part="paper" data-dragging={dragging ? "" : undefined} data-disabled={disabled ? "" : undefined} className={PAPER} {...drop}>
        <div className="relative">
          <label htmlFor={areaId} className="sr-only">
            {label}
          </label>
          <textarea id={areaId} data-bare="" rows={2} className={AREA} {...area} />
          <span aria-hidden="true" className={DROP}>
            Drop to attach
          </span>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">
          <ul role="list" aria-label="Context" className={"m-0 hidden min-w-0 basis-full list-none flex-wrap p-0 has-[li]:flex " + (coarse ? "gap-3" : "gap-1.5")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>
          <div className="ms-auto flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2">
            {attach && (
              <>
                {attach.picker}
                <Button variant="ghost" size={size} icon={<PaperclipIcon />} aria-label="Attach files" disabled={disabled} onClick={attach.onClick}>
                  Attach
                </Button>
              </>
            )}
            {tools}
            {count && (
              <span
                id={count.id}
                className={"shrink-0 px-1 text-caption font-normal tabular-nums transition-colors duration-(--dur-instant) ease-matter " + (count.full ? "text-danger" : "text-fg-muted") /* status-ok: field error */}
              >
                <span className="sr-only">Characters used: </span>
                {count.used} / {count.max}
              </span>
            )}
            <Button
              ref={send.ref}
              variant={send.streaming ? "secondary" : "primary"}
              size={size}
              type="button"
              aria-label={send.streaming ? "Stop" : "Send"}
              aria-keyshortcuts="Meta+Enter Control+Enter"
              disabled={send.disabled}
              onFocus={send.onFocus}
              onBlur={send.onBlur}
              onClick={send.onClick}
            >
              {send.streaming ? (
                <>
                  <StopIcon /> Stop
                </>
              ) : (
                <>
                  Send
                  <Kbd>⌘↵</Kbd>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {hint && (
        <p id={hint.id} className="px-control-pad-md text-caption font-normal text-fg-subtle">
          {hint.content}
        </p>
      )}

      {status}
    </div>
  );
}

/** Depth, the chip: a quiet grey name; the X shows on hover or focus. A name with a dot or a slash is a file and is set in the mono face. */
export function FileChipFlatBody({ name, sizeText: _sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
  const file = /[./]/.test(name);
  return (
    <span
      data-body="flat"
      className={["group/chip inline-flex h-7 max-w-full min-w-0 items-center gap-0.5 rounded-pill bg-block text-small text-fg-muted", onRemove ? "ps-2.5 pe-1" : "px-2.5", className].join(" ")}
    >
      <FileIcon aria-hidden="true" size={12} className="shrink-0 text-fg-subtle" />
      <span className={"ms-1 min-w-0 truncate " + (file ? "font-mono" : "")}>{name}</span>
      {uploading && (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="ms-1 shrink-0 text-caption tabular-nums text-fg-muted">
            {percent}%
          </span>
        </>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="matter-target relative grid size-5 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-(--block-hover) hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:w-0 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:opacity-0"
        >
          <XIcon size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
