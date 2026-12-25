/**
 * Segmented control, Plain's body (proposals/plain.md): a choice of words, the chosen one in the ink.
 *
 * - Every word is at the title weight; the chosen one is --fg, the others --fg-muted and come to --fg under the hand.
 *   No tray, bubble or frame. Space parts the words, and their hit areas touch. The first
 *   and the last stand flush with the edges, so the row lines up with what is over and under it.
 * - A disabled word is struck through, so it is not only paler. Forced colors underlines the chosen word.
 * - The radios under the words carry the choice, the keys and the name a form sends; the --focus outline round the
 *   word shows keyboard focus. Nothing glides.
 */
import type { SegmentedBodyProps } from "@/components/segmented";

const look = { track: "min-h-control-md", segment: "text-small" };


/** Plain, the words: the chosen one in the ink, the rest in grey. */
export function SegmentedPlainBody({ label, name, value, options, disabled, className, select }: SegmentedBodyProps) {
  return (
    <fieldset data-body="plain" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div className={"flex w-full flex-wrap " + look.track}>
        {options.map((o) => {
          const selected = value === o.value;
          const off = disabled || !!o.disabled;
          return (
            <label
              key={o.value}
              className={
                "matter-target relative grid min-h-control-md select-none place-items-center px-3 whitespace-nowrap first:ps-0 last:pe-0 " +
                "[-webkit-tap-highlight-color:transparent] " +
                look.segment +
                (off ? (selected ? " cursor-not-allowed font-title text-fg-disabled" : " cursor-not-allowed text-fg-disabled line-through") : selected ? " cursor-default font-title text-fg forced-colors:underline forced-colors:decoration-2 forced-colors:underline-offset-4" : " cursor-pointer font-title text-fg-muted hover:text-fg")
              }
            >
              <input
                type="radio"
                className="peer sr-only"
                name={name}
                value={o.value}
                checked={selected}
                disabled={o.disabled}
                onChange={() => {
                  select(o.value);
                }}
              />
              <span className="matter-trim relative peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus">
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
