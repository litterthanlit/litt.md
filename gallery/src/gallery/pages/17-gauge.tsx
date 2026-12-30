import { useContext, useState } from "react";
import { Gauge } from "@/components/gauge";
import { Slider } from "@/components/slider";
import { Page, Stage, TryIt, WorldContext, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "gauge",
  title: "Gauge",
  lede: "One value against a range.",
  order: 10.07,
  group: "Charts",
  summary:
    "One value against a range, drawn as a semicircle of fine ticks with the figure in the opening. The ticks up to the value take the foreground or one data hue, and the last one is longer to mark the value. It is static, like the meter.",
  summaryByWorld: {
    flat: "One value against a range: one big number under a smooth glass arc, with the words for it below. The arc fills to the value and repeats what the words say. It is static, like the meter.",
    matte: "One value against a range, drawn as a semicircle of fine ticks with the figure in the opening. The ticks up to the value take the ink or one data hue, or with ramp they warm along the sunset, gold to plum by day and plum to gold by night, and the last one is longer to mark the value. It is static, like the meter.",
    heat: "One value against a range, drawn as a semicircle of fine ticks with the figure in the opening. The arc fills in ink, and only the stretch past `redline` is red. The figure's width is its value: narrow at the start of the range, wide at the end.",
  },
  fun: "The ticks sweep to the value with a needle's weight, and the figure counts with them.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["gauge"],
  exports: ["Gauge"],
  usage: `import { Gauge } from "@/components/gauge";

// A hue colors the ticks up to the value. The label names the meter, and valueText is what it announces.
<Gauge
  label="Credits left"
  value={20830}
  max={30000}
  valueText="20,830 credits"
  figure="20,830"
  caption="2k a day on average"
  hue="teal"
/>

// No hue is the quiet default: the ticks are the foreground.
<Gauge label="Storage" value={42} max={100} valueText="42 of 100 GB" figure="42 GB" caption="of 100 GB" limit />

// size sets the width. The gauge scales down to fit a narrower box and never exceeds it.`,
  use: [
    "One number is the point and it sits against a limit or a range: credits left, storage used, a quota.",
    "The figure should be the largest thing in the view, with the arc as its frame.",
    "The reading is quiet by default. Add a data hue when the quantity needs a color of its own next to other panels.",
    "The gauge sits in a card, a tile or a sidebar. It scales to its box.",
  ],
  skip: [
    "A thin bar is enough, or the value shares a row with a label. Use a Meter.",
    "The point is the change since last time. Use a Stat with a delta.",
    "You need several values or a trend. Use a Chart.",
    "The value should sweep or count up on load. Matter does not animate a figure.",
  ],
  a11y: [
    "The gauge is role=\"meter\" with the label as its name, a min, a max, a now and the value text, so a screen reader hears \"Credits left, 20,830 credits\". The caption is its description.",
    "The ticks and the text over them are hidden from assistive tech, so nothing is read twice. Always pass a value text that says the unit, because the figure alone may be a bare number.",
    "The filled part is a color and a length. The longer, stronger tick marks the value, so the reading does not depend on telling the hue from the grey. The figure says the number in words.",
    "The ticks are marks, so they reach 3:1 against the card in light and dark. The empty ticks are fg at 12% on purpose and carry no meaning of their own.",
    "The gauge has no hover, no focus stop and no motion, so nothing changes under reduced motion.",
    "Under about 200px there is room for a short label and the figure, not a caption. Pass none there.",
  ],
  a11yByWorld: {
    matte: [
    "The gauge is role=\"meter\" with the label as its name, a min, a max, a now and the value text, so a screen reader hears \"Credits left, 20,830 credits\". The caption is its description.",
    "The ticks and the text over them are hidden from assistive tech, so nothing is read twice. Always pass a value text that says the unit, because the figure alone may be a bare number.",
    "The filled part is a color and a length. The longer, stronger tick marks the value, so the reading does not depend on telling the hue from the grey. The figure says the number in words.",
    "The ticks are marks, so they reach 3:1 against the card in light and dark. The empty ticks are fg at 12% on purpose and carry no meaning of their own.",
    "The gauge has no hover, no focus stop and no motion, so nothing changes under reduced motion.",
    "Under about 200px there is room for a short label and the figure, not a caption. Pass none there.",
    ],
    flat: [
      "The gauge is role=\"meter\" with the label as its name, a min, a max, a now and the value text, so always pass a value text that says the whole sentence. The caption is its description.",
      "The arc and the words over it are hidden from assistive tech, so nothing is read twice. The arc is never the only sign: the figure and the words say the value.",
      "In forced colors the arc is drawn in the text colour over a thin edge.",
      "The gauge has no hover, no focus stop and no motion.",
    ],
    heat: [
      "The gauge is role=\"meter\" with the label as its name, a min, a max, a now and the value text. The caption is its description.",
      "The ticks and the text over them are hidden from assistive tech, so nothing is read twice. Always pass a value text that says the unit.",
      "The value is told by the figure in words and by how far the ink fills. In the redline the meter's value text ends \"in the redline\". The figure's width repeats it and is never the only sign.",
      "A face with no width axis keeps one width, and nothing is lost.",
      "The gauge has no hover and no focus stop. A value that changes by itself eases to its new width. A hand, and reduced motion, get the width at once.",
    ],
  },
};

