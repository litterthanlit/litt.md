/**
 * Button, Device's body (proposals/worlds.md, Bodies; proposals/device.md): a key.
 *
 * - Anatomy: the button is the 44px target. Behind it sits the skirt, its own element, the key's face darkened and
 *   stepped 2px down; on it stands the face, on the Device key tokens (--block, --highlight, the dark rim). The label
 *   is in the mono at the title weight and rides on the face.
 * - Press: the face and its label sink the whole --press-depth (2px) onto the skirt on the instant tier, and the lit
 *   edge gives way to the shade of a key that is down. Under reduced motion the depth is 0, so the key does not
 *   travel, and the fill still darkens to show the press. Fun mode's deeper sink is not used: a key's travel is its
 *   2px.
 * - Variants: primary is the ink key, --fg with --canvas words (Device's color rule, plans/024: orange is a hand on it,
 *   never a key's fill), so in dark it is the light key. Secondary is a key in the
 *   body's grey (--block). Danger is that key with its words in --danger; in a dialog's footer it is the confirm, the
 *   one red key. Ghost is a flat label with no key; pressed, it sinks into a well (--tray with --tray-shade), the
 *   label a half step down.
 * - A disabled button lies flat: no skirt, a hairline, --fg-disabled words. Loading keeps the label mounted at
 *   opacity 0 and puts the spinner behind a small well of LCD glass (--field, --field-ink), so the width holds.
 * - Corners: the key's own em radius, --radius-key (0.7em of its label's size, R9's exception for Device). The face is `data-part="key"`.
 * - The contract (props, aria-busy, aria-disabled, sizes, label, spinner) is button.tsx's.
 */
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { CopyButtonPressBody, type ButtonBodyProps, type ButtonVariant, type CopyButtonBodyProps } from "@/components/button";
import { useFinish } from "@/motion";
import { useSound } from "@/motion/sound";

const base =
  "matter-target group relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none font-title " +
  "cursor-pointer [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed data-loading:cursor-wait " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* The face's edge: the lit top, a darker lower edge and the rim. Down, the lit edge gives way to the shade of a key that is pressed. */
const edgeUp =
  "[--key-edge:var(--highlight),inset_0_-1px_0_color-mix(in_oklab,black_10%,transparent),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]";
const edgeDown =
  "enabled:not-data-loading:active:[--key-edge:inset_0_1px_2px_color-mix(in_oklab,black_14%,transparent),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]";
const edgeDisabled = "disabled:[--key-edge:inset_0_0_0_1px_var(--line)]";

const keyed =
  edgeUp + " " + edgeDown + " " + edgeDisabled + " disabled:[--key:var(--surface-2)] disabled:text-fg-disabled";

const variants: Record<ButtonVariant, string> = {
  primary:
    keyed + " forced-colors:border-2 text-canvas [--key:var(--fg)] hover:[--key:color-mix(in_oklab,var(--fg),var(--canvas)_12%)] " +
    "enabled:active:[--key:color-mix(in_oklab,var(--fg),var(--canvas)_20%)]",
  secondary:
    keyed + " forced-colors:border text-fg [--key:var(--block)] hover:[--key:var(--block-hover)] " +
    "enabled:active:[--key:color-mix(in_oklab,var(--block),var(--fg)_10%)]",
  danger:
    /* The red words lean a third toward --fg and the key goes darker under the hand, so the words keep 4.5:1 on the key in both themes. */
    keyed + " forced-colors:border text-[color-mix(in_oklab,var(--danger),var(--fg)_35%)] [--key:var(--block)] hover:[--key:color-mix(in_oklab,var(--block),black_6%)] " +
    "enabled:active:[--key:color-mix(in_oklab,var(--block),black_14%)] " +
    /* A dialog's confirm: the one red key. These rules sort after the key's, so they win its ties (hover, press). */
    "in-[[data-dialog-footer]]:enabled:text-danger-fg in-[[data-dialog-footer]]:enabled:[--key:var(--danger)] " +
    "in-[[data-dialog-footer]]:enabled:hover:[--key:color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:active:[--key:color-mix(in_oklab,var(--danger),var(--fg)_18%)]",
  ghost:
    "text-fg-muted [--key:transparent] disabled:text-fg-disabled " +
    "enabled:hover:text-fg enabled:hover:[--key:color-mix(in_oklab,var(--fg)_6%,transparent)] " +
    "enabled:not-data-loading:active:text-fg enabled:not-data-loading:active:[--key:var(--tray)] enabled:not-data-loading:active:[--key-edge:var(--tray-shade)]",
};

const down = "group-[:enabled:not([data-loading]):active]:translate-y-(--press-depth)";
const downHalf = "group-[:enabled:not([data-loading]):active]:translate-y-[calc(var(--press-depth)/2)]";

