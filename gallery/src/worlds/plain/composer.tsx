/**
 * Composer, Plain's body (proposals/plain.md): one line to write on.
 *
 * - No panel. The words and the send arrow share the line: 1px at rest, 2px --focus while you write.
 * - Attached files stand above it as underlined names with their size and a cross. Adding and speaking are words under it,
 *   the caller's tools (the model) at the right.
 * - Listening: the row under the line says Cancel and Use these words. Dragging a file over says so in the same place.
 * - What it does (keys, files, suggestions, live regions) is composer.tsx's.
 */
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { ArrowUpIcon, CheckIcon, MicIcon, PlusIcon, StopIcon, XIcon } from "@/components/icons";

const LINE =
  "matter-rule flex min-w-0 items-end gap-3 bg-[linear-gradient(var(--plain-rule),var(--plain-rule))] bg-[length:100%_var(--plain-rule-w)] bg-bottom bg-no-repeat " +
  "[--plain-rule:var(--line-control)] [--plain-rule-w:1px] has-[textarea:focus-visible]:[--plain-rule:var(--focus)] has-[textarea:focus-visible]:[--plain-rule-w:2px] " +
  "group-data-[disabled]/box:[--plain-rule:var(--line)] forced-colors:border-b";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden rounded-none border-0 bg-transparent px-0 py-2.5 text-body font-normal text-fg " +
  "outline-none placeholder:text-fg-muted pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

/** Plain, the composer: the line, the files above it, the words under it. */
export function ComposerPlainBody({ className, disabled, big, coarse, chips, label, areaId, area, tools, send, status, add, voice, dropping, drop }: ComposerBodyProps) {
  const size = big ? "md" : "sm";
  const listening = voice?.listening ?? false;
  return (
    <div data-body="plain" className={["@container/composer min-w-0 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>
      <div role="group" aria-label={label} data-disabled={disabled ? "" : undefined} {...drop} className={"group/box flex min-w-0 flex-col gap-1 " + drop.className}>
        <ul role="list" aria-label="Attached files" className={"@container/files m-0 hidden min-w-0 list-none flex-wrap p-0 has-[li]:flex " + (coarse ? "gap-x-6 gap-y-3" : "gap-x-6 gap-y-1")}>
          <AnimatePresence initial={false}>{chips}</AnimatePresence>
        </ul>
        <div className={LINE}>
          <div className="min-w-0 flex-1">
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} data-bare="" rows={1} className={AREA} {...area} />
          </div>
          <Button
            ref={send.ref}
            variant={send.streaming || send.quiet ? "secondary" : "primary"}
            size={size}
            type="button"
            icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
            aria-label={send.streaming ? "Stop" : "Send"}
            aria-keyshortcuts={coarse ? undefined : "Enter"}
            disabled={send.disabled}
            className="shrink-0 justify-end"
            onFocus={send.onFocus}
            onBlur={send.onBlur}
            onClick={send.onClick}
          />
        </div>
        {listening && voice ? (
          <div key="voice" className="flex min-w-0 flex-wrap items-center gap-6">
            <Button variant="ghost" size={size} type="button" icon={<XIcon />} onClick={voice.onCancel}>
              Cancel
            </Button>
            <Button ref={voice.done} variant="secondary" size={size} type="button" icon={<CheckIcon />} onClick={voice.onDone}>
              Use these words
            </Button>
          </div>
        ) : (
          <div key="tools" className="@container/row flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1">
            {add && (
              <Button variant="ghost" size={size} type="button" icon={<PlusIcon />} disabled={disabled} onClick={add}>
                Add files
              </Button>
            )}
            {voice && !send.streaming && (
              <Button ref={voice.start} variant="ghost" size={size} type="button" icon={<MicIcon />} disabled={disabled} onClick={voice.onStart}>
                Speak
              </Button>
            )}
            {tools && <div className="ms-auto flex min-w-0 items-center gap-6">{tools}</div>}
          </div>
        )}
        {dropping && (
          <p aria-hidden="true" className="m-0 text-small font-title text-fg">
            Drop to add
          </p>
        )}
      </div>
      {status}
    </div>
  );
}

/** Plain, an attachment: its name, underlined, the size in grey and a cross that always shows. */
export function FileChipPlainBody({ name, sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
  return (
    <span data-body="plain" className={"inline-flex min-h-8 max-w-full min-w-0 items-center gap-2 text-small font-normal text-fg " + className}>
      <span className="min-w-0 truncate underline decoration-(--underline) decoration-1 underline-offset-[0.3em]">{name}</span>
      {uploading ? (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="min-w-[4ch] shrink-0 text-right tabular-nums text-fg-muted">
            {percent}%
          </span>
        </>
      ) : (
        sizeText !== null && (
          <>
            <span className="sr-only">, </span>
            <span className="shrink-0 tabular-nums text-fg-muted @max-[12rem]/files:sr-only">{sizeText}</span>
          </>
        )
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="matter-target relative grid size-6 shrink-0 cursor-pointer place-items-center text-fg-muted matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus"
        >
          <XIcon />
        </button>
      )}
    </span>
  );
}
