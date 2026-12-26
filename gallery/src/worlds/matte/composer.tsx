/**
 * Composer, Matte's body: one sheet of white paper you can write on.
 *
 * - The paper wears the fine edge of Matte's fields, so it shows on white as well as on grey.
 * - The words are the loud thing. Under them one row: add, the model, then your voice and Send, a round arrow in ink.
 * - Clicking anywhere on the paper puts the caret in the field, and nothing lights up: the caret says where you are. The
 *   ring is for the keyboard, when Tab brings you here.
 * - What you attach sits above the words: a picture as a picture, any other file by its name. Its X shows on hover and
 *   focus, and always under a finger.
 * - Listening: the words arrive in the field and the row becomes your voice as a line of bars, with a way out and a way on.
 * - Dragging a file over it says "Drop to add" on the paper itself.
 *
 * What it does (keys, files, suggestions, live regions) is composer.tsx's.
 */
import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { ArrowUpIcon, CheckIcon, FileIcon, MicIcon, PlusIcon, StatusIcon, StopIcon, XIcon } from "@/components/icons";
import { useMotionDial } from "@/motion";

const PAPER =
  "matter-paper group/box relative grid w-full min-w-0 cursor-text gap-2 rounded-surface border border-(--matte-field-edge) p-[11px] text-fg " +
  "has-[textarea:focus-visible]:outline-(length:--focus-width) has-[textarea:focus-visible]:outline-offset-(--focus-gap) has-[textarea:focus-visible]:outline-focus " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 forced-colors:has-[textarea:focus]:outline-2 forced-colors:has-[textarea:focus]:outline-solid";

const AREA =
  "block min-h-13 w-full min-w-0 resize-none overflow-y-hidden rounded-none border-0 bg-transparent px-2 pt-1.5 pb-0 text-body text-fg " +
  "outline-none placeholder:text-fg-muted pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

export function ComposerMatteBody({ className, disabled, big, chips, label, areaId, area, tools, send, status, coarse, add, voice, dropping, drop }: ComposerBodyProps) {
  const size = big ? "md" : "sm";
  const listening = voice?.listening ?? false;
  /* The paper is the field: a press on its empty parts is a press on the words. */
  const toField = (e: MouseEvent) => {
    const on = e.target as Element;
    /* A menu your tools open is drawn elsewhere, but React still brings its presses here. */
    if (disabled || !e.currentTarget.contains(on) || on.closest("button, a, input, textarea, select, label, [contenteditable], li")) return;
    e.preventDefault();
    document.getElementById(areaId)?.focus();
  };
  return (
    /* A container has no width of its own, so a parent that shrinks to what it holds would close to nothing: it asks for one. */
    <div data-body="matte" className={["@container/composer min-w-0 [contain-intrinsic-inline-size:min(32rem,100vw-5rem)] max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>
      <div role="group" aria-label={label} data-depth-part="composer" data-part="paper" data-disabled={disabled ? "" : undefined} onMouseDown={toField} {...drop} className={PAPER}>
        <ul role="list" aria-label="Attached files" className={"@container/files m-0 hidden min-w-0 list-none flex-wrap p-0 has-[li]:flex " + (coarse ? "gap-3" : "gap-2")}>
          <AnimatePresence initial={false}>{chips}</AnimatePresence>
        </ul>
        <div className="relative">
          <label htmlFor={areaId} className="sr-only">
            {label}
          </label>
          <textarea id={areaId} data-bare="" rows={2} className={AREA} {...area} />
        </div>

        {listening && voice ? (
          <div key="voice" className="flex min-w-0 items-center gap-3">
            <Button variant="ghost" size={size} type="button" icon={<XIcon />} aria-label="Cancel" onClick={voice.onCancel} />
            <Voice level={voice.level ?? 0} />
            <Button ref={voice.done} variant={send.quiet ? "secondary" : "primary"} size={size} type="button" icon={<CheckIcon />} aria-label="Use these words" className="rounded-pill!" onClick={voice.onDone} />
          </div>
        ) : (
          <div key="tools" className="@container/row flex min-w-0 flex-wrap items-center gap-1">
            {add && <Button variant="ghost" size={size} type="button" icon={<PlusIcon />} aria-label="Add files" disabled={disabled} onClick={add} />}
            {tools}
            <div className="ms-auto flex items-center gap-1">
              {voice && !send.streaming && <Button ref={voice.start} variant="ghost" size={size} type="button" icon={<MicIcon />} aria-label="Speak" disabled={disabled} onClick={voice.onStart} />}
              <Button
                ref={send.ref}
                variant={send.streaming || send.quiet ? "secondary" : "primary"}
                size={size}
                type="button"
                icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
                aria-label={send.streaming ? "Stop" : "Send"}
                aria-keyshortcuts={coarse ? undefined : "Enter"}
                disabled={send.disabled}
                className="rounded-pill!"
                onFocus={send.onFocus}
                onBlur={send.onBlur}
                onClick={send.onClick}
              />
            </div>
          </div>
        )}
        {dropping && (
          <p aria-hidden="true" className="pointer-events-none absolute inset-1.5 m-0 grid place-items-center rounded-well bg-accent-tint text-body text-accent-text">
            Drop to add
          </p>
        )}
      </div>
      {status}
    </div>
  );
}

const BARS = 40;

/** Your voice as a line of bars, newest at the end. With reduced motion it is one word. */
function Voice({ level }: { level: number }) {
  const { reduced } = useMotionDial();
  const now = useRef(level);
  now.current = level;
  const [heard, setHeard] = useState<number[]>(() => Array<number>(BARS).fill(0));
  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setHeard((was) => [...was.slice(1), Math.max(0, Math.min(1, now.current))]), 90);
    return () => window.clearInterval(timer);
  }, [reduced]);
  if (reduced) return <span className="min-w-0 flex-1 text-body text-fg-muted">Listening</span>;
  return (
    <span aria-hidden="true" className="flex h-6 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">
      {heard.map((v, i) => (
        <span key={i} style={{ height: `${Math.round(3 + v * 21)}px` }} className={"w-[3px] shrink-0 rounded-pill forced-colors:bg-[CanvasText] " + (v ? "bg-accent" : "bg-surface-3")} />
      ))}
    </span>
  );
}

