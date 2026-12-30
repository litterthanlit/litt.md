/**
 * Depth sign-in codes, and Matte's: one recessed glass cell per digit (depth-fields.css draws the glass). The contract's
 * one real input handles typing, autofill and paste; these cells only draw its value.
 */
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import type { CodeInputBodyProps } from "@/components/code-input";
import { AT_ONCE, lastInput, useMaterial, useTransition } from "@/motion";

/** A digit that did not come from a key arrives; a typed one is simply there. */
export function CodeInputFlatBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  const arrive = useTransition("expressive");
  /* Only a digit that lands after the first paint arrives; what the field starts with is simply there. */
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const matte = useMaterial() === "matte";
  const byKey = lastInput() === "keyboard";
  return (
    <div aria-hidden="true" data-body="flat" data-depth-part="code-input" data-disabled={disabled || undefined} data-error={error || undefined} className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-disabled={disabled || undefined}
            data-error-cell={error || undefined}
            className={
              "matter-field matter-edge relative grid h-13 min-w-[28px] flex-1 basis-0 place-items-center overflow-hidden rounded-control in-[[data-material=flat]]:rounded-[calc(var(--radius-surface)-4px)] text-h1 font-label in-[[data-material=matte]]:text-h2 tabular-nums " +
              "transition-[box-shadow,color] duration-(--dur-instant) ease-matter forced-colors:border " +
              /* Forced colors drop the ring (a box-shadow), so the current cell takes an outline there. */
              (current ? "shadow-[inset_0_0_0_2px_var(--fg)] forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight] " : error ? "shadow-[inset_0_0_0_1px_var(--danger)] " : "") +
              (disabled
                ? "bg-surface-3 text-fg-disabled"
                : "bg-cut text-fg in-[[data-material=matte]]:bg-surface-2" +
                  /* Matte's cell is its field: a grey well held by a ring. */
                  (current || error ? "" : " in-[[data-material=matte]]:shadow-[inset_0_0_0_1px_var(--line)]"))
            }
          >
            {char ? (
              <motion.span
                key={char + i}
                data-selected={selected || undefined}
                initial={mounted.current && !byKey ? (matte ? { y: 5, opacity: 0.4 } : { scale: 0.9 }) : false}
                animate={matte ? { y: 0, opacity: 1 } : { scale: 1 }}
                transition={byKey ? AT_ONCE : matte ? { ...arrive, delay: i * 0.03 } : arrive}
                className={
                  "block px-1 leading-7 " +
                  /* status-ok: the field's verified state */
                  (verified ? "text-success " : "") +
                  (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_24%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")
                }
              >
                {char}
              </motion.span>
            ) : current ? (
              <span className="h-6 w-0.5 rounded-pill bg-fg forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
