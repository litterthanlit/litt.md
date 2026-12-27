/**
 * Button, Matte's body: a 14px rounded rectangle, 44px tall, lit from above and held by a 0.5px ring, never a pill.
 * Primary is the ink key, --matte-accent (the ink until data-accent="blue" or "pink" swaps it): two stops lit from above,
 * a ring and an inset top highlight (.matter-lit). Secondary is the white key, the same light a step quieter
 * (.matter-lit-soft). Ghost is words alone. Danger is the white key with red words; in a dialog's footer it is the
 * confirm, the one red fill.
 *
 * - Heights 32, 40 and 48 (--control-sm, -md and -lg); the text sits at the body step in the title weight (450).
 * - A press closes the key's shadow onto the paper (--matte-press-shadow, tokens.css) at once, and it opens again slowly.
 *   Words alone (ghost) have no shadow to close, so they give a little (--press-scale). A disabled or busy button stays put.
 * - A disabled button is a flat quiet fill inside a 1px --line-strong ring, with no shadow. Its words sit between the
 *   muted grey and --fg-disabled: paler than any enabled key's, and still read at 3:1 or better. A disabled ghost is
 *   still words alone, only quieter.
 * - Copy button: the command on a white sheet, and the white key that copies it. Its moment is the copy itself: a second
 *   sheet with the same words rises from behind the first and is gone, while Copy rolls over to a green check and Copied. The
 *   command never leaves, so it can be read the whole time. Reduced motion only swaps the word and the mark.
 * - The contract (props, aria-busy, aria-disabled, label, spinner) is button.tsx's. The lit fills are tokens.css's
 *   (.matter-lit, .matter-lit-soft under data-material="matte").
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { ButtonBodyProps, ButtonSize, ButtonVariant, CopyButtonBodyProps } from "@/components/button";
import { CopyIcon, StatusIcon } from "@/components/icons";
import { useMotionDial, useTransition } from "@/motion";
import { Roll } from "@/motion/change";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "matter-press cursor-pointer disabled:cursor-not-allowed data-loading:cursor-wait [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-3.5 text-small",
  md: "h-control-md px-4 text-body",
  lg: "h-control-lg px-6 text-body",
};
const iconSizes: Record<ButtonSize, string> = { sm: "size-control-sm", md: "size-control-md", lg: "size-control-lg" };

const variants: Record<ButtonVariant, string> = {
  primary: "matter-lit forced-colors:border-2 bg-(--matte-accent) text-(--matte-on-accent) hover:brightness-125 enabled:pointer-coarse:active:brightness-125",
  secondary: "matter-lit-soft bg-surface-1 text-fg forced-colors:border hover:brightness-[0.97] enabled:pointer-coarse:active:brightness-[0.97]",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:active:text-fg enabled:active:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)]",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "matter-lit-soft bg-surface-1 text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the button's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:bg-none in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledWords = "disabled:text-[color-mix(in_oklab,var(--fg-muted),var(--fg-disabled)_35%)]";
/* A key lies flat inside its ring. A ghost has no key to lay flat. */
const disabledKey = "disabled:bg-surface-3 disabled:bg-none disabled:shadow-[inset_0_0_0_1px_var(--line-strong)] disabled:inset-shadow-none";

export function ButtonMatteBody({ variant, size, iconOnly, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* Rounded rectangles at every size: an icon-only button is a rounded square, never a circle. */
  const shape = iconOnly ? `${iconSizes[size]} p-0 rounded-control` : `${sizes[size]} rounded-control`;
  return (
    <button
      {...root}
      data-body="matte"
      className={[base, shape, variants[variant], disabledWords, variant === "ghost" ? "" : disabledKey, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {children}
    </button>
  );
}

/** The copy that leaves: the same sheet with the same words, rising from behind the line. It is only a picture. */
function Slip({ shown }: { shown: string }) {
  const lift = useTransition("expressive");
  const fade = useTransition("responsive");
  const away = { y: lift, scale: lift, opacity: { ...fade, delay: LIFT_FIRST } };
  return (
    <motion.span
      aria-hidden="true"
      className="matter-paper pointer-events-none absolute inset-0 flex origin-bottom items-start rounded-surface py-2 ps-4 pe-32 font-mono text-small font-normal text-fg"
      initial={{ y: 0, scale: 1, opacity: 1 }}
      animate={{ y: "-62%", scale: 0.96, opacity: 0 }}
      transition={away}
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">{shown}</span>
    </motion.span>
  );
}
const LIFT_FIRST = 0.26; // the copy is seen above the line before it fades

export function CopyButtonMatteBody({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const { reduced } = useMotionDial();
  const line = useRef<HTMLSpanElement>(null);
  const [copies, setCopies] = useState(0);
  const was = useRef(state);
  /* Every copy sends one sheet off. A failed one selects the command instead, to copy by hand. */
  useEffect(() => {
    if (state === was.current) return;
    was.current = state;
    if (state === "copied") setCopies((n) => n + 1);
    if (state === "failed" && line.current) window.getSelection()?.selectAllChildren(line.current);
  }, [state]);
  const done = state === "copied";
  return (
    <span data-body="matte" className={"relative isolate inline-flex w-full max-w-lg " + className}>
      <span className="matter-paper relative z-1 flex min-h-14 w-full min-w-0 items-center gap-3 rounded-surface py-2 ps-4 pe-2 text-fg forced-colors:border">
        <span ref={line} className="min-w-0 flex-1 font-mono text-small font-normal [overflow-wrap:anywhere]">
          {shown}
        </span>
        <button type="button" aria-label={label} onClick={onPress} className={`${base} ${sizes.md} rounded-[calc(var(--radius-surface)-8px)] ${variants.secondary}`}>
          <span aria-hidden="true" className="grid size-4 place-items-center">
            <Roll id={done ? "done" : "copy"}>{done ? <StatusIcon status="done" size={16} className="text-success-mark" /> : <CopyIcon size={16} />}</Roll>
          </span>
          {/* Both words share one cell, so the key keeps its width. */}
          <span className="grid justify-items-start">
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">Copied</span>
            <Roll className="col-start-1 row-start-1">{done ? "Copied" : "Copy"}</Roll>
          </span>
        </button>
      </span>
      {copies > 0 && !reduced && <Slip key={copies} shown={shown} />}
    </span>
  );
}
