/**
 * Card picker, Plain's mark (proposals/plain.md): the choices are rows on the page with a hairline between them, no cards.
 * The chosen one has a check at its end, as the current row of a Select has, and its name is at the title weight, so it
 * reads without colour. The rows' own rules are Plain's in tokens.css; the radios and the keys are card-picker.tsx's.
 */
import { CheckIcon } from "@/components/icons";

/** The check at the end of the chosen row. Its room is kept on the others, so the details line up. */
export function CardPickerPlainMark({ picked, off }: { picked: boolean; off: boolean }) {
  return (
    <span aria-hidden="true" data-body="plain" className={"grid size-4 shrink-0 place-items-center " + (off ? "text-fg-disabled" : "text-fg")}>
      {picked && <CheckIcon />}
    </span>
  );
}
