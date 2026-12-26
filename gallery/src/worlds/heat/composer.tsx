/**
 * Composer, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a square black command slab banded at the
 * top with diagonal hazard stripes and framed by four corner brackets that snap to amber under focus.
 *
 * - Outer slab: `rounded-none border border-line-strong bg-canvas`, topped by a 6px hazard-stripe band; four 8px corner
 *   brackets rest in `--fg` and snap to `--accent-text` while the field is focused.
 * - Field: dark `--field` interior with a crisp `›` command chevron beside the growing textarea.
 * - Toolbar: flat `--surface-1` foot holding square Heat keys (the caller's tools, and Send / Stop). Disabled lies flat on `--surface-2` with `--line` and `--fg-disabled`.
 * - FileChipHeatBody: sharp square dark cell (`bg-block border border-line`), stronger on a removable file, tabular
 *   upload progress in `--accent-text`, and a square remove key.
 * - The contract (text area, keys, files, live regions) stays in composer.tsx.
 */
import { cloneElement, useRef, useState, type KeyboardEvent } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps, ModelPickerBodyProps } from "@/components/composer";
import { ArrowUpIcon, CheckIcon, FileIcon, StopIcon, XIcon } from "@/components/icons";
import { useOverlayRoot } from "@/motion";
import { HEAT_BRACKETS, HEAT_FRAME, HeatEdge } from "@/worlds/heat/dialog";
import { HeatDashes } from "@/worlds/heat/progress";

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
    <div data-body="heat" data-composer="" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div data-disabled={disabled ? "" : undefined} {...drop} className={SLAB + drop.className}>
        <span aria-hidden="true" className={BRACKETS} />
        <div aria-hidden="true" className={"h-2 border-b border-line bg-surface-1 " + STRIPES} />

        <div className={WELL}>
          <ul role="list" aria-label="Attached files" className={"@container/files hidden flex-wrap has-[li]:flex has-[li]:px-2 has-[li]:pt-2 " + (coarse ? "gap-3" : "gap-1.5")}>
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

        <div className="@container/row flex flex-wrap items-center gap-2 bg-surface-1 p-2 group-data-[disabled]/box:bg-transparent">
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
      <FileIcon className="shrink-0 text-fg-muted @max-[12rem]/files:hidden" />
      <span className="min-w-0 truncate text-caption font-title text-fg">{name}</span>
      {uploading ? (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="min-w-[4ch] shrink-0 text-right text-caption font-normal tabular-nums text-accent-text">
            {percent}%
          </span>
        </>
      ) : (
        sizeText !== null && (
          <>
            <span className="sr-only">, </span>
            <span className="shrink-0 text-caption tabular-nums font-normal text-fg-subtle @max-[12rem]/files:sr-only">{sizeText}</span>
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

const STEP =
  "grid size-8 cursor-pointer place-items-center rounded-none bg-transparent text-[length:1.625rem]! leading-none font-title text-fg select-none pointer-coarse:size-11 " +
  "hover:bg-block aria-disabled:cursor-default aria-disabled:text-fg-disabled aria-disabled:hover:bg-transparent " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/**
 * Model picker, Heat's body: the models and how hard the chosen one thinks on one slab, the width of the composer it
 * opens from. One dash per level the model really has ("Off" fills none). Up and Down move between models, Left and
 * Right step the thinking, from wherever focus is. A narrow box stacks the two.
 */
export function ModelPickerHeat({ trigger, models, value, onPick, levels, level, onLevel }: ModelPickerBodyProps) {
  const overlay = useOverlayRoot();
  const [open, setOpen] = useState(false);
  /* The button is wrapped, not made Radix's trigger: a trigger and a second anchor remount it, and the slab loses its place. */
  const wrap = useRef<HTMLSpanElement>(null);
  const button = () => wrap.current?.querySelector("button") ?? null;
  const rows = useRef(new Map<string, HTMLButtonElement>());
  /* The slab lines up with the composer, not with the small button in it. */
  const anchor = useRef({
    getBoundingClientRect: () => (wrap.current!.closest("[data-composer]") ?? button()!).getBoundingClientRect(),
  });
  const real = levels.filter((l) => l !== "Off");
  const at = level === undefined ? -1 : levels.indexOf(level);
  const step = (by: number) => {
    const next = levels[Math.max(0, Math.min(levels.length - 1, at + by))];
    if (next !== undefined && next !== level) onLevel(next);
  };
  const move = (to: number) => {
    const next = models[(to + models.length) % models.length]!;
    onPick(next.name);
    rows.current.get(next.name)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const i = models.findIndex((m) => m.name === value);
    if (e.key === "ArrowDown") move(i + 1);
    else if (e.key === "ArrowUp") move(i - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(models.length - 1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else return;
    e.preventDefault();
  };
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor virtualRef={anchor} />
      <span ref={wrap} className="contents">
        {cloneElement(trigger, { "aria-haspopup": "dialog", "aria-expanded": open, onClick: () => setOpen(!open) })}
      </span>
      <PopoverPrimitive.Portal container={overlay ?? undefined}>
        <PopoverPrimitive.Content
          data-body="heat"
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          aria-label="Model and thinking"
          onKeyDown={onKeyDown}
          /* A press on the button closes by its own click, and focus goes back to it. */
          onInteractOutside={(e) => {
            if (wrap.current?.contains(e.target as Node)) e.preventDefault();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            button()?.focus({ preventScroll: true });
          }}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (rows.current.get(value) ?? rows.current.values().next().value)?.focus({ preventScroll: true });
          }}
          className={
            "matter-glass @container z-50 max-h-(--radix-popover-content-available-height) w-[clamp(min(20rem,100vw-1.5rem),var(--radix-popover-trigger-width),35rem)] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-none px-px pt-2 pb-px text-fg " +
            HEAT_FRAME
          }
        >
          <HeatEdge />
          <div className={"grid grid-cols-1 " + (levels.length ? "@min-[30rem]:grid-cols-[15rem_minmax(0,1fr)]" : "")}>
            <div role="radiogroup" aria-label="Model" className={"grid content-start p-2 " + (levels.length ? "border-line @max-[30rem]:border-b @min-[30rem]:border-r" : "")}>
              {models.map((m) => {
                const on = m.name === value;
                return (
                  <button
                    key={m.name}
                    ref={(el) => {
                      if (el) rows.current.set(m.name, el);
                      else rows.current.delete(m.name);
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    onClick={(e) => {
                      onPick(m.name);
                      /* Enter or Space on a model is done. A click stays, so the thinking can be set. */
                      if (e.detail === 0) setOpen(false);
                    }}
                    className={
                      "relative flex min-h-10 cursor-pointer items-center gap-3 px-3 text-left text-small font-title pointer-coarse:min-h-11 " +
                      "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
                      (on ? "bg-block text-fg forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg")
                    }
                  >
                    {on && <span aria-hidden="true" className={"pointer-events-none absolute inset-0 text-accent-text " + HEAT_BRACKETS} />}
                    <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">
                      {m.logo}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {m.name}
                      {m.note && <span className="sr-only">, {m.note}</span>}
                    </span>
                    <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">
                      {on && <CheckIcon />}
                    </span>
                  </button>
                );
              })}
            </div>
            {levels.length > 0 && (
              <div className="flex min-w-0 flex-col p-5 pb-4 @max-[30rem]:py-3">
                <p className="text-small text-fg-muted">Thinking</p>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Thinking"
                  aria-valuemin={0}
                  aria-valuemax={levels.length - 1}
                  aria-valuenow={Math.max(0, at)}
                  aria-valuetext={level}
                  className="mt-1 -ml-0.5 self-start text-figure-lg text-[length:min(2.75rem,14cqi)]! leading-[1.09]! font-title [font-stretch:112%] text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                >
                  {level}
                </div>
                <div className="-mx-2 mt-auto grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-0.5 pt-4 @max-[30rem]:pt-1">
                  <button type="button" tabIndex={-1} aria-label="Less thinking" aria-disabled={at <= 0} onClick={() => step(-1)} className={STEP}>
                    ‹
                  </button>
                  <HeatDashes count={real.length} on={level === undefined ? 0 : real.indexOf(level) + 1} className="h-5 gap-1" />
                  <button type="button" tabIndex={-1} aria-label="More thinking" aria-disabled={at >= levels.length - 1} onClick={() => step(1)} className={STEP}>
                    ›
                  </button>
                  <div aria-hidden="true" className="col-start-2 flex justify-between pt-1 text-caption font-normal text-fg-muted">
                    <span>{real[0]}</span>
                    <span>{real[real.length - 1]}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* A model row holds the focus while Left and Right change the level, so the change is said. */}
          <p role="status" className="sr-only">
            {level ? `Thinking ${level}` : ""}
          </p>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
