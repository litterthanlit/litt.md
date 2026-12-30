/**
 * NumberField, the Device body (material.md, 8): the figure on the left of one well, and one rocker key on the right.
 *
 * - The well (`data-part="well"`: --tray, --tray-shade, the control corner) is the field's height. The figure is plain
 *   text in it, its unit after it in grey. It is the one spinbutton.
 * - The rocker is one key (--block, --key-lift) with a seam, its left half − and its right half +. It tips to the side
 *   that is pressed, by the pointer or by an arrow key, stays tipped while it is held and the number keeps counting,
 *   and comes back level on release. Each half is its own button. At a bound that half's sign goes faint and the key
 *   will not tip that way. Reduced motion zeroes the tier, so it tips at once.
 * - The text's focus rings the well, and an error edges it in --danger.
 * - Forced colors drops shadows and fills, so the well and the key get real borders.
 */
import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import type { NumberFieldBodyProps } from "@/components/number-field";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { useSound } from "@/motion/sound";

const frame =
  "relative flex w-full min-w-0 items-center gap-2 rounded-control bg-tray p-0.75 text-field-ink shadow-(--tray-shade) " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:shadow-[var(--tray-shade),var(--focus-ring)] " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--tray-shade)] " +
  "data-[invalid]:has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--tray-shade),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-transparent data-[disabled]:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid";

const half =
  "matter-target relative z-1 grid h-full w-11 shrink-0 place-items-center rounded-[calc(var(--radius-control)-2px)] text-fg select-none touch-manipulation [-webkit-tap-highlight-color:transparent] " +
  "enabled:cursor-pointer disabled:cursor-not-allowed disabled:text-fg-disabled";

/* The key's two halves darken on the side that goes down, by opacity alone. */
const dip = "absolute inset-y-0 w-1/2 bg-[color-mix(in_oklab,black_11%,transparent)] transition-opacity duration-(--dur-instant) ease-matter";

/** Device: the figure in a well, and one rocker key that tips to the side you press. */
export function NumberFieldDeviceBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  const [held, setHeld] = useState(0);
  const tip = (held < 0 && minus.disabled) || (held > 0 && plus.disabled) ? 0 : held;

  /* A tick for each step a hand makes. */
  const { play } = useSound();
  const last = useRef(input.value);
  useEffect(() => {
    if (input.value === last.current) return;
    last.current = input.value;
    const n = Number(input["aria-valuenow"] ?? 0);
    const lo = Number(input["aria-valuemin"] ?? 0);
    const span = Number(input["aria-valuemax"] ?? lo + 100) - lo || 1;
    if (tip) play("digit", { pitch: 0.9 + Math.min(1, Math.max(0, (n - lo) / span)) * 0.4 });
  }, [input, tip, play]);

  const press = (dir: -1 | 1, props: ComponentProps<"button">): ComponentProps<"button"> => ({
    ...props,
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0) setHeld(dir);
      props.onPointerDown?.(e);
    },
    onPointerUp: (e) => {
      setHeld(0);
      props.onPointerUp?.(e);
    },
    onPointerLeave: (e) => {
      setHeld(0);
      props.onPointerLeave?.(e);
    },
    onPointerCancel: (e) => {
      setHeld(0);
      props.onPointerCancel?.(e);
    },
  });

  const arrows: Record<string, -1 | 1> = { ArrowUp: 1, PageUp: 1, ArrowDown: -1, PageDown: -1 };
  const chars = String(input.value ?? "").length;

  return (
    <div
      data-body="device"
      data-part="well"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={frame + " " + sz.field}
      onClick={onFieldClick}
    >
      <span className="flex min-w-0 flex-1 items-center self-stretch pl-1.5 has-[input:disabled]:text-fg-disabled">
        <input
          ref={inputRef}
          {...input}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (arrows[e.key]) setHeld(arrows[e.key]!);
            input.onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            setHeld(0);
            input.onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setHeld(0);
            input.onBlur?.(e);
          }}
          style={{ ...input.style, width: `calc(${Math.max(1, chars)}ch + 2px)` }}
          className={"h-full min-h-6 min-w-6 max-w-full bg-transparent text-h2 font-label tabular-nums text-fg outline-none disabled:cursor-not-allowed disabled:text-fg-disabled " + (chars && unit ? "text-right" : "flex-1")}
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 pl-1 pointer-coarse:text-(length:--control-text-lg) " + (disabled ? "text-fg-disabled " : "text-fg-muted ") + sz.type}>
            {unit}
          </span>
        )}
      </span>
      <span className="relative flex h-full shrink-0 perspective-[240px]">
        <span
          aria-hidden="true"
          data-part="cap"
          className={
            "pointer-events-none absolute inset-0 origin-[50%_50%_-8px] overflow-hidden rounded-[calc(var(--radius-control)-2px)] transition-transform duration-(--dur-instant) ease-matter forced-colors:border " +
            (disabled ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] " : "bg-block shadow-(--key-lift) ") +
            (tip < 0 ? "rotate-y-[-13deg]" : tip > 0 ? "rotate-y-[13deg]" : "rotate-y-0")
          }
        >
          <span className={dip + " left-0 " + (tip < 0 ? "opacity-100" : "opacity-0")} />
          <span className={dip + " right-0 " + (tip > 0 ? "opacity-100" : "opacity-0")} />
          <span className="absolute inset-y-2.5 left-1/2 w-px bg-line-strong" />
        </span>
        <button {...press(-1, minus)} data-part="key" className={half}>
          <MinusIcon />
        </button>
        <button {...press(1, plus)} data-part="key" className={half}>
          <PlusIcon />
        </button>
      </span>
    </div>
  );
}
