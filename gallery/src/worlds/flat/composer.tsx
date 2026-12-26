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
 * - The contract (text area, keys, files, live regions) is composer.tsx's.
 */
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { FileIcon, StopIcon, XIcon } from "@/components/icons";

const PAPER =
  "matter-paper matter-edge group/box relative grid w-full min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg transition-[box-shadow] duration-(--dur-instant) ease-matter sm:p-5 " +
  "has-[textarea:focus-visible]:outline-(length:--focus-width) has-[textarea:focus-visible]:outline-offset-(--focus-gap) has-[textarea:focus-visible]:outline-focus " +
  "data-[disabled]:bg-surface-2 forced-colors:border";

/* No frame inside the composer: the ask sits on the paper, and the focus ring goes around the paper, as every other world's does. */
const AREA =
  "field-sizing-content block min-h-13 -mx-1.5 w-[calc(100%+12px)] min-w-0 resize-none overflow-y-hidden rounded-none border-0 bg-transparent px-1.5 py-0 text-body text-fg " +
  "outline-none placeholder:text-fg-muted pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";


/** Depth, the composer: the ask on its own paper, quiet chips, the tools and a primary Send with ⌘↵. */
export function ComposerFlatBody({ className, disabled, big, chips, label, areaId, area, tools, send, status, coarse, drop }: ComposerBodyProps) {
  const size = big ? "md" : "sm";
  return (
    <div data-body="flat" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div role="group" aria-label={label} data-depth-part="composer" data-part="paper" data-disabled={disabled ? "" : undefined} {...drop} className={PAPER + drop.className}>
        <div className="relative">
          <label htmlFor={areaId} className="sr-only">
            {label}
          </label>
          <textarea id={areaId} data-bare="" rows={2} className={AREA} {...area} />
        </div>

        <div className="@container/row flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">
          <ul role="list" aria-label="Context" className={"m-0 hidden min-w-0 flex-[1_1_14rem] list-none flex-wrap p-0 has-[li]:flex pointer-coarse:basis-full " + (coarse ? "gap-3" : "gap-1.5")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>
          <div className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
            {tools}
            <Button
              ref={send.ref}
              variant={send.streaming || send.quiet ? "secondary" : "primary"}
              size={size}
              type="button"
              icon={send.streaming ? <StopIcon /> : undefined}
              keys={send.streaming ? undefined : "⌘↵"}
              aria-label={send.streaming ? "Stop" : "Send"}
              aria-keyshortcuts="Meta+Enter Control+Enter"
              disabled={send.disabled}
              onFocus={send.onFocus}
              onBlur={send.onBlur}
              onClick={send.onClick}
            >
              {send.streaming ? "Stop" : "Send"}
            </Button>
          </div>
        </div>
      </div>


      {status}
    </div>
  );
}

/** Depth, the chip: a quiet grey name; the X shows on hover or focus. */
export function FileChipFlatBody({ name, sizeText: _sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
  return (
    <span
      data-body="flat"
      className={["group/chip inline-flex h-7 max-w-full min-w-0 items-center gap-0.5 rounded-pill bg-block text-small text-fg-muted", onRemove ? "ps-2.5 pe-1" : "px-2.5", className].join(" ")}
    >
      <FileIcon aria-hidden="true" size={12} className="shrink-0 text-fg-subtle" />
      <span className="ms-1 min-w-0 truncate">{name}</span>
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
          className="matter-target relative grid size-5 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-(--block-hover) hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:w-0 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:opacity-0"
        >
          <XIcon size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
