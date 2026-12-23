import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { SettingsIcon } from "@/components/icons";
import { RangeSlider, Slider } from "@/components/slider";
import { Table } from "@/components/table";
import { DeviceProvider, useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "slider",
  title: "Slider",
  lede: "One value on a range, set by hand or by key.",
  ledeByWorld: {
    device: "A fader: a key you slide along a well, its value beside it on the body.",
    rack: "A value in a box you drag, filled up to where you set it.",
    heat: "A value as a row of dashes, lit up to where you set it.",
    press: "A cap you hold, riding in a slot on a raised plate.",
    flat: "One value on a range: a thin recessed track, filled to a glass bead.",
    matte: "A white slab in a tray: the slab is the handle and the reading.",
  },
  order: 3.03,
  group: "Selection",
  verbs: ["drag"],
  summary:
    "One value on a range, such as the default animation speed, or a span, such as the builds that took between 20s and 80s. Take the thumb and it follows your hand 1:1, or press the track and it goes there. The label row says the value.",
  summaryByWorld: {
    matte: "One value on a range, such as the default animation speed, or a span, such as the builds that took between 20s and 80s. A white slab fills a tray up to the value: it is the handle and the reading in one, with a thin grip near its leading edge. Take it and it follows your hand 1:1, or press the tray and it goes there. A span is a slab between two grips. The label row says the value.",
    flat: "One value on a range, such as how large a post's words are, or a span. A thin recessed track fills with blue glass from its start to a glass bead riding at the fill's end: take the bead and it follows your hand 1:1, press the track and it goes there. The value is the loud thing: it sits in ink at the end of the label's line, with the label in grey, and the words for the two ends sit under the track only when they mean something.",
    device: "One value on a range, such as a level, or a span. A fader: a well cut into the body with engraved ticks under it, the pulled-out part lit in the ink like a meter, and a key for a cap with a line across its face. Take the key and it follows your hand 1:1, or press the well and it goes there. The value reads as plain figures in the label row.",
    rack: "One value on a range, such as a track's gain, or a span. A box set into the panel fills as a solid bar up to the value, with a 2px line in the ink at it: take the box anywhere and the line and the bar follow your hand 1:1. The value reads at the box's end in words with its unit.",
    press: "One value on a range, such as the default animation speed, or a span, such as the builds that took between 20s and 80s. A raised plate holds a slot, and a cap rides in it: take the cap and it follows your hand 1:1, press the slot and it goes there on the spring. The label row says the value.",
    heat: "One value on a range, such as the default animation speed, or a span, such as the builds that took between 20s and 80s. The value is a row of dashes in a flat channel, lit up to where you set it: take the row and a thin marker follows your hand 1:1, press it and the marker cuts there. The value reads beside the row.",
  },
  tiers: ["instant", "responsive"],
  mechanism:
    "Take the cap and it follows the hand one to one, with no easing, sinking half a pixel as its cast tightens. Press the slot, or use an arrow key, and the cap glides there on the responsive tier, 200ms with no bounce. Pushed fast it leans, at most 4 degrees, and rights itself when the hand slows. Moving parts are transforms only. Reduced motion stills the glide and the lean. Each world has its own body. Press is a cap riding a deep slot cut into a plate, and the value on a small raised face that rides over the cap and sinks with it; the cap casts and leans into a fast push. Under Depth there is no plate: a thin recessed track, a blue fill and a round bead that squeezes a little under your finger and lengthens the way you move it, with the value in ink at the end of the label's line. Under Device it is a fader: a well cut into the aluminium with engraved ticks beneath it, a key for a cap that sinks its whole 2px under your finger, the fill lit like a meter, and the value in plain figures in the mono. The cap jumps under reduced motion in every body.",
  movesByWorld: {
    press: "Take the cap and it follows the hand one to one, with no easing, sinking half a pixel as its cast tightens. Press the slot, or use an arrow key, and the cap glides there on the responsive tier, 200ms with no bounce. Pushed fast it leans, at most 4 degrees, and rights itself when the hand slows. The cap rides a deep slot cut into a plate, and the value sits on a small raised face that rides over the cap and sinks with it. Moving parts are transforms only. Reduced motion stills the glide and the lean, and the cap jumps.",
    device: "Take the key and it follows the hand one to one, with no easing, sinking its whole 2px onto its skirt while held. Press the well, or use an arrow key, and the key moves there on the responsive tier, 200ms with no bounce. A fader is a mechanism, so it never tips into a fast push. Reduced motion sends the key straight to its value.",
    rack: "Take the box anywhere and the line and the bar follow the hand one to one, with no easing. Press the box, or use an arrow key, and the bar moves there on the responsive tier. There is no cap to grab, and nothing sinks or leans. Reduced motion sends the bar straight to its value.",
    matte: "Take the slab and it follows the hand one to one, with no easing, and its shadow closes onto the tray while held. Press the tray and the slab's edge goes there at once, and an arrow key moves it at once too. Nothing eases, so reduced motion changes nothing here.",
    flat: "Take the bead and it follows the hand one to one, with no easing, squeezing a little under the finger. Move it fast and it lengthens the way it is going, then springs back round when you stop, never past the end of the track. Press the track and the bead and the blue fill go there together on the responsive spring, 200ms with no bounce; an arrow key moves them at once. Reduced motion keeps the bead round and sends it straight to its value.",
    heat: "Take the row and a thin marker follows the hand one to one, lighting each dash it passes on the instant tier, 100ms. Press the row, or use an arrow key, and the marker cuts there at once: nothing glides or leans. While it is held or has the keys, four brackets frame the row. Under reduced motion the dashes light at once.",
  },
};

