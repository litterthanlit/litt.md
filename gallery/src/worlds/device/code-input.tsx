/**
 * Code input, the Device body (material.md, 8): a row of wells, one per digit.
 *
 * - One well per digit, 44 by 52 (--field, --field-shade with its --field-line edge) at the control radius. On the
 *   Silver finish the figure is seven segments (an empty well shows the ghost of an eight); on the default finish it is
 *   the digit in the field's face, and an empty well is blank.
 * - The figure is the Seven-segment part's (components/seven-segment.tsx): the same polygons, 43 by 66 units, slanted
 *   0.09, an unlit segment the ink at 10%. It is drawn here and not imported, because that part is a whole readout
 *   (with its own phosphor loop per instance) and a cell is already the well.
 * - Only a typed digit lights (R4). A change switches in place in three steps on the instant tier, as the Switch's
 *   detent does, and nothing glides. Reduced motion zeroes the tier, so it switches at once. The next cell needs no
 *   caret: its well takes the focus line and ring, and nothing blinks.
 * - Focus: the next well takes the --focus line and ring. An error puts the --danger line on every well. Disabled
 *   lies flat: no fill, the --line-strong hairline, the figures in --fg-disabled.
 * - Forced colors drops shadows, so each well gets a real border, the current one an outline, and the segments follow
 *   the system text color with their dim ones still at 10%.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import type { CodeInputBodyProps } from "@/components/code-input";
import { useFinish } from "@/motion";
import { useSound } from "@/motion/sound";

/* The figure's numbers, in its own units (the same as the Seven-segment part's). */
const T = 6.6;
const GAP = 1;
const SLANT = 0.09;
const COL = [5.5, 31] as const;
const ROW = [5, 33, 61] as const;
const H = T / 2;
const GP = GAP / Math.SQRT2;
const XL = COL[0] + H;
const XR = COL[1] + H;

const pts = (list: [number, number][]) => list.map(([x, y]) => `${(x + (ROW[1] - y) * SLANT).toFixed(2)},${y.toFixed(2)}`).join(" ");
const across = (y: number): [number, number][] => [[XL + GP, y], [XL + GP + H, y - H], [XR - GP - H, y - H], [XR - GP, y], [XR - GP - H, y + H], [XL + GP + H, y + H]];
const down = (x: number, y1: number, y2: number): [number, number][] => [[x, y1 + GP], [x + H, y1 + GP + H], [x + H, y2 - GP - H], [x, y2 - GP], [x - H, y2 - GP - H], [x - H, y1 + GP + H]];

/** a b c d e f g, in that order. */
const SEGMENTS = [
  pts(across(ROW[0])),
  pts(down(XR, ROW[0], ROW[1])),
  pts(down(XR, ROW[1], ROW[2])),
  pts(across(ROW[2])),
  pts(down(XL, ROW[1], ROW[2])),
  pts(down(XL, ROW[0], ROW[1])),
  pts(across(ROW[1])),
];
const LIT: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg" };

/* The change in three even steps on the instant tier, never a glide. */
const STEPS = "steps(3, end)";
const switching: CSSProperties = {
  transitionProperty: "opacity",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: `${STEPS}`,
};

function Figure({ char }: { char: string }) {
  const on = LIT[char] ?? "";
  return (
    <svg viewBox="0 0 43 66" aria-hidden="true" className="h-6 w-auto shrink-0 fill-current">
      {SEGMENTS.map((points, i) => (
        <polygon key={i} points={points} style={{ ...switching, opacity: on.includes("abcdefg"[i]!) ? 1 : 0.1 }} />
      ))}
    </svg>
  );
}

const pane =
  "matter-edge relative grid h-13 min-w-7 flex-1 basis-0 place-items-center rounded-control " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter forced-colors:border";

/** Device, the segments: a well per digit, an unlit eight until its digit is typed. */
export function CodeInputDeviceBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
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

  if (useFinish() === "screen") return <Digits length={length} code={code} at={at} focused={focused} disabled={disabled} error={error} selected={selected} verified={verified} />;

  return (
    <div aria-hidden="true" data-body="device" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            className={
              pane +
              " " +
              (current ? " forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]" : "") +
              (disabled
                ? " text-fg-disabled shadow-[inset_0_0_0_1px_var(--line-strong)]"
                : " bg-field text-field-ink " +
                  (current
                    ? error
                      ? "shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)]"
                      : "shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)]"
                    : error
                      ? "shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)]"
                      : "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)]"))
            }
          >
            {/* status-ok: the field's verified state */}
            <span data-selected={(selected && char !== "") || undefined} className={"grid place-items-center px-1 py-0.5 " + (verified ? "text-success " : "") + (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_40%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")}>
              <Figure char={char} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The default finish: a well per digit, the figure as text, the next one ringed in the focus blue. */
function Digits({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="device" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const current = focused && !disabled && i === at;
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            className={
              pane +
              " " +
              (current ? " forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]" : "") +
              (disabled
                ? " text-fg-disabled shadow-[inset_0_0_0_1px_var(--line-strong)]"
                : " bg-field text-field-ink " +
                  (error
                    ? "shadow-[inset_0_0_0_2px_var(--danger),var(--field-shade)]"
                    : current
                      ? "shadow-[inset_0_0_0_2px_var(--focus),var(--field-shade)]"
                      : "shadow-(--field-shade)"))
            }
          >
            {code[i] && (
              /* status-ok: the field's verified state */
              <span data-selected={selected || undefined} className={"px-1 leading-7 font-field text-h1 font-label tabular-nums " + (verified ? "text-success " : "") + (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_24%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")}>
                {code[i]}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