const REMOVE =
  "grid size-5 cursor-pointer place-items-center rounded-pill focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus ";
const REACHED = "[@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:opacity-0 ";

/** Matte, an attachment: a picture is a small picture, any other file is its name on a grey slip. */
export function FileChipMatteBody({ name, sizeText, done, uploading, percent, preview, onRemove, className }: FileChipBodyProps) {
  const said = uploading && <span className="sr-only">, uploading {percent} percent</span>;
  if (preview)
    return (
      <span data-body="matte" className={"group/chip relative block size-14 " + className}>
        <img src={preview} alt={name} className={"size-full rounded-control object-cover outline-1 -outline-offset-1 outline-line " + (uploading ? "opacity-50" : "")} />
        {said}
        {uploading && <Uploaded percent={percent} className="absolute inset-x-2 bottom-2" />}
        {onRemove && (
          <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={REMOVE + REACHED + "matter-target absolute -end-1.5 -top-1.5 bg-fg text-canvas"}>
            <XIcon size={12} />
          </button>
        )}
      </span>
    );
  return (
    <span data-body="matte" className={["group/chip relative inline-flex h-9 max-w-full min-w-0 items-center gap-2 overflow-hidden rounded-control bg-surface-2 ps-3 text-small text-fg", onRemove ? "pe-3 pointer-coarse:pe-2" : "pe-3", className].join(" ")}>
      {/* While it goes up, a blue half disc; once it is in, a green check; a file that was never uploaded keeps its page. */}
      {uploading ? (
        <StatusIcon status="running" size={14} aria-hidden="true" className="shrink-0 text-now-mark" />
      ) : done ? (
        <StatusIcon status="done" size={14} aria-hidden="true" className="shrink-0 text-done-mark" />
      ) : (
        <FileIcon size={14} className="shrink-0 text-fg-muted @max-[12rem]/files:hidden" />
      )}
      <span className="min-w-0 truncate">{name}</span>
      {said}
      {!uploading && sizeText !== null && <span className="shrink-0 tabular-nums text-fg-muted @max-[12rem]/files:sr-only">{sizeText}</span>}
      {onRemove && (
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={REMOVE + REACHED + "matter-target shrink-0 bg-surface-2 text-fg-muted hover:text-fg pointer-coarse:relative pointer-fine:absolute pointer-fine:end-1 pointer-fine:size-7 pointer-fine:rounded-control!"}>
          <XIcon size={12} />
        </button>
      )}
      {uploading && <Uploaded percent={percent} className="absolute inset-x-3 bottom-1" />}
    </span>
  );
}

function Uploaded({ percent, className }: { percent: number; className: string }) {
  return (
    <span aria-hidden="true" className={"h-0.5 overflow-hidden rounded-pill bg-surface-3 " + className}>
      <span style={{ width: `${percent}%` }} className="block h-full rounded-pill bg-now-mark" />
    </span>
  );
}
