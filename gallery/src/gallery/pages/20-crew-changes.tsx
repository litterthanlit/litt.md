import { useState } from "react";
import { CrewChanges } from "@/components/crew-changes";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-changes",
  title: "Crew changes",
  lede: "The files a crew changed, each marked by the agent that saved it.",
  order: 0.506,
  group: "Agents",
  verbs: ["press", "watch"],
  worlds: ["flat"],
  summary:
    "The files a crew changed as a grouped list: a mark in the hue of the agent that saved each, the path in mono, the code's own +12 −3 counts and five blocks for the share added and removed. Review is quiet and Commit is the pop. It belongs to Flat.",
  tiers: ["instant", "responsive"],
  mechanism: "Each file rises 8px into place on the responsive spring as it is saved, with no bounce. A press squeezes a button to Flat's press scale. Under reduced motion rows appear in place.",
};

export const docs: PageDocs = {
  components: ["crew-changes"],
  exports: ["CrewChanges"],
  usage: `import { CrewChanges } from "@/components/crew-changes";

<CrewChanges
  files={[{ path: "checkout/pay.tsx", added: 12, removed: 3, agent: { name: "Builder", hue: "violet" } }]}
  onReview={review}
  onCommit={commit}
/>`,
  use: ["A crew's edits before a person commits them, when who changed what matters."],
  skip: ["Another world's page. CrewChanges belongs to Flat.", "One agent's diff to read line by line. Use AgentDiff or FileChanges."],
  keyboard: [[["Tab"], "Moves to Review and Commit."]],
  a11y: ["The files are a list; each row is said as the path, the lines added and removed, and the agent.", "The counts are words in the row's name, so color never carries them alone."],
};

function ChangesDemo() {
  const task = useCrewTask(8);
  const [committed, setCommitted] = useState(false);
  const self = useSelfRun(() => {
    if (!task.live) {
      setCommitted(false);
      task.start();
    }
  }, { every: 3000, first: 1200 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewChanges files={task.files} committed={committed} onReview={() => {}} onCommit={() => setCommitted(true)} />
    </div>
  );
}

/* The wall's tile holds no accent fill (R6): the changes stream in already committed. */
function ChangesTile() {
  const task = useCrewTask(8);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1200 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewChanges files={task.files} committed onReview={() => {}} />
    </div>
  );
}

export default function CrewChangesPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ChangesTile />}>
      <Stage title="Saved by the crew" code="ChangesDemo" caption="Builder's files are violet and Tester's are pink. Code keeps its +12 −3. Commit is the one blue.">
        <ChangesDemo />
      </Stage>
    </Page>
  );
}
