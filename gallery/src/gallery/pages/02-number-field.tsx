import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "number-field",
  title: "Number field",
  lede: "A number you set, with its unit, stepped by the arrow keys or by − and +.",
  ledeByWorld: {
    rack: "A number in a box, with − and + keys beside it.",
  },
  order: 2.03,
  group: "Inputs",
  verbs: ["type", "press"],
  summary:
    "The number is the loud thing: in ink, with tabular figures, and its unit in grey after it inside the field. − and + show when you reach for the field, and the arrow keys always step it. Out of range says the limit in words under the field and keeps what you typed until you leave; then the number is kept in range and put on the step.",
  summaryByWorld: {
    rack: "A labelled number in a value box, its unit after it, with − and + as two small keys beside the box. It steps by the arrow keys, by a press, or by holding a key down; out of range says the limit in words under the box, and what is typed is kept in range when the field is left. A pressed key darkens on the frame and never moves, and at a bound its key lies flat.",
  },
  fun: "Press + or \u2212, or an arrow key, and the number kicks the way it went.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["number-field"],
  exports: ["NumberField"],
  usage: `import { NumberField } from "@/components/number-field";

const [seats, setSeats] = useState<number | null>(8);

// Bounds and a step go in range. The unit sits after the number.
<NumberField label="Seats" unit="seats" range={{ min: 1, max: 50 }} value={seats} onValueChange={setSeats} />

// A step with decimals shows them. Leave the label out only where the row says what it is, and pass aria-label.
<NumberField label="Temperature" range={{ min: 0, max: 1, step: 0.1 }} defaultValue={0.2} />
<NumberField aria-label="Quantity of Linen shirt" range={{ min: 1, max: 10 }} defaultValue={1} />`,
  use: [
    "A count or an amount someone adjusts by small steps: seats, a quantity, a limit, a retry count.",
    "A number with bounds that matter, where the field should say the limit and keep it inside them.",
    "A number with a unit that says what it counts: GB, %, seats, minutes.",
  ],
  skip: [
    "A value picked by feel along a range, such as volume or a blur radius. That is a Slider.",
    "Digits that are not an amount: a phone number, a card number, a code. Those are a TextField or a CodeInput.",
    "A choice between a few fixed numbers, such as 1, 5 or 10 GB. That is a Segmented control or a Select.",
    "A price shown in a currency's own format. Put the currency in the unit, or use a TextField with your own formatting.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Step up or down by one step."],
    [["Shift"], "With an arrow, step ten times."],
    [["PageUp", "PageDown"], "Step ten times."],
    [["Home", "End"], "Go to the lowest or the highest value, when there is one."],
    [["Enter"], "Read what was typed, as leaving the field does."],
  ],
  a11y: [
    "The input is a spinbutton named by the label, with aria-valuenow, aria-valuemin and aria-valuemax, and the value with its unit as aria-valuetext (\"8 seats\").",
    "The steppers are named for what they do (\"Increase seats\") and point at the field. They are not Tab stops, because the arrow keys do the same, and pressing one leaves focus where it was. Where they show only when reached for, a touch screen and forced colors always show them.",
    "Out of range says the limit in words under the field (\"Up to 100 GB\"), linked with aria-describedby, sets aria-invalid, and is said once in a polite status. While you type, it waits for a pause.",
    "Text that is not a number goes back to the last value instead of being lost into an empty field.",
    "On a touch screen the text is 16px, so the page never zooms, and each stepper is 44px.",
  ],
};

/** A line under a field that the field points at, for what the demo works out from the number. */
function Line({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="min-h-5 px-1 text-small in-[[data-material=heat]]:px-0 text-fg-subtle in-[[data-material=plain]]:px-0">
      {children}
    </p>
  );
}

const PRICE = 12;
const EUR = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

function SeatsDemo() {
  const [seats, setSeats] = useState<number | null>(8);
  return (
    <div className="grid w-full max-w-xs gap-2">
      <NumberField label="Seats" unit="seats" range={{ min: 1, max: 50 }} value={seats} onValueChange={setSeats} required aria-describedby="seats-cost" />
      <Line id="seats-cost">{seats === null ? "Between one and fifty seats." : `${EUR.format(PRICE)} a seat, ${EUR.format(seats * PRICE)} a month.`}</Line>
    </div>
  );
}

