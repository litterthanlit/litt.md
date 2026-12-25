import { useMaterial } from "@/motion";
import { XCircleIcon } from "@/components/icons";
import { useState, type FormEvent } from "react";
import { FieldErrorWords } from "@/components/input";
import { Button } from "@/components/button";
import { ColorPanel, ColorPicker, describeColor, getContrastInk, type ColorSwatch } from "@/components/color-picker";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "color-picker",
  title: "Color picker",
  lede: "The color itself leads: a square of shade, a thin hue line and the hex.",
  order: 2.4,
  group: "Inputs",
  verbs: ["drag", "type"],
  summary:
    "A square of shade over a thin hue line, then the color and its hex, then your swatches. Dragging changes the color live. ColorPicker is the field that opens it, a chip and the hex; ColorPanel is the same thing laid in the page.",
  tiers: ["responsive"],
};

export const docs: PageDocs = {
  components: ["color-picker"],
  exports: ["ColorPicker", "ColorPanel", "describeColor", "getContrastInk"],
  usage: `import { ColorPicker, ColorPanel, getContrastInk } from "@/components/color-picker";

// A field in a form. A form gets the hex under name.
const [brand, setBrand] = useState<string | null>(null);
<ColorPicker
  label="Brand color"
  name="brand"
  value={brand}
  onValueChange={setBrand}
  swatches={palette} // [{ label: "Atelier blue", value: hex }, …]
/>

// The panel on its own, in the page.
<ColorPanel label="Cover color" value={cover} onValueChange={setCover} />

// Text on the user's color: black or white, whichever reads.
<div style={{ backgroundColor: brand, color: getContrastInk(brand) }}>Atelier Nord</div>`,
  use: [
    "A color that belongs to the person's content, not to the interface: a brand color, a project's cover, a label they made.",
    "People should feel their way to a color and also be able to paste one. The hex field takes three or six digits, with or without the hash.",
    "A palette they already have. Pass swatches so the brand's colors are one press away.",
  ],
  skip: [
    "Colors of the interface itself. Matter UI's colors live in tokens.css; a theme switch is Segmented.",
    "A few named choices, such as the five data hues. Use Segmented or Select with the names.",
    "A color with transparency, or an exact value in another space such as OKLCH or CMYK. This picks opaque hex.",
  ],
  keyboard: [
    [["Enter", "Space"], "On the field: opens the panel with focus on the square."],
    [["←", "→"], "On the square: less or more saturation, by 1%. On the hue: one degree."],
    [["↑", "↓"], "On the square: more or less brightness, by 1%. On the hue: one degree."],
    [["Shift + arrow"], "Moves ten steps."],
    [["Page Up", "Page Down"], "On the square: brightness up or down by 10%."],
    [["Home", "End"], "On the square: no saturation or full. On the hue: either end of the line."],
    [["Tab"], "Moves from the square to the hue, the hex and the swatches."],
    [["Enter"], "On the hex: applies three digits. Six apply as you type."],
    [["Esc"], "Closes the panel, keeps the color and returns focus to the field."],
  ],
  a11y: [
    "The square is two visually hidden range inputs, Saturation and Brightness. Saturation is in the tab order; Brightness is skipped by Tab and still reachable by a screen reader.",
    "Every input's aria-valuetext says the color in words and as hex, such as \"Saturation 64%, Dark blue, #1f3a8a\", so the color is heard, not only seen.",
    "The swatches are native radios named by their label and hex, so the arrow keys move between them and the chosen one is announced. It is ringed in ink.",
    "The field is a button with aria-haspopup=\"dialog\", named by its label and the color in words, or \"No colour\". aria-invalid and aria-describedby go on it, for an error you write.",
    "A partly typed hex changes nothing, and leaving the field puts the last color back.",
    "A handle shows a focus ring when its input has keyboard focus. A press moves it without the ring.",
  ],
};

/* The swatches and starting colors are the person's data, so they are written as hex. matter-allow on each line says so. */
const BRAND: ColorSwatch[] = [
  { label: "Atelier blue", value: "#2f5bd3" }, // matter-allow: user data, a brand palette
  { label: "Nord teal", value: "#1d5c5a" }, // matter-allow: user data
  { label: "Clay", value: "#c2643f" }, // matter-allow: user data
  { label: "Ochre", value: "#d9a441" }, // matter-allow: user data
  { label: "Moss", value: "#5b7a3a" }, // matter-allow: user data
  { label: "Plum", value: "#6b3d6e" }, // matter-allow: user data
  { label: "Studio ink", value: "#1c1b19" }, // matter-allow: user data
  { label: "Paper", value: "#f4efe6" }, // matter-allow: user data
];

