import { useState } from "react";
import { Button } from "@/components/button";
import { CrewChanges, type CrewFile } from "@/components/crew-changes";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-changes",
  title: "Crew changes",
  lede: "The files a crew changed: each name in ink, Undo on hover, Keep below.",
  order: 0.506,
  group: "Agents",
  verbs: ["press", "watch"],
  worlds: ["flat"],
  summary:
    "The files a crew changed as a quiet list: the folder in grey, the name in ink, the code's own +12 −3 counts, and Undo for that file when you hover or focus it. A footer says how many files, with Undo all as a ghost and Keep as the one primary. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism: "Each file rises 8px into place on the responsive spring as it is saved, with no bounce. Undo fades in on hover or focus on the instant tier. A press squeezes a button to Depth's press scale. Under reduced motion rows appear in place.",
};

export const docs: PageDocs = {
  components: ["crew-changes"],
  exports: ["CrewChanges"],
  usage: `import { CrewChanges } from "@/components/crew-changes";

<CrewChanges
  files={[{ path: "checkout/pay.tsx", added: 12, removed: 3 }]}
  onUndo={undo}
  onUndoAll={undoAll}
  onKeep={keep}
/>`,
  use: ["A crew's edits before a person keeps them, when the file names are what they scan."],
  skip: ["Another world's page. CrewChanges belongs to Depth.", "One agent's diff to read line by line. Use AgentDiff or FileChanges."],
  keyboard: [
    [["Tab"], "Moves through each file's Undo (it shows on focus), then Undo all and Keep."],
    [["Enter"], "Presses the focused button. Focus moves to a neighbouring file, or the group, when its file goes."],
  ],
  a11y: ["The files are a list; each row reads as its path, then the lines added and removed in words.", "What was undone or kept is said in a polite status.", "Undo is named for its file."],
};

const START: CrewFile[] = [
  { path: "src/billing/plans.ts", added: 12, removed: 3 },
  { path: "src/billing/tax.ts", added: 4, removed: 1 },
  { path: "test/plans.test.ts", added: 28, removed: 0 },
];

function ChangesDemo() {
  const [files, setFiles] = useState(START);
  return (
    <div className="grid w-full max-w-md gap-3">
      <CrewChanges files={files} onUndo={(p) => setFiles((f) => f.filter((x) => x.path !== p))} onUndoAll={() => setFiles([])} onKeep={() => setFiles([])} />
      {files.length === 0 && (
        <Button size="sm" variant="secondary" onClick={() => setFiles(START)} className="justify-self-start">
          Bring them back
        </Button>
      )}
    </div>
  );
}

function ChangesTile() {
  const task = useCrewTask(8);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1200 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewChanges files={task.files} onUndo={() => {}} onUndoAll={() => {}} onKeep={() => {}} />
    </div>
  );
}

export default function CrewChangesPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ChangesTile />}>
      <Stage title="Saved by the crew" code="ChangesDemo" caption="Hover a file for Undo. Code keeps its +12 −3, and Keep is the one blue.">
        <ChangesDemo />
      </Stage>
    </Page>
  );
}
