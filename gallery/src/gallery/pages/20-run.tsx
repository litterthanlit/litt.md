import { useState } from "react";
import { Button } from "@/components/button";
import { useMaterial } from "@/motion";
import { Run } from "@/components/run";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BUILDER, useCrewTask, END } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "run",
  title: "Run",
  lede: "One agent's run: the answer, and its steps folded into one line.",
  order: 0.502,
  group: "Agents",
  verbs: ["press", "watch"],
  summary:
    "One agent's run. The answer is the one line in ink. The steps fold into one grey line (4 steps) that opens on demand, and Stop shows only while it works.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves at rest. The fold opens by growing its rows from 0fr to 1fr on the responsive tier and its chevron turns a quarter, with no bounce. A press squeezes a button to Depth's press scale. Under reduced motion it opens at once.",
};

export const docs: PageDocs = {
  components: ["run"],
  exports: ["Run"],
  usage: `import { Run } from "@/components/run";

<Run
  title="Fix checkout retry"
  state="done"
  elapsed={72}
  steps={[
    { id: "read", text: "Read checkout/pay.tsx", detail: "212 lines" },
    { id: "test", text: "Ran the checkout tests", detail: "14 passed" },
  ]}
  answer="The annual plan rounded down before tax. I moved the rounding after tax and added a test."
/>`,
  use: ["One agent's turn where the answer matters and the steps are there if someone asks."],
  skip: [
    "Who is working and who needs you, across several agents. Use ParallelAgents.",
    "A list of runs to pick from, stop or archive. Use RunList.",
    "A run's tool calls one by one, each with its own result. Put ToolCalls under the steps line, or use ToolCall.",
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
      <Run agent={BUILDER.agent} title="Fix checkout retry" state={task.state} steps={task.steps} answer={task.state === "done" ? ANSWER : undefined} onStop={task.stop} />
      <Button size="sm" variant="secondary" onClick={() => !task.live && task.start()} aria-disabled={task.live} className="justify-self-start">
        {task.state === "queued" ? "Run it" : "Run again"}
      </Button>
    </div>
  );
}

const DONE_STEPS = [
  { id: "read", text: "Read checkout/pay.tsx", detail: "212 lines" },
  { id: "edit", text: "Edited checkout/pay.tsx", detail: "+12 −3" },
  { id: "test", text: "Ran 14 tests", detail: "14 passed" },
];

function EndsDemo() {
  const [again, setAgain] = useState(false);
  /* Matte says why it failed in one line and offers Try again. */
  const why = useMaterial() === "matte" ? "Two tests failed." : undefined;
  return (
    <div className="grid w-full max-w-md gap-4">
      <Run agent={BUILDER.agent} title="Fix checkout retry" state="done" steps={DONE_STEPS} answer={ANSWER} />
      <Run agent={BUILDER.agent} title="Ship the pricing page" state={again ? "working" : "failed"} steps={DONE_STEPS.slice(0, 2)} answer={again ? undefined : why} onRetry={() => setAgain(true)} />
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
      <Run agent={BUILDER.agent} title="Fix checkout retry" state={task.state} steps={task.steps} answer={task.state === "done" ? ANSWER : undefined} onStop={task.stop} />
    </div>
  );
}

export default function RunPage() {
  return (
    <Page meta={meta} docs={docs} tile={<RunTile />}>
      <Stage title="Fix checkout retry" tier="responsive" code="RunDemo" caption="Run it, then open the steps line to see what it did, and Stop or Escape halts it.">
        <RunDemo />
      </Stage>

      <Stage title="Finished and failed" tier="instant" code="EndsDemo" caption="A finished run leads with its answer and keeps the steps one press away. One that did not finish says so in words, with what it got through.">
        <EndsDemo />
      </Stage>
    </Page>
  );
}