/** Track colours, clear of the recorder's red, orange and blue: those are its signals (Device's colour rule). */
const TRACKS: ColorSwatch[] = [
  { label: "Teal", value: "#1d5c5a" }, // matter-allow: user data, a track's colour
  { label: "Moss", value: "#5b7a3a" }, // matter-allow: user data
  { label: "Ochre", value: "#d9a441" }, // matter-allow: user data
  { label: "Plum", value: "#6b3d6e" }, // matter-allow: user data
  { label: "Sage", value: "#8fa58a" }, // matter-allow: user data
  { label: "Sand", value: "#c9b48a" }, // matter-allow: user data
  { label: "Graphite", value: "#3a3a3c" }, // matter-allow: user data
  { label: "Chalk", value: "#ece9e2" }, // matter-allow: user data
];

/* ---------------------------------------------------------- a field in a form */

/** What the colour paints: a strip with ink picked to read on it. */
function Strip({ colour, name, detail }: { colour: string; name: string; detail: string }) {
  return (
    <div
      role="img"
      aria-label={`${name} in ${describeColor(colour).toLowerCase()}`}
      className="flex h-12 items-center justify-between gap-3 rounded-surface px-4 text-small shadow-[inset_0_0_0_1px_var(--line)]"
      style={{ backgroundColor: colour, color: getContrastInk(colour) }}
    >
      <span className="truncate font-title">{name}</span>
      <span className="truncate">{detail}</span>
    </div>
  );
}

type FieldDemoProps = { label: string; swatches: ColorSwatch[]; start: string; save: string; name: string; detail: string };

function ColorForm({ label, swatches, start, save, name, detail }: FieldDemoProps) {
  const [colour, setColour] = useState<string | null>(start);
  const [sent, setSent] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(`Saved ${String(new FormData(e.currentTarget).get("colour")).toUpperCase()}.`);
  };
  return (
    <form onSubmit={submit} className="grid w-full max-w-xs grid-cols-[minmax(0,1fr)] gap-6">
      <ColorPicker
        label={label}
        name="colour"
        value={colour}
        onValueChange={(hex) => {
          setColour(hex);
          setSent("");
        }}
        swatches={swatches}
      />
      {colour && <Strip colour={colour} name={name} detail={detail} />}
      <div className="grid gap-2">
        <Button variant="primary" type="submit" className="w-full">
          {save}
        </Button>
        <p role="status" className="min-h-5 text-caption font-normal text-fg-subtle">
          {sent}
        </p>
      </div>
    </form>
  );
}

/** The field and the one thing it paints. */
function ColorField({ label, swatches, start, name, detail }: Omit<FieldDemoProps, "save">) {
  const [colour, setColour] = useState<string | null>(start);
  return (
    <div className="grid w-full max-w-xs grid-cols-[minmax(0,1fr)] gap-6">
      <ColorPicker label={label} value={colour} onValueChange={setColour} swatches={swatches} />
      {colour && <Strip colour={colour} name={name} detail={detail} />}
    </div>
  );
}

function BrandColorDemo() {
  return <ColorField label="Brand color" swatches={BRAND} start={BRAND[0]!.value} name="Atelier Nord" detail="Work · Studio · Contact" />;
}

function TrackColourDemo() {
  return <ColorField label="Track colour" swatches={TRACKS} start={TRACKS[0]!.value} name="CH 1 · Dialogue" detail="take_04" />;
}

function ThemeFormDemo() {
  return <ColorForm label="Brand color" swatches={BRAND} start={BRAND[0]!.value} save="Save theme" name="Atelier Nord" detail="Work · Studio · Contact" />;
}

function TrackFormDemo() {
  return <ColorForm label="Track colour" swatches={TRACKS} start={TRACKS[0]!.value} save="Save colour" name="CH 1 · Dialogue" detail="take_04" />;
}

/* ---------------------------------------------------------- the panel on its own */

