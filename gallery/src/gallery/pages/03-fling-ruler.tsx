import { useEffect, useState } from "react";
import { FlingRuler } from "@/components/fling-ruler";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "fling-ruler",
  title: "Fling ruler",
  lede: "A ruler you drag and fling to pick a whole number.",
  order: 0.511,
  group: "Inputs",
  verbs: ["drag"],
  worlds: ["flat"],
  summary:
    "A strip of ticks and numbers under a fixed marker, with the number it reads as one large light figure above it. Drag it and it follows your finger; fling it and it coasts, slows and comes to rest on a whole unit. Pull it past the first or last tick and it gives like a rubber band, then comes back. It belongs to Flat.",
  tiers: ["responsive"],
  mechanism:
    "A press takes hold of the strip one to one, with no easing: the hand is the position. Past an end it gives, moving less and less the further you pull. On release it keeps the speed it was let go at, coasts on an exponential slowing, and lands on the nearest whole unit; from past an end it springs back, seeded with that speed. Catch it mid-coast and it is in the hand again, where it is. A tap brings a tick to the marker, and Escape while holding puts the ruler back. Arrow keys move one unit with no motion at all. Reduced motion still follows the hand, then lands on the unit at once.",
};

export const docs: PageDocs = {
  components: ["fling-ruler"],
  exports: ["FlingRuler"],
  usage: `import { FlingRuler } from "@/components/fling-ruler";

<FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} defaultValue={72} onCommit={(value) => console.log(value)} />`,
  use: [
    "Picking one number in a known range where the exact value matters less than getting near it quickly: a weight, a height, a duration.",
    "A phone-first input under Flat, where a finger on a strip beats a text field and a stepper.",
  ],
  skip: [
    "Another world's page. FlingRuler is drawn in Flat's paper and large figure; it needs data-material=\"flat\" on <html>.",
    "A range of thousands of units. Every tick is an element, so keep the range to a few hundred. Use NumberField or Slider.",
    "A value that must be typed exactly or pasted. Use NumberField.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the ruler."],
    [["Arrow Right", "Arrow Up"], "One unit up. Hold Shift for ten."],
    [["Arrow Left", "Arrow Down"], "One unit down. Hold Shift for ten."],
    [["Page Up", "Page Down"], "Ten units up or down."],
    [["Home", "End"], "The first or last unit."],
    [["Enter"], "Announces the value once and calls onCommit."],
    [["Escape"], "While dragging, puts the ruler back where the press found it."],
  ],
  a11y: [
    "role=\"slider\" with aria-valuemin, aria-valuemax, aria-valuenow and a spoken value (\"72 kilograms\"); the large figure and the ticks are hidden from assistive tech.",
    "Every action the hand has is on the keyboard, and keys land on the unit with no motion.",
    "Enter announces the value in a polite status region; nothing else is announced while the ruler moves.",
    "Under reduced motion there is no coast and no spring: the ruler follows the hand and lands on the unit at once.",
  ],
};

function WeightDemo() {
  const [kg, setKg] = useState(72);
  return <FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} value={kg} onChange={setKg} />;
}

function HeightDemo() {
  return <FlingRuler label="Height" unit="cm" unitSpoken="centimetres" min={140} max={210} defaultValue={172} />;
}

function ReplayRuler() {
  const { reduced } = useMotionDial();
  const [kg, setKg] = useState(reduced ? 64 : 72);
  useEffect(() => {
    if (reduced) return;
    const a = window.setTimeout(() => setKg(88), 360);
    const b = window.setTimeout(() => setKg(64), 1500);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [reduced]);
  return <FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} value={kg} onChange={setKg} />;
}

export const study: PageStudy = {
  object: <FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} defaultValue={72} />,
  parts: [
    { name: "The figure", selector: "[data-part=figure]" },
    { name: "The ruler", selector: "[data-slot=ruler]" },
    { name: "The marker", selector: "[data-slot=needle]" },
  ],
  states: {
    default: <FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} defaultValue={72} />,
    empty: <FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} defaultValue={40} />,
  },
  replay: {
    label: "Replay two moves",
    caption: "Watch the ruler travel to 88 kg and back to 64 kg and land on each whole unit.",
    run: () => <ReplayRuler />,
  },
};

export default function FlingRulerPage() {
  return (
    <Page meta={meta} docs={docs} study={study} tile={<FlingRuler label="Weight" unit="kg" unitSpoken="kilograms" min={40} max={140} defaultValue={72} />}>
      <Stage title="Weight" tier="responsive" code="WeightDemo" caption="Drag the ruler or fling it. It coasts, slows and lands on a whole kilogram; past either end it gives and comes back.">
        <WeightDemo />
      </Stage>
      <Stage title="Height" tier="responsive" code="HeightDemo" caption="The same ruler on a shorter range. Tap a tick to bring it to the marker, or use the arrow keys.">
        <HeightDemo />
      </Stage>
      <TryIt
        of="FlingRuler"
        component={FlingRuler}
        props={{ label: "Weight", unit: "kg", unitSpoken: "kilograms", min: 40, max: 140, defaultValue: 72 }}
        controls={[
          { name: "min", type: "number", min: 0, max: 60, step: 10 },
          { name: "max", type: "number", min: 80, max: 200, step: 10 },
        ]}
      />
    </Page>
  );
}
