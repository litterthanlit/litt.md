/**
 * ClickWheel: a matte-black circular D-pad & rotary jog dial in a brushed collar, after Device's Slab hardware.
 *
 * - Tactile circular geometry: a recessed collar (`bg-tray shadow-(--tray-shade)`) holds a matte-black ring
 *   (`bg-dial text-dial-ink shadow-(--dial-lift)`) with four cardinal click detents (up, right, down, left) and
 *   a concentric center latch/select button.
 * - Angular jog scrubbing: dragging a pointer around the black ring measures angular travel from the wheel center
 *   and steps one detent every 24 degrees with Device's `notch` Web Audio click, following the hand 1:1.
 * - The wheel is one rocker: it tips toward the side that is pressed, and follows a finger round it as it turns.
 *   Latched, the center key stays down with its short orange light, as any working key of Device's does.
 * - Printed readout: optional All Geist title, subtitle, signal lamp, and large tabular index (`02 / 06`)
 *   printed cleanly beside the wheel with zero outer card chrome.
 * - Sound & R4: completely silent and still at rest. Every step, jog detent, and center press sounds only in answer
 *   to a hand and announces politely for assistive tech.
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSound } from "@/motion/sound";

export type ClickWheelItem = {
  /** Stable identifier. */
  id: string;
  /** Primary title printed above the wheel (e.g. "File Browser", "Gain"). */
  title: string;
  /** Quiet detail printed under the title (e.g. "button.tsx · +38 -11"). */
  detail?: string;
};

