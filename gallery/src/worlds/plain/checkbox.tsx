/**
 * Checkbox and radio, Plain's body (proposals/plain.md): a sign, not a box.
 *
 * - On is the sign alone in --fg: a tick, a dot for a radio, a dash when mixed. Off is a small outline with soft
 *   corners (a circle for a radio) in --line-control, 3:1 on the page, so there is something to press.
 * - Under the hand (the row is the target) the outline goes to --fg. An error draws it in --danger. Disabled dashes it,
 *   so it is not only paler.
 * - The outline is drawn in SVG with currentColor, so forced colors keeps it.
 */
import { CheckIcon } from "@/components/icons";
import type { ChoiceBodyProps } from "@/components/checkbox";

const box =
  "peer matter-target relative z-1 col-start-1 row-start-1 m-0 size-5 shrink-0 cursor-pointer appearance-none self-start bg-transparent " +
  "disabled:cursor-not-allowed focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The outline of an empty choice, gone once it is on. A radio is :indeterminate while nothing in its group is chosen,
   so only a checkbox reads that as mixed. */
const empty =
  "pointer-events-none col-start-1 row-start-1 size-5 self-start text-line-control " +
  "group-hover/choice:text-fg peer-checked:invisible peer-disabled:text-fg-disabled " +
  "peer-disabled:[stroke-dasharray:3_2] peer-aria-invalid:text-danger-mark forced-colors:text-[CanvasText]";

/* A mark sits centered, shown only in its state. */
const mark =
  "pointer-events-none relative z-1 col-start-1 row-start-1 grid size-5 place-items-center self-start opacity-0 text-fg " +
  "peer-disabled:text-fg-disabled forced-colors:text-[CanvasText]";

/** The empty choice: a soft square, or a circle for a radio. */
function Empty({ round }: { round: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true" focusable="false" className={empty + (round ? "" : " peer-indeterminate:invisible")}>
      <rect x="3.75" y="3.75" width="12.5" height="12.5" rx={round ? 6.25 : 3.5} />
    </svg>
  );
}

/** The dash for the mixed state: 16px, 1.5px stroke, like the other icons. */
function DashGlyph() {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4.5 8h7" />
    </svg>
  );
}

/** Plain: an outline while off, the sign alone while on. */
export function ChoicePlainBody({ kind, input, tick }: ChoiceBodyProps) {
  if (kind === "radio") {
    return (
      <>
        <input {...input} data-body="plain" className={box + " rounded-pill"} />
        <Empty round />
        <span aria-hidden="true" className={mark + " peer-checked:opacity-100 after:size-2.5 after:rounded-pill after:bg-current"} />
      </>
    );
  }
  return (
    <>
      <input {...input} data-body="plain" className={box + " rounded-control"} />
      <Empty round={false} />
      <span ref={tick} aria-hidden="true" className={mark + " peer-checked:opacity-100 peer-indeterminate:opacity-0"}>
        <CheckIcon />
      </span>
      <span aria-hidden="true" className={mark + " peer-indeterminate:opacity-100"}>
        <DashGlyph />
      </span>
    </>
  );
}
