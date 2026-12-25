import { useId, useState } from "react";
import { Button } from "@/components/button";
import { Checkbox, CheckboxGroup, Radio, RadioGroup, type CheckboxOption } from "@/components/checkbox";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "checkbox",
  title: "Checkbox and radio",
  lede: "Real checkboxes and radios. The option's words lead.",
  ledeByWorld: { heat: "Real checkboxes as square cells that take brackets and a check when on, and radios with a dot." },
  order: 3.01,
  group: "Selection",
  verbs: ["press"],
  summary:
    "Real checkboxes and radios. The option's words lead; the box sits left of them and the whole row is the target. Checked is the ink with a tick, some-but-not-all is a dash, and unchecked has no colour. A group has a grey legend above it and no frame, and an error takes its help line with a mark and words. Fill, edge and mark fade on the instant tier, and nothing moves.",
  summaryByWorld: {
    press: "Real checkboxes and radios, drawn as a small cut, like a field: a 20px box at the control radius, or a circle for a radio. On, the ink fills the box around its tick, and a chosen radio takes a small bead at its middle. The words lead and the whole row is the target. A group has a grey legend and no frame. Fill, edge and mark fade on the instant tier, and nothing moves.",
    flat: "Real checkboxes and radios. The option's words lead, in ink; the 20px box sits left of them, recessed into the paper with no colour. Checked, the ink fills it around a tick; some-but-not-all is a dash. A group has a grey legend and no frame, and an error takes its help line with a mark and words. Nothing moves.",
    matte: "Real checkboxes and radios: a 20px well with a subtle ring, or a circle for a radio. On, the ink fills the box around its tick, and a chosen radio takes a small dot at its middle. The words lead and the whole row is the target. A group has a grey legend and no frame. Fill, edge and mark fade on the instant tier, and nothing moves.",
    heat: "Real checkboxes and radios: a 20px square cell in a 1px line, or a ring for a radio. On, a checkbox takes four corner brackets and a lit check, and a chosen radio a small lit dot. The accent fill stays for the one primary action. The words lead and the whole row is the target. Edge, brackets and marks fade on the instant tier, and nothing moves.",
  },
  fun: "Check a box: it pops and draws its tick.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["checkbox"],
  exports: ["Checkbox", "CheckboxGroup", "Radio", "RadioGroup"],
  usage: `import { Checkbox, CheckboxGroup, Radio, RadioGroup, type CheckboxOption } from "@/components/checkbox";

<Checkbox label="Send me a copy" checked={copy} onCheckedChange={setCopy} />

<CheckboxGroup
  legend="Email me about"
  name="email"
  options={[
    { value: "comments", label: "Comments", description: "When someone replies to you" },
    { value: "deploys", label: "Deploys" },
    { value: "invoices", label: "Invoices" },
  ]}
  value={topics}
  onValueChange={setTopics}
  error={topics.length ? undefined : "Pick at least one, or we can't reach you."}
/>

// Select all: "mixed" draws a dash while only some of the items are on.
<Checkbox label="All pages" checked={all ? true : some ? "mixed" : false} onCheckedChange={toggleAll} />

<RadioGroup legend="Deploy to" value={target} onValueChange={setTarget}>
  <Radio value="production" label="Production" description="matterui.dev, visible to everyone." />
  <Radio value="preview" label="Preview" description="A private link for the client." />
</RadioGroup>`,
  use: [
    "Any number of independent yes or no choices: notification settings, deliverables, an agreement. Use Checkbox alone, or CheckboxGroup for a set.",
    "Exactly one of three or more options, where each needs room for a description: a deploy target, a plan. Use RadioGroup.",
    "A select-all box above a list. Pass checked=\"mixed\" while only some items are on.",
    "Anything that submits with a form. These are real inputs, so name and value work as usual; a group's name goes to every box.",
  ],
  skip: [
    "One choice from two to five short options in a toolbar or a dialog. Use Segmented, which is built from radios too.",
    "A setting that takes effect the moment it changes. A checkbox suggests that a button saves it.",
    "More than a handful of options to pick from. Use a select or the Command menu.",
    "An action, such as Publish. Use Button.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the next checkbox. In a radio group it enters once, on the selected radio, or on the first if none is selected."],
    [["Space"], "Toggles the focused checkbox, or selects the focused radio."],
    [["↑", "↓", "←", "→"], "In a radio group, moves to the previous or next radio and selects it. At either end it wraps around."],
  ],
  a11y: [
    "Both are native inputs. The role, the checked state and the mixed state, which a browser reads out as mixed, come from the element, not from ARIA.",
    "The label is a real <label for> stretched over the whole row, so a click or tap anywhere in it toggles the input. The accessible name is only the option's words, and the description is linked with aria-describedby.",
    "A group is a fieldset with a legend, so a screen reader says the group's name when focus enters it. The help line is linked to the fieldset and is a polite live region, so an error that appears is said once; it marks every input invalid.",
    "A box of its own with aria-invalid shows its description as the error, with a mark and words.",
    "The box is 20px, but the whole row is the target: 36px tall, and 44px on touch screens.",
    "On is shown by a mark inside the box (a check, a dash or a dot), not by color alone. In forced colors the box keeps a real border and the mark takes the system text color.",
    "Keyboard focus draws a 2px outline at a 2px offset around the box. Mouse and touch presses do not show it.",
    "A disabled input is muted, skipped by Tab and exempt from contrast rules. In a group, disable the fieldset and every input follows.",
  ],
};

