import { useState } from "react";
import { TokenInput } from "@/components/token-input";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "token-input",
  title: "Token input",
  lede: "Typed values that turn into Tags.",
  order: 2.04,
  group: "Inputs",
  verbs: ["type"],
  summary:
    "A short list of values you type or paste, such as who a report goes to. Each one becomes a Tag in Field's recessed field. Enter, a comma, a paste or leaving the field adds what you typed, Backspace takes the last one back to fix, and a value that fails its check stays, marked, with its reason on the line under the field.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["token-input"],
  exports: ["TokenInput"],
  usage: `import { TokenInput } from "@/components/token-input";

// One check, used by the field and again when you send.
const address = (v: string) => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v) || \`\${v} is not a full address.\`;

const [to, setTo] = useState(["ana@ink.studio"]);

<TokenInput label="Send the report to" value={to} onValueChange={setTo} validate={address} />

// A value that fails is still in \`to\`, so check before you send.
const ready = to.length > 0 && to.every((v) => address(v) === true);

// In a form, pass a name: one hidden input per value, so the form posts them all.
<TokenInput name="tags" label="Project tags" defaultValue={["landing"]} max={5} />`,
  use: [
    "A short list of short values someone types or pastes: recipients, tags, sender domains, allowed origins.",
    "Each value can be wrong on its own. Pass validate, and the one that fails is marked with what is wrong.",
    "A cap on the list. Pass max, and adding stops there and the line says so.",
    "A form field. Pass name and every value is posted under it.",
  ],
  skip: [
    "One value. Use TextField.",
    "A choice from a list you already have. Use Combobox with multiple.",
    "Long or free text, such as a brief. Use Textarea.",
    "Labels that are only read. Use Tag.",
  ],
  keyboard: [
    [["Enter", ","], "Adds what you typed. Enter in an empty field still submits its form."],
    [["Backspace"], "In an empty field, takes the last Tag back into the text. On a remove button, removes that Tag."],
    [["Delete"], "On a remove button, removes that Tag."],
    [["←"], "At the start of the text, moves to the last Tag's remove button, then to the one before."],
    [["→"], "Moves to the next remove button, and past the last back to the text."],
    [["Tab"], "Leaves the field, which adds what you typed. The field is one tab stop."],
  ],
  a11y: [
    "The label is a real <label for> on the text input. Without a visible label, pass aria-label.",
    "The Tags are a list named by the label, and each remove button is named for its value. Folded into words, every value is still read.",
    "A polite live region says what was added and removed.",
    "A value that fails is said to need fixing, the field sets aria-invalid, and the line with the reason is linked with aria-describedby. The mark is never alone: the words say what is wrong.",
    "Remove buttons are 24px under a mouse and 44px on a touch screen, where they always show. Text is 16px on touch screens so iOS does not zoom.",
    "A disabled field is muted, skipped by Tab and left out of a form.",
  ],
};

const address = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (v.endsWith("@") ? `${v} is missing a domain.` : `${v} is not a full address.`);

function ReportDemo() {
  const [to, setTo] = useState(["ana@ink.studio", "sam@ink.studio"]);
  return (
    <div className="w-full max-w-sm">
      <TokenInput label="Send the report to" value={to} onValueChange={setTo} validate={address} />
    </div>
  );
}

function FoldedDemo() {
  return (
    <div className="w-full max-w-sm">
      <TokenInput label="Copy in" defaultValue={["ana@ink.studio", "sam@ink.studio", "lee@north.co", "jo@north.co"]} validate={address} />
    </div>
  );
}

const tag = (v: string) => /^[a-z0-9-]+$/.test(v) || `Use lowercase letters, numbers and dashes for ${v}.`;

function TagsDemo() {
  return (
    <form className="w-full max-w-sm" aria-label="Project settings" onSubmit={(e) => e.preventDefault()}>
      <TokenInput name="tags" label="Project tags" defaultValue={["landing", "portfolio"]} max={5} validate={tag} />
    </form>
  );
}

function ReportTile() {
  return (
    <div className="w-full max-w-sm">
      <TokenInput label="Send the report to" defaultValue={["ana@ink.studio", "sam@ink.studio"]} validate={address} />
    </div>
  );
}

export default function TokenInputPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ReportTile />}>
      <Stage
        title="Who the report goes to"
        tier="responsive"
        code="ReportDemo"
        caption="Type an address and press Enter or a comma, or paste a list. Try ana@: it stays, marked, and the line says what is missing. Backspace in the empty field takes the last one back into the text."
      >
        <ReportDemo />
      </Stage>

      <Stage
        title="More than three"
        tier="responsive"
        code="FoldedDemo"
        caption="Past three, the Tags fold into words while the field is left, with every value still read out. Click in and they come back."
      >
        <FoldedDemo />
      </Stage>

      <Stage
        title="Five at most"
        tier="responsive"
        code="TagsDemo"
        caption="Tags for a project, in a form. At the fifth, adding stops and the line says so; removing one opens it again. Each tag posts under the same name."
      >
        <TagsDemo />
      </Stage>

      <TryIt of="TokenInput" component={TokenInput} props={{ label: "Project tags", defaultValue: ["landing", "portfolio"] }} controls={["label", "max", "disabled"]} />
    </Page>
  );
}
