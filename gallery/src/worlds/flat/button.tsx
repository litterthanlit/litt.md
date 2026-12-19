/**
 * Depth's buttons are the glass: pills with a top-to-bottom sheen, an inner top highlight, a darker lower lip and a soft lift
 * (depth-actions.css, the glass tokens). The primary is the one blue sheen; secondary and danger take the neutral glass.
 * Quiet (ghost) buttons take no fill.
 * Disabled and busy buttons stay still. Reduced motion keeps the pressed shading.
 */
import { AnimatePresence, animate, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useExit, useMotionDial, useTransition } from "@/motion";
import type { ButtonBodyProps, ButtonVariant, CopyButtonBodyProps } from "@/components/button";

const base =
  "matter-target relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title " +
  "cursor-pointer transition-[background-color,color,translate,scale] duration-(--dur-instant) ease-matter " +
  "[-webkit-tap-highlight-color:transparent] enabled:not-data-loading:active:scale-[var(--press-scale)] " +
  "active:translate-y-(--press-depth) disabled:cursor-not-allowed disabled:active:translate-y-0 " +
  "data-loading:cursor-wait data-loading:active:translate-y-0 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const variants: Record<ButtonVariant, string> = {
  primary:
    "forced-colors:border-2 enabled:bg-(--flat-action) enabled:text-(color:--flat-action-fg) enabled:hover:bg-(--flat-action-hover) " +
    "enabled:pointer-coarse:active:bg-(--flat-action-hover) " +
    "in-[[data-accent]]:enabled:bg-accent in-[[data-accent]]:enabled:text-accent-fg in-[[data-accent]]:enabled:hover:bg-accent-hover",
  secondary: "bg-block text-fg forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover)",
  ghost: "bg-transparent text-fg-muted hover:text-fg enabled:pointer-coarse:active:text-fg",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    "bg-block text-danger forced-colors:border hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
    /* A dialog's confirm. These rules sort after the pill's, so they win its ties (hover, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

const disabledLook = "disabled:bg-surface-3 disabled:text-fg-disabled disabled:shadow-none disabled:inset-shadow-none";

export function ButtonFlatBody({ variant, iconOnly, sizeClass, shapeClass, blockClass, className, fun, children, spinner, loading, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  /* The glass is drawn in depth-actions.css from the glass tokens, so a press is only the 0.96 scale and a lighter lift. */
  const flatShape = iconOnly ? shapeClass.replace("rounded-control", "rounded-pill") : "rounded-pill";
  return (
    <button
      {...root}
      data-body="flat"
      data-depth-part="button"
      data-variant={variant}
      data-icon-only={iconOnly || undefined}
      className={[base, sizeClass, variants[variant], disabledLook, flatShape, blockClass, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {children}
      {loading && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          {spinner}
        </span>
      )}
    </button>
  );
}

/* ---------------------------------------------------------------- copy button */

/*

 * Copy button, the Flat body (taste v1.22, "Flat is the studies"; the Flat studies, Copy button): the command in a
 * raised pill and a circular copy key that changes colour as it confirms the copy.
 *
 * - The pill: paper with an edge at the pill radius, 52px tall (60 from the sm
 *   breakpoint). The command sits in the mono after a muted `$`, cut with an ellipsis when it runs long; the full
 *   command is real text for a screen reader.
 * - The key: a recessed neutral circle with the copy glyph in ink. A press shrinks it to --press-scale on
 *   the instant tier.
 * - Copied: the glyph crossfades to a check that draws itself, and the line swaps in Flat's way. The command leaves
 *   upward with no bounce while "Copied to clipboard" rises into its place on the expressive spring; when the hold ends
 *   they swap back, the command arriving from below. One thing moves at a time. A failed copy says so on the line.
 * - Nothing moves on its own (R4). Under reduced motion the line swaps at once and the check is simply there.
*/

const GLYPH = "col-start-1 row-start-1 size-4.5 transition-[opacity,scale] duration-(--dur-responsive) ease-responsive";

export function CopyButtonFlatBody({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const leave = useExit("responsive");
  const draw = useTransition("responsive");
  const check = useRef<SVGPathElement>(null);
  const done = state === "copied";

  /* The check draws in when the key says Copied, as Device's does: its stroke offset runs from 1 to 0. */
  useEffect(() => {
    const path = check.current;
    if (!done || !path) return;
    if (reduced) {
      path.style.strokeDashoffset = "0";
      return;
    }
    const run = animate(path, { strokeDashoffset: [1, 0] }, draw);
    return () => {
      run.stop();
      path.style.strokeDashoffset = "";
    };
  }, [done, reduced, draw]);

  const line = state === "idle" ? "command" : state;
  return (
    <span
      data-body="flat"
      data-depth-part="copy"
      data-copy-state={state}
      className={
        "inline-flex h-13 w-full max-w-md min-w-0 items-center gap-3 rounded-pill bg-surface-1 ps-5 pe-1 sm:pe-1.5 text-fg select-none forced-colors:border sm:h-15 " +
        className
      }
    >
      <span className="relative grid h-full min-w-0 flex-1 items-center overflow-hidden text-body">
        <AnimatePresence initial={false}>
          <motion.span
            key={line}
            initial={reduced ? false : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: arrive }}
            exit={{ y: reduced ? 0 : -14, opacity: 0, transition: leave }}
            className="col-start-1 row-start-1 flex min-w-0 items-center gap-2.5"
          >
            {line === "command" ? (
              <>
                <span aria-hidden="true" className="text-fg-muted">
                  $
                </span>
                <code className="min-w-0 truncate font-mono text-fg">{shown}</code>
              </>
            ) : (
              <span aria-hidden="true" className="truncate font-label">
                {line === "copied" ? "Copied to clipboard" : "Copy failed: select it by hand"}
              </span>
            )}
          </motion.span>
        </AnimatePresence>
      </span>

      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className={
          "matter-target relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill bg-fg text-canvas forced-colors:border forced-colors:text-[ButtonText] sm:size-12 " +
          "transition-transform duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] active:scale-[var(--press-scale)] " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        }
      >
        <span aria-hidden="true" className="grid place-items-center">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" className={GLYPH + (done ? " scale-80 opacity-0" : " scale-100 opacity-100")}>
            <rect x="5.5" y="5.5" width="8" height="8" rx="2" />
            <path d="M10.5 3.5v-.25A1.75 1.75 0 0 0 8.75 1.5h-5.5A1.75 1.75 0 0 0 1.5 3.25v5.5c0 .97.78 1.75 1.75 1.75h.25" />
          </svg>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={GLYPH + (done ? " scale-100 opacity-100" : " scale-80 opacity-0")}>
            <path ref={check} d="m3 8.5 3.2 3L13 4.5" pathLength={1} strokeDasharray={1} strokeDashoffset={1} />
          </svg>
        </span>
      </button>
    </span>
  );
}
