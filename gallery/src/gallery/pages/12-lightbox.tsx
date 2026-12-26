import { useState } from "react";
import { Lightbox, type LightboxItem } from "@/components/lightbox";
import { Media } from "@/components/media";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BLUE_HOUR, BUDS, SERIES, TIDE_WIDE } from "../plates";

export const meta: PageMeta = {
  id: "lightbox",
  title: "Lightbox",
  lede: "One image of a set, at the size of the screen.",
  order: 5.08,
  group: "Overlays",
  verbs: ["open", "drag", "press"],
  summary:
    "One image of a set at the size of the screen, on the canvas, with the rest a key or a swipe away. Opening is the view's expressive moment, as a dialog's: the image rises by the travel token and settles from 0.98. Moving to the next image is a short fade on the responsive tier, and on a touch screen a finger swipes it away one to one.",
  tiers: ["instant", "responsive", "expressive"],
};

export const docs: PageDocs = {
  components: ["lightbox", "media"],
  exports: ["Lightbox", "Media"],
  usage: `import { useState } from "react";
import { Lightbox } from "@/components/lightbox";
import { Media } from "@/components/media";

const pictures = [
  { src: "https://matterui.dev/plates/dusk-tide-1920.webp", alt: "A dusk tide in warm colors", caption: "Dusk tide" },
  { src: "https://matterui.dev/plates/open-water-1920.webp", alt: "Open water under a wide sky", caption: "Open water" },
];
const [open, setOpen] = useState<number | null>(null);

// Each image opens the lightbox on itself.
{pictures.map((p, i) => (
  <Media key={p.src} src={p.src} alt={p.alt} ratio="1/1" onOpen={() => setOpen(i)} />
))}

// width and height, when you have them, give each frame its shape before the image loads.
<Lightbox label="Atlas, landscapes" items={pictures} index={open} onIndexChange={setOpen} />`,
  use: [
    "Images people want to see larger than the page shows them: paintings in a portfolio, screenshots in a case study.",
    "A set to look through one by one, opened from a grid of thumbnails or a carousel.",
  ],
  skip: [
    "A form or a decision. That is a Dialog.",
    "One image that is already shown large. Opening it again adds a step and nothing to see.",
    "Images that must be read side by side, such as a before and after. Lay them out in the page.",
  ],
  keyboard: [
    [["ArrowRight", "ArrowLeft"], "The next or the previous image."],
    [["Home", "End"], "The first or the last image."],
    [["Escape"], "Closes it, and focus goes back to the image that opened it, or to returnFocus."],
    [["Tab"], "Moves between Close, Previous and Next. Focus stays inside until it closes."],
  ],
  a11y: [
    "A modal dialog named by the label, with focus held inside and the page behind it held still.",
    "Focus lands on the panel when it opens, so the arrow keys work at once, and goes back to what opened it when it closes.",
    "Each image is named by its alt text, and its caption is shown under it.",
    "Moving says \"Image 4 of 12\" once in a polite status.",
    "A swipe is never the only way: Previous, Next and Close are always there, 44px on a touch screen.",
    "Under reduced motion it opens, moves and closes without movement, and a swipe still follows the finger.",
  ],
};

const PICTURES: LightboxItem[] = SERIES.map(({ src, srcSet, alt, name, width, height }) => ({ src, srcSet, alt, caption: `${name}, 2026`, width, height }));

function GridDemo() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul aria-label="Field studies" className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">
        {PICTURES.map((picture, i) => (
          <li key={picture.alt}>
            <Media src={picture.src} srcSet={picture.srcSet} sizes="(min-width: 40rem) 16rem, 50vw" alt={picture.alt} ratio="1/1" onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      <Lightbox label="Field studies" items={PICTURES} index={open} onIndexChange={setOpen} />
    </>
  );
}

/* Tall and wide in one set, with no width and height given: each frame takes its image's own shape once it loads. */
const MIXED: LightboxItem[] = [BUDS, TIDE_WIDE, BLUE_HOUR].map(({ src, srcSet, alt, name }) => ({ src, srcSet, alt, caption: `${name}, 2026` }));

function ShapesDemo() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul aria-label="Field studies, mixed shapes" className="flex w-full max-w-3xl flex-wrap items-end justify-center gap-4">
        {MIXED.map((picture, i) => (
          <li key={picture.alt} className={i === 1 ? "w-full sm:w-72" : "w-32 sm:w-40"}>
            <Media src={picture.src} srcSet={picture.srcSet} sizes={i === 1 ? "(min-width: 40rem) 18rem, 100vw" : "10rem"} alt={picture.alt} ratio="auto" onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      <Lightbox label="Field studies, mixed shapes" items={MIXED} index={open} onIndexChange={setOpen} tier="responsive" />
    </>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a series as a reader sees it on the site ---------- */

const SPRING: LightboxItem[] = SERIES.map(({ src, srcSet, alt, name, width, height }, i) => ({ src, srcSet, alt, caption: `${name}, spring series, ${i + 1} of ${SERIES.length}`, width, height }));

function SpringGridDemo() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul aria-label="Spring series" className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">
        {SPRING.map((picture, i) => (
          <li key={picture.alt}>
            <Media src={picture.src} srcSet={picture.srcSet} sizes="(min-width: 40rem) 16rem, 50vw" alt={picture.alt} ratio="1/1" onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      <Lightbox label="Spring series" items={SPRING} index={open} onIndexChange={setOpen} />
    </>
  );
}

export default function LightboxPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A set of images"
        tier="expressive"
        code="GridDemo"
        byWorld={{ flat: { demo: <SpringGridDemo />, title: "A series on the site", code: "SpringGridDemo" } }}
        caption="Press an image. It rises by the travel token and settles from 0.98 on the expressive tier, on the canvas at 97%, so the page behind is a trace and the image is the only surface. Use the arrow keys, Previous and Next, or on a phone swipe it; the next one fades in from the side it comes from on the responsive tier. Esc, Close or a click around the image closes it, and focus goes back to the one you pressed."
      >
        <GridDemo />
      </Stage>

      <Stage
        title="Images of their own shape"
        tier="responsive"
        code="ShapesDemo"
        caption="Upright, wide and square in one set. Each is as large as the screen allows at its own shape, and the frame keeps the hairline and the surface radius. These pass no width and height, so each frame takes its shape when the image loads; pass them when you know them and the frame has it from the start. This set opens on the responsive tier, as it would where the view has already had its moment."
      >
        <ShapesDemo />
      </Stage>
    </Page>
  );
}
