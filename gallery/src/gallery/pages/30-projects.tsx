import { Projects } from "@/blocks/projects";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, useReplay, type PageMeta } from "../kit";
import { PROJECT_PICTURES } from "../screen-pictures";
import { CodeBlock } from "../docs/code-block";

export const meta: PageMeta = {
  id: "projects",
  title: "Projects",
  lede: "A studio's projects, as rows or cards.",
  ledeByWorld: { matte: "Every project in one list, with its picture." },
  order: 30.6,
  group: "Blocks",
  verbs: ["select", "type", "press"],
  summary:
    "A studio's projects as one screen: a title with the count, one toolbar with the status filters, a search and a list or grid switch, then the rows or the cards. The last row makes a new project from its name. Every empty result says why and offers the way back.",
  summaryByWorld: {
    matte: "A studio's projects as one quiet page: the count in words over how many are live, search behind its icon, New project as the one accent button, and one list with a picture, a name, a client and a status on each row. Select, under the list, archives several at once, with Undo.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "projects",
};

export const usage = `import { Projects } from "@/components/matter-blocks/projects";

<Projects />`;

function DesktopDemo() {
  return (
    <AppFrame label="Projects, desktop" window>
      <Projects pictures={PROJECT_PICTURES} />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Projects, phone" phone window>
      <Projects pictures={PROJECT_PICTURES} />
    </AppFrame>
  );
}

export default function ProjectsPage() {
  const [desktop, replay] = useReplay();
  return (
    <Page meta={meta}>
      <Toaster>
      <Stage
        title="Desktop"
        tier="expressive"
        size="lg"
        align="start"
        code="DesktopDemo"
        byWorld={{
          matte: {
            demo: <DesktopDemo />,
            caption:
              "Press the magnifier and the search field opens beside it; the count follows what it finds, and Escape closes it. New project opens a field as the last row. Select, under the list, puts a box on each row; Archive is undone from the toast.",
          },
        }}
        onReplay={replay}
        caption="The rows arrive in one cascade, the view's expressive moment, and filtering after that is instant. Pick a status, type in the search, or switch to Grid: the cards take the same filter and let you select several. Search for something that is not there and the empty state offers to clear it. The row under the list makes a draft from a name and shows everything, so it never lands hidden behind a filter."
      >
        <DesktopDemo key={desktop} />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhoneDemo />,
            caption: "The same list. New project says New, and the search field opens on a line of its own under the count.",
          },
        }}
        caption="The same screen in one column. The toolbar wraps: the filters first, then the search across the full width with the view switch beside it. Each row keeps the name and the status, and drops the client's line under it before it would crowd them."
      >
        <PhoneDemo />
      </Stage>
      </Toaster>
      <div className="part-doc-sections">
        <section aria-labelledby="usage" className="grid content-start gap-4">
          <h2 id="usage" className="scroll-mt-24">Usage</h2>
          <CodeBlock code={usage} label="Usage code" className="doc-example" />
        </section>
      </div>
    </Page>
  );
}
