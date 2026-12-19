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
  summary:
    "An agent of a crew asking before it runs a command: the command in a grey well, where it runs and who asked in that agent's hue, the risk in ink words after an amber triangle, and three answers with the usual one, Allow once, in the pop. Once answered, it says what happens next and offers Undo. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Nothing moves until you answer. The answer word rolls into the head on Flat's expressive spring, and the line of what happens next rises in on the responsive spring. A press squeezes the button to Flat's press scale. Under reduced motion both change in place.",
};

export const docs: PageDocs = {
  components: ["crew-approval"],
  exports: ["CrewApproval"],
  usage: `import { CrewApproval } from "@/components/crew-approval";

<CrewApproval
  command="npm run db:migrate"
  where="checkout-service"
  agent={{ name: "Builder", hue: "violet" }}
  risk="Changes the database"
  answer={answer}
  onAnswer={setAnswer}
/>`,
  use: ["A crew agent about to run a command, send a message or spend money that a person must OK.", "When the risk can be said in a few words."],
  skip: ["Another world's page. CrewApproval belongs to Flat.", "A change to how much an agent may do on its own. Use AutonomyGate.", "A code patch to read before applying. Use PatchGate."],
  keyboard: [
    [["Tab"], "Moves between Deny, Always allow and Allow once, or Undo once answered."],
    [["Escape"], "Denies while it waits."],
  ],
  a11y: [
    "The card is a group named by the question, and the command is code.",
    "Each answer is described by the risk, so a screen reader hears it with the choice.",
    "The outcome and what happens next are said once in a polite status.",
  ],
};

function ApprovalDemo() {
  const [answer, setAnswer] = useState<CrewAnswer | null>(null);
  return <CrewApproval command="npm run db:migrate" where="checkout-service" agent={BUILDER} risk="Changes the database" answer={answer} onAnswer={setAnswer} />;
}

function SafeDemo() {
  const [answer, setAnswer] = useState<CrewAnswer | null>(null);
  return <CrewApproval question="Read this folder?" command="ls checkout/" agent={{ name: "Scout", hue: "sky" }} answer={answer} onAnswer={setAnswer} />;
}

function ApprovalTile() {
  /* The wall's tile holds no accent fill (R6), so it shows the asks already answered, the word rolling between them. */
  const [answer, setAnswer] = useState<CrewAnswer | null>("once");
  const self = useSelfRun((n) => setAnswer(n % 2 === 0 ? "always" : "once"), { every: 2400, first: 1600 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewApproval command="npm run db:migrate" where="checkout-service" agent={BUILDER} risk="Changes the database" answer={answer} onAnswer={setAnswer} />
    </div>
  );
}

export default function CrewApprovalPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ApprovalTile />}>
      <Stage title="A risky command" tier="expressive" code="ApprovalDemo" caption="The risk is said in amber words. Allow once is the blue, the answer you would usually give. Answer, then Undo.">
        <ApprovalDemo />
      </Stage>
      <Stage title="A safe one" code="SafeDemo" caption="With no risk, there is no warning line: just the command, who asked and the answers.">
        <SafeDemo />
      </Stage>
    </Page>
  );
}