const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const inWords = (n: number) => WORDS[n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A group whose help line takes an error when every box is off. */
function TopicsGroup({ legend, options, start, error }: { legend: string; options: CheckboxOption[]; start: string[]; error: string }) {
  const [picked, setPicked] = useState(start);
  /* Said once the group is left empty, not while its boxes are being changed; gone the moment one is on. */
  const [told, setTold] = useState(start.length === 0);
  return (
    <div
      className="contents"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTold(!picked.length);
      }}
    >
      <CheckboxGroup
        legend={legend}
        options={options}
        value={picked}
        onValueChange={(next) => {
          setPicked(next);
          if (next.length) setTold(false);
        }}
        error={told ? error : undefined}
        className="w-full max-w-xs"
      />
    </div>
  );
}

const TOPICS: CheckboxOption[] = [
  { value: "comments", label: "Comments", description: "When someone replies to you" },
  { value: "deploys", label: "Deploys" },
  { value: "invoices", label: "Invoices" },
];

const STUDIO: CheckboxOption[] = [
  { value: "domain", label: "Custom domain" },
  { value: "password", label: "Password protection" },
  { value: "badge", label: "Remove the Framer badge", description: "Part of the Studio plan." },
];

function StatesDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <TopicsGroup legend="Email me about" options={TOPICS} start={["comments"]} error="Pick at least one, or we can't reach you." />
      <CheckboxGroup legend="On the Studio plan" options={STUDIO} value={["domain"]} disabled />
    </div>
  );
}

/** A select-all box over its items: a dash while only some are on. */
function SelectAll({ label, items, start, noun, verb }: { label: string; items: string[]; start: string[]; noun: string; verb: string }) {
  const [picked, setPicked] = useState<string[]>(start);
  const all = picked.length === items.length;
  const some = picked.length > 0 && !all;
  const legendId = useId();
  return (
    <div role="group" aria-labelledby={legendId} className="grid w-full max-w-xs">
      <p id={legendId} className="text-small text-fg-muted">
        {label}
      </p>
      <Checkbox label={`All ${noun}`} checked={all ? true : some ? "mixed" : false} onCheckedChange={(on) => setPicked(on ? items : [])} />
      {/* The indent is the box's width plus its gap, so the items line up under the parent's words. */}
      <div className="grid justify-items-start pl-[calc(1.25rem+var(--control-gap))]">
        {items.map((item) => (
          <Checkbox key={item} label={item} checked={picked.includes(item)} onCheckedChange={(on) => setPicked((p) => (on ? [...p, item] : p.filter((x) => x !== item)))} />
        ))}
      </div>
      <p className="text-small text-fg-subtle">
        {cap(inWords(picked.length))} of {inWords(items.length)} {noun} {verb}.
      </p>
    </div>
  );
}

