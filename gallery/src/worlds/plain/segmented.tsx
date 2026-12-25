/**
 * Segmented control, Plain's body (proposals/plain.md, Quiet): a choice of words, the chosen one held in brackets.
 *
 * - The chosen word is --fg inside four 4px corner marks; every other is --fg-muted, and comes to --fg under the hand.
 *   Nothing else is drawn: no tray, no bubble, no frame, no underline. Space parts the words, and their hit areas
 *   touch, so a pointer never lands between two.
 * - Disabled words are --fg-disabled; a disabled chosen word keeps its brackets.
 * - The radios under the words carry the choice, the keys and the name a form sends; the --focus outline round the
 *   word shows keyboard focus.
 * - Nothing glides: the choice changes the moment you make it.
 */
import type { SegmentedBodyProps } from "@/components/segmented";

const look = { track: "min-h-control-md", segment: "text-small" };

/* Four corner marks, each two 1px bars 4px long, in the word's color. */
const brackets =
  "pointer-events-none absolute -inset-x-2 -inset-y-1.5 bg-no-repeat forced-colors:border forced-colors:border-[Highlight] " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/** Plain, the words: the chosen one in the ink and the brackets, the rest in grey. */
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
                "matter-target group/word relative grid min-h-control-md select-none place-items-center px-3 whitespace-nowrap " +
                "[-webkit-tap-highlight-color:transparent] " +
                "flex-auto " +
                look.segment +
                (off ? " cursor-not-allowed text-fg-disabled" : selected ? " cursor-default text-fg" : " cursor-pointer text-fg-muted hover:text-fg")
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
                {selected && <span aria-hidden="true" className={brackets} />}
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