export const docs: PageDocs = {
  components: ["slider"],
  exports: ["Slider", "RangeSlider"],
  usage: `import { Slider, RangeSlider } from "@/components/slider";

<Slider
  label="Animation speed"
  range={{ min: 0.5, max: 2, step: 0.1, minLabel: "Slower", maxLabel: "Faster" }}
  defaultValue={1}
  format={(v) => \`\${v.toFixed(1)}x\`}
  onValueChange={(v) => setSpeed(v)}
/>

// In a form, pass a name. The number is sent as text, like a native field.
<Slider name="quality" label="Image quality" range={{ min: 60, max: 100, step: 5 }} defaultValue={85} format={(v) => \`\${v}%\`} />

// Two caps for a span, with the fill between them. The value is [from, to], and the ends never cross.
// The span reads at the end of the label's line: "20s to 80s".
<RangeSlider
  label="Build time"
  range={{ min: 0, max: 120, minLabel: "Faster", maxLabel: "Slower" }}
  defaultValue={[20, 80]}
  format={(v) => \`\${v}s\`}
  onValueChange={([from, to]) => setWindow({ from, to })}
/>

// In a form, both values are sent under the one name: formData.getAll("price") is ["40", "160"].
<RangeSlider name="price" label="Price" range={{ min: 0, max: 300, step: 10 }} defaultValue={[40, 160]} format={(v) => \`€\${v}\`} />`,
  use: [
    "A value on a range, where the position matters more than the exact number: animation speed, image quality, a volume. A span with two ends, such as the builds that took between 20s and 80s or a price window, is a RangeSlider.",
    "Say which way is which, only when the ends mean something. Pass minLabel and maxLabel in range (\"Slower\", \"Faster\") so nobody has to guess.",
    "The label row says the value, so give it units with format (\"1.0x\", \"85%\"). A range shows its span at the end of the label row, and reads \"20s to 80s\".",
    "A setting that follows the hand. onValueChange fires on every move, so a table filter can follow it; save with a button, or when the page asks you to.",
    "A form field. Pass name and the value is sent with the form, and a range sends both values under the one name. A disabled slider sends nothing.",
  ],
  skip: [
    "The exact number matters, such as a width of 1280. Use Input.",
    "A few named steps, such as Small, Medium and Large. Use Segmented.",
    "A yes or no. Use Checkbox.",
    "A span with two ends, such as a price or a build time filter. Slider has one value. Use RangeSlider.",
    "The two ends are exact numbers people know and type, such as an invoice from 1,200 to 1,800 euros. Use two Inputs.",
    "The value is a date, a color or a position on a canvas. Build the control for that thing.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the slider. A range has two ends, the from end first and then the to end. A disabled slider is skipped."],
    [["←", "↓"], "Moves the thumb one step toward the start. On a range it moves the focused thumb only, and the to thumb stops one gap away from the from thumb."],
    [["→", "↑"], "Moves the thumb one step toward the end. On a range the from thumb stops one gap away from the to thumb."],
    [["Page Down", "Page Up"], "Moves about a tenth of the range, in whole steps and at least one."],
    [["Home", "End"], "Moves to the start or the end of the track. On a range the focused thumb goes as far as it can, and the other thumb stops it."],
  ],
  a11y: [
    "Radix Slider puts role=\"slider\" on the thumb, with aria-valuemin, aria-valuemax and aria-valuenow. The label names the thumb with aria-labelledby. The label is required.",
    "format feeds aria-valuetext, so a screen reader says \"1.4x\" and not \"1.4\". Without it, the number is read as it is.",
    "The value at the end of the label row is hidden from screen readers, because the thumb's aria-valuetext already says it. It is --fg-muted, and --fg while held, 4.5:1 and more in both themes. The words under the ends are plain text and are not part of the name, so give the label enough context on its own.",
    "The slider is 44px tall, so the whole of it is the hit area. A press on the thumb holds it where it was taken; a press on the track sends the thumb there.",
    "The thumb's place and the words in the label row show the value, not color (R5). The focus ring is for keyboard focus only. A click or a tap does not show it. On a range the focused thumb draws the ring around itself, so you can tell which one the keys move.",
    "A drag on a slider never moves a sheet: the slider is marked data-no-drag. A vertical swipe that starts on it still scrolls the page or the sheet's body.",
    "Under forced colors the track and the thumb get real borders, and the thumb and the fill take the system highlight color.",
    "Any motion it has is turned off under reduced motion: the thumb goes straight to its value.",
    "A disabled slider is muted, skipped by Tab, marked aria-disabled and left out of a form. Say why it is locked in the words near it.",
    "RangeSlider puts role=\"slider\" on both thumbs, inside a group named by the label. Each thumb is named by the label and its end (\"Build time, from\" and \"Build time, to\") through a hidden name, and gets its own aria-valuetext from format (\"20s\", then \"80s\").",
    "The shown span (\"20s to 80s\") is hidden from screen readers like the Slider's value, because each thumb already says its own. If the range filters something, say what it did in a polite live region and update it when the hand lets go or the key stops, so a screen reader hears one answer per key press or per released drag.",
    "The keys act on the focused thumb. The thumbs never cross and stay one step apart, so one can never sit on the other. A key that cannot move a thumb does nothing and saves nothing. Both thumbs report the whole rail as aria-valuemin and aria-valuemax.",
  ],
  a11yByWorld: {
    matte: [
      "Radix Slider puts role=\"slider\" on the thumb, with aria-valuemin, aria-valuemax and aria-valuenow. The label names the thumb with aria-labelledby. The label is required.",
      "format feeds aria-valuetext, so a screen reader says \"1.4x\" and not \"1.4\". Without it, the number is read as it is.",
      "The value at the end of the label row is hidden from screen readers, because the thumb's aria-valuetext already says it. It is --fg-muted, and --fg while held, 4.5:1 and more in both themes. Words for the two ends are not drawn: a screen reader hears them as the thumb's description (From Slower to Faster), and the label should still say enough on its own.",
      "The slider is 44px tall, so the whole of it is the hit area. A press on the grip holds the slab where it was taken; a press anywhere else sends its edge there. The grip is 3:1 or more against the slab.",
      "The slab's edge and the words in the label row show the value, not color (R5). The focus ring is for keyboard focus only. A click or a tap does not show it. On a range the focused grip rings itself, so you can tell which one the keys move.",
      "A drag on a slider never moves a sheet: the slider is marked data-no-drag. A vertical swipe that starts on it still scrolls the page or the sheet's body.",
      "Under forced colors the tray and the slab get real borders, and the grip takes the system text color.",
      "Nothing in it eases, so under reduced motion it goes to its value just the same.",
      "A disabled slider is muted, skipped by Tab, marked aria-disabled and left out of a form. Say why it is locked in the words near it.",
      "RangeSlider puts role=\"slider\" on both thumbs, inside a group named by the label. Each thumb is named by the label and its end (\"Build time, from\" and \"Build time, to\") through a hidden name, and gets its own aria-valuetext from format (\"20s\", then \"80s\").",
      "The shown span (\"20s to 80s\") is hidden from screen readers like the Slider's value, because each thumb already says its own. If the range filters something, say what it did in a polite live region and update it when the hand lets go or the key stops, so a screen reader hears one answer per key press or per released drag.",
      "The keys act on the focused thumb. The thumbs never cross and stay one step apart, so one can never sit on the other. A key that cannot move a thumb does nothing and saves nothing. Both thumbs report the whole rail as aria-valuemin and aria-valuemax.",
    ],
  },
};

