import { useState } from "react";
import { OptionPicker } from "@/components/option-picker";
import { defaultPicks, findVariant, optionsFor } from "@/components/product-card";
import { Price } from "@/components/price";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { PRODUCTS } from "../shop";

export const meta: PageMeta = {
  id: "option-picker",
  title: "Option picker",
  lede: "One option of a product, such as its size or its colour.",
  order: 12.02,
  group: "Commerce",
  verbs: ["select"],
  summary:
    "One option of a product, with the chosen value written after its name. A few words are segments, a long list is a select, colours are round swatches, and a value that is sold out stays pickable with a line across it.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["option-picker", "product-card"],
  exports: ["OptionPicker", "optionsFor", "findVariant", "defaultPicks"],
  usage: `import { OptionPicker } from "@/components/option-picker";
import { defaultPicks, findVariant, optionsFor } from "@/components/product-card";

const [picks, setPicks] = useState(() => defaultPicks(product));
const variant = findVariant(product, picks);

// optionsFor marks each value sold out or not, given the other picks.
{optionsFor(product, picks).map((option) => (
  <OptionPicker
    key={option.name}
    name={option.name}
    values={option.values}
    value={picks[option.name]}
    onValueChange={(value) => setPicks({ ...picks, [option.name]: value })}
  />
))}

// When every value has a swatch, they show as circles. The colour is the product's (Shopify's hex).
<OptionPicker name="Colour" values={colours.map((c) => ({ value: c.name, swatch: { color: c.hex } }))} />`,
  use: [
    "A product's option: a size, a fit, a finish. Two to five short words are segments. More of them, or long ones such as 30W x 30L, open as a Select.",
    "A colour or a material, where the swatch is the fastest way to tell values apart. Give every value a swatch.",
    "Any value can be sold out among the other picks. optionsFor works that out from the variants.",
  ],
  skip: [
    "A choice that is not a product's option, such as Light or Dark. Use the Segmented control.",
    "A colour someone mixes freely, not one from a product's list. Use the Color picker.",
  ],
  keyboard: [
    [["Tab"], "Moves into the option, onto its chosen value, and on to the next option."],
    [["ArrowLeft", "ArrowRight"], "Chooses the previous or next value, at once. Up and Down do the same."],
  ],
  a11y: [
    "Each option is a group of native radios named by the option (\"Size\"), so a screen reader says which option and how many values.",
    "A swatch's radio is named by its value (\"Sand\"), and the chosen value is written after the option's name, so colour is never the only label.",
    "A sold-out value's name ends in \", sold out\". It stays focusable and pickable, so the reason is found.",
    "The line above the values is read as the option's name alone; the choice is heard once, on the checked radio.",
    "Targets are at least 24px under a mouse and 44px on a touch screen.",
  ],
};

const PRINT = PRODUCTS[2]!; // Silk: A1 is sold out in Walnut and White.

function PrintOptionsDemo() {
  const [picks, setPicks] = useState(() => defaultPicks(PRINT));
  const variant = findVariant(PRINT, picks);
  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="grid gap-1">
        <h3 className="text-body font-title text-fg">{PRINT.title}</h3>
        {variant && <Price price={variant.price} className="text-body" />}
      </div>
      {optionsFor(PRINT, picks).map((option) => (
        <OptionPicker
          key={option.name}
          name={option.name}
          values={option.values}
          value={picks[option.name]}
          onValueChange={(value) => setPicks({ ...picks, [option.name]: value })}
        />
      ))}
    </div>
  );
}

function OvershirtDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <OptionPicker
        name="Colour"
        values={[
          { value: "Sand", swatch: { color: "#d9c7a7" } }, // matter-allow: user data, a product's colour
          { value: "Ink", swatch: { color: "#22252b" } }, // matter-allow: user data
          { value: "Sage", swatch: { color: "#a9b8a0" } }, // matter-allow: user data
          { value: "Clay", swatch: { color: "#c07a5c" }, available: false }, // matter-allow: user data
        ]}
        defaultValue="Sand"
      />
      <OptionPicker name="Size" values={[{ value: "S" }, { value: "M" }, { value: "L" }, { value: "XL", available: false }]} defaultValue="M" />
    </div>
  );
}

export default function OptionPickerPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="An overshirt's colour and size"
        tier="instant"
        align="start"
        code="OvershirtDemo"
        caption="The chosen value is written after the option's name. Clay and XL are sold out: each keeps its place with a line across it, and choosing one adds the words sold out."
      >
        <OvershirtDemo />
      </Stage>

      <Stage
        title="A print, priced by its variant"
        tier="instant"
        align="start"
        code="PrintOptionsDemo"
        caption="Choose A1 and two of the frames are struck, because no variant of them is in stock at that size. The price follows the choice."
      >
        <PrintOptionsDemo />
      </Stage>
    </Page>
  );
}
