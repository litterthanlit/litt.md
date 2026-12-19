import { useState } from "react";
import { CrewComposer, type CrewChip } from "@/components/crew-composer";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "crew-composer",
  title: "Crew composer",
  lede: "Ask a crew for something: what you write is the loud thing.",
  order: 0.507,
  group: "Agents",
  verbs: ["type", "press", "select"],
  worlds: ["flat"],
  summary:
    "Where a person asks a crew for something: the ask in body ink in a field with no frame that grows as you type, quiet context chips under it, the model as a ghost button and Send as the one primary with ⌘↵. It belongs to Depth.",
  tiers: ["instant"],
  mechanism: "Send presses in to Depth's press scale on the instant tier. A chip's remove button fades in on hover or focus. Nothing else moves.",
};

export const docs: PageDocs = {
  components: ["crew-composer"],
  exports: ["CrewComposer"],
  usage: `import { CrewComposer } from "@/components/crew-composer";

<CrewComposer
  value={ask}
  onValueChange={setAsk}
  chips={[{ name: "pay.tsx", file: true, onRemove: () => {} }]}
  model={{ label: "Opus", onPick: openModels }}
  onSend={send}
/>`,
  use: ["Starting a task for a crew, where the context the agents will read is worth showing."],
  skip: ["Another world's page. CrewComposer belongs to Depth.", "A chat with one assistant and attachments. Use Composer or PromptBox."],
  keyboard: [
    [["⌘", "Enter"], "Sends the ask (Ctrl+Enter off a Mac)."],
    [["Enter"], "Breaks the line."],
    [["Tab"], "Moves through the field, each chip's remove button, the model and Send."],
  ],
  a11y: ["The composer is a form named Ask the crew, and the field is labelled by the same words.", "Each remove button is named for its chip, and shows on focus.", "Send is off until there is something to send, and names its shortcut."],
};

const START: CrewChip[] = [
  { name: "plans.ts", file: true },
  { name: "tax.ts", file: true },
  { name: "Stripe docs" },
];

function ComposerDemo() {
  const [ask, setAsk] = useState("Make checkout retry on network errors, and add a test for it");
  const [chips, setChips] = useState(START);
  return (
    <CrewComposer
      value={ask}
      onValueChange={setAsk}
      chips={chips.map((c) => ({ ...c, onRemove: () => setChips((all) => all.filter((x) => x.name !== c.name)) }))}
      model={{ label: "Model", onPick: () => {} }}
      onSend={() => setAsk("")}
    />
  );
}

/* The wall's tile holds no accent fill (R6): an empty ask, so Send waits in grey. */
function ComposerTile() {
  const [ask, setAsk] = useState("");
  return <CrewComposer value={ask} onValueChange={setAsk} chips={START} model={{ label: "Model", onPick: () => {} }} onSend={() => setAsk("")} />;
}

export default function CrewComposerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ComposerTile />}>
      <Stage title="Ask the crew" code="ComposerDemo" caption="Your words are the loud thing. Chips stay grey and show their X on hover. Send is the one blue; ⌘↵ sends.">
        <ComposerDemo />
      </Stage>
    </Page>
  );
}
