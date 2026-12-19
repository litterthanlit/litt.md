/**
 * Checkbox and radio, Matte's body: a 20px box at a 7px corner (--matte-r-check). Unchecked it is the grey well with
 * an 18% ink ring inside it, clearly visible and never a border; checked it is the ink with a white check (a mixed box,
 * a white dash; a radio, a round box with a white dot). The input stays the native control, so semantics and keys are
 * the contract's (checkbox.tsx). The mark scales in on the 160ms press tier.
 */
import { CheckIcon } from "@/components/icons";
import type { ChoiceBodyProps } from "@/components/checkbox";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* The input is the box; the mark sits over it in the same grid cell. The input is above the label's stretched click area (z-1). */
const box =
  "peer matter-target relative z-1 col-start-1 row-start-1 m-0 size-5 shrink-0 cursor-pointer appearance-none self-start " +
  "bg-surface-2 shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--fg)_18%,transparent)] " +
  "transition-[background-color,box-shadow] duration-(--dur-instant) ease-matter " +
  "group-hover/choice:bg-[color-mix(in_oklab,var(--matte-well),var(--fg)_5%)] " +
  "aria-invalid:shadow-[inset_0_0_0_1.5px_var(--danger)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border " +
  focusRing;

const onCheckbox = " checked:bg-fg checked:shadow-(--matte-ink-shadow) indeterminate:bg-fg indeterminate:shadow-(--matte-ink-shadow) disabled:checked:bg-surface-3 disabled:indeterminate:bg-surface-3 disabled:checked:shadow-none disabled:indeterminate:shadow-none aria-invalid:checked:shadow-[inset_0_0_0_1.5px_var(--danger)]";
/* A radio matches :indeterminate whenever its group is empty, so it only reads :checked. */
const onRadio = " checked:bg-fg checked:shadow-(--matte-ink-shadow) disabled:checked:bg-surface-3 disabled:checked:shadow-none aria-invalid:checked:shadow-[inset_0_0_0_1.5px_var(--danger)]";

const mark =
  "pointer-events-none relative z-1 col-start-1 row-start-1 grid size-5 place-items-center self-start text-(--matte-on-ink) opacity-0 scale-50 " +
  "transition-[opacity,scale] duration-(--dur-instant) ease-matter peer-disabled:text-fg-disabled";

const forcedDot =
  "pointer-events-none relative z-1 col-start-1 row-start-1 hidden size-5 place-items-center self-start " +
  "forced-colors:peer-checked:grid after:size-2 after:rounded-pill after:bg-[CanvasText]";

/** The dash for the mixed state: 16px, 1.5px stroke. */
function DashGlyph() {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4.5 8h7" />
    </svg>
  );
}

/** The real input drives the marks, including the mixed state and the forced-colors radio dot. */
export function ChoiceMatteBody({ kind, input, tick }: ChoiceBodyProps) {
  const radio = kind === "radio";
  return (
    <>
      <input
        {...input}
        data-body="matte"
        className={box + (radio ? " rounded-pill" + onRadio : onCheckbox)}
        /* The 7px check corner is half the control corner. */
        style={radio ? input.style : { borderRadius: "calc(var(--radius-control) / 2)", ...input.style }}
      />
      {radio ? (
        <>
          <span aria-hidden="true" className={mark + " peer-checked:opacity-100 peer-checked:scale-100 after:size-2 after:rounded-pill after:bg-current forced-colors:hidden"} />
          <span aria-hidden="true" className={forcedDot} />
        </>
      ) : (
        <>
          <span ref={tick} aria-hidden="true" className={mark + " peer-checked:opacity-100 peer-checked:scale-100 peer-indeterminate:opacity-0"}>
            <CheckIcon />
          </span>
          <span aria-hidden="true" className={mark + " peer-indeterminate:opacity-100 peer-indeterminate:scale-100"}>
            <DashGlyph />
          </span>
        </>
      )}
    </>
  );
}
