import { AgentThrottle } from "@/components/agent-throttle";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-throttle",
  title: "Agent throttle",
  lede: "Reasoning, workers and guardrail on a Heat slab, with Halt.",
  order: 1.05,
  group: "Agents",
  verbs: ["select", "press", "watch"],
  worlds: ["heat"],
  summary:
    "Three settings of an agent run, changed while it works: Reasoning, Parallelism and Guardrail, each twelve dashes and a word, with one sentence on the agents and the budget left beside Halt. It belongs to Heat.",
  tiers: ["instant"],
  mechanism:
    "The chosen row is a lit cell in brackets; Up and Down move it and Left and Right step its dashes on the instant tier. At the redline the top three dashes turn red and the sentence says so. H halts or resumes.",
};

export const docs: PageDocs = {
  components: ["agent-throttle", "button"],
  exports: ["AgentThrottle"],
  usage: `import { AgentThrottle } from "@/components/agent-throttle";

// Needs data-material="heat" on <html>.
<AgentThrottle label="Agent overdrive" />`,
  use: [
    "An agent run whose depth, workers and guardrail a person changes while it works.",
    "A run that must be stoppable at once, by one button or one key.",
  ],
  skip: [
    "Another world's page. AgentThrottle belongs to Heat's square black slabs, diagonal hazard stripes and corner brackets, and needs data-material=\"heat\" on <html>.",
    "A quiet form setting saved on submit. Use Slider or Select.",
    "A single pursuit condition readout. Use PursuitMeter.",
  ],
  keyboard: [
    [["↑", "↓"], "Moves between Reasoning, Parallelism and Guardrail while focus is inside the slab."],
    [["←", "→"], "Steps the chosen row down or up by one. Home and End go to the ends."],
    [["H"], "Halts or resumes, like the button."],
  ],
  a11y: [
    "Each row is a slider with a plain-word value, or a meter when the slab only reads.",
    "Halted and the redline are said in the sentence at the foot, never by colour alone.",
    "Every step and halt is announced once in a polite status region.",
  ],
};

function BoostDemo() {
  return <AgentThrottle label="Agent overdrive" className="max-w-md" />;
}

function RedlineAndHaltDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-6 sm:grid-cols-2">
      <AgentThrottle
        label="Redline sprint"
        defaultState={{ reasoning: 11, workers: 5, guardrail: 11, halted: false }}
        interactive={false}
      />
      <AgentThrottle
        label="Safety stop"
        defaultState={{ reasoning: 6, workers: 3, guardrail: 5, halted: true }}
        interactive={false}
      />
    </div>
  );
}

export default function AgentThrottlePage() {
  return (
    <Page
      meta={meta}
      docs={docs}
      tile={<AgentThrottle label="Agent overdrive" className="max-w-sm" />}
    >
      <Stage
        title="Live overdrive slab"
        tier="instant"
        caption="Focus inside the slab to drive rows with Up and Down, tune dashes with Left and Right, or press H to halt."
        code="BoostDemo"
      >
        <BoostDemo />
      </Stage>

      <Stage
        title="Redline and halted"
        tier="instant"
        caption="At the redline the top dashes turn red and the sentence says so. Halted, the dashes go grey."
        code="RedlineAndHaltDemo"
      >
        <RedlineAndHaltDemo />
      </Stage>

      <TryIt
        lead={false}
        of="AgentThrottle"
        component={AgentThrottle}
        props={{ label: "Agent overdrive", interactive: true, className: "max-w-md" }}
        controls={["label", "interactive"]}
      />
    </Page>
  );
}
