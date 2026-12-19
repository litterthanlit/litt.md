/** Depth sign-in codes. The contract handles autofill and paste in one real input. These cells only draw its value. */
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import type { CodeInputBodyProps } from "@/components/code-input";
import { useTransition } from "@/motion";

/** Each digit keeps its own focus and entry feedback as the available width changes. */
export function CodeInputFlatBody({ length, code, at, focused, disabled, error, cellHeight }: CodeInputBodyProps) {
  const arrive = useTransition("expressive");
  /* Only a character typed after the first paint arrives; what the field starts with is simply there. */
  const typed = useRef(false);
  useEffect(() => {
    typed.current = true;
  }, []);
  return (
    <div aria-hidden="true" data-body="flat" data-depth-part="code-input" data-disabled={disabled || undefined} data-error={error || undefined} className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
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
              cellHeight + " relative grid min-w-0 place-items-center overflow-hidden rounded-surface tabular-nums " +
              "transition-[box-shadow,color] duration-(--dur-instant) ease-matter forced-colors:border " +
              /* Forced colors drop the ring (a box-shadow), so the current cell takes an outline there. */
              (current ? "shadow-[inset_0_0_0_2px_var(--fg)] forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight] " : "") +
              (disabled ? "bg-surface-3 text-fg-disabled" : error ? "bg-cut text-danger" : "bg-cut text-fg") /* status-ok: field error */
            }
          >
            {char ? (
              <motion.span key={char + i} initial={typed.current ? { scale: 0.9 } : false} animate={{ scale: 1 }} transition={arrive} className="block leading-none">
                {char}
              </motion.span>
            ) : current ? (
              <span className="h-[0.6em] w-0.5 rounded-pill bg-fg forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
