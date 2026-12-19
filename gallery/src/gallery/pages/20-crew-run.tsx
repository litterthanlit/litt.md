import { Button } from "@/components/button";
import { CrewRun } from "@/components/crew-run";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask, END } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-run",
  title: "Crew run",
  lede: "One agent's run: the answer, and its steps folded into one line.",
  order: 0.502,
  group: "Agents",
  verbs: ["press", "watch"],
  worlds: ["flat"],
  summary:
    "An agent's run on a white paper. The answer is the one line in ink. The steps fold into one grey line (4 steps · 1m 12s) that opens on demand, and Stop shows only while it works. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves at rest. The fold opens by growing its rows from 0fr to 1fr on the responsive tier and its chevron turns a quarter, with no bounce. A press squeezes a button to Depth's press scale. Under reduced motion it opens at once.",
};

export const docs: PageDocs = {
  components: ["crew-run"],
  exports: ["CrewRun"],
  usage: `import { CrewRun } from "@/components/crew-run";

<CrewRun
  state="done"
  elapsed={72}
  steps={steps}
  answer="The annual plan rounded down before tax. I moved the rounding after tax and added a test."
/>`,
  use: ["One agent's turn where the answer matters and the steps are there if someone asks."],
  skip: [
    "Another world's page. CrewRun belongs to Depth.",
    "A single assistant with no crew, where the state and its approval matter most. Use AgentStatus.",
    "A whole turn with its tool calls open. Use AgentRun.",
  ],
  keyboard: [
    [["Tab"], "Moves to the steps line, then to Stop while it works."],
    [["Enter"], "Opens or closes the steps."],
    [["Escape"], "Stops a working run."],
  ],
  a11y: [
    "The steps line is a button with aria-expanded; the steps are a list that is inert while closed.",
    "The state is said once each time it changes, in a polite status, and in words beside its icon.",
  ],
};

const ANSWER = "Checkout now retries on network errors, three times with backoff. I added a test for the third attempt.";

function RunDemo() {
  const task = useCrewTask(END);
  return (
    <div className="grid w-full max-w-md gap-3">
      <CrewRun state={task.state} elapsed={task.elapsed} steps={task.steps} answer={task.state === "done" ? ANSWER : undefined} onStop={task.stop} />
      <Button size="sm" variant="secondary" onClick={() => !task.live && task.start()} aria-disabled={task.live} className="justify-self-start">
        {task.state === "queued" ? "Run it" : "Run again"}
      </Button>
    </div>
  );
}

function RunTile() {
  const task = useCrewTask(11);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1200 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewRun state={task.state} elapsed={task.elapsed} steps={task.steps} answer={task.state === "done" ? ANSWER : undefined} onStop={task.stop} />
    </div>
  );
}

export default function CrewRunPage() {
  return (
    <Page meta={meta} docs={docs} tile={<RunTile />}>
      <Stage title="Fix checkout retry" tier="responsive" code="RunDemo" caption="Run it, then open the steps line to see what it did, and Stop or Escape halts it.">
        <RunDemo />
      </Stage>
    </Page>
  );
}
