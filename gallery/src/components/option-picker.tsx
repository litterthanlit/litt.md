/**
 * Option picker: one option of a product, such as its size or its colour, as a choice of its values (anatomies.md,
 * "Option picker"). Native radios, so the role, the arrow keys and the form value come from the browser.
 *
 * - Loud: the chosen value. The line above the values reads the option's name in grey, then the chosen value in ink at
 *   the title weight ("Colour · Sand"), and "sold out" in grey words when that value cannot be bought. So a swatch's
 *   name is always written somewhere.
 * - Words are the world's own Segmented control: its track, its chosen segment and its radios, so the two never drift.
 *   The line above is hidden from screen readers there, which hear the name from Segmented's legend and the value from
 *   the checked radio.
 * - A track holds two to five short words. More of them, or long ones ("30W x 30L"), would be cut, so they open as a
 *   Select, which says the same things: the chosen value in ink, and "sold out" in grey after a value that is.
 * - Colours and images (every value has a swatch) are 32px circles (squares in Heat and Plain, 2px corners in Rack), 10px apart, with no track, in one fieldset named by
 *   the option. Rack cuts them square with 2px corners, Heat with none. The chosen one has a 2px ink ring held 2px off, and
 *   nothing else. The colour is the product's, so it is content: forced colors leaves it alone.
 * - Sold out: a value with `available: false` stays in place, focusable and pickable, so picking it tells the person
 *   why they cannot buy it. It goes grey, takes one thin line corner to corner, and its name ends in ", sold out". A
 *   swatch is washed with the page's own colour under an ink line, so the line reads on any product colour. In Device a
 *   sold-out segment is flat in the well with no key face, and its word is struck through.
 * - A choice a key makes is drawn at once: the track does not glide for an arrow key.
 */
import { useContext, useId, useState } from "react";
import { MotionConfig, MotionConfigContext } from "motion/react";
import { lastInput, useMaterial } from "@/motion";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";

/** One value of an option, as a product lists it. */
export type OptionValue = {
  /** The value itself, as the store names it: "A2", "Natural oak". It is what onValueChange gets and a form sends. */
  value: string;
  /** What the picker shows, when it differs from the value. */
  label?: string;
  /** A color (any CSS color, such as Shopify's hex) or an image. When every value has one, they show as swatches. */
  swatch?: { color?: string; image?: string };
  /** False when no variant with this value is in stock among the other picks. It stays pickable and says so. */
  available?: boolean;
};

/** A product's option: its name and its values, in order. */
export type ProductOption = {
  /** The option's name: "Size", "Frame". */
  name: string;
  values: OptionValue[];
};

export type OptionPickerProps = {
  /** The option's name, written before the chosen value and read as the group's name: "Size". */
  name: string;
  /** The values, in the store's order. Two to five short words are a track, more or longer ones a Select, and any number with a swatch each are circles. */
  values: OptionValue[];
  /** The chosen value, when you control it. Pair it with onValueChange. */
  value?: string;
  /** The value that starts chosen when you do not control it. Without one, the first value does. */
  defaultValue?: string;
  /** Called with the value each time the choice changes, by click, tap or arrow key. */
  onValueChange?: (value: string) => void;
  /** The radios' shared name, which a form sends the value under. Made up for you when left out. */
  inputName?: string;
  /** Extra classes for the root, such as a width. */
  className?: string;
};

/* One thin line corner to corner, drawn with --strike. One class for a segment and a swatch, so they cannot differ. */
const LINE =
  "[--line-across:linear-gradient(to_top_right,transparent_calc(50%-0.75px),var(--strike)_calc(50%-0.75px),var(--strike)_calc(50%+0.75px),transparent_calc(50%+0.75px))] forced-colors:[--strike:CanvasText]";

/* What the picker adds to Segmented for a sold-out value, and all it adds: grey words and the line across the segment.
   The label is the segment's box in every world, and its ::after is free (matter-target takes ::before). */
const SOLD =
  LINE +
  " [--strike:var(--fg-disabled)] " +
  "[&_label:has([data-out])]:after:pointer-events-none [&_label:has([data-out])]:after:absolute [&_label:has([data-out])]:after:inset-0 " +
  "[&_label:has([data-out])]:after:[border-radius:inherit] [&_label:has([data-out])]:after:bg-(image:--line-across) [&_label:has([data-out])]:after:forced-color-adjust-none " +
  "[&_label:not(:has(:checked))_[data-out]]:text-fg-disabled";

/* Device: a key would leave that line hanging over its corner, so there a sold-out value is a place with no key in it,
   flat in the well, its word struck through. Chosen, it latches down like the others, still struck. */
const SOLD_DEVICE =
  " in-[[data-material=device]]:[&_label:has([data-out])]:after:hidden in-[[data-material=device]]:[&_[data-out]]:line-through" +
  " in-[[data-material=device]]:[&_label:has([data-out]):not(:has(:checked))_input+span]:bg-transparent" +
  " in-[[data-material=device]]:[&_label:has([data-out]):not(:has(:checked))_input+span]:shadow-none" +
  " in-[[data-material=device]]:[&_label:has([data-out]):not(:has(:checked))_[data-out]]:text-fg-subtle";

/* Equal segments across a phone: about 33 letters in all, so three of "Natural oak" or five of "Large". */
const fits = (labels: string[]) => labels.length <= 5 && labels.length * Math.max(...labels.map((l) => l.length)) <= 33;

