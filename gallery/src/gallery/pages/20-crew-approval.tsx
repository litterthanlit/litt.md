import { useState } from "react";
import { CrewApproval, type CrewAnswer } from "@/components/crew-approval";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BUILDER } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-approval",
  title: "Crew approval",
  lede: "An agent asks before it runs something, with the risk in words.",
  order: 0.503,
  group: "Agents",
  verbs: ["press"],
  worlds: ["flat"],
  summary: "Review the command and its risk, then allow it once, always allow it or deny it.",
  tiers: ["instant"],
  mechanism: "Buttons follow Depth’s press settings. The decision appears where the buttons were, with focus on Undo. Reduced motion is immediate.",
};

export const docs: PageDocs = {
  components: ["crew-approval"],
  exports: ["CrewApproval"],
  usage: `import { CrewApproval } from "@/components/crew-approval";

<CrewApproval
  request={{ command: "npm run db:migrate", where: "checkout-service", risk: "Changes the database" }}
  agent={{ name: "Builder", hue: "violet" }}
  answer={answer}
  onAnswer={setAnswer}
/>`,
  use: ["A crew agent about to run a command, send a message or spend money that a person must OK.", "When the risk can be said in a few words."],
  skip: ["Another world's page. CrewApproval belongs to Flat.", "A change to how much an agent may do on its own. Use AutonomyGate.", "A code patch to read before applying. Use PatchGate."],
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

function ApprovalDemo() {
  const [answer, setAnswer] = useState<CrewAnswer | null>(null);
  return <CrewApproval request={{ command: "npm run db:migrate", where: "checkout-service", risk: "Changes the database" }} agent={BUILDER} answer={answer} onAnswer={setAnswer} />;
}

function SafeDemo() {
  const [answer, setAnswer] = useState<CrewAnswer | null>(null);
  return <CrewApproval request={{ question: "Read this folder with {command}?", command: "ls checkout/" }} agent={{ name: "Scout", hue: "sky" }} answer={answer} onAnswer={setAnswer} />;
}

function ApprovalTile() {
  /* The wall's tile holds no accent fill (R6), so it shows the asks already answered, alternating between outcomes. */
  const [answer, setAnswer] = useState<CrewAnswer | null>("once");
  const self = useSelfRun((n) => setAnswer(n % 2 === 0 ? "always" : "once"), { every: 2400, first: 1600 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewApproval request={{ command: "npm run db:migrate", where: "checkout-service", risk: "Changes the database" }} agent={BUILDER} answer={answer} onAnswer={setAnswer} />
    </div>
  );
}

export default function CrewApprovalPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ApprovalTile />}>
      <Stage title="A risky command" tier="instant" code="ApprovalDemo" caption="The amber triangle marks the risk. Try Allow once, then Undo.">
        <ApprovalDemo />
      </Stage>
      <Stage title="A safe one" code="SafeDemo" caption="Safe commands show who asked without a warning.">
        <SafeDemo />
      </Stage>
    </Page>
  );
}
