/**
 * Composer, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a square black command slab banded at the
 * top with diagonal hazard stripes and framed by four corner brackets that snap to amber under focus.
 *
 * - Outer slab: `rounded-none border border-line-strong bg-canvas`, topped by a 6px hazard-stripe band; four 8px corner
 *   brackets rest in `--fg` and snap to `--accent-text` while the field is focused.
 * - Field: dark `--field` interior with a crisp `›` command chevron beside the growing textarea.
 * - Toolbar: flat `--surface-1` foot holding square Heat keys (the caller's tools, and Send / Stop). Disabled lies flat on `--surface-2` with `--line` and `--fg-disabled`.
 * - FileChipHeatBody: sharp square dark cell (`bg-block border border-line`) with a 2px amber left edge on removable
 *   files, tabular upload progress in `--accent-text`, and a square remove key.
 * - The contract (text area, keys, files, live regions) stays in composer.tsx.
 */
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps } from "@/components/composer";
import { ArrowUpIcon, FileIcon, StopIcon, XIcon } from "@/components/icons";

const STRIPES = "[background-image:repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)]";

const BRACKETS =
  "pointer-events-none absolute -inset-px bg-no-repeat text-fg " +
  "transition-colors duration-(--dur-instant) ease-matter " +
  "not-in-data-[hand=pointer]:group-has-[textarea:focus-visible]/box:text-accent-text " +
  "group-data-[disabled]/box:opacity-0 " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

const SLAB =
  "matter-edge group/box relative flex flex-col rounded-none border border-line-strong bg-canvas font-field font-normal text-field-ink " +
  "transition-[border-color] duration-(--dur-instant) ease-matter " +
  "has-[textarea:focus-visible]:outline-(length:--focus-width) has-[textarea:focus-visible]:outline-offset-(--focus-gap) has-[textarea:focus-visible]:outline-focus " +
  "data-[disabled]:border-line data-[disabled]:bg-surface-2 " +
  "forced-colors:border";

const WELL =
  "relative flex flex-col border-b border-line bg-field " +
  "group-data-[disabled]/box:bg-transparent";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden bg-transparent py-3 pr-control-pad-md pl-1 font-normal text-body text-field-ink " +
  "outline-none placeholder:text-field-ink-subtle pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";


/** Heat, the composer: a striped black command slab framed by corner brackets with a flat key toolbar. */
export function ComposerHeatBody({ className, disabled, big, chips, label, areaId, area, tools, send, status, coarse, drop }: ComposerBodyProps) {
  const grow = "pointer-coarse:h-control-md max-sm:h-control-md";
  return (
    <div data-body="heat" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div data-disabled={disabled ? "" : undefined} {...drop} className={SLAB + drop.className}>
        <span aria-hidden="true" className={BRACKETS} />
        <div aria-hidden="true" className={"h-2 border-b border-line bg-surface-1 " + STRIPES} />

        <div className={WELL}>
          <ul role="list" aria-label="Attached files" className={"hidden flex-wrap has-[li]:flex has-[li]:px-2 has-[li]:pt-2 " + (coarse ? "gap-3" : "gap-1.5")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>

          <div className="relative flex items-start">
            <span aria-hidden="true" className={"shrink-0 py-3 pl-3 text-body font-title select-none " + (disabled ? "text-fg-disabled" : "text-accent-text")}>
              ›
            </span>
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} rows={1} className={AREA} {...area} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-surface-1 p-2 group-data-[disabled]/box:bg-transparent">
          {tools && <div className="flex min-w-0 items-center gap-2">{tools}</div>}
          <div className="min-w-0 flex-1" />
          <Button
            ref={send.ref}
            variant={send.streaming || send.quiet ? "secondary" : "primary"}
            size={big ? "md" : "sm"}
            icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
            aria-label={send.streaming ? "Stop" : "Send"}
            disabled={send.disabled}
            className={grow + " ml-auto"}
            onFocus={send.onFocus}
            onBlur={send.onBlur}
            onClick={send.onClick}
          />
        </div>
      </div>


      {status}
    </div>
  );
}

const REMOVE =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-none text-fg-muted " +
  "matter-press hover:bg-accent-tint hover:text-accent-text " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  "matter-target";

/** Heat, the chip: a sharp square telemetry cell. The remove button alone marks a removable one. */
export function FileChipHeatBody({ name, sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
  return (
    <span
      data-body="heat"
      className={[
        "inline-flex h-6 max-w-full min-w-0 items-center gap-2 rounded-none border pl-2 font-normal text-fg forced-colors:border",
        onRemove ? "border-line-strong bg-block pr-0" : "border-line bg-surface-2 pr-2",
        className,
      ].join(" ")}
    >
      <FileIcon className="shrink-0 text-fg-muted" />
      <span className="min-w-0 truncate text-caption font-title text-fg">{name}</span>
      {uploading ? (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="min-w-[4ch] shrink-0 text-right font-mono text-caption font-normal tabular-nums text-accent-text">
            {percent}%
          </span>
        </>
      ) : (
        sizeText !== null && (
          <>
            <span className="sr-only">, </span>
            <span className="shrink-0 font-mono text-caption tabular-nums font-normal text-fg-subtle">{sizeText}</span>
          </>
        )
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          className={REMOVE}
          onClick={onRemove}
        >
          <XIcon />
        </button>
      )}
    </span>
  );
}