const formatSpeed = (v: number) => `${v.toFixed(1)}x`;

const studySlider = {
  label: "Animation speed",
  range: { min: 0.5, max: 2, step: 0.1, minLabel: "Slower", maxLabel: "Faster" },
  format: formatSpeed,
};

/* Under Device the study speaks the recorder, as its lead stage does (MonitorLevelDemo). */
const monitorSlider = {
  label: "Monitor level",
  range: { min: -24, max: 12, step: 1, minLabel: "Quieter", maxLabel: "Louder" },
  format: (v: number) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v)} dB`,
};

function ReplayGlide({ slider = studySlider, from = 0.5, to = 1.5 }: { slider?: typeof studySlider; from?: number; to?: number }) {
  const { reduced } = useMotionDial();
  const [v, setV] = useState(reduced ? to : from);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setV(to), 300);
    return () => clearTimeout(t);
  }, [reduced, to]);
  return (
    <div className="w-full max-w-sm">
      <Slider {...slider} value={v} onValueChange={setV} />
    </div>
  );
}

export const study: PageStudy = {
  object: (
    <div className="w-full max-w-sm">
      <Slider {...studySlider} defaultValue={1.2} />
    </div>
  ),
  parts: [
    { name: "The label", selector: '[id$="-label"]' },
    { name: "The value", selector: '[id$="-label"] + span' },
    { name: "The plate", selector: "[data-no-drag]" },
    { name: "The slot", selector: "[data-no-drag] > span:first-child" },
    { name: "The pulled-out part", selector: "[data-no-drag] > span:first-child > span > span" },
    { name: "The cap", selector: "[data-no-drag] > span:nth-last-child(2)" },
    { name: "The end words", selector: ".text-caption" },
  ],
  partsByWorld: {
    matte: [
      { name: "The label", selector: "[id$=\"-label\"]" },
      { name: "The value", selector: "[id$=\"-label\"] + span" },
      { name: "The tray", selector: "[data-no-drag]" },
      { name: "The slab and its grip", selector: "[data-slab]" },
    ],
    device: [
      { name: "The label", selector: "[id$=\"-label\"]" },
      { name: "The readout", selector: "[id$=\"-label\"] + span" },
      { name: "The well", selector: "[data-part=slot]" },
      { name: "The lit part", selector: "[data-no-drag] > span:first-child > span > span" },
      { name: "The ticks", selector: "[data-no-drag] > span:nth-child(2)" },
      { name: "The key", selector: "[data-part=cap]" },
      { name: "The end words", selector: ".text-caption" },
    ],
    rack: [
      { name: "The label", selector: "[id$=\"-label\"]" },
      { name: "The value", selector: "[id$=\"-label\"] + span" },
      { name: "The slider", selector: "[data-no-drag]" },
      { name: "The box", selector: "[data-no-drag] > span:first-child" },
      { name: "The bar", selector: "[data-no-drag] > span:first-child > span > span" },
      { name: "The line", selector: "[data-no-drag] > span:nth-last-child(2)" },
      { name: "The end words", selector: ".text-caption" },
    ],
    flat: [
      { name: "The label", selector: "[id$=\"-label\"]" },
      { name: "The value, in ink", selector: "[id$=\"-label\"] + span" },
      { name: "The slider", selector: "[data-no-drag]" },
      { name: "The track", selector: "[data-no-drag] > span:first-child" },
      { name: "The blue fill", selector: "[data-no-drag] > span:first-child > span > span" },
      { name: "The bead", selector: "[data-no-drag] > span:nth-last-child(2)" },
      { name: "The end words", selector: ".text-caption" },
    ],
  },
  states: {
    default: (
      <div className="w-full max-w-sm">
        <Slider {...studySlider} defaultValue={1.2} />
      </div>
    ),
    disabled: (
      <div className="w-full max-w-sm">
        <Slider {...studySlider} defaultValue={1.2} disabled />
      </div>
    ),
  },
  replay: {
    label: "Replay the move",
    caption: "Watch the value go from the slow end to 1.5x, and the words follow.",
    run: () => <ReplayGlide />,
  },
  byWorld: {
    device: {
      object: (
        <div className="w-full max-w-sm">
          <Slider {...monitorSlider} defaultValue={-6} />
        </div>
      ),
      states: {
        default: (
          <div className="w-full max-w-sm">
            <Slider {...monitorSlider} defaultValue={-6} />
          </div>
        ),
        disabled: (
          <div className="w-full max-w-sm">
            <Slider {...monitorSlider} defaultValue={-6} disabled />
          </div>
        ),
      },
      replay: {
        label: "Replay the move",
        caption: "Watch the key move from −24 dB up to 0 dB while the level beside it follows.",
        run: () => <ReplayGlide slider={monitorSlider} from={-24} to={0} />,
      },
    },
  },
};

const formatQuality = (v: number) => `${v}%`;
const formatSeconds = (v: number) => `${v}s`;
const formatPrice = (v: number) => `€${v}`;

function SpeedDemo() {
  const [speed, setSpeed] = useState(1);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Slider
        label="Animation speed"
        range={{ min: 0.5, max: 2, step: 0.1, minLabel: "Slower", maxLabel: "Faster" }}
        value={speed}
        onValueChange={(v) => {
          setSpeed(v);
          setSaved(`Set ${formatSpeed(v)} for matterui.dev.`);
        }}
        format={formatSpeed}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          disabled={speed === 1}
          onClick={() => {
            setSpeed(1);
            setSaved(`Saved ${formatSpeed(1)} for matterui.dev.`);
          }}
        >
          Reset to 1.0x
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </div>
  );
}

function QualityDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const quality = new FormData(e.currentTarget).get("quality");
        setStatus(`Exporting 24 images from atelier-nord.com. The form sent quality=${quality}.`);
      }}
    >
      <Slider
        name="quality"
        label="Image quality"
        range={{ min: 60, max: 100, step: 5, minLabel: "Smaller files", maxLabel: "Sharper images" }}
        defaultValue={85}
        format={formatQuality}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Export 24 images
        </Button>
        <p role="status" className="min-h-10 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

type Build = { id: string; site: string; at: string; seconds: number };

/** The studio's recent Framer builds, newest first. With a span of 20s to 80s, 14 of the 24 match. */
const BUILDS: Build[] = [
  { id: "b24", site: "Halo", at: "2026-10-16", seconds: 79 },
  { id: "b23", site: "Northwind", at: "2026-10-16", seconds: 34 },
  { id: "b22", site: "Atlas portfolio", at: "2026-10-15", seconds: 112 },
  { id: "b21", site: "Marlow Labs", at: "2026-10-15", seconds: 66 },
  { id: "b20", site: "Halden Gallery", at: "2026-10-14", seconds: 15 },
  { id: "b19", site: "Kassa", at: "2026-10-14", seconds: 44 },
  { id: "b18", site: "Halo", at: "2026-10-13", seconds: 88 },
  { id: "b17", site: "Grotta Type", at: "2026-10-13", seconds: 31 },
  { id: "b16", site: "Northwind", at: "2026-10-10", seconds: 19 },
  { id: "b15", site: "Atlas portfolio", at: "2026-10-10", seconds: 105 },
  { id: "b14", site: "Marlow Labs", at: "2026-10-09", seconds: 58 },
  { id: "b13", site: "Halden Gallery", at: "2026-10-09", seconds: 22 },
  { id: "b12", site: "Kassa", at: "2026-10-08", seconds: 84 },
  { id: "b11", site: "Halo", at: "2026-10-07", seconds: 46 },
  { id: "b10", site: "Grotta Type", at: "2026-10-07", seconds: 9 },
  { id: "b9", site: "Northwind", at: "2026-10-06", seconds: 38 },
  { id: "b8", site: "Marlow Labs", at: "2026-10-06", seconds: 71 },
  { id: "b7", site: "Atlas portfolio", at: "2026-10-03", seconds: 27 },
  { id: "b6", site: "Halden Gallery", at: "2026-10-03", seconds: 96 },
  { id: "b5", site: "Kassa", at: "2026-10-02", seconds: 63 },
  { id: "b4", site: "Halo", at: "2026-10-02", seconds: 12 },
  { id: "b3", site: "Grotta Type", at: "2026-10-01", seconds: 52 },
  { id: "b2", site: "Marlow Labs", at: "2026-10-01", seconds: 41 },
  { id: "b1", site: "Northwind", at: "2026-09-30", seconds: 18 },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-10-16" becomes "16 Oct": always six characters, so the dates line up in their column. */
function shortDate(iso: string) {
  const [, month, day] = iso.split("-");
  return `${day} ${MONTHS[Number(month) - 1]}`;
}

/** The table lists this many of the matches, so it keeps its height while the span moves. */
const LISTED = 6;

function matchText(count: number) {
  if (count === 0) return "No builds match";
  return count === 1 ? "1 build matches" : `${count} builds match`;
}

function BuildsDemo() {
  const [span, setSpan] = useState<[number, number]>([20, 80]);
  /* A polite note for screen readers. It changes when a key moves a thumb or a drag ends, never on every pixel of a drag. */
  const [said, setSaid] = useState("");
  const [from, to] = span;
  const matches = BUILDS.filter((b) => b.seconds >= from && b.seconds <= to);

  return (
    <div className="grid w-full min-w-0 max-w-xl grid-cols-1 gap-8">
      <RangeSlider
        label="Build time"
        range={{ min: 0, max: 120, minLabel: "Faster", maxLabel: "Slower" }}
        value={span}
        onValueChange={([a, b]) => {
          setSpan([a, b]);
          setSaid(matchText(BUILDS.filter((x) => x.seconds >= a && x.seconds <= b).length));
        }}
        format={formatSeconds}
      />
      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <p aria-hidden="true" className="flex flex-wrap items-baseline justify-between gap-x-4 text-small">
          <span className="tabular-nums text-fg">{matchText(matches.length)}</span>
          {matches.length > LISTED && <span className="text-caption font-normal text-fg-subtle">The {LISTED} newest are listed</span>}
        </p>
        <p role="status" className="sr-only">
          {said}
        </p>
        <div className="min-h-80 min-w-0">
          <Table aria-label="Builds in the span"
    columns={[
      { id: "site", label: "Site", cell: (b) => b.site },
      { id: "deployed", label: "Deployed", numeric: true, cell: (b) => <time dateTime={b.at}>{shortDate(b.at)}</time> },
      { id: "build-time", label: "Build time", numeric: true, cell: (b) => formatSeconds(b.seconds) },
    ]}
    rows={matches.slice(0, LISTED).map((b) => ({ ...b, id: b.id }))}
  />
          {matches.length === 0 && <p className="px-4 py-6 text-center text-small text-fg-muted">No builds between {formatSeconds(from)} and {formatSeconds(to)}.</p>}
        </div>
      </div>
    </div>
  );
}

function PriceDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const [from, to] = new FormData(e.currentTarget).getAll("price");
        setStatus(`Showing Framer templates from ${formatPrice(Number(from))} to ${formatPrice(Number(to))}. The form sent price=${from} and price=${to}.`);
      }}
    >
      <RangeSlider
        name="price"
        label="Price"
        range={{ min: 0, max: 300, step: 10, minLabel: "Cheaper", maxLabel: "Pricier" }}
        defaultValue={[40, 160]}
        format={formatPrice}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Show templates
        </Button>
        <p role="status" className="min-h-15 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

function DisabledDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-8 sm:grid-cols-2">
      <Slider label="Image quality" range={{ min: 60, max: 100, step: 5 }} defaultValue={70} format={formatQuality} />
      <Slider
        label="Image quality"
        range={{ min: 60, max: 100, step: 5 }}
        defaultValue={80}
        format={formatQuality}
        disabled
      />
      <RangeSlider label="Build time" range={{ min: 0, max: 120 }} defaultValue={[20, 80]} format={formatSeconds} />
      <RangeSlider
        label="Build time"
        range={{ min: 0, max: 120 }}
        defaultValue={[20, 80]}
        format={formatSeconds}
        disabled
      />
    </div>
  );
}

function MotionSheetDemo() {
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState(85);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="grid justify-items-center gap-4">
      <Button onClick={() => setOpen(true)} icon={<SettingsIcon />}>Motion settings</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Motion settings"
        actions={<>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setOpen(false);
                setStatus(`Saved ${formatSpeed(speed)} and ${formatQuality(quality)} for Halden Studio.`);
              }}
            >
              Save changes
            </Button>
          </>}
      >
        Applies to every page in Halden Studio.
        <div className="grid gap-6">
          <Slider
            range={{ min: 0.5, max: 2, step: 0.1, minLabel: "Slower", maxLabel: "Faster" }}
            label="Animation speed"
            value={speed}
            onValueChange={setSpeed}
            format={formatSpeed}
          />
          <Slider
            range={{ min: 60, max: 100, step: 5, minLabel: "Smaller files", maxLabel: "Sharper images" }}
            label="Image quality"
            value={quality}
            onValueChange={setQuality}
            format={formatQuality}
          />
        </div>
      </Dialog>
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {status}
      </p>
    </div>
  );
}

/** The same sheet, forced to the phone path so a desktop can preview it. A real phone needs no wrapper. */
function PhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <MotionSheetDemo />
    </DeviceProvider>
  );
}

/* ---------- Device's own (plans/024, phase 3): a field recorder's monitor, export and takes ---------- */

/** "−6 dB", "0 dB", "+6 dB": a true minus and a sign on a boost. */
const formatDb = (v: number) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v)} dB`;
const formatKbps = (v: number) => `${v} kbps`;
const formatS = (v: number) => `${v} s`;
/** 41 becomes "00M 41S", as the recorder's clock reads. */
const formatClock = (v: number) => `${String(Math.floor(v / 60)).padStart(2, "0")}M ${String(v % 60).padStart(2, "0")}S`;