const PAGES = ["Home", "Work", "Journal", "About"];

function SelectAllDemo() {
  return <SelectAll label="Publish matterui.dev" items={PAGES} start={["Home", "Work"]} noun="pages" verb="will go live" />;
}

const TARGETS = [
  { value: "production", label: "Production", description: "matterui.dev, visible to everyone." },
  { value: "preview", label: "Preview", description: "A private link for the client to review." },
  { value: "staging", label: "Staging", description: "staging.matterui.dev, behind a password." },
];

function DeployTargetDemo() {
  const [target, setTarget] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState("");

  return (
    <form
      noValidate
      className="grid w-full max-w-sm gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!target) {
          setStatus("");
          setError("Pick where to deploy.");
          e.currentTarget.querySelector("input")?.focus(); // the group reads its legend and its error
          return;
        }
        setError(undefined);
        setStatus(`Deploying v3 to ${target}.`);
      }}
    >
      <RadioGroup
        legend="Deploy to"
        value={target}
        onValueChange={(v) => {
          setTarget(v);
          setError(undefined);
        }}
        error={error}
      >
        {TARGETS.map((t) => (
          <Radio key={t.value} value={t.value} label={t.label} description={t.description} />
        ))}
      </RadioGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit">Deploy v3</Button>
        <p role="status" className="text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

/* ---------- the overview's tile ---------- */

function DeliverablesTile() {
  return <TopicsGroup legend="Email me about" options={TOPICS} start={["comments"]} error="Pick at least one, or we can't reach you." />;
}

/* ---------- Device's own (plans/024, phase 3): a recorder's recording settings and its export sheet ---------- */

const RECORDING: CheckboxOption[] = [
  { value: "safety", label: "Record a safety track", description: "A second file 12 dB lower, for a take that clips." },
  { value: "pre-roll", label: "Pre-roll two seconds" },
  { value: "clip-marker", label: "Mark the take where it clips" },
];

const SECOND_CARD: CheckboxOption[] = [
  { value: "mirror", label: "Mirror to card B" },
  { value: "split", label: "Split files at 4 GB" },
  { value: "backup", label: "Back up each take to card B", description: "Needs a card in slot B." },
];

function RecordingOptionsDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <TopicsGroup legend="Recording" options={RECORDING} start={["safety", "clip-marker"]} error="Pick at least one, or the recorder keeps its defaults." />
      <CheckboxGroup legend="With a second card" options={SECOND_CARD} value={["mirror"]} disabled />
    </div>
  );
}

const TAKES = ["take_01.wav", "take_02.wav", "take_03.wav", "take_04.wav"];

function ExportTakesDemo() {
  return <SelectAll label="Export scene A" items={TAKES} start={["take_01.wav", "take_02.wav"]} noun="takes" verb="will export" />;
}

const DESTINATIONS = [
  { value: "card A", label: "Card A", description: "The card in the recorder, 3H 12M left." },
  { value: "the computer", label: "Computer", description: "Over USB-C, as a mounted drive." },
  { value: "the phone", label: "Phone", description: "The paired app, over Wi-Fi." },
];

function ExportToDemo() {
  const [target, setTarget] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState("");

  return (
    <form
      noValidate
      className="grid w-full max-w-sm gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!target) {
          setStatus("");
          setError("Pick where to export.");
          e.currentTarget.querySelector("input")?.focus();
          return;
        }
        setError(undefined);
        setStatus(`Exporting take_04 to ${target}.`);
      }}
    >
      <RadioGroup
        legend="Export to"
        value={target}
        onValueChange={(v) => {
          setTarget(v);
          setError(undefined);
        }}
        error={error}
      >
        {DESTINATIONS.map((d) => (
          <Radio key={d.value} value={d.value} label={d.label} description={d.description} />
        ))}
      </RadioGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit">Export take_04</Button>
        <p role="status" className="text-small text-fg-subtle">
          {status}
        </p>
      </div>
    </form>
  );
}

