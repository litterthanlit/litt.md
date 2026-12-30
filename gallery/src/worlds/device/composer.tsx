/**
 * Composer, the Device body: one raised plate you type on, with its tools and Send along the foot.
 *
 * - The box is the plate a question stands on (`plate`, shared with agent-workspace.tsx): a light fill, a fine edge, the
 *   plate's own lower edge and its soft shadow (--block-lift). It holds the attached files, the text and the tools, with
 *   no line across it and no pane inside it. The text area, its growth and its keys are composer.tsx's.
 * - Send is a white key, the same as any secondary Button, and so is Stop in its place. With nothing to send it keeps its
 *   white face, its arrow dims and its lower edge goes pale. Its name is on the button (aria-label).
 *   While an answer streams Stop stays down with a light breathing at its lower edge; while the microphone listens, so
 *   does its key.
 * - A click firms the plate's edge and shows the caret; the ring (--focus-ring) is for the keyboard. A disabled box lies
 *   flat with a hairline. They switch in three steps on the instant tier and the box never moves; nothing glides.
 * - Forced colors drops shadows and fills, so the box gets a real border and focus an outline.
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
import { DEVICE_CAP, DEVICE_CAP_FACE, DEVICE_CAP_LINE, DEVICE_FILL, DEVICE_FILL_TRAVEL, DEVICE_WELL } from "@/worlds/device/slider";
import { ArrowUpIcon, MicIcon, PlusIcon, StopIcon, XIcon } from "@/components/icons";

/* Device's latched key, on a Button: its face and words sit the whole press down, the face a step darker. */
const LATCH =
  "[--key:color-mix(in_oklab,var(--block),var(--tray)_55%)]! [--key-edge:var(--block-press),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]! " +
  "[&>[data-part=key]]:translate-y-(--press-depth)! [&>[data-part=key]+span]:translate-y-(--press-depth)!";
/* The small light at a latched key's lower edge (`data-part="light"`), as button.tsx draws its working light. */
const LIGHT =
  "pointer-events-none absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 translate-y-(--press-depth) rounded-pill bg-accent " +
  "shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]";

/* The detent: rings and colors switch in three steps on the instant tier. */
const STEPS = "steps(3, end)";
const steps: CSSProperties = {
  transitionProperty: "box-shadow, color, background-color, opacity",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: `${STEPS}, ${STEPS}, ${STEPS}, ${STEPS}`,
};

/** A raised plate on the body, for what needs an answer and what you write on: the field's light tone by day, the body's top step at night. */
export const DEVICE_PLATE = "rounded-surface bg-(--raised) shadow-(--block-lift) forced-colors:border";

const BOX =
  "matter-edge group/box relative flex flex-col overflow-hidden text-fg " + DEVICE_PLATE + " " +
  "has-[textarea:focus-visible]:shadow-[var(--block-lift),var(--focus-ring)] " +
  "data-[disabled]:bg-transparent data-[disabled]:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "forced-colors:has-[textarea:focus-visible]:outline-2 forced-colors:has-[textarea:focus-visible]:outline-solid forced-colors:has-[textarea:focus-visible]:outline-offset-2";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden bg-transparent px-3.5 pt-3.5 pb-2 font-normal text-body text-fg " +
  "outline-none placeholder:text-fg-muted pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

/* Nothing to send: the key stays a white key and only its arrow and its lower edge go quiet. */
const EMPTY =
  "disabled:text-[color-mix(in_oklab,var(--fg),var(--block)_50%)]! disabled:[--key:var(--block)]! " +
  "disabled:[--key-edge:var(--highlight),0_0_0_1px_color-mix(in_oklab,black_18%,transparent),0_2px_0_color-mix(in_oklab,black_18%,transparent)]!";

