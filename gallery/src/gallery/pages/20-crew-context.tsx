import { CrewContext } from "@/components/crew-context";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-context",
  title: "Crew context",
  lede: "How full the context is, in one figure and one bar.",
  order: 0.505,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat"],
  summary:
    "A crew's context window: the percent used as the one figure, one bar of the sources in steps of one hue, and the parts listed in grey under it. Past 90% it says Nearly full beside an amber triangle. Compact shows on hover or focus. It belongs to Depth.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "The segments resize on the responsive spring as tokens arrive, and the percent rolls in on Depth's expressive spring when it changes. You pass the sources, so it never moves on its own. Under reduced motion both change in place.",
};

export const docs: PageDocs = {
  components: ["crew-context"],
  exports: ["CrewContext"],
  usage: `import { CrewContext } from "@/components/crew-context";

<CrewContext
  limit={128000}
  sources={[
    { name: "Files", tokens: 49000 },
    { name: "Conversation", tokens: 25000 },
  ]}
  onCompact={compact}
/>`,
  use: ["A crew sharing one context window, where what filled it explains what to drop."],
  skip: ["Another world's page. CrewContext belongs to Depth.", "One assistant's window. Use ContextBudget or ContextMeter."],
  keyboard: [[["Tab"], "Reaches Compact, which appears when it has focus."]],
  a11y: ["The bar is a meter with the share used and the full sentence as its value text.", "The parts are a list with each name and share in words, so no step of colour says which is which."],
};

function ContextDemo() {
  const task = useCrewTask(7);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewContext sources={task.sources} limit={128000} onCompact={() => {}} />
    </div>
  );
}

function FullDemo() {
  return (
    <CrewContext
      limit={128000}
      sources={[
        { name: "Files", tokens: 68000 },
        { name: "Conversation", tokens: 31000 },
        { name: "Tools", tokens: 12000 },
        { name: "Other", tokens: 6000 },
      ]}
    />
  );
}

export default function CrewContextPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ContextDemo />}>
      <Stage title="Filling up" tier="expressive" code="ContextDemo" caption="As the crew works, each part grows in the bar and the percent rolls up. Hover for Compact.">
        <ContextDemo />
      </Stage>
      <Stage title="Nearly full" code="FullDemo" caption="Past 90% it says Nearly full beside an amber triangle.">
        <FullDemo />
      </Stage>
    </Page>
  );
}