function MonitorLevelDemo() {
  const [level, setLevel] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Slider
        label="Monitor level"
        range={{ min: -24, max: 12, step: 1, minLabel: "Quieter", maxLabel: "Louder" }}
        value={level}
        onValueChange={(v) => {
          setLevel(v);
          setSaved(`Set ${formatDb(v)} for the headphones.`);
        }}
        format={formatDb}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          disabled={level === 0}
          onClick={() => {
            setLevel(0);
            setSaved(`Saved ${formatDb(0)} for the headphones.`);
          }}
        >
          Reset to 0 dB
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </div>
  );
}

function BitrateDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const bitrate = new FormData(e.currentTarget).get("bitrate");
        setStatus(`Exporting 14 takes from card A. The form sent bitrate=${bitrate}.`);
      }}
    >
      <Slider
        name="bitrate"
        label="MP3 bitrate"
        range={{ min: 128, max: 320, step: 32, minLabel: "Smaller files", maxLabel: "Closer to the take" }}
        defaultValue={256}
        format={formatKbps}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Export 14 takes
        </Button>
        <p role="status" className="min-h-10 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

/** Card A's takes, newest first: the builds' dates and lengths, so the span finds the same 14 of 24. */
const TAKES = BUILDS.map((b, i) => ({ id: b.id, name: `take_${String(BUILDS.length - i).padStart(2, "0")}.wav`, at: b.at, seconds: b.seconds }));

