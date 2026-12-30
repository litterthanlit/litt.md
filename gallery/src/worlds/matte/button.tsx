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
 * - Copy button: the command on a white sheet, and the white key that copies it. Once copied, the command moves up and
 *   "Ready to paste" comes from under it, then the command comes back the same way. In the key the mark and
 *   its word do exactly that too, at the same moment: Copy moves up, and a green check and Copied come from under it. Two
 *   things that change together change alike, so the one line of motion/copied.tsx stays for a copy button that stands alone.
 *   The sheet and the key keep their size. Reduced motion only swaps the words and the mark.
 * - The contract (props, aria-busy, aria-disabled, label, spinner) is button.tsx's. The lit fills are tokens.css's
 *   (.matter-lit, .matter-lit-soft under data-material="matte").
 */
import { useEffect, useRef } from "react";
import type { ButtonBodyProps, ButtonSize, ButtonVariant, CopyButtonBodyProps } from "@/components/button";
import { Roll } from "@/motion/change";
import { CopyMark } from "@/motion/copied";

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

/* The mark and the word in the copy key. */
const keyWords = "col-start-1 row-start-1 flex items-center justify-center gap-control";

export function CopyButtonMatteBody({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const line = useRef<HTMLSpanElement>(null);
  const was = useRef(state);
  /* A copy that failed selects the command, to copy by hand. */
  useEffect(() => {
    if (state === was.current) return;
    was.current = state;
    if (state === "failed" && line.current) window.getSelection()?.selectAllChildren(line.current);
  }, [state]);
  const done = state === "copied";
  return (
    <span data-body="matte" className={"inline-flex w-full max-w-lg " + className}>
      <span className="matter-paper flex min-h-14 w-full min-w-0 items-center gap-3 rounded-surface py-2 ps-4 pe-2 text-fg forced-colors:border">
        <span className="grid min-w-0 flex-1 items-center text-small font-normal">
          {/* Holds the command's room while other words stand there, so a long command never changes the sheet's height. */}
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-mono [overflow-wrap:anywhere]">{shown}</span>
          <span className="col-start-1 row-start-1 min-w-0">
            <Roll id={done ? "copied" : "command"} className="w-full">{done ? <span aria-hidden="true">Ready to paste</span> : <span ref={line} className="block font-mono [overflow-wrap:anywhere]">{shown}</span>}</Roll>
          </span>
        </span>
        <button type="button" aria-label={label} onClick={onPress} className={`${base} ${sizes.md} rounded-[calc(var(--radius-surface)-8px)] ${variants.secondary}`}>
          <span className="grid">
            {/* Holds the room of the wider word, so the key keeps its size and Copy stands in its middle. */}
            <span aria-hidden="true" className={`invisible ${keyWords}`}>
              <CopyMark done />
              Copied
            </span>
            <Roll id={done ? "copied" : "copy"} className="col-start-1 row-start-1 w-full">
              <span className={keyWords}>
                <CopyMark done={done} />
                {done ? "Copied" : "Copy"}
              </span>
            </Roll>
          </span>
        </button>
      </span>
    </span>
  );
}