/** Device, the composer: a raised plate with its tools and Send along the foot. */
export function ComposerDeviceBody({ className, disabled, big, chips, label, areaId, area, tools, add, voice, send, status, coarse, drop }: ComposerBodyProps) {
  const size = big ? "md" : "sm";
  const listening = !!voice?.listening;
  return (
    <div data-body="device" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div data-part="plate" data-disabled={disabled ? "" : undefined} {...drop} className={BOX + drop.className} style={steps}>
        <div className="relative flex flex-col">
          <ul role="list" aria-label="Attached files" className={"@container/files hidden flex-wrap has-[li]:flex has-[li]:px-2.5 has-[li]:pt-2.5 " + (coarse ? "gap-3" : "gap-2")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>

          <div className="relative min-w-0 flex-1">
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} rows={1} className={AREA} {...area} />
          </div>
        </div>

        <div className="@container/row flex flex-wrap items-center gap-2 pt-2 pr-3 pb-3 pl-1.5">
          {(add || voice || tools) && (
            <div className="flex min-w-0 items-center gap-2">
              {add && <Button size={size} variant="ghost" type="button" icon={<PlusIcon />} aria-label="Add files" disabled={disabled} onClick={add} />}
              {voice && (
                /* Listening, the microphone is a key that stays down with its light on. */
                <span className="relative inline-flex">
                  <Button
                    size={size}
                    variant={listening ? "secondary" : "ghost"}
                    type="button"
                    icon={<MicIcon />}
                    aria-label="Speak"
                    aria-pressed={listening}
                    disabled={disabled}
                    className={listening ? LATCH : ""}
                    onClick={listening ? voice.onDone : voice.onStart}
                  />
                  {listening && <span aria-hidden="true" data-part="light" className={LIGHT} />}
                </span>
              )}
              {tools}
            </div>
          )}
          <div className="min-w-0 flex-1" />
          {/* While the agent answers, Send is Stop: the same key, staying down with its light until the answer is in. */}
          <span className="relative ml-auto inline-flex">
            <Button
              ref={send.ref}
              icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
              aria-label={send.streaming ? "Stop" : "Send"}
              disabled={send.disabled}
              className={(send.streaming ? LATCH : "") + (disabled ? "" : " " + EMPTY)}
              onFocus={send.onFocus}
              onBlur={send.onBlur}
              onClick={send.onClick}
            />
            {send.streaming && <span aria-hidden="true" data-part="light" className={LIGHT + " animate-pulse motion-reduce:animate-none" /* matter-allow: a working light */} />}
          </span>
        </div>
      </div>


      {status}
    </div>
  );
}

const REMOVE =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-control)-4px)] text-fg-subtle " +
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
        "relative inline-flex h-8 max-w-full min-w-0 items-center gap-2 overflow-hidden rounded-control border border-line bg-surface-1 pl-2.5 font-normal text-fg forced-colors:border",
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
            <span className="shrink-0 text-caption tabular-nums @max-[12rem]/files:sr-only">{sizeText}</span>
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
      {/* The upload runs along a groove cut into the chip's lower edge. */}
      {uploading && (
        <span aria-hidden="true" data-part="slot" className="pointer-events-none absolute inset-x-2 bottom-0.5 h-0.75 overflow-hidden rounded-pill bg-tray shadow-(--slot-shade)">
          <span className="block h-full origin-left bg-fg transition-transform duration-(--dur-responsive) ease-responsive rtl:origin-right motion-reduce:transition-none forced-colors:bg-[CanvasText]" style={{ transform: `scaleX(${percent / 100})` }} />
        </span>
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
          <span data-part="slot" className={DEVICE_WELL + " inset-x-0"}>
            <span className={DEVICE_FILL_TRAVEL + glide} style={travel}>
              <span className={"absolute inset-y-0 right-0 w-[calc(100%+0.5625rem)] " + DEVICE_FILL} />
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
            <span className={DEVICE_CAP} style={{ transform: `translateY(${held ? "var(--press-depth)" : "0px"})` }}>
              <span data-part="cap" className={DEVICE_CAP_FACE(held) + " group-focus-visible/adjust:outline-(length:--focus-width) group-focus-visible/adjust:outline-offset-(--focus-gap) group-focus-visible/adjust:outline-focus"} />
              <span className={DEVICE_CAP_LINE} />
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