function takeMatchText(count: number) {
  if (count === 0) return "No takes match";
  return count === 1 ? "1 take matches" : `${count} takes match`;
}

function TakeLengthDemo() {
  const [span, setSpan] = useState<[number, number]>([20, 80]);
  /* A polite note for screen readers. It changes when a key moves a thumb or a drag ends, never on every pixel of a drag. */
  const [said, setSaid] = useState("");
  const [from, to] = span;
  const matches = TAKES.filter((t) => t.seconds >= from && t.seconds <= to);

  return (
    <div className="grid w-full min-w-0 max-w-xl grid-cols-1 gap-8">
      <RangeSlider
        label="Take length"
        range={{ min: 0, max: 120, minLabel: "Shorter", maxLabel: "Longer" }}
        value={span}
        onValueChange={([a, b]) => {
          setSpan([a, b]);
          setSaid(takeMatchText(TAKES.filter((t) => t.seconds >= a && t.seconds <= b).length));
        }}
        format={formatS}
      />
      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <p aria-hidden="true" className="flex flex-wrap items-baseline justify-between gap-x-4 text-small">
          <span className="tabular-nums text-fg">{takeMatchText(matches.length)}</span>
          {matches.length > LISTED && <span className="text-caption font-normal text-fg-subtle">The {LISTED} newest are listed</span>}
        </p>
        <p role="status" className="sr-only">
          {said}
        </p>
        <div className="min-h-80 min-w-0">
          <Table aria-label="Takes in the span"
    columns={[
      { id: "take", label: "Take", cell: (t) => t.name },
      { id: "recorded", label: "Recorded", numeric: true, cell: (t) => <time dateTime={t.at}>{shortDate(t.at)}</time> },
      { id: "length", label: "Length", numeric: true, cell: (t) => formatS(t.seconds) },
    ]}
    rows={matches.slice(0, LISTED).map((t) => ({ ...t, id: t.id }))}
  />
          {matches.length === 0 && <p className="px-4 py-6 text-center text-small text-fg-muted">No takes between {formatS(from)} and {formatS(to)}.</p>}
        </div>
      </div>
    </div>
  );
}

function LoopRegionDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const [from, to] = new FormData(e.currentTarget).getAll("loop");
        setStatus(`Looping take_04 from ${formatClock(Number(from))} to ${formatClock(Number(to))}. The form sent loop=${from} and loop=${to}.`);
      }}
    >
      <RangeSlider
        name="loop"
        label="Loop"
        range={{ min: 0, max: 60, step: 1, minLabel: "Start of take", maxLabel: "End" }}
        defaultValue={[12, 41]}
        format={formatClock}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Loop take
        </Button>
        <p role="status" className="min-h-15 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

function RecorderDisabledDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-8 sm:grid-cols-2">
      <Slider label="Input gain" range={{ min: 0, max: 60, step: 1 }} defaultValue={32} format={formatDb} />
      <Slider label="Input gain" range={{ min: 0, max: 60, step: 1 }} defaultValue={40} format={formatDb} disabled />
      <RangeSlider label="Take length" range={{ min: 0, max: 120 }} defaultValue={[20, 80]} format={formatS} />
      <RangeSlider
        label="Take length"
        range={{ min: 0, max: 120 }}
        defaultValue={[20, 80]}
        format={formatS}
        disabled
      />
    </div>
  );
}

function MonitorSheetDemo() {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(0);
  const [blend, setBlend] = useState(50);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="grid justify-items-center gap-4">
      <Button onClick={() => setOpen(true)} icon={<SettingsIcon />}>Monitor settings</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Monitor settings"
        actions={<>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setOpen(false);
                setStatus(`Saved ${formatDb(level)} and ${formatQuality(blend)} input for the headphones.`);
              }}
            >
              Save settings
            </Button>
          </>}
      >
        Applies to both headphone outputs.
        <div className="grid gap-6">
          <Slider
            range={{ min: -24, max: 12, step: 1, minLabel: "Quieter", maxLabel: "Louder" }}
            label="Monitor level"
            value={level}
            onValueChange={setLevel}
            format={formatDb}
          />
          <Slider
            range={{ min: 0, max: 100, step: 5, minLabel: "All playback", maxLabel: "All input" }}
            label="Input and playback"
            value={blend}
            onValueChange={setBlend}
            format={formatQuality}
          />
        </div>
      </Dialog>
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {status}
      </p>
    </div>
  );
}

/** The same sheet, forced to the phone path so a desktop can preview it. A real phone needs no wrapper. */
function MonitorPhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <MonitorSheetDemo />
    </DeviceProvider>
  );
}

/* ---------- Flat's own (plans/024, phase 3): how large a post's words are ---------- */

const formatPx = (v: number) => `${v} px`;