function CreditsDemo() {
  return (
    <Gauge
      label="Credits left"
      value={20830}
      max={30000}
      valueText="20,830 credits"
      figure="20,830"
      caption="2k a day on average"
      hue="teal"
    />
  );
}

/**
 * Device's own (plans/024, phase 0): a storage quota, as a recorder says it. The card's time left at the format it
 * records, not gigabytes, and no hue: on Device colour is a signal (REC, a hand on it), so the ticks are the ink.
 */
function CardLeftDemo() {
  return (
    <Gauge
      label="Card left"
      value={192}
      max={480}
      valueText="3 hours 12 minutes of recording left, of 8 hours"
      figure="3H 12M"
      caption="of 8H at 48 kHz · 24 bit"
    />
  );
}

function StorageDemo() {
  return <Gauge label="Storage" value={42} max={100} valueText="42 of 100 GB" figure="42 GB" caption="of 100 GB" limit />;
}

function SizesDemo() {
  return (
    <div className="flex w-full flex-wrap items-end justify-center gap-x-16 gap-y-12">
      <div className="grid w-full max-w-40 gap-2">
        <Gauge label="Minutes" value={1380} max={3000} valueText="1,380 of 3,000 minutes" figure="1,380" size={160} hue="teal" />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">160 wide</p>
      </div>
      <div className="grid w-full max-w-80 gap-2">
        <Gauge
          label="Build minutes"
          value={1380}
          max={3000}
          valueText="1,380 of 3,000 minutes"
          figure="1,380"
          caption="of 3,000 this month"
          size={320}
          hue="teal"
        />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">320 wide</p>
      </div>
      <div className="grid w-full max-w-[17.5rem] gap-2">
        <Gauge
          label="Build minutes"
          value={1380}
          max={3000}
          valueText="1,380 of 3,000 minutes"
          figure="1,380"
          caption="of 3,000 this month"
          size={320}
          hue="teal"
        />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">A 320 gauge in a box 17.5rem wide</p>
      </div>
    </div>
  );
}

/* ---------- Device's own Variants (plans/024, phase 3): the card and the battery, in the ink ---------- */

function CardUsedDemo() {
  return <Gauge label="Card A" value={42} max={128} valueText="42 of 128 GB used" figure="42 GB" caption="of 128 GB" />;
}