/* Plain's segment is its word: the line runs across the word, not across the whole hit area. */
const SOLD_WORD = " [&_label:has([data-out])]:after:hidden! [&_[data-out]]:-mx-1 [&_[data-out]]:inline-block [&_[data-out]]:px-1 [&_[data-out]]:bg-(image:--line-across) [&_[data-out]]:forced-color-adjust-none";

/** One option of a product as a choice of its values: a segmented track for words, round swatches for colors and images. */
export function OptionPicker({
  name,
  values,
  value: valueProp,
  defaultValue,
  onValueChange,
  inputName,
  className = "",
}: OptionPickerProps) {
  const auto = useId();
  const material = useMaterial();
  const motion = useContext(MotionConfigContext);
  const [inner, setInner] = useState<string | undefined>(defaultValue ?? values[0]?.value);
  const [byKey, setByKey] = useState(false);
  const value = valueProp ?? inner;
  const picked = values.find((v) => v.value === value);
  const swatches = values.length > 0 && values.every((v) => v.swatch?.color || v.swatch?.image);

  const pick = (v: string) => {
    setByKey(lastInput() === "keyboard");
    setInner(v);
    onValueChange?.(v);
  };
  const labelOf = (v: OptionValue) => v.label ?? v.value;

  const line = picked && (
    <span aria-hidden="true">
      {" · "}
      <span className="font-title text-fg">{labelOf(picked)}</span>
      {picked.available === false && " · sold out"}
    </span>
  );

  if (!swatches && !fits(values.map(labelOf))) {
    return (
      <div className={"min-w-0 " + className}>
        <Select
          label={name}
          name={inputName}
          value={value}
          onValueChange={pick}
          options={values.map((v) => ({
            value: v.value,
            textValue: labelOf(v),
            label:
              v.available === false ? (
                <>
                  {labelOf(v)}
                  <span className="text-fg-subtle"> · sold out</span>
                </>
              ) : (
                labelOf(v)
              ),
          }))}
        />
      </div>
    );
  }

  if (!swatches) {
    return (
      <div className={"min-w-0 " + className}>
        {/* Segmented's own legend names the group, so this line is for the eye alone. */}
        <p aria-hidden="true" className="mb-2 text-small text-fg-muted">
          {name}
          {line}
        </p>
        <MotionConfig reducedMotion={byKey ? "always" : motion.reducedMotion}>
          <Segmented
            label={name}
            name={inputName}
            value={value}
            onValueChange={pick}
            className={
              /* One letter is narrower than a finger. */
              "pointer-coarse:[&_label]:min-w-11 " +
              SOLD +
              SOLD_DEVICE +
              /* Rack's chosen key is ink with light words, which grey would sink into. */
              (material === "rack" ? "" : " [&_label:has(:checked)_[data-out]]:text-fg-subtle") +
              (material === "plain" ? SOLD_WORD : "") +
              (byKey ? " [&_*]:!transition-none" : "")
            }
            options={values.map((v) => ({
              value: v.value,
              label:
                v.available === false ? (
                  <span data-out="">
                    <span aria-hidden="true">{labelOf(v)}</span>
                    {/* The whole name in one piece: a hidden tail of its own is read with a space before the comma. */}
                    <span className="sr-only">{`${labelOf(v)}, sold out`}</span>
                  </span>
                ) : (
                  labelOf(v)
                ),
            }))}
          />
        </MotionConfig>
      </div>
    );
  }

  const corner = material === "heat" || material === "plain" ? "rounded-none" : material === "rack" ? "rounded-[2px]" : "rounded-pill"; // matter-allow: Rack's 2px swatch corner
  return (
    <fieldset className={"m-0 min-w-0 border-0 p-0 " + className}>
      <legend className="mb-2 p-0 text-small text-fg-muted">
        {name}
        {line}
      </legend>
      {/* 12px under a finger, so two 44px targets never overlap. */}
      <div data-body={material} className={"flex flex-wrap gap-2.5 [--strike:var(--fg)] pointer-coarse:gap-3 " + LINE}>
        {values.map((v) => {
          const on = v.value === value;
          const out = v.available === false;
          return (
            <label key={v.value} className="matter-target relative block size-8 cursor-pointer [-webkit-tap-highlight-color:transparent]">
              <input type="radio" name={inputName ?? auto} value={v.value} checked={on} onChange={() => pick(v.value)} className="peer sr-only" />
              <span className="sr-only">{out ? `${labelOf(v)}, sold out` : labelOf(v)}</span>
              <span
                aria-hidden="true"
                className={"absolute inset-0 overflow-hidden bg-cover bg-center forced-color-adjust-none " + corner}
                style={{
                  backgroundColor: v.swatch?.color,
                  backgroundImage: v.swatch?.image ? `url("${v.swatch.image}")` : undefined,
                }}
              >
                {out && <span className="absolute inset-0 bg-canvas/65 forced-colors:bg-[Canvas]/65" />}
                {out && <span className="absolute inset-0 bg-(image:--line-across)" />}
                {/* The product's color needs an edge on any page. */}
                <span className={"absolute inset-0 shadow-[inset_0_0_0_1px_var(--line-control)] " + corner} />
              </span>
              {on && <span aria-hidden="true" className={"pointer-events-none absolute -inset-1 border-2 border-fg " + corner} />}
              <span
                aria-hidden="true"
                className={"pointer-events-none absolute -inset-2 peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:outline-focus " + corner}
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
