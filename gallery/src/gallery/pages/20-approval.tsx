import { useEffect, useState } from "react";
import { Approval, type ApprovalAnswer } from "@/components/approval";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BUILDER } from "../crew-task";
import { useMaterial } from "@/motion";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "approval",
  title: "Approval",
  lede: "An agent asks before it runs something, with the risk in words.",
  order: 0.503,
  group: "Agents",
  verbs: ["press"],
  summary: "Review the command and its risk, then allow it once, always allow it or deny it.",
  tiers: ["instant"],
  mechanism: "Buttons follow the world’s press settings. The decision appears where the buttons were, with focus on Undo. Reduced motion is immediate.",
};

export const docs: PageDocs = {
  components: ["approval"],
  exports: ["Approval"],
  usage: `import { useState } from "react";
import { Approval, type ApprovalAnswer } from "@/components/approval";

const [answer, setAnswer] = useState<ApprovalAnswer | null>(null);

<Approval
  request={{ command: "npm run db:migrate", where: "checkout-service", risk: "Changes the database" }}
  agent={{ name: "Builder", hue: "violet" }}
  answer={answer}
  onAnswer={setAnswer}
/>`,
  use: ["A crew agent about to run a command, send a message or spend money that a person must OK.", "When the risk can be said in a few words."],
  skip: ["A change to how much an agent may do on its own. Use a Switch or Segmented in settings.", "A code patch to read before applying. Use FileChanges."],
  keyboard: [
    [["Tab"], "Moves between Always allow, Deny and Allow once, or Undo once answered."],
    [["Enter"], "Allows once while waiting."],
    [["Escape"], "Denies while it waits."],
  ],
  a11y: [
    "The card is a group named by the question, and the command is code.",
    "Each answer is described by the risk, so a screen reader hears it with the choice.",
    "The outcome and command are announced in a polite status.",
  ],
};

const RISKY = { command: "npm run db:migrate", where: "checkout-service", risk: "Changes the database" };
/* Matte asks in plain words and says what it may touch in chips. */
const RISKY_MATTE = { command: "npm run db:migrate", question: "Update the database?", touches: [{ label: "Production", risk: true }, { label: "Can't be undone" }] };

function ApprovalDemo() {
  const [answer, setAnswer] = useState<ApprovalAnswer | null>(null);
  const request = useMaterial() === "matte" ? RISKY_MATTE : RISKY;
  /* The command takes a few seconds here. Device's card says Running until it is over. */
  const [running, setRunning] = useState(true);
  useEffect(() => {
    if (!answer || answer === "deny") return;
    setRunning(true);
    const done = setTimeout(() => setRunning(false), 4000);
    return () => clearTimeout(done);
  }, [answer]);
  return <Approval request={request} agent={BUILDER} answer={answer} running={running} onAnswer={setAnswer} />;
}

function SafeDemo() {
  const [answer, setAnswer] = useState<ApprovalAnswer | null>(null);
  return <Approval request={{ question: "Read this folder with {command}?", command: "ls checkout/" }} agent={{ name: "Scout", hue: "sky" }} answer={answer} onAnswer={setAnswer} />;
}

function ApprovalTile() {
  /* The wall's tile holds no accent fill (R6), so it shows the asks already answered, alternating between outcomes. */
  const [answer, setAnswer] = useState<ApprovalAnswer | null>("once");
  const self = useSelfRun((n) => setAnswer(n % 2 === 0 ? "always" : "once"), { every: 2400, first: 1600 });
  const request = useMaterial() === "matte" ? RISKY_MATTE : RISKY;
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <Approval request={request} agent={BUILDER} answer={answer} onAnswer={setAnswer} />
    </div>
  );
}

export default function ApprovalPage() {
  const material = useMaterial();
  const matte = material === "matte";
  const device = material === "device";
  return (
    <Page meta={meta} docs={docs} tile={<ApprovalTile />}>
      <Stage title="A risky command" tier="instant" code="ApprovalDemo" caption={matte ? "The question is in plain words, with the exact command under it. The chips say what a yes may touch, and the red dot marks the risky one. Try Allow once, then Undo." : device ? "The yellow triangle marks the risk. Press Allow once: the key stays down with its light while the command runs, then the card reads Done. Undo takes the answer back." : "The amber triangle marks the risk. Try Allow once, then Undo."}>
        <ApprovalDemo />
      </Stage>
      <Stage title="A safe one" code="SafeDemo" caption="Safe commands show who asked without a warning.">
        <SafeDemo />
      </Stage>
    </Page>
  );
}