function RecordingTile() {
  return <TopicsGroup legend="Recording" options={RECORDING} start={["safety", "clip-marker"]} error="Pick at least one, or the recorder keeps its defaults." />;
}

/* ---------- Flat's own (plans/024, phase 3): what goes in an issue ---------- */

const ISSUE: CheckboxOption[] = [
  { value: "posts", label: "The week's posts" },
  { value: "outtake", label: "A picture that did not make it" },
  { value: "replies", label: "Replies from readers", description: "Only the ones whose writers said yes." },
];

const PAID: CheckboxOption[] = [
  { value: "paid", label: "Paid posts" },
  { value: "sender", label: "Your own sender address" },
  { value: "footer", label: "No footer", description: "Comes with a paid plan." },
];

function IssueOptionsDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <TopicsGroup legend="In issue fourteen" options={ISSUE} start={["posts", "replies"]} error="Pick at least one, or the issue goes out empty." />
      <CheckboxGroup legend="With a paid plan" options={PAID} value={["paid"]} disabled />
    </div>
  );
}

function IssueOptionsTile() {
  return <TopicsGroup legend="In issue fourteen" options={ISSUE} start={["posts", "replies"]} error="Pick at least one, or the issue goes out empty." />;
}

export default function CheckboxPage() {
  return (
    <Page meta={meta} docs={docs} tile={<DeliverablesTile />} tileByWorld={{ device: <RecordingTile />, flat: <IssueOptionsTile /> }}>
      <Stage
        title="Checkbox"
        tier="instant"
        caption="The option's words lead. Click anywhere on a row, not only the box. A grey legend sits above the group with no frame around it, and a description sits grey under its words. Untick every box: the help line says what to fix, with a mark and words. The disabled group is muted and skipped by Tab."
        code="StatesDemo"
        byWorld={{
          flat: {
            demo: <IssueOptionsDemo />,
            code: "IssueOptionsDemo",
            caption:
              "What goes in this week's issue. The option's words lead, in ink. An empty box is recessed into the paper with no colour and a checked one fills with the ink around its tick. Untick every box: the help line says what to fix, with a mark and words. The paid plan's group is frosted and skipped by Tab.",
          },
          device: {
            demo: <RecordingOptionsDemo />,
            code: "RecordingOptionsDemo",
            caption:
              "A recorder's recording settings. Click anywhere on a row, not only the key. Untick every box: the help line says what to fix. The second card's settings wait for a card in slot B, so the group is muted and skipped by Tab.",
          },
        }}
      >
        <StatesDemo />
      </Stage>

      <Stage
        title="Select all"
        tier="instant"
        caption="The parent shows a dash while only some pages are on, and a check when all are. Clicking it sets every page. The state lives in the DOM, so a screen reader hears it as mixed."
        code="SelectAllDemo"
        byWorld={{
          device: {
            demo: <ExportTakesDemo />,
            code: "ExportTakesDemo",
            caption: "The parent shows a dash while only some takes are on, and a check when all are. Clicking it sets every take. The state lives in the DOM, so a screen reader hears it as mixed.",
          },
        }}
      >
        <SelectAllDemo />
      </Stage>

      <Stage
        title="Radio group"
        tier="instant"
        caption="Arrow keys move between the radios and select, because they share one name. Press Deploy with nothing picked: the help line says what to fix, with a mark and words, and focus moves in."
        code="DeployTargetDemo"
        byWorld={{
          device: {
            demo: <ExportToDemo />,
            code: "ExportToDemo",
            caption: "Arrow keys move between the radios and select, because they share one name. Press Export with nothing picked: the group gets a fault in words, linked to the fieldset, and focus moves in.",
          },
        }}
      >
        <DeployTargetDemo />
      </Stage>

      <TryIt of="Checkbox" component={Checkbox} props={{ label: "Send the invoice to Marlow Labs", description: "A PDF goes to billing@marlowlabs.com.", defaultChecked: true }} controls={["label", "description", { name: "disabled", type: "boolean" }]} />
    </Page>
  );
}
