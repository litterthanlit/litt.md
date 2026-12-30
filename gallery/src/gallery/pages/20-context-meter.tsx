import { useState } from "react";
import { ContextMeter, type ContextSource } from "@/components/context-meter";
import { useMaterial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "context-meter",
  title: "Context meter",
  lede: "How full the context is, and what filled it.",
  order: 0.505,
  group: "Agents",
  verbs: ["press", "watch"],
  summary:
    "How full the context window is, and what filled it. The percent is the one figure, and what fills the window is listed in grey words under it. Past 90% it says Nearly full beside an amber triangle. Compact shows on hover or focus when you pass onCompact.",
  summaryByWorld: {
    rack: "How full the context window is, and what filled it. The percent is the one figure, over a row of clips with a colour for each part, and each name stands beside its colour's square. Past 90% it says Nearly full beside an amber triangle.",
    matte:
      "How full the context window is, and what filled it. The percent is the one figure, over a bar of colored blocks, with each part's name and share under it. Past 90% it says Nearly full beside an amber triangle.",
  },
  tiers: ["instant"],
  movesByWorld: {
    matte:
      "The block you point at comes up 8px on the responsive spring, and the percent turns to its share, digit by digit. When the sources change the blocks press together or spread on the expressive spring. An arrow key changes both at once, and so does reduced motion.",
  },
  mechanism:
    "The percent and the words change in place as tokens arrive, with no entrance. You pass the sources, so it never changes on its own.",
};

export const docs: PageDocs = {
  components: ["context-meter"],
  exports: ["ContextMeter"],
  usage: `import { ContextMeter } from "@/components/context-meter";

<ContextMeter
  limit={1000000}
  sources={[
    { name: "Files", tokens: 380000 },
    { name: "Conversation", tokens: 200000 },
  ]}
  onCompact={() => console.log("compact")}
/>`,
  use: ["An agent or a crew sharing one context window, where what filled it explains what to drop."],
  skip: ["Monthly spend or a plan's quota. Use Allowance in the Usage block.", "Progress on a finite task. Use Progress."],
  keyboard: [[["Tab"], "Reaches Compact, which appears when it has focus."]],
  keyboardByWorld: {
    matte: [
      [["Tab"], "Reaches the names, then Compact, which appears when it has focus."],
      [["ArrowLeft", "ArrowRight"], "Moves through the parts. The figure becomes that part's share."],
      [["Home", "End"], "The first and the last part."],
      [["Escape"], "The whole again."],
    ],
  },
  a11yByWorld: {
    matte: [
      "The names are a list with one Tab stop, and each is read with its share (\"Files, 34%\"). The bar says the same again, so it is hidden from screen readers.",
      "Every color stands beside its name and share. In forced colors the bar is drawn in the text color, with a gap between the parts.",
      "On a finger a name is 44px tall, and a part you touch stays up until you touch somewhere else.",
    ],
  },
  a11y: ["The percent and its words are plain text, so a screen reader reads \"62% of context\" and then each part.", "The parts are a list with each name and share in words, so color never says which is which."],
};

const SOURCES = [
  { name: "Files", tokens: 344000 },
  { name: "Conversation", tokens: 163000 },
  { name: "Tools", tokens: 81000 },
  { name: "Other", tokens: 98000 },
];

function ContextDemo({ sources = SOURCES }: { sources?: ContextSource[] }) {
  return <ContextMeter sources={sources} limit={1000000} />;
}

/* The same meter, fed by the crew's task where a demo runs by itself. */
function ContextRun() {
  const task = useCrewTask(7);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <ContextDemo sources={task.sources} />
    </div>
  );
}

function CompactDemo() {
  const [sources, setSources] = useState([
    { name: "Files", tokens: 400000 },
    { name: "Conversation", tokens: 200000 },
    { name: "Tools", tokens: 270000 },
    { name: "Other", tokens: 50000 },
  ]);
  return <ContextMeter sources={sources} limit={1000000} onCompact={() => setSources((all) => all.map((s) => (s.name === "Tools" || s.name === "Conversation" ? { ...s, tokens: Math.round(s.tokens * 0.35) } : s)))} />;
}

const FULL = [
  { name: "Files", tokens: 530000 },
  { name: "Conversation", tokens: 240000 },
  { name: "Tools", tokens: 90000 },
  { name: "Other", tokens: 50000 },
];

function FullDemo() {
  const [sources, setSources] = useState(FULL);
  /* Matte asks "Sum it up", so there it has something to call. */
  const matte = useMaterial() === "matte";
  return <ContextMeter limit={1000000} sources={sources} onCompact={matte ? () => setSources((all) => all.map((s) => ({ ...s, tokens: Math.round(s.tokens * 0.35) }))) : undefined} />;
}

export default function ContextMeterPage() {
  const matte = useMaterial() === "matte";
  return (
    <Page meta={meta} docs={docs} tile={<ContextRun />}>
      <Stage title="Filling up" code="ContextDemo" caption="As the crew works, the percent and the parts under it follow.">
        <ContextRun />
      </Stage>
      <Stage title="Compact" code="CompactDemo" caption={matte ? "Sum it up is yours to run: here it folds the tools and the conversation to a third." : "Compact is the caller's to run: here it folds the tools and the conversation to a third."}>
        <CompactDemo />
      </Stage>
      <Stage title="Nearly full" code="FullDemo" caption="Past 90% it says Nearly full with an amber triangle.">
        <FullDemo />
      </Stage>
    </Page>
  );
}