function TextSizeDemo() {
  const [size, setSize] = useState(18);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Slider
        label="Text size"
        range={{ min: 14, max: 22, step: 1, minLabel: "Smaller", maxLabel: "Larger" }}
        value={size}
        onValueChange={(v) => {
          setSize(v);
          setSaved(`Set ${formatPx(v)} for your site.`);
        }}
        format={formatPx}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          disabled={size === 18}
          onClick={() => {
            setSize(18);
            setSaved(`Saved ${formatPx(18)} for your site.`);
          }}
        >
          Reset to 18 px
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </div>
  );
}

/* ---------- Heat's own (proposals/heat.md): turbo boost and rear downforce tuning ---------- */

const formatBar = (v: number) => `${v.toFixed(1)} bar`;

function TurboBoostDemo() {
  const [boost, setBoost] = useState(1.4);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Slider
        label="Turbo boost"
        range={{ min: 0.6, max: 2.2, step: 0.1, minLabel: "Early spool", maxLabel: "Peak boost" }}
        value={boost}
        onValueChange={(v) => {
          setBoost(v);
          setSaved(`Set ${formatBar(v)} to street tune.`);
        }}
        format={formatBar}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          disabled={boost === 1.4}
          onClick={() => {
            setBoost(1.4);
            setSaved(`Saved ${formatBar(1.4)} to street tune.`);
          }}
        >
          Reset to 1.4 bar
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </div>
  );
}

function DownforceFormDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const downforce = new FormData(e.currentTarget).get("downforce");
        setStatus(`Saved Camden Beach setup. The form sent downforce=${downforce}.`);
      }}
    >
      <Slider
        name="downforce"
        label="Rear downforce"
        range={{ min: 40, max: 100, step: 5, minLabel: "Top speed", maxLabel: "Corner grip" }}
        defaultValue={70}
        format={formatQuality}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Save setup
        </Button>
        <p role="status" className="min-h-10 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

/* ---------- Rack's own (proposals/rack.md): mixer track fader and reverb send ---------- */