function UnitsDemo() {
  const [limit, setLimit] = useState<number | null>(120);
  return (
    <div className="grid w-full max-w-2xl gap-8 sm:grid-cols-2">
      <NumberField label="Memory" unit="GB" range={{ min: 1, max: 64 }} defaultValue={16} />
      <NumberField label="Discount" unit="%" range={{ min: 0, max: 100, step: 5 }} defaultValue={15} />
      <NumberField label="Storage limit" unit="GB" range={{ min: 10, max: 100, step: 10 }} value={limit} onValueChange={setLimit} />
      <NumberField label="Retries" range={{ min: 0, max: 5 }} defaultValue={3} disabled />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a field recorder's pre-roll and input settings ---------- */

/** A second of stereo at 48 kHz · 24 bit: 48,000 samples × 3 bytes × 2 channels. */
const BYTES_A_SECOND = 48000 * 3 * 2;

function PreRollDemo() {
  const [seconds, setSeconds] = useState<number | null>(2);
  return (
    <div className="grid w-full max-w-xs gap-2">
      <NumberField label="Pre-roll" unit="s" range={{ min: 0, max: 10 }} value={seconds} onValueChange={setSeconds} required aria-describedby="pre-roll-cost" />
      <Line id="pre-roll-cost">
        {seconds === null
          ? "Between none and ten seconds."
          : seconds === 0
            ? "Off: a take starts when you press REC."
            : `Keeps the ${seconds} s before you press REC, ${Math.round((seconds * BYTES_A_SECOND) / 1000)}\u00a0kB a take.`}
      </Line>
    </div>
  );
}

function InputSettingsDemo() {
  const [limit, setLimit] = useState<number | null>(120);
  return (
    <div className="grid w-full max-w-2xl gap-8 sm:grid-cols-2">
      <NumberField label="Input gain" unit="dB" range={{ min: 0, max: 60, step: 0.5 }} defaultValue={32} />
      <NumberField label="Monitor mix" unit="%" range={{ min: 0, max: 100, step: 5 }} defaultValue={50} />
      <NumberField label="Split takes at" unit="min" range={{ min: 10, max: 100, step: 10 }} value={limit} onValueChange={setLimit} />
      <NumberField label="Channels" range={{ min: 1, max: 8 }} defaultValue={2} disabled />
    </div>
  );
}

/* ---------- Depth's own (plans/024, phase 3): how many posts the front page shows ---------- */

/** A post on the site takes about four minutes to read. */
const MINUTES_A_POST = 4;

function FrontPageDemo() {
  const [posts, setPosts] = useState<number | null>(6);
  return (
    <div className="grid w-full max-w-xs gap-2">
      <NumberField label="Posts on the front page" unit="posts" range={{ min: 1, max: 24 }} value={posts} onValueChange={setPosts} required aria-describedby="front-page-reading" />
      <Line id="front-page-reading">{posts === null ? "Between one and twenty-four posts." : `About ${posts * MINUTES_A_POST} min of reading.`}</Line>
    </div>
  );
}

/* ---------- Rack's own (proposals/rack.md): session tempo in BPM ---------- */

function SessionTempoDemo() {
  const [bpm, setBpm] = useState<number | null>(124);
  const barSec = bpm ? ((60 / Math.max(1, bpm)) * 4).toFixed(2) : "—";
  return (
    <div className="grid w-full max-w-xs gap-2">
      <NumberField label="Session tempo" unit="BPM" value={bpm} onValueChange={setBpm} range={{ min: 60, max: 180 }} aria-describedby="tempo-bar" />
      <Line id="tempo-bar">{`4/4 time · 1 bar = ${barSec} s`}</Line>
    </div>
  );
}

export default function NumberFieldPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Seats on a plan"
        tier="instant"
        code="SeatsDemo"
        byWorld={{
          flat: {
            demo: <FrontPageDemo />,
            title: "Posts on the front page",
            code: "FrontPageDemo",
            caption:
              "How many posts the site's front page shows. Rest the pointer on the field or focus it and − and + show at its end; hold one down to run, or use the arrow keys. At either bound the stepper that would go past is disabled. Type 30 and the line under the field says Up to 24 until you leave it; then it is kept at 24. The reading time under it follows.",
          },
          device: {
            demo: <PreRollDemo />,
            title: "Pre-roll on a recorder",
            code: "PreRollDemo",
            caption:
              "How much the recorder keeps from before you press REC. Press + or −, hold one down to run, or use the arrow keys in the field. Each stepper is a key in the well beside the glass, and it sinks its 2px while you press it. At either bound the key that would go past lies flat. Type a number and leave the field: it is kept between the bounds and shown with its unit. The line under it says what the pre-roll costs on the card at 48 kHz · 24 bit.",
          },
          rack: {
            demo: <SessionTempoDemo />,
            title: "Session tempo",
            code: "SessionTempoDemo",
            caption:
              "Under Rack, NumberField is a compact light value box in a 1px control line with square steppers: tap, hold, or type to set BPM from 60 to 180 while the bar's length updates underneath.",
          },
        }}
        caption="The number in ink with its unit after it. Press + or −, hold one down to run, or use the arrow keys in the field. At either bound the stepper that would go past is disabled. Type 80 and the line under the field says Up to 50 seats until you leave it; then it is kept at fifty. The cost under it follows."
      >
        <SeatsDemo />
      </Stage>

      <Stage
        title="Units and states"
        tier="instant"
        code="UnitsDemo"
        byWorld={{
          device: {
            demo: <InputSettingsDemo />,
            title: "Input settings",
            code: "InputSettingsDemo",
            caption:
              "The input gain steps by 0.5 dB and always shows its tenth. Split takes at starts past the card's bound, so the line under it says Up to 100 min; one step down brings it back. The channel count is set by the input, so it lies flat with its keys and keeps its value.",
          },
        }}
        caption="The unit says what the number counts. Memory goes up to 64 GB; type 80 to see the limit said in words. The storage limit starts past its bound, so the line under it says Up to 100 GB; one step down brings it back. A disabled field keeps its value and its steppers do nothing."
      >
        <UnitsDemo />
      </Stage>

      <TryIt
        of="NumberField"
        component={NumberField}
        props={{ label: "Seats", unit: "seats", defaultValue: 8, range: { min: 1, max: 50 }, className: "w-full max-w-xs" }}
        controls={["label", "unit", "required", "disabled"]}
      />
    </Page>
  );
}