function BatterySizesDemo() {
  return (
    <div className="flex w-full flex-wrap items-end justify-center gap-x-16 gap-y-12">
      <div className="grid w-full max-w-40 gap-2">
        <Gauge label="Battery" value={138} max={300} valueText="2 hours 18 minutes of battery left, of 5 hours" figure="2H 18M" size={160} />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">160 wide</p>
      </div>
      <div className="grid w-full max-w-80 gap-2">
        <Gauge
          label="Battery left"
          value={138}
          max={300}
          valueText="2 hours 18 minutes of battery left, of 5 hours"
          figure="2H 18M"
          caption="of 5H recording at 48 kHz"
          size={320}
        />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">320 wide</p>
      </div>
      <div className="grid w-full max-w-[17.5rem] gap-2">
        <Gauge
          label="Battery left"
          value={138}
          max={300}
          valueText="2 hours 18 minutes of battery left, of 5 hours"
          figure="2H 18M"
          caption="of 5H recording at 48 kHz"
          size={320}
        />
        <p className="tabular-nums text-caption font-normal text-fg-subtle">A 320 gauge in a box 17.5rem wide</p>
      </div>
    </div>
  );
}

/* Depth leads with the one number that matters: how many more letters the emails left will send. */
function LettersLeftDemo() {
  return (
    <Gauge
      label="more letters"
      value={1648}
      max={2500}
      valueText="4 more letters: 1,648 of 2,500 emails left this month"
      figure="4"
      caption="1,648 emails left this month"
      size={400}
    />
  );
}

/* ---------- Heat's own (proposals/heat.md): engine RPM tachometer and nitrous reserve ---------- */

function TachometerDemo() {
  const [rpm, setRpm] = useState(7400);
  const shown = rpm.toLocaleString("en-US");
  return (
    <div className="grid w-full justify-items-center gap-6">
      <Gauge label="Engine RPM" value={rpm} max={8500} valueText={`${shown} of 8,500 RPM`} figure={shown} redline={7500} />
      {/* The gauge says the number, so the slider only tells it to a screen reader. */}
      <Slider label="Revs" value={rpm} onValueChange={setRpm} format={(v) => `${v.toLocaleString("en-US")} RPM`} range={{ min: 0, max: 8500, step: 100 }} className="w-full max-w-60 [&_[data-body=heat]>span:last-child]:sr-only" />
    </div>
  );
}

function NitrousReserveDemo() {
  return (
    <Gauge
      label="Nitrous"
      value={68}
      max={100}
      valueText="68 of 100 percent nitrous remaining"
      figure="68%"
      caption="of 100% bottle"
    />
  );
}

/** Worlds whose gauge has one color of its own (Depth's blue, ink in the rest): a hue changes nothing there, so Try it does not offer one. */
const INK_ONLY: readonly string[] = ["flat", "plain", "rack", "heat"];

