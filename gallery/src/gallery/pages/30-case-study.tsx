import { CaseStudy } from "@/blocks/case-study";
import { useMaterial } from "@/motion";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";
import { CASE_PICTURES, PROJECT_PICTURES } from "../screen-pictures";
import { CodeBlock } from "../docs/code-block";

export const meta: PageMeta = {
  id: "case-study",
  title: "Case study",
  lede: "One project, told as a page.",
  order: 30.97,
  group: "Blocks",
  verbs: ["press", "drag", "open"],
  summary:
    "One project told as a page: where it sits, the title in two inks, a wide hero image, the facts in a row, the story with its labels in a narrow left column, the series in a carousel, the details in a grid and the next project as one linked card. Every image opens the lightbox on itself and the lightbox runs through them all in page order; the carousel follows it, so closing lands on the right slide. Opening the lightbox is the page's one expressive moment.",
  summaryByWorld: {
    matte: "One project told as a page, the work first: a large picture, the title with its two lines beside it, the other pictures on an uneven grid, then the story, the facts and the next project in plain type. Every picture opens the lightbox on itself.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "case-study",
};

export const usage = `import { CaseStudy } from "@/components/matter-blocks/case-study";

<CaseStudy />`;

/* Matte's page keeps its own margin, so its picture can reach the frame. */
function DesktopDemo() {
  return (
    <AppFrame label="Case study, desktop" bare={useMaterial() === "matte"}>
      <CaseStudy pictures={CASE_PICTURES} nextPicture={PROJECT_PICTURES.halo} />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Case study, phone" phone bare={useMaterial() === "matte"}>
      <CaseStudy pictures={CASE_PICTURES} nextPicture={PROJECT_PICTURES.halo} />
    </AppFrame>
  );
}

export default function CaseStudyPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="expressive"
        size="lg"
        align="start"
        code="DesktopDemo"
        byWorld={{
          matte: {
            demo: <DesktopDemo />,
            caption: "Scroll the page. The first picture loads at once and the others as they near. Press any picture: the lightbox opens on it and runs through them all, and closing returns to it.",
          },
        }}
        caption="Scroll the page. The hero loads at once and every other image waits until it is near; each frame keeps its shape, so nothing jumps. The story's labels sit in a narrow left column with the text at a reading measure beside them. Press any image: the lightbox opens on it and runs through every image on the page in order. Move through the series there and the carousel follows behind, so closing lands on that slide with focus on it."
      >
        <DesktopDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="expressive"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhoneDemo />,
            caption: "One column, the pictures turning tall and wide. In the lightbox a finger swipes between them.",
          },
        }}
        caption="One column. The facts go two by two, the labels sit above their text, the carousel shows one image and a peek, and the upright details stack. In the lightbox a finger swipes between images, and Previous and Next move under the caption."
      >
        <PhoneDemo />
      </Stage>
      <div className="part-doc-sections">
        <section aria-labelledby="usage" className="grid content-start gap-4">
          <h2 id="usage" className="scroll-mt-24">Usage</h2>
          <CodeBlock code={usage} label="Usage code" className="doc-example" />
        </section>
      </div>
    </Page>
  );
}