export type ClickWheelProps = {
  /** Items stepped through by the wheel. */
  items?: ClickWheelItem[];
  /** Controlled active item index. */
  index?: number;
  /** Initial index when uncontrolled. Defaults to 0. */
  defaultIndex?: number;
  /** Called whenever the active item index changes via click, drag, or keyboard. */
  onIndexChange?: (index: number, item: ClickWheelItem) => void;
  /** Controlled active/latched state for the center button. */
  active?: boolean;
  /** Initial active/latched state when uncontrolled. */
  defaultActive?: boolean;
  /** Called when the center select/play button is pressed. */
  onCenterPress?: (active: boolean, item: ClickWheelItem) => void;
  /** Label for the center button (for screen readers). Defaults to "Select". */
  centerLabel?: string;
  /** Hide the printed readout when embedding the wheel inside a custom instrument. */
  hideReadout?: boolean;
  /** Accessible name for the click-wheel group. Defaults to "Click wheel". */
  label?: string;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_WHEEL_ITEMS: ClickWheelItem[] = [
  { id: "files", title: "File Browser", detail: "Session 12 · 6 takes" },
  { id: "command", title: "Command Menu", detail: "Quick actions · ⌘K" },
  { id: "indicators", title: "Agent Indicators", detail: "6 hardware mechanisms" },
  { id: "dispatch", title: "Agent Dispatch", detail: "4 parallel channels" },
  { id: "tape", title: "Tape Transport", detail: "48 kHz · 24 bit" },
  { id: "limits", title: "Hardware Limits", detail: "1M context ceiling" },
];

const DETENT_RAD = (24 * Math.PI) / 180;

const TIP = 9; // how far the wheel tips, in degrees
const CARDINAL_BTN =
  "matter-target absolute grid size-9 cursor-pointer place-items-center rounded-pill text-dial-ink/80 select-none " +
  "matter-press " +
  "hover:text-dial-ink motion-safe:active:scale-90 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-dial-ink";

/** Matte-black circular click-wheel D-pad with angular drag detents, center latch key, and printed readout. */
export function ClickWheel({
  items = DEFAULT_WHEEL_ITEMS,
  index: controlledIdx,
  defaultIndex = 0,
  onIndexChange,
  active: controlledActive,
  defaultActive = false,
  onCenterPress,
  centerLabel = "Toggle active",
  hideReadout = false,
  label = "Click wheel",
  className = "",
}: ClickWheelProps) {
  const uid = useId();
  const { play } = useSound();

  const [innerIdx, setInnerIdx] = useState(() => Math.min(Math.max(0, defaultIndex), Math.max(0, items.length - 1)));
  const [innerActive, setInnerActive] = useState(defaultActive);
  const [live, setLive] = useState("");

  const count = Math.max(1, items.length);
  const currentIdx = Math.min(count - 1, Math.max(0, controlledIdx ?? innerIdx));
  const isActive = controlledActive ?? innerActive;
  const current = items[currentIdx] ?? items[0]!;

  const ringRef = useRef<HTMLDivElement>(null);
  const dragAngleRef = useRef<number | null>(null);
  const accumRef = useRef(0);
  /* A press becomes a turn only past this much travel, so a tap on an arrow still steps. */
  const turnedRef = useRef(false);
  /* Where the wheel is pressed, as an angle from its center; null when no hand is on it. */
  const [tip, setTip] = useState<number | null>(null);
  const idxRef = useRef(currentIdx);
  idxRef.current = currentIdx;

  function step(delta: -1 | 1, voice: "notch" | "key-down" = "notch") {
    const nextIdx = (idxRef.current + delta + count) % count;
    const nextItem = items[nextIdx]!;
    idxRef.current = nextIdx;
    if (controlledIdx === undefined) setInnerIdx(nextIdx);
    onIndexChange?.(nextIdx, nextItem);
    play(voice);
    setLive(`${nextItem.title}, ${nextIdx + 1} of ${count}.`);
  }

  function jump(to: number) {
    const clamped = Math.min(count - 1, Math.max(0, to));
    if (clamped === idxRef.current) return;
    const nextItem = items[clamped]!;
    idxRef.current = clamped;
    if (controlledIdx === undefined) setInnerIdx(clamped);
    onIndexChange?.(clamped, nextItem);
    play("notch");
    setLive(`${nextItem.title}, ${clamped + 1} of ${count}.`);
  }

  function pressCenter() {
    const next = !isActive;
    if (controlledActive === undefined) setInnerActive(next);
    onCenterPress?.(next, current);
    play("key-down");
    setLive(`${current.title}: ${next ? "active" : "standby"}.`);
  }

  /* Angular drag around the black matte ring, from anywhere but the center key. */
  function onRingPointerDown(e: PointerEvent<HTMLDivElement>) {
    turnedRef.current = false;
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-part="key"]')) return;
    const el = ringRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dragAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    setTip(dragAngleRef.current);
    accumRef.current = 0;
  }

  function onRingPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (dragAngleRef.current === null) return;
    const el = ringRef.current;
    if (!el) return;
    if (e.buttons === 0) {
      dragAngleRef.current = null;
      setTip(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
    let diff = angle - dragAngleRef.current;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    dragAngleRef.current = angle;
    setTip(angle);
    accumRef.current += diff;
    if (!turnedRef.current) {
      if (Math.abs(accumRef.current) < DETENT_RAD / 3) return;
      turnedRef.current = true;
      el.setPointerCapture(e.pointerId);
    }
    while (accumRef.current >= DETENT_RAD) {
      accumRef.current -= DETENT_RAD;
      step(1, "notch");
    }
    while (accumRef.current <= -DETENT_RAD) {
      accumRef.current += DETENT_RAD;
      step(-1, "notch");
    }
  }

  function onRingPointerUp(e: PointerEvent<HTMLDivElement>) {
    setTip(null);
    if (dragAngleRef.current === null) return;
    dragAngleRef.current = null;
    accumRef.current = 0;
    if (ringRef.current?.hasPointerCapture(e.pointerId)) {
      ringRef.current.releasePointerCapture(e.pointerId);
    }
  }

  function onGroupKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      step(1, "notch");
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      step(-1, "notch");
    } else if (e.key === "Home") {
      e.preventDefault();
      jump(0);
    } else if (e.key === "End") {
      e.preventDefault();
      jump(count - 1);
    }
  }

  const nowStr = String(currentIdx + 1).padStart(2, "0");
  const totalStr = String(count).padStart(2, "0");

  return (
    <div
      data-body="device"
      onKeyDown={onGroupKeyDown}
      className={
        "flex w-full max-w-md min-w-0 flex-wrap items-center gap-6 text-fg " +
        (hideReadout ? "justify-center " : "justify-between ") +
        className
      }
    >
      {!hideReadout && (
        <div className="grid min-w-0 flex-1 gap-3">
          <div className="grid min-w-0 gap-0.5">
            <span id={`${uid}-title`} className="truncate text-h3 font-title text-fg">
              {current.title}
            </span>
            {current.detail && <span className="text-caption text-pretty text-fg-subtle">{current.detail}</span>}
          </div>

          <div className="flex items-center gap-2.5 tabular-nums">
            <span
              aria-hidden="true"
              data-part="light"
              className={
                "inline-block size-2 shrink-0 rounded-pill forced-colors:border " +
                (isActive ? "bg-signal" : "bg-lamp-off shadow-(--lamp-recess)")
              }
            />
            <span className="flex items-baseline gap-1.5">
              <span className="text-figure leading-none font-title text-fg">{nowStr}</span>{" "}
              <span className="text-body font-normal text-fg-subtle">/ {totalStr}</span>
            </span>
          </div>
        </div>
      )}

      {/* Brushed collar + circular matte-black click wheel */}
      <div
        role="group"
        aria-label={label}
        aria-describedby={hideReadout ? undefined : `${uid}-title`}
        data-part="well"
        className="shrink-0 rounded-pill bg-tray p-1.5 shadow-(--tray-shade) forced-colors:border"
      >
        <div
          data-part="cap"
          ref={ringRef}
          onPointerDown={onRingPointerDown}
          onClickCapture={(e) => {
            if (turnedRef.current && e.detail > 0) e.stopPropagation();
          }}
          onPointerMove={onRingPointerMove}
          onPointerUp={onRingPointerUp}
          onPointerCancel={onRingPointerUp}
          onPointerLeave={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) setTip(null);
          }}
          style={tip === null ? undefined : { transform: `perspective(26rem) rotateX(${(-TIP * Math.sin(tip)).toFixed(1)}deg) rotateY(${(TIP * Math.cos(tip)).toFixed(1)}deg)` }}
          className="transition-transform duration-(--dur-instant) ease-matter motion-reduce:transform-none! relative grid size-36 cursor-grab place-items-center rounded-pill bg-dial text-dial-ink shadow-(--dial-lift) touch-none select-none active:cursor-grabbing forced-colors:border"
        >
          {/* Top cardinal button (Previous) */}
          <button
            type="button"
            aria-label="Previous item (up)"
            onClick={() => step(-1, "notch")}
            className={CARDINAL_BTN + " top-1 left-1/2 -translate-x-1/2"}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
              <path d="M6 2.5 9.8 8H2.2z" />
            </svg>
          </button>

          {/* Bottom cardinal button (Next) */}
          <button
            type="button"
            aria-label="Next item (down)"
            onClick={() => step(1, "notch")}
            className={CARDINAL_BTN + " bottom-1 left-1/2 -translate-x-1/2"}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
              <path d="M6 9.5 2.2 4h7.6z" />
            </svg>
          </button>

          {/* Left cardinal button (Previous) */}
          <button
            type="button"
            aria-label="Previous item"
            onClick={() => step(-1, "notch")}
            className={CARDINAL_BTN + " top-1/2 left-1 -translate-y-1/2"}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
              <path d="M2.5 6 8 2.2v7.6z" />
            </svg>
          </button>

          {/* Right cardinal button (Next) */}
          <button
            type="button"
            aria-label="Next item"
            onClick={() => step(1, "notch")}
            className={CARDINAL_BTN + " top-1/2 right-1 -translate-y-1/2"}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
              <path d="M9.5 6 4 9.8V2.2z" />
            </svg>
          </button>

          {/* Center select / latch button */}
          <button
            type="button"
            data-part="key"
            aria-pressed={isActive}
            aria-label={centerLabel}
            onClick={pressCenter}
            className={
              "matter-target relative grid size-12 cursor-pointer place-items-center rounded-pill bg-dial text-dial-ink shadow-(--dial-lift) select-none " +
              "matter-press " +
              "active:shadow-(--dial-press) active:translate-y-(--press-sink) " +
              "aria-pressed:shadow-(--dial-press) aria-pressed:translate-y-(--press-depth) " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-dial-ink forced-colors:border"
            }
          >
            {isActive && (
              <span
                aria-hidden="true"
                data-part="light"
                className="pointer-events-none absolute bottom-1.5 left-1/2 h-0.75 w-3.5 -translate-x-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]"
              />
            )}
            {isActive ? (
              <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5 fill-current">
                <path d="M3.5 3h2.4v8H3.5zM8.1 3h2.4v8H8.1z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5 fill-current">
                <path d="M4.5 2.8 11.2 7 4.5 11.2z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
