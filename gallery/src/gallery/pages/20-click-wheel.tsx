import { useState } from "react";
import { ClickWheel, type ClickWheelItem } from "@/components/click-wheel";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "click-wheel",
  title: "Click wheel",
  lede: "A matte-black circular D-pad and rotary jog dial with angular drag detents and a plain readout.",
  order: 1.03,
  group: "Agents",
  worlds: ["device"],
  verbs: ["press", "drag", "select"],
  summary:
    "Step through modes, takes, or agent parameters with a tactile matte-black circular wheel set in a recessed collar. Click the four cardinal detents, press the center latch key, or drag radially around the ring to click through items with Device's notch sound and a large tabular readout printed cleanly beside it. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Four cardinal buttons step backward and forward while dragging around the matte-black ring tracks angular travel from the wheel center and triggers a detent every 24 degrees. The center button latches with aria-pressed and lights the red signal lamp beside the index numeral. Silent and still at rest.",
};

export const docs: PageDocs = {
  components: ["click-wheel"],
  exports: ["ClickWheel"],
  usage: `import { ClickWheel } from "@/components/click-wheel";

// Needs data-material="device" on <html>.
<ClickWheel defaultIndex={1} />`,
  use: [
    "Single-handed stepping through takes, views, presets, or deck modes in Device hardware interfaces.",
    "Pairing a circular D-pad and rotary jog scrubber with a standing tabular index readout.",
  ],
  skip: [
    "Choosing from a long searchable list—use CommandMenu or FileBrowser.",
    "Continuous numeric ranges with visible min/max ticks—use Slider.",
  ],
  keyboard: [
    [["ArrowRight", "ArrowDown"], "Steps forward one detent through the item list."],
    [["ArrowLeft", "ArrowUp"], "Steps backward one detent through the item list."],
    [["Home", "End"], "Jumps to the first or last item."],
    [["Enter", "Space"], "Activates the focused cardinal or center latch key."],
  ],
  a11y: [
    "Every cardinal direction and the center latch key is a real labeled button with a 44px touch target on coarse pointers.",
    "Radial drag on the matte ring augments button clicks without trapping keyboard focus.",
    "Item index changes and latch state announce politely in a live region.",
  ],
};

const GAIN_PRESETS: ClickWheelItem[] = [
  { id: "g-12", title: "-12 dB", detail: "Room tone pad · Low noise" },
  { id: "g-6", title: "-6 dB", detail: "Voice memo · Balanced" },
  { id: "g0", title: "0 dB", detail: "Unity reference · Studio" },
  { id: "g+6", title: "+6 dB", detail: "Distant mic · Boost" },
];

function DeckWheelDemo() {
  return <ClickWheel defaultIndex={0} />;
}

function ControlledWheelDemo() {
  const [idx, setIdx] = useState(2);
  const [armed, setArmed] = useState(true);
  return (
    <ClickWheel
      items={GAIN_PRESETS}
      index={idx}
      onIndexChange={(next) => setIdx(next)}
      active={armed}
      onCenterPress={(next) => setArmed(next)}
      centerLabel="Arm input monitor"
      label="Input gain click wheel"
    />
  );
}

export default function ClickWheelPage() {
  return (
    <Page meta={meta} docs={docs} tile={<DeckWheelDemo />}>
      <Stage
        title="Hardware jog wheel and readout"
        tier="instant"
        size="lg"
        code="DeckWheelDemo"
        caption="Click the cardinal arrows, drag in a circle around the matte-black ring, or press the center key to latch playback."
      >
        <DeckWheelDemo />
      </Stage>

      <Stage
        title="Controlled preset selector"
        tier="instant"
        size="lg"
        code="ControlledWheelDemo"
        caption="Pass controlled index and active props to bind the wheel to input gain, channel presets, or mode switching."
      >
        <ControlledWheelDemo />
      </Stage>

      <TryIt
        lead={false}
        of="ClickWheel"
        component={ClickWheel}
        props={{ defaultIndex: 0, hideReadout: false }}
        controls={["hideReadout", "centerLabel"]}
      />
    </Page>
  );
}