export default function GaugePage() {
  const hued = !INK_ONLY.includes(useContext(WorldContext) ?? "");
  return (
    <Page
      meta={meta}
      docs={docs}
      tile={<Gauge label="Credits left" value={20830} max={30000} valueText="20,830 credits" figure="20,830" caption="2k a day on average" hue="teal" size={200} />}
      tileByWorld={{
        device: <Gauge label="Card left" value={192} max={480} valueText="3 hours 12 minutes of recording left, of 8 hours" figure="3H 12M" caption="of 8H at 48 kHz · 24 bit" size={200} />,
        flat: <Gauge label="more letters" value={1648} max={2500} valueText="4 more letters: 1,648 of 2,500 emails left this month" figure="4" caption="1,648 emails left" size={240} />,
        heat: <Gauge label="Engine RPM" value={7400} max={8500} valueText="7,400 of 8,500 RPM, 6th gear" figure="7,400" caption="6th gear · 318 km/h" redline={7500} size={200} />,
      }}
    >
      <Stage
        title="Credits left"
        code="CreditsDemo"
        caption="Forty-eight fine ticks over a half circle. The ticks up to the value are the teal mark tone, the rest are the foreground at 12%, and the last filled tick reaches 4px further out in the stronger teal text tone, where a needle would have been. The label sits above the figure and a caption below, in the opening. Teal says this is the quantity, and the figure and the words say how much. Nothing glows and nothing moves."
        byWorld={{
          rack: {
            demo: <CreditsDemo />,
            caption:
              "One plain band over a half circle: gray up to the value, a lighter gray after it, and a short ink line where the value ends. It is Slider's bar, bent. The label sits above the figure and a caption below, in the opening. Nothing glows and nothing moves.",
          },
          flat: {
            demo: <LettersLeftDemo />,
            title: "Emails left",
            code: "LettersLeftDemo",
            caption:
              "One number leads, alone and large: how many more letters the month's emails will send. The words under it say what it counts, the emails left sit quietest at the foot, and a glass arc well clear of them shows how much of the month's room is left. A screen reader hears all of it in one sentence. Nothing moves.",
          },
          device: {
            demo: <CardLeftDemo />,
            title: "Card left",
            code: "CardLeftDemo",
            caption:
              "A storage quota, as the recorder says it: the card's time left at the format it records, in hours and minutes as the recorder's clock reads, not gigabytes. No hue, so the ticks are the ink; on Device color is a signal, red for REC and orange for a hand on it, and a quantity is neither. The figure reads 3H 12M and a screen reader hears the sentence. Nothing glows. Point along the arc and the ticks beside your pointer stand up, as on a ruler.",
          },
          heat: {
            demo: <TachometerDemo />,
            title: "Engine RPM",
            code: "TachometerDemo",
            caption:
              "A rev counter against an 8,500 RPM redline. Move the revs and the figure widens as it climbs, narrow at idle and wide at the redline, with its room kept so nothing around it moves. The arc fills in ink, and only the stretch from 7,500 is red, named Redline where it starts.",
          },
        }}
      >
        <CreditsDemo />
      </Stage>

      <Stage
        title="Storage"
        code="StorageDemo"
        byWorld={{
          rack: {
            demo: <StorageDemo />,
            caption:
              "The band is gray for every quantity, so the figure is the loud thing. The figure can read shorter than the value text: it says 42 GB, and a screen reader hears 42 of 100 GB. The caption carries the limit.",
          },
          device: {
            demo: <CardUsedDemo />,
            title: "Card used",
            code: "CardUsedDemo",
            caption:
              "The ticks are the ink, as every gauge is under Device. The figure can read shorter than the value text: it says 42 GB, and a screen reader hears 42 of 128 GB used. The caption carries the card's size.",
          },
          heat: {
            demo: <NitrousReserveDemo />,
            title: "Nitrous reserve",
            code: "NitrousReserveDemo",
            caption:
              "With no hue the ticks draw in cream ink on black (or dark ink on sepia paper by day), reading 68% of the nitrous bottle.",
          },
        }}
        caption="With no hue the ticks are the foreground, the quiet default for a single quantity. The figure can read shorter than the value text: it says 42 GB, and a screen reader hears 42 of 100 GB. The caption carries the limit."
      >
        <StorageDemo />
      </Stage>

      <Stage
        title="Sizes"
        code="SizesDemo"
        byWorld={{
          rack: {
            demo: <SizesDemo />,
            caption:
              "The width is a prop, and the band's thickness follows it. The 160 gauge has room for a short label and the figure only. The last one is a 320 gauge in a box 17.5rem wide: the drawing scales down to the box and never passes it, while the text stays at its own size.",
          },
          device: {
            demo: <BatterySizesDemo />,
            code: "BatterySizesDemo",
            caption:
              "The width is a prop, and the tick length follows it. The 160 gauge has room for a short label and the figure only. The last one is a 320 gauge in a box 17.5rem wide: the drawing scales down to the box and never passes it, while the text stays at its own size and stays sharp, because it is set in HTML over the SVG.",
          },
        }}
        caption="The width is a prop, and the tick length follows it. The 160 gauge has room for a short label and the figure only. The last one is a 320 gauge in a box 17.5rem wide: the drawing scales down to the box and never passes it, while the text stays at its own size and stays sharp, because it is set in HTML over the SVG."
      >
        <SizesDemo />
      </Stage>

      <TryIt of="Gauge" component={Gauge} props={{ label: "Build minutes", value: 62, caption: "of 100 this month", ...(hued && { hue: "teal" }) }} derive={(v) => ({ valueText: `${v.value} of 100 minutes used`, figure: String(v.value) })} controls={[{ name: "value", type: "number", min: 0, max: 100, step: 1 }, ...(hued ? ["hue"] : []), "label"]} />
    </Page>
  );
}