function CoverDemo({ label, swatches, start, title, detail }: { label: string; swatches: ColorSwatch[]; start: string; title: string; detail: string }) {
  const [cover, setCover] = useState(start);
  return (
    <div className="flex w-full max-w-xl flex-wrap items-start gap-8">
      <ColorPanel label={label} className="w-64" value={cover} onValueChange={setCover} swatches={swatches} />
      <div className="grid min-w-[min(12rem,100%)] flex-1 content-start gap-3">
        <div
          role="img"
          aria-label={`${title} cover in ${describeColor(cover).toLowerCase()}`}
          className="grid aspect-4/3 place-items-end rounded-surface p-4 shadow-[inset_0_0_0_1px_var(--line)]"
          style={{ backgroundColor: cover, color: getContrastInk(cover) }}
        >
          <span className="text-h4">{title}</span>
        </div>
        <p className="text-small text-fg-muted">{detail}</p>
      </div>
    </div>
  );
}

function ProjectCoverDemo() {
  return <CoverDemo label="Cover color" swatches={BRAND.slice(0, 5)} start={BRAND[1]!.value} title="Gallery identity" detail="Halden Gallery · wordmark, grid and color" />;
}

function ExportCoverDemo() {
  return <CoverDemo label="Cover colour" swatches={TRACKS.slice(0, 5)} start={TRACKS[1]!.value} title="Valley, dawn chorus" detail="Field recordings, volume 2 · 14 takes" />;
}

/* ---------------------------------------------------------- no colour, and disabled */

function StatesDemo() {
  const [label, setLabel] = useState<string | null>(null);
  const press = useMaterial() === "press";
  return (
    <div className="grid w-full max-w-xs gap-6">
      <div className="grid gap-2">
        <ColorPicker label="Label color" value={label} onValueChange={setLabel} swatches={BRAND.slice(0, 5)} aria-invalid={!label} aria-describedby="label-color-note" />
        {/* status-ok: field error */}
        <p id="label-color-note" className={"text-small " + (label ? "text-fg-subtle" : press ? "flex items-center gap-2 text-danger" : "text-danger")}>
          {press && !label && <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />}
          {label ? "Shown on every card for this client." : <FieldErrorWords>Choose a color for the client's label.</FieldErrorWords>}
        </p>
      </div>
      <div className="grid gap-2">
        <ColorPicker label="Client color" defaultValue={BRAND[2]!.value} disabled aria-describedby="client-color-note" />
        <p id="client-color-note" className="text-small text-fg-subtle">
          Set by Marlow Labs. Ask them to change it.
        </p>
      </div>
    </div>
  );
}

/* ---------- the overview's tile ---------- */

/* The panel is the part, so the tile is the panel. It starts on Nord teal, so the wall's one cobalt stays the Button tile's. */
function PanelTile({ swatches }: { swatches: ColorSwatch[] }) {
  const [colour, setColour] = useState(swatches[1]!.value);
  return <ColorPanel label="Cover color" className="w-full max-w-xs" value={colour} onValueChange={setColour} swatches={swatches.slice(0, 5)} />;
}

export default function ColorPickerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<PanelTile swatches={BRAND} />} tileByWorld={{ device: <PanelTile swatches={TRACKS} /> }}>
      <Stage
        title="A brand color for a site"
        tier="responsive"
        size="lg"
        code="BrandColorDemo"
        caption={"The field holds a chip of the color and its hex. Press it and the panel opens in a popover, a sheet on a phone. Drag the square or the hue line and the strip under the field changes at once."}
        byWorld={{
          device: {
            demo: <TrackColourDemo />,
            title: "A track's colour on the screen",
            code: "TrackColourDemo",
            caption: "A recorder colours each channel so you can tell them apart. Press the field, then drag the square or the hue line, and channel 1's strip changes at once. The swatches keep clear of red, orange and blue, the recorder's own signals.",
          },
        }}
      >
        <BrandColorDemo />
      </Stage>

      <Stage
        title="In a form"
        tier="responsive"
        code="ThemeFormDemo"
        byWorld={{ device: { demo: <TrackFormDemo />, code: "TrackFormDemo" } }}
        caption="Pass name and the form sends the color's hex."
      >
        <ThemeFormDemo />
      </Stage>

      <Stage
        title="The panel on its own"
        tier="responsive"
        code="ProjectCoverDemo"
        byWorld={{ device: { demo: <ExportCoverDemo />, title: "An export's cover", code: "ExportCoverDemo" } }}
        caption={"Laid in the page beside what it colors. Tab to the square, then the arrows move the handle and Shift makes them ten steps. Type six digits and they apply at once."}
      >
        <ProjectCoverDemo />
      </Stage>

      <Stage
        title="Empty, and disabled"
        tier="responsive"
        code="StatesDemo"
        caption={"With no color the field says so in grey. An error is yours to write under the field, and it is read with the field."}
      >
        <StatesDemo />
      </Stage>
    </Page>
  );
}
