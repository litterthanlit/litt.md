/**
 * Composer, the Device body (proposals/worlds.md, Bodies; material.md, 8): a prompt line on LCD glass over a row of keys.
 *
 * - The box is a bezel (--tray, --tray-shade) with the glass set in it, 2px of body round the glass as the Input's. The
 *   glass is --field with --field-shade in the mono (font-field), its corners the bezel's less 2px. Typed text is
 *   --field-ink. A prompt mark (">") sits in the glass's left margin, an indicator and not a control, so it is
 *   aria-hidden. The text area, its growth and its keys are composer.tsx's.
 * - Attached files are lit cells on the glass: inverse video (--field-ink behind --field words) with a lamp, the name in
 *   the mono, the size, and a remove key. A sent message's file is a dark cell on the glass with a dim lamp ring.
 * - The toolbar is the bezel's key row below the glass: Attach and the caller's tools, then Send. Attach and Stop are
 *   keys in the body's grey (secondary), and Send is the one key in the accent (R6). A key has no word on it, its name is on the button (aria-label), as an icon-only Button's. The
 *   count is a small LCD cell with a lamp, which turns --danger at the limit beside the words.
 * - Focus rings the bezel (--focus-ring), a drag over it rings it in --focus, and a disabled one lies flat on
 *   --surface-2. They switch in three steps on the instant tier and the box never moves; nothing glides.
 * - The hint is a dim LCD line under the box, as the Input's. Forced colors drops shadows and fills, so the bezel and
 *   the glass get real borders, focus an outline, and every lamp a system color.
 */
import { AnimatePresence } from "motion/react";
import type { CSSProperties } from "react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { ArrowUpIcon, PaperclipIcon, StopIcon, XIcon } from "@/components/icons";

/* The detent: rings and colors switch in three steps on the instant tier. */
const STEPS = "steps(3, end)";
const steps: CSSProperties = {
  transitionProperty: "box-shadow, color, background-color, opacity",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: `${STEPS}, ${STEPS}, ${STEPS}, ${STEPS}`,
};

const BEZEL =
  "group/box relative flex flex-col overflow-hidden rounded-surface bg-cut border border-line " +
  "has-[textarea:focus-visible]:border-line-strong has-[textarea:focus-visible]:shadow-(--focus-ring) " +
  "data-[dragging]:shadow-[0_0_0_2px_var(--focus)] " +
  "data-[disabled]:bg-surface-2 " +
  "forced-colors:border forced-colors:has-[textarea:focus-visible]:outline-2 forced-colors:has-[textarea:focus-visible]:outline-solid forced-colors:has-[textarea:focus-visible]:outline-offset-2";

const GLASS =
  "relative flex flex-col bg-transparent font-normal text-fg " +
  "group-data-[disabled]/box:bg-transparent forced-colors:border";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden bg-transparent px-control-pad-md py-3 font-normal text-body text-fg " +
  "outline-none placeholder:text-fg-subtle pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

const DROP =
  "pointer-events-none absolute inset-0 bg-cut px-control-pad-md py-3 text-body text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) opacity-0 group-data-[dragging]/box:opacity-100";

/** Device, the composer: crisp surface + 1px hairline with tactile hardware keys below. */
export function ComposerDeviceBody({ className, disabled, dragging, big, suggestions, drop, chips, label, areaId, area, attach, tools, count, send, hint, status, coarse }: ComposerBodyProps) {
  const grow = "pointer-coarse:h-control-md max-sm:h-control-md";
  const size = big ? "md" : "sm";
  return (
    <div data-body="device" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>
      {suggestions}

      <div data-dragging={dragging ? "" : undefined} data-disabled={disabled ? "" : undefined} className={BEZEL} style={steps} {...drop}>
        <div className={GLASS}>
          <ul role="list" aria-label="Attached files" className={"hidden flex-wrap has-[li]:flex has-[li]:px-2.5 has-[li]:pt-2.5 " + (coarse ? "gap-3" : "gap-2")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>

          <div className="relative min-w-0 flex-1">
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} rows={1} className={AREA} {...area} />
            <span aria-hidden="true" className={DROP} style={steps}>
              Drop to attach
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-line bg-surface-1/60 px-2.5 py-2">
          {attach && (
            <>
              {attach.picker}
              <Button variant="secondary" size={size} icon={<PaperclipIcon />} aria-label="Attach files" disabled={disabled} className={grow} onClick={attach.onClick} />
            </>
          )}
          {tools && <div className="flex min-w-0 items-center gap-2">{tools}</div>}
          <div className="min-w-0 flex-1" />
          {count && (
            <span
              id={count.id}
              style={steps}
              className={"flex shrink-0 items-center gap-1.5 px-1.5 text-caption font-normal tabular-nums " + (count.full ? "text-danger" : "text-fg-subtle")} /* status-ok: field error */
            >
              <span className="sr-only">Characters used: </span>
              {count.used} / {count.max}
            </span>
          )}
          <Button
            ref={send.ref}
            variant={send.streaming ? "secondary" : "primary"}
            size={size}
            icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
            aria-label={send.streaming ? "Stop" : "Send"}
            disabled={send.disabled}
            className={grow}
            onFocus={send.onFocus}
            onBlur={send.onBlur}
            onClick={send.onClick}
          />
        </div>
      </div>

      {hint && (
        <p id={hint.id} className="text-caption font-normal text-fg-subtle">
          {hint.content}
        </p>
      )}

      {status}
    </div>
  );
}

const REMOVE =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle " +
  "hover:bg-surface-2 hover:text-fg " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
  "pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 forced-colors:border";

/** Device, the file chip: crisp hairline chip in Geist. */
export function FileChipDeviceBody({ name, sizeText, uploading, percent, onRemove, coarse, className }: FileChipBodyProps) {
  return (
    <span
      data-body="device"
      style={steps}
      className={[
        "inline-flex h-8 max-w-full min-w-0 items-center gap-2 rounded-control border border-line bg-surface-1 pl-2.5 font-normal text-fg forced-colors:border",
        onRemove ? "pr-1" : "pr-2.5",
        className,
      ].join(" ")}
    >
      <span className="min-w-0 truncate text-caption">{name}</span>
      {uploading ? (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="min-w-[4ch] shrink-0 text-right text-caption tabular-nums">
            {percent}%
          </span>
        </>
      ) : (
        sizeText !== null && (
          <>
            <span className="sr-only">, </span>
            <span className="shrink-0 text-caption tabular-nums">{sizeText}</span>
          </>
        )
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          className={REMOVE + (coarse ? " before:absolute before:-inset-2.5" : "")}
          onClick={onRemove}
        >
          <XIcon />
        </button>
      )}
    </span>
  );
}