export function ButtonDeviceBody({ variant, sizeClass, shapeClass, blockClass, className, children, spinner, loading, disabled, rootProps }: ButtonBodyProps) {
  const { style, onPointerDown, onPointerUp, onKeyDown, onKeyUp, ...root } = rootProps;
  const { play } = useSound();
  const quiet = !!disabled || loading || "data-silent" in root;
  const ghost = variant === "ghost";
  const round = "rounded-key";
  return (
    <button
      {...root}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(e);
        if (!quiet && !e.defaultPrevented && e.button === 0) play("key-down");
      }}
      onPointerUp={(e: PointerEvent<HTMLButtonElement>) => {
        onPointerUp?.(e);
        if (!quiet && !e.defaultPrevented && e.button === 0) play("key-up");
      }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(e);
        if (!quiet && !e.defaultPrevented && !e.repeat && (e.key === "Enter" || e.key === " ")) play("key-down");
      }}
      onKeyUp={(e: KeyboardEvent<HTMLButtonElement>) => {
        onKeyUp?.(e);
        if (!quiet && !e.defaultPrevented && (e.key === "Enter" || e.key === " ")) play("key-up");
      }}
      data-body="device"
      className={[base, sizeClass, variants[variant], shapeClass, blockClass, className].join(" ")}
      style={style}
    >
      {!ghost && (
        <span
          aria-hidden="true"
          className={
            "pointer-events-none absolute inset-0 translate-y-[2px] bg-[color-mix(in_oklab,black_42%,var(--key))] " + round +
            " shadow-[0_0_0_1px_color-mix(in_oklab,black_22%,transparent)] " +
            "group-disabled:hidden forced-colors:hidden"
          }
        />
      )}
      <span
        data-part={ghost ? undefined : "key"}
        className={
          "pointer-events-none absolute inset-0 bg-(--key) " + round + " " +
          (ghost ? "group-[:enabled:active]:shadow-(--key-edge) " : "shadow-(--key-edge) ") +
          "transition-[background-color,translate] duration-(--dur-instant) ease-matter " +
          (ghost ? "" : down + " ") +
          "forced-colors:border"
        }
      />
      <span
        className={
          "relative inline-flex items-center justify-center gap-control transition-[translate] duration-(--dur-instant) ease-matter " +
          (ghost ? downHalf : down)
        }
      >
        {children}
        {loading && (
          <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <span className="grid size-6 place-items-center rounded-pill bg-field text-field-ink shadow-(--field-shade) forced-colors:border">
              {spinner}
            </span>
          </span>
        )}
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- copy button */

/*

 * Copy button, the Device body: two faces, one per finish (Nick, 2026-12-07: "I love both").
 *
 * - Silver (data-finish="silver" on <html>): the player's own, the contract's default body. A key beside a line of LCD
 *   glass; a copy runs the glitch wave through the command and the key's glyph turns to a check.
 * - Screen (the default finish), after the Device studies: the command on a white field after a quiet prompt, and one
 *   key in the selection blue (--select, its ink --select-ink) that reads Copy with its glyph. A copy turns the glyph to
 *   a check (opacity and scale on the responsive tier) and the word to Copied for the hold, then both go back by
 *   themselves. The key sinks its 2px onto its skirt when pressed.
 * - Nothing moves on its own (R4). A failed copy selects the command so it can be copied by hand, as the contract says.
*/

const glyph = "col-start-1 row-start-1 size-4 transition-[opacity,scale] duration-(--dur-responsive) ease-responsive motion-reduce:transition-none";

function ScreenFace({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const line = useRef<HTMLElement>(null);
  useEffect(() => {
    if (state === "failed" && line.current) window.getSelection()?.selectAllChildren(line.current);
  }, [state]);
  const done = state === "copied";
  return (
    <span data-body="device" className={"inline-flex w-full max-w-lg items-center gap-2 text-body " + className}>
      <span data-part="screen" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-well bg-block px-3 py-2.5 shadow-[var(--window-rim),inset_0_0_0_1px_var(--line-strong)]">
        <span aria-hidden="true" className="font-mono text-small text-fg-muted select-none">
          $
        </span>
        <code ref={line} className="min-w-0 flex-1 font-mono text-small break-all text-fg">
          {shown}
        </code>
      </span>
      <button
        type="button"
        data-part="key"
        aria-label={label}
        onClick={onPress}
        className={
          "matter-target relative inline-flex h-11 min-w-28 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-control bg-select px-4 text-caption font-title text-select-ink select-none shadow-(--key-lift) forced-colors:border " +
          "[text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)] [-webkit-tap-highlight-color:transparent] " +
          "transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        }
      >
        <span aria-hidden="true" className="grid place-items-center">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" className={glyph + (done ? " scale-50 opacity-0" : " scale-100 opacity-100")}>
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
            <path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" />
          </svg>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={glyph + (done ? " scale-100 opacity-100" : " scale-50 opacity-0")}>
            <path d="m3 8.5 3.2 3L13 4.5" />
          </svg>
        </span>
        <span aria-hidden="true">{done ? "Copied" : "Copy"}</span>
      </button>
    </span>
  );
}

/** Device's copy button: the LCD glitch wave on Silver, a white field and a blue key on Screen. */
export function CopyButtonDeviceBody(props: CopyButtonBodyProps) {
  return useFinish() === "silver" ? <CopyButtonPressBody {...props} /> : <ScreenFace {...props} />;
}
