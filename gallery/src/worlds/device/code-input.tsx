/**
 * Code input, the Device body (material.md, 8): a key per digit and one light.
 *
 * - The keys (--block, --key-lift, `data-part="key"`) stand in one well at the control corner, 4px apart. A typed digit
 *   drops onto its key, in the field's face, and an empty key is blank.
 * - One light (`data-part="light"`) lies in the groove under the keys, under the one the next digit goes into, and
 *   slides along as you type. It shows only while the field has focus.
 * - While the code is checked the keys stay down and the light runs the whole row, breathing. Right: the keys stay down
 *   and the line turns the done green. Wrong: the row knocks once, the line turns the fault red, and the keys stand with
 *   the digits selected.
 * - Reduced motion: no drop, no knock, no breathing, and the light moves at once.
 * - Forced colors drops shadows, so the well and keys get real borders, the current key an outline, and the lights are
 *   system highlight.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { CodeInputBodyProps } from "@/components/code-input";
import { useTransition } from "@/motion";
import { useSound } from "@/motion/sound";

const keycap =
  "relative grid h-12 min-w-0 place-items-center overflow-hidden rounded-[calc(var(--radius-control)-2px)] tabular-nums " +
  "transition-[translate,box-shadow] duration-(--dur-instant) ease-matter forced-colors:border";

const lamp = "h-1 rounded-pill forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none] ";
const orange = "bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)]";

/** Device: a key per digit, and one light under the key that comes next. */
export function CodeInputDeviceBody({ length, code, at, focused, disabled, error, selected, verified, busy }: CodeInputBodyProps) {
  const { play } = useSound();
  const prev = useRef(code.length);
  useEffect(() => {
    if (disabled) {
      prev.current = code.length;
      return;
    }
    if (code.length > prev.current) {
      const ch = code[code.length - 1] ?? "";
      const n = /^\d$/.test(ch) ? Number(ch) : code.length - 1;
      play("digit", { pitch: 0.9 + n * 0.018 });
    } else if (code.length < prev.current) {
      play("key-up");
    }
    prev.current = code.length;
  }, [code, disabled, play]);

  const drop = useTransition("responsive");

  /* A wrong code knocks the row once. */
  const row = useRef<HTMLDivElement>(null);
  const wasWrong = useRef(error);
  useEffect(() => {
    const el = row.current;
    if (error && !wasWrong.current && el && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ translate: "0" }, { translate: "-5px" }, { translate: "4px" }, { translate: "-2px" }, { translate: "0" }], { duration: 320, easing: "ease-out" }); // matter-allow: a failure's one knock
    }
    wasWrong.current = error;
  }, [error]);

  const down = verified || !!busy;
  return (
    <div
      ref={row}
      aria-hidden="true"
      data-body="device"
      data-part="well"
      className={
        "relative w-full rounded-control p-0.75 pb-3.25 forced-colors:border " +
        (disabled ? "shadow-[inset_0_0_0_1px_var(--line-strong)]" : "bg-tray shadow-(--tray-shade)") +
        (focused && !disabled ? " outline-(length:--focus-width) outline-offset-(--focus-gap) outline-solid outline-focus" : "")
      }
    >
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
        {Array.from({ length }, (_, i) => {
          const char = code[i] ?? "";
          const current = focused && !disabled && !down && i === at;
          return (
            <span
              key={i}
              data-part="key"
              data-current={current || undefined}
              data-error-cell={error || undefined}
              className={
                keycap +
                (current ? " forced-colors:outline-2 forced-colors:outline-offset-1 forced-colors:outline-[Highlight]" : "") +
                (disabled
                  ? " bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
                  : " bg-block text-fg " + (down ? "translate-y-(--press-depth) shadow-(--block-press)" : "shadow-(--key-lift)"))
              }
            >
              {/* status-ok: the field's verified state */}
              <span data-selected={(selected && char !== "") || undefined} className={"grid place-items-center px-1 " + (verified ? "text-success " : "") + (selected && char ? "rounded-pill bg-[color-mix(in_oklab,var(--focus-tone)_32%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")}>
                {char && (
                  <motion.span key={char} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={drop} className="block leading-7 font-field text-h1 font-label">
                    {char}
                  </motion.span>
                )}
              </span>
            </span>
          );
        })}
      </div>
      {!disabled && !verified && !busy && !error && (
        <span
          data-part="light"
          className={"absolute bottom-1 left-0.75 flex justify-center transition-[translate,opacity] duration-(--dur-responsive) ease-responsive " + (focused ? "opacity-100" : "opacity-0")}
          style={{ width: `calc((100% - 6px - ${(length - 1) * 4}px) / ${length})`, translate: `calc(${at} * (100% + 4px))` }}
        >
          <span className={lamp + orange + " w-2/5"} />
        </span>
      )}
      {!disabled && (verified || busy || error) && (
        <motion.span
          data-part="light"
          className={
            lamp +
            "absolute inset-x-3 bottom-1 " +
            (verified ? "bg-success-mark shadow-[0_0_0.6em_color-mix(in_oklab,var(--status-success-mark)_60%,transparent)]" : error ? "bg-danger-mark" : orange + " animate-pulse motion-reduce:animate-none") /* matter-allow: a loading signal */
          }
          style={{ originX: 0 }}
          key={verified ? "right" : error ? "wrong" : "busy"}
          initial={{ scaleX: 1 / length }}
          animate={{ scaleX: 1 }}
          transition={drop}
        />
      )}
    </div>
  );
}