const formatRackDb = (v: number) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v).toFixed(1)} dB`;

function TrackFaderDemo() {
  const [gain, setGain] = useState(-3);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Slider
        label="Drums · Track gain"
        range={{ min: -24, max: 6, step: 0.5, minLabel: "−24 dB", maxLabel: "+6 dB" }}
        value={gain}
        onValueChange={(v) => {
          setGain(v);
          setSaved(`Set Drums gain to ${formatRackDb(v)}.`);
        }}
        format={formatRackDb}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          disabled={gain === 0}
          onClick={() => {
            setGain(0);
            setSaved("Reset Drums gain to 0.0 dB unity.");
          }}
        >
          Unity 0.0 dB
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </div>
  );
}

function SendMixFormDemo() {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const send = new FormData(e.currentTarget).get("send");
        setStatus(`Printed Keys stem with Dub Echo send=${send}%.`);
      }}
    >
      <Slider
        name="send"
        label="Send A · Dub Echo"
        range={{ min: 0, max: 100, step: 5, minLabel: "Dry", maxLabel: "Wet" }}
        defaultValue={35}
        format={formatQuality}
      />
      <div className="grid gap-3">
        <Button type="submit" className="justify-self-start">
          Bounce stem
        </Button>
        <p role="status" className="min-h-10 text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

/* ---------- Press's own (plans/024, Press): canary traffic split ---------- */

function CanaryTrafficDemo() {
  const [pct, setPct] = useState(25);
  const [note, setNote] = useState("25% of harbor.app traffic routed to 4f9c2e1.");

  return (
    <div className="grid w-full max-w-md gap-3">
      <Slider
        label="Canary traffic"
        range={{ min: 0, max: 100, step: 5 }}
        value={pct}
        format={(v) => `${v}%`}
        onValueChange={(v) => {
          setPct(v);
          setNote(`${v}% of harbor.app traffic routed to 4f9c2e1.`);
        }}
      />
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {note}
      </p>
    </div>
  );
}

export default function SliderPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Animation speed"
        tier="responsive"
        code="SpeedDemo"
        byWorld={{
          matte: {
            demo: <SpeedDemo />,
            caption:
              "Take the slab and pull: it follows your hand 1:1 and grows with the value. Press the tray, or use an arrow key, and its edge moves at once. The label row says 1.0x, and a screen reader says the same. The note follows every move, from onValueChange.",
          },
          press: {
            demo: <CanaryTrafficDemo />,
            title: "Canary traffic",
            code: "CanaryTrafficDemo",
            caption:
              "Route production traffic to 4f9c2e1 in 5% steps. Press's cap rides inside a cut-in slot.",
          },
          flat: {
            demo: <TextSizeDemo />,
            title: "Text size",
            code: "TextSizeDemo",
            caption:
              "How large the words of a post are, from 14 px to 22 px. Take the bead and push: it follows your hand 1:1, and the track fills up to it. Press the track and the bead goes there on the responsive spring; an arrow key moves it at once. The value is the loud thing: 18 px sits in ink at the end of the label's line, with the label in grey, and a screen reader says the same. The note under it follows every move, from onValueChange.",
          },
          device: {
            demo: <MonitorLevelDemo />,
            title: "Monitor level",
            code: "MonitorLevelDemo",
            caption:
              "How loud the headphones play, from −24 dB to +12 dB. Take the cap and push: it follows your hand 1:1 along the slot, and the slot lights in the ink up to it. Press the slot and the cap goes there on the responsive spring, as it does on the arrow keys. The label row says the level with a true minus, and a screen reader says the same. The note follows every move, from onValueChange.",
          },
          rack: {
            demo: <TrackFaderDemo />,
            title: "Track gain",
            code: "TrackFaderDemo",
            caption:
              "Under Rack, the slider is a flat filled value bar inside a 1px outline: drag anywhere along the bar to set gain on the frame.",
          },
          heat: {
            demo: <TurboBoostDemo />,
            title: "Turbo boost",
            code: "TurboBoostDemo",
            caption:
              "Sixteen crisp dashes in a flat square channel, lighting amber up to the boost pressure. Drag along the channel or step with arrow keys; amber corner brackets snap onto the channel while held or focused.",
          },
        }}
        caption="Take the cap and push: it follows your hand 1:1, sinks half a pixel and its cast tightens, and pushed fast it leans into the move. Press the slot and the cap goes there on the responsive spring, as it does on the arrow keys. The label row says 1.0x, and a screen reader says the same. The note follows every move, from onValueChange."
      >
        <SpeedDemo />
      </Stage>

      <Stage
        title="In a form"
        tier="instant"
        code="QualityDemo"
        byWorld={{
          matte: {
            demo: <QualityDemo />,
            caption:
              "The slab steps in fives, snaps as you drag, and sends its name and value with the form, like a native field. Press Export to see what was sent.",
          },
          device: {
            demo: <BitrateDemo />,
            code: "BitrateDemo",
            caption: "The slider steps by 32 kbps, snaps as you drag, and sends its name and value with the form, like a native field. Press Export to see what was sent.",
          },
          rack: {
            demo: <SendMixFormDemo />,
            code: "SendMixFormDemo",
            caption: "Steps in 5% increments across Rack's value bar and posts the Return A send level with the stem bounce form.",
          },
          heat: {
            demo: <DownforceFormDemo />,
            code: "DownforceFormDemo",
            caption: "Steps in fives across the 16-dash channel and posts downforce with the setup form like a native control.",
          },
        }}
        caption="The slider steps in fives, snaps as you drag, and sends its name and value with the form, like a native field. Press Export to see what was sent."
      >
        <QualityDemo />
      </Stage>

      <Stage
        title="Builds by time"
        tier="instant"
        size="lg"
        code="BuildsDemo"
        byWorld={{
          matte: {
            demo: <BuildsDemo />,
            caption:
              "A slab between two grips. Take either grip, or focus one and use the arrow keys. The count and the table follow at once. The ends never cross and stay one step apart. The value reads 20s to 80s, in words, and each end tells a screen reader its own value.",
          },
          device: {
            demo: <TakeLengthDemo />,
            title: "Takes by length",
            code: "TakeLengthDemo",
            caption:
              "Two caps in one slot, the fill between them. Take either cap, or focus one and use the arrow keys. The count and the table follow at once. The ends never cross and stay one step apart. The value reads 20 s to 80 s, and each end tells a screen reader its own value. A screen reader hears how many takes match once per key press or released drag, not on every move.",
          },
        }}
        caption="Two caps in one slot, the fill between them. Take either cap, or focus one and use the arrow keys. The count and the table follow at once. The ends never cross and stay one step apart. The value reads 20s to 80s, in words, and each end tells a screen reader its own value. A screen reader hears how many builds match once per key press or released drag, not on every move."
      >
        <BuildsDemo />
      </Stage>

      <Stage
        title="A price in a form"
        tier="instant"
        code="PriceDemo"
        byWorld={{
          device: {
            demo: <LoopRegionDemo />,
            title: "A loop in a form",
            code: "LoopRegionDemo",
            caption:
              "In a form, both ends send their value under one name, so the form holds loop twice, from first. The ends read the recorder's clock and stay one step apart. Press Loop take to see what was sent.",
          },
        }}
        caption="In a form, both ends send their value under one name, so the form holds price twice, from first. This one stays one step apart. Press Show templates to see what was sent."
      >
        <PriceDemo />
      </Stage>

      <Stage
        title="Disabled"
        tier="instant"
        code="DisabledDemo"
        byWorld={{
          matte: {
            demo: <DisabledDemo />,
            caption:
              "A disabled slider lies flat: the slab takes the tray's quiet grey with a hairline and its grip fades, and the value stays readable. A range does the same. Tab skips it.",
          },
          flat: {
            demo: <DisabledDemo />,
            code: "DisabledDemo",
            caption: "A disabled slider has nothing to push: the track goes to the light grey, the fill to a faint ink, and the value stays readable. A range does the same. Tab skips it.",
          },
          device: { demo: <RecorderDisabledDemo />, code: "RecorderDisabledDemo" },
        }}
        caption="The disabled slider lies flat, with nothing to push: the plate and the cap go to surface-2 with hairlines, the slot to surface-3, and the value stays readable. A range does the same. Tab skips it."
      >
        <DisabledDemo />
      </Stage>

      <Stage
        title="In a phone sheet"
        tier="instant"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhoneDemo />,
            caption:
              "Open the sheet and push a slab sideways: only the slab moves. A drag that starts on a slider never moves the sheet, and a vertical swipe on it still scrolls the sheet's body. The tray is 44px tall, so a finger finds it.",
          },
          device: { demo: <MonitorPhoneDemo />, code: "MonitorPhoneDemo" } }}
        size="lg"
        caption="Open the sheet and push a cap sideways: only the cap moves. A drag that starts on a slider never moves the sheet, and a vertical swipe on it still scrolls the sheet's body. The plate is 44px tall, so a finger finds it."
      >
        <PhoneDemo />
      </Stage>

      <TryIt of="Slider" component={Slider} props={{ label: "Animation speed", defaultValue: 40, range: { minLabel: "Slower", maxLabel: "Faster" } }} />
    </Page>
  );
}
