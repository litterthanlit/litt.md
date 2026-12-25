/**
 * Composer, the Device body (proposals/worlds.md, Bodies; material.md, 8): one field you type in, keys along its foot.
 *
 * - The box is one field (--field, --field-shade) holding the attached files, the text and the row of
 *   keys, with a hairline between the text and the keys. No bezel and no pane inside it. The text area, its growth and
 *   its keys are composer.tsx's.
 * - Attached files are chips in the well, with a remove key.
 * - Stop is a key in the body's grey (secondary), and Send is the one key in the accent (R6). A key has no word on it,
 *   its name is on the button (aria-label), as an icon-only Button's.
 * - Focus rings the well (--focus-ring), a disabled one lies flat with a hairline. They switch in three steps on the
 *   instant tier and the box never moves; nothing glides.
 * - Forced colors drops shadows and fills, so the well gets a real border and focus an outline.
 * - The model menu's thinking level is Device's fader, in the menu itself, one stop for each level the chosen model has.
 *   The word beside "Thinking" says where it stands and changes as the cap moves. Drag or press the slot, or reach the row
 *   with Up and Down and set it with Left, Right, Home and End.
 */
import { AnimatePresence } from "motion/react";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { Button } from "@/components/button";
import type { ComposerBodyProps, FileChipBodyProps, ThinkingRowProps } from "@/components/composer";
import { MenuAdjustItem } from "@/components/menu";
import { lastInput } from "@/motion";
import { useSound } from "@/motion/sound";
import { capBox, capFace, capLine, fillLook, fillTravel, well } from "@/worlds/device/slider";
import { ArrowUpIcon, StopIcon, XIcon } from "@/components/icons";

/* The detent: rings and colors switch in three steps on the instant tier. */
const STEPS = "steps(3, end)";
const steps: CSSProperties = {
  transitionProperty: "box-shadow, color, background-color, opacity",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: `${STEPS}, ${STEPS}, ${STEPS}, ${STEPS}`,
};

const BOX =
  "group/box relative flex flex-col overflow-hidden rounded-surface bg-field text-field-ink shadow-(--field-shade) " +
  "has-[textarea:focus-visible]:shadow-[var(--field-shade),var(--focus-ring)] " +
  "data-[disabled]:bg-transparent data-[disabled]:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "forced-colors:border forced-colors:has-[textarea:focus-visible]:outline-2 forced-colors:has-[textarea:focus-visible]:outline-solid forced-colors:has-[textarea:focus-visible]:outline-offset-2";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden bg-transparent px-control-pad-md py-3 font-normal text-body text-field-ink " +
  "outline-none placeholder:text-field-ink-subtle pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";


/** Device, the composer: a well with its keys along the foot. */
export function ComposerDeviceBody({ className, disabled, big, chips, label, areaId, area, tools, send, status, coarse, drop }: ComposerBodyProps) {
  const grow = "pointer-coarse:h-control-md max-sm:h-control-md";
  const size = big ? "md" : "sm";
  return (
    <div data-body="device" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div data-part="well" data-disabled={disabled ? "" : undefined} {...drop} className={BOX + drop.className} style={steps}>
        <div className="relative flex flex-col">
          <ul role="list" aria-label="Attached files" className={"hidden flex-wrap has-[li]:flex has-[li]:px-2.5 has-[li]:pt-2.5 " + (coarse ? "gap-3" : "gap-2")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>

          <div className="relative min-w-0 flex-1">
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} rows={1} className={AREA} {...area} />
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-line px-2.5 py-2">
          {tools && <div className="flex min-w-0 items-center gap-2">{tools}</div>}
          <div className="min-w-0 flex-1" />
          <Button
            ref={send.ref}
            variant={send.streaming || send.quiet ? "secondary" : "primary"}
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


      {status}
    </div>
  );
}

const REMOVE =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle " +
  "hover:bg-surface-2 hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  "matter-target forced-colors:border";

/** Device, the file chip. */
export function FileChipDeviceBody({ name, sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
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
          className={REMOVE}
          onClick={onRemove}
        >
          <XIcon />
        </button>
      )}
    </span>
  );
}

/* The cap's travel stops this far in from the slot's ends: its half width and the 3px lip. */
const PAD = 10;
const GLIDE = " transition-transform duration-(--dur-responsive) ease-responsive";

/** Device: the thinking level on the fader, inside the model menu. */
export function ThinkingDeviceRow({ levels, value, onValueChange }: ThinkingRowProps) {
  const { play } = useSound();
  const [held, setHeld] = useState(false);
  const last = levels.length - 1;
  const at = Math.max(0, levels.indexOf(value));
  const p = last > 0 ? at / last : 1;
  const stop = (i: number) => {
    const to = Math.max(0, Math.min(last, i));
    if (to === at) return;
    play("notch", { pitch: 0.9 + (last > 0 ? to / last : 1) * 0.2 });
    onValueChange(levels[to]!);
  };
  const point = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    stop(Math.round(((e.clientX - box.left - PAD) / (box.width - 2 * PAD)) * last));
  };
  const glide = lastInput() === "keyboard" ? "" : GLIDE;
  const travel = { transform: `translateX(${((p - 1) * 100).toFixed(3)}%)` };
  return (
    <MenuAdjustItem label={`Thinking, ${value}`} onStep={(by) => stop(at + by)}>
      <span data-body="device" className="grid cursor-default gap-1 px-3 pt-3 pb-2 text-body leading-5">
        <span aria-hidden="true" className="flex justify-between gap-3">
          <span className="text-fg-muted">Thinking</span>
          <span className="font-title text-fg">{value}</span>
        </span>
        <span
          aria-hidden="true"
          data-part="fader"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setHeld(true);
            point(e);
          }}
          onPointerMove={(e) => held && point(e)}
          onPointerUp={() => setHeld(false)}
          onPointerCancel={() => setHeld(false)}
          className={"relative block h-control-md touch-none select-none forced-colors:border " + (held ? "cursor-grabbing" : "cursor-grab")}
        >
          <span data-part="slot" className={well + " inset-x-0"}>
            <span className={fillTravel + glide} style={travel}>
              <span className={"absolute inset-y-0 right-0 w-[calc(100%+0.625rem)] " + fillLook} />
            </span>
          </span>
          {levels.map((l, i) => (
            <span
              key={l}
              data-part="tick"
              className="pointer-events-none absolute top-9 h-1 w-px -translate-x-1/2 bg-notch shadow-(--engrave) forced-colors:bg-[CanvasText]"
              style={{ left: `calc(${PAD}px + (100% - ${2 * PAD}px) * ${last > 0 ? (i / last).toFixed(4) : 1})` }}
            />
          ))}
          <span className={"pointer-events-none absolute inset-y-0" + glide} style={{ left: PAD, right: PAD, ...travel }}>
            <span className={capBox} style={{ transform: `translateY(${held ? "var(--press-depth)" : "0px"})` }}>
              <span data-part="cap" className={capFace(held) + " group-focus-visible/adjust:outline-(length:--focus-width) group-focus-visible/adjust:outline-offset-(--focus-gap) group-focus-visible/adjust:outline-focus"} />
              <span className={capLine} />
            </span>
          </span>
        </span>
        <span role="status" className="sr-only">
          {value}
        </span>
      </span>
    </MenuAdjustItem>
  );
}
