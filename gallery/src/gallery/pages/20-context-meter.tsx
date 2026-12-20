import { useState } from "react";
import { ContextMeter } from "@/components/context-meter";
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
    "How full the context window is, and what filled it. The percent is the one figure, one bar holds the sources, and the parts are listed in grey under it. Past 90% it says Nearly full beside an amber triangle. Compact shows on hover or focus when you pass onCompact. Device draws the bar as a smoked LCD with the sources as a listbox.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "The segments resize as tokens arrive and the percent rolls in when it changes. You pass the sources, so it never moves on its own. Under reduced motion both change at once.",
};

export const docs: PageDocs = {
  components: ["context-meter"],
  exports: ["ContextMeter"],
  usage: `import { useState } from "react";
import { ContextMeter } from "@/components/context-meter";

<ContextMeter
  limit={128000}
  sources={[
    { name: "Files", tokens: 49000 },
    { name: "Conversation", tokens: 25000 },
  ]}
  onCompact={compact}
/>`,
  use: ["An agent or a crew sharing one context window, where what filled it explains what to drop."],
  skip: ["Monthly spend or a plan's quota. Use Allowance in the Usage block.", "Progress on a finite task. Use Progress."],
  keyboard: [
    [["Tab"], "Reaches Compact, which appears when it has focus."],
    [["↑", "↓"], "In Device, steps through the sources and lights the chosen one's share on the bar."],
  ],
  a11y: ["The bar is a meter with the share used and the full sentence as its value text.", "The parts are a list with each name and share in words, so no step of colour says which is which."],
};

function ContextDemo() {
  const task = useCrewTask(7);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <ContextMeter sources={task.sources} limit={128000} onCompact={() => {}} />
    </div>
  );
}

function CompactDemo() {
  const [sources, setSources] = useState([
    { name: "Files", tokens: 52000 },
    { name: "Conversation", tokens: 26000 },
    { name: "Tools", tokens: 34000 },
    { name: "Other", tokens: 6000 },
  ]);
  return <ContextMeter sources={sources} limit={128000} onCompact={() => setSources((all) => all.map((s) => (s.name === "Tools" || s.name === "Conversation" ? { ...s, tokens: Math.round(s.tokens * 0.35) } : s)))} />;
}

function FullDemo() {
  return (
    <ContextMeter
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

export default function ContextMeterPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ContextDemo />}>
      <Stage title="Filling up" tier="expressive" code="ContextDemo" caption="As the crew works, each part grows in the bar and the percent rolls up. Hover for Compact.">
        <ContextDemo />
      </Stage>
      <Stage title="Compact" code="CompactDemo" caption="Compact is the caller's to run: here it folds the tools and the conversation to a third.">
        <CompactDemo />
      </Stage>
      <Stage title="Nearly full" code="FullDemo" caption="Past 90% it says Nearly full beside an amber triangle.">
        <FullDemo />
      </Stage>
    </Page>
  );
}
