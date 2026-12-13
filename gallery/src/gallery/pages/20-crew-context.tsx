import { CrewContext } from "@/components/crew-context";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-context",
  title: "Crew context",
  lede: "How full the context is, and which agent brought each part in.",
  order: 0.505,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat"],
  summary:
    "A crew's context window: the share used as the one figure, a stack of sources each in the hue of the agent that brought it in with the free space in grey, and a legend with each source's tokens. Past 90% the count says Nearly full in warning's words. It belongs to Flat.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "The segments resize on the responsive spring as tokens arrive, and the share rolls in on Flat's expressive spring when it changes. You pass the sources, so it never moves on its own. Under reduced motion both change in place.",
};

export const docs: PageDocs = {
  components: ["crew-context"],
  exports: ["CrewContext"],
  usage: `import { CrewContext } from "@/components/crew-context";

<CrewContext
  limit={128000}
  sources={[
    { name: "Code", hue: "violet", tokens: 49000 },
    { name: "Docs", hue: "sky", tokens: 25000 },
  ]}
/>`,
  use: ["A crew sharing one context window, where who filled it explains what to drop."],
  skip: ["Another world's page. CrewContext belongs to Flat.", "One assistant's window. Use ContextBudget or ContextMeter."],
  keyboard: [],
  a11y: ["The stack is a meter with the share used and the full sentence as its value text.", "The legend is a list, so every hue has its name and tokens in words."],
};

function ContextDemo() {
  const task = useCrewTask(7);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewContext sources={task.sources} limit={128000} />
    </div>
  );
}

function FullDemo() {
  return (
    <CrewContext
      limit={128000}
      sources={[
        { name: "Code", hue: "violet", tokens: 68000 },
        { name: "Docs", hue: "sky", tokens: 31000 },
        { name: "Tests", hue: "bubblegum", tokens: 12000 },
        { name: "Chat", hue: "amber", tokens: 6000 },
      ]}
    />
  );
}

export default function CrewContextPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ContextDemo />}>
      <Stage title="Filling up" tier="expressive" code="ContextDemo" caption="As the crew works, each source grows in its agent's color and the share rolls up.">
        <ContextDemo />
      </Stage>
      <Stage title="Nearly full" code="FullDemo" caption="Past 90% the count says Nearly full in amber words.">
        <FullDemo />
      </Stage>
    </Page>
  );
}
