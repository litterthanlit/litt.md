/**
 * Depth choices (taste/anatomies.md, Checkbox). The box and the round radio share a 20px target and keep their native
 * input semantics. Unchecked, the box is recessed into the paper with no colour; checked, the ink fills it with the tick
 * in the paper's colour; mixed is the same ink with a dash. The surfaces live in depth-fields.css under
 * [data-depth-part="checkbox"]. Never Depth blue: the one blue fill on a view is the primary action's.
 */
import { CheckIcon } from "@/components/icons";
import type { ChoiceBodyProps } from "@/components/checkbox";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* The input is the box. The mark sits in the same grid cell. The input sits above the label's stretched
   click area (z-1), so a click on the box itself still lands on the input. */
const box =
  "peer matter-target relative z-1 col-start-1 row-start-1 m-0 size-5 shrink-0 cursor-pointer appearance-none self-start " +
  "transition-[background-color,box-shadow] duration-(--dur-instant) ease-matter " +
  "disabled:cursor-not-allowed " +
  "forced-colors:border " + // forced colors drops box-shadow, so the edge becomes a real border
  focusRing;

/* A mark is centered in the box, and fades with the fill. */
const mark =
  "pointer-events-none relative z-1 col-start-1 row-start-1 grid size-5 place-items-center self-start opacity-0 " +
  "transition-opacity duration-(--dur-instant) ease-matter peer-disabled:text-fg-disabled";

/* In forced colors the radio's fill is gone, so a dot in the system text color is the only mark of on. Elsewhere it is not drawn. */
const forcedDot =
  "pointer-events-none relative z-1 col-start-1 row-start-1 hidden size-5 place-items-center self-start " +
  "forced-colors:peer-checked:grid after:size-2 after:rounded-pill after:bg-[CanvasText]";

/** The dash for the mixed state: 16px, 1.5px stroke, like the other icons. */
function DashGlyph() {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4.5 8h7" />
    </svg>
  );
}

/** The real input drives the marks, including mixed state and the forced-colors radio dot. */
export function ChoiceFlatBody({ kind, input, tick }: ChoiceBodyProps) {
  const radio = kind === "radio";
  return (
    <>
      <input {...input} data-body="flat" data-depth-part="checkbox" className={box + (radio ? " rounded-pill" : " rounded-control")} />
      {radio ? (
        <span aria-hidden="true" className={forcedDot} />
      ) : (
        <>
          <span ref={tick} aria-hidden="true" className={mark + " peer-checked:opacity-100 peer-indeterminate:opacity-0"}>
            <CheckIcon />
          </span>
          <span aria-hidden="true" className={mark + " peer-indeterminate:opacity-100"}>
            <DashGlyph />
          </span>
        </>
      )}
    </>
  );
}
