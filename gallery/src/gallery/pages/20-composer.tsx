import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { ChevronDownIcon } from "@/components/icons";
import { Composer, type ComposerFile } from "@/components/composer";
import { DeviceProvider } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "composer",
  title: "Composer",
  lede: "Where you write to an agent.",
  order: 11.02,
  group: "Agents",
  verbs: ["type"],
  summary:
    "Where the person writes to an agent: what you write sits on one paper with no frame inside it, the context chips are quiet, the model is a ghost button and Send is the one primary action, with its key. Send turns into Stop while the agent answers. Only colors and the edge fade, on the instant tier, and a context chip enters on the responsive tier.",
  summaryByWorld: {
    device: "Where the person writes to an agent: a prompt typed in one well cut into the body, the files as chips in it, and a row of keys along its foot, where Send is the accent key and turns into Stop while the agent answers. Focus rings the well in steps on the instant tier, and the box never moves.",
  },
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["composer"],
  exports: ["Composer", "FileChip"],
  usage: `import { useState } from "react";
import { Composer, type ComposerFile } from "@/components/composer";
import { useDevice, useVisibleScreen } from "@/motion";

const [files, setFiles] = useState<ComposerFile[]>([
  { id: "plans", name: "plans.ts", onRemove: () => setFiles((all) => all.filter((f) => f.id !== "plans")) },
]);
const [streaming, setStreaming] = useState(false);

// Send turns into Stop while streaming. The field clears itself after onSend.
<Composer
  placeholder="Message Matter"
  streaming={streaming}
  onSend={(text) => {
    setStreaming(true);
    askMatter(text).finally(() => setStreaming(false));
  }}
  onStop={() => {
    cancelAnswer();
    setStreaming(false);
  }}
  files={files}
  tools={<Button size="sm" variant="ghost" type="button">Matter <ChevronDownIcon /></Button>}
/>

// A phone: its keyboard has no Shift, so Return adds a line and Send sends. Keep the composer
// above the keyboard by sizing the chat to the visible screen.
const { compact } = useDevice();
const screen = useVisibleScreen(compact);
<div className="flex flex-col" style={{ height: screen ? screen.height : "100dvh" }}>
  <Composer onSend={askMatter} />
</div>`,
  use: [
    "The place a person writes to an agent: a chat, the prompt box on an empty view, a reply box in an agent's side panel.",
    "Writing that grows. The field takes eight lines before it scrolls.",
    "An agent that answers over time. Pass streaming and Send becomes Stop, and Esc stops the answer too.",
    "Context the ask is about. Pass files, and each shows as a quiet chip that can be lifted out.",
  ],
  skip: [
    "A one-line field with a label in a form. Use Field, or Textarea for a longer one.",
    "A search box. Use Input, or Command menu to jump to a page or an action.",
    "A comment box where no agent answers. The Stop button and the context chips are for an agent, so use Textarea and a Button.",
    "A sent message's files. Use FileChip on its own, with no onRemove.",
    "A long form field that a page submits. A composer sends on Enter, so it does not belong in a form.",
  ],
  keyboard: [
    [["⌘Enter", "Ctrl+Enter"], "Sends from the field. While the answer streams it sends nothing."],
    [["Enter"], "Sends where this world sends on Enter, and otherwise adds a new line. While the answer streams it sends nothing."],
    [["Shift+Enter"], "Starts a new line."],
    [["Esc"], "Stops the answer while it streams and the field has focus."],
    [["Tab"], "Moves through each chip's remove button, the field, your tools and Send. A disabled Send is skipped."],
    [["Enter", "Space"], "On a button, presses it. Removing a chip moves focus to the next chip, or to the field."],
  ],
  a11y: [
    "The field is a real textarea with a visually hidden label (the aria-label prop, \"Message\" by default). The placeholder is never the name.",
    "Send and Stop are one button whose name changes, so focus stays on it when they swap. After Send or Stop is pressed, focus goes back to the field. If the answer ends while Stop has focus, focus moves to the field instead of falling to the page.",
    "A disabled Send is out of the Tab order and says nothing about why, so say it next to the composer: an approval is waiting, the thread is archived.",
    "Enter never sends while an input method is composing (isComposing, or the keyCode 229 that Safari reports), so confirming a candidate in Japanese or Chinese does not send half a word.",
    "The chips are a list, and each remove button is named for its file (\"Remove brief.pdf\"). A polite message says \"Attached\" and \"Removed\". An upload's percent is read with the chip (\"uploading 64 percent\") and is not announced on every change.",
    "Text is 16px on coarse pointers so iOS does not zoom. Send, Stop and the tools are 44px on coarse pointers and on compact screens, and each chip's remove button has a 44px target on touch.",
    "On a touch screen the soft keyboard has no Shift, so Return adds a line and Send sends. A compact screen adds the bottom safe-area inset under the composer, and the caller keeps it above the keyboard (useVisibleScreen in @/motion).",
    "The focus ring wraps the field from the keyboard, and the buttons draw their own. Under forced colors the edge is a real border and focus is an outline.",
    "The composer does not announce the answer. Say \"answering\" and \"answered\" in the chat's own live region, and never the words as they stream.",
  ],
};

/** The model picker: a ghost button in the quiet row. */
function ModelPicker() {
  return (
    <Button size="sm" variant="ghost" type="button" aria-label="Model: Matter">
      Matter
      <ChevronDownIcon />
    </Button>
  );
}

function StudioDemo() {
  const drop = (id: string) => () => setFiles((all) => all.filter((f) => f.id !== id));
  const [files, setFiles] = useState<ComposerFile[]>(() => [
    { id: "brief", name: "northwind-brief.pdf", size: 2516582, onRemove: drop("brief") },
    { id: "moodboard", name: "atlas-moodboard.png", progress: 64, onRemove: drop("moodboard") },
  ]);
  const [streaming, setStreaming] = useState(false);
  const [note, setNote] = useState("Type a message, then press Send.");
  const answer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(answer.current), []);

  return (
    <div className="grid w-full max-w-2xl gap-4">
      <p role="status" className="truncate text-small text-fg-subtle">
        {note}
      </p>
      <Composer
        placeholder="Message Matter"
        streaming={streaming}
        onSend={(text) => {
          setStreaming(true);
          setNote(`Matter is answering: “${text}”`);
          answer.current = window.setTimeout(() => {
            setStreaming(false);
            setNote("Matter answered. Send another message.");
          }, 4000);
        }}
        onStop={() => {
          window.clearTimeout(answer.current);
          setStreaming(false);
          setNote("Stopped. Matter keeps what it had written.");
        }}
        files={files}
        tools={<ModelPicker />}
      />
    </div>
  );
}

function CrewAskDemo() {
  const [chips, setChips] = useState<string[]>(["plans.ts", "tax.ts", "Stripe docs"]);
  const files: ComposerFile[] = chips.map((name) => ({ id: name, name, onRemove: () => setChips((all) => all.filter((x) => x !== name)) }));
  return (
    <div className="grid w-full max-w-md">
      <Composer
        aria-label="Ask the crew"
        placeholder="Ask the crew to change something…"
        defaultValue="Make checkout retry on network errors, and add a test for it"
        files={files}
        tools={<ModelPicker />}
      />
    </div>
  );
}

function DisabledDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-2">
      <Composer placeholder="Message Matter" disabled />
      <p className="px-4 text-caption text-fg-subtle">This chat is archived. Start a new one to keep writing.</p>
    </div>
  );
}

function PhoneChat() {
  const [files, setFiles] = useState<ComposerFile[]>([
    { id: "log", name: "marlow-labs-brand-guidelines-v3-final.pdf", size: 48231, onRemove: () => setFiles([]) },
  ]);
  return (
    <div
      role="group"
      aria-label="A chat on a phone"
      className="flex h-136 w-full max-w-sm flex-col overflow-hidden rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0"
    >
      <div className="grid flex-1 content-start gap-4 p-4">
        <p className="matter-raised max-w-[85%] justify-self-end rounded-surface px-4 py-3 text-body text-fg">The Halo build failed again. Can you look?</p>
        <p className="text-small text-fg-subtle">Matter's answer appears here.</p>
      </div>
      <div className="px-4 pb-4">
        <Composer placeholder="Message Matter" files={files} tools={<ModelPicker />} />
      </div>
    </div>
  );
}

/** The same composer, forced to the phone path so a desktop can preview it. A real phone needs no wrapper. */
function PhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <PhoneChat />
    </DeviceProvider>
  );
}

export default function ComposerPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Message Matter"
        tier="instant"
        size="lg"
        code="StudioDemo"
        caption="A message to Matter in the studio, with two files the ask is about; one is still uploading at 64%. Send stays off while the field is empty. Send a message and it becomes Stop for a few seconds, or press Esc in the field to stop it. The two swap at once. Remove a chip and it fades out on the exit token. The field grows a line at a time and snaps, never eases."
      >
        <StudioDemo />
      </Stage>

      <Stage
        title="Ask the crew"
        tier="instant"
        code="CrewAskDemo"
        caption="The same field for a crew: the ask, quiet context chips, the model as a ghost button in the tools, and Send."
      >
        <CrewAskDemo />
      </Stage>

      <Stage
        title="Disabled"
        tier="instant"
        size="lg"
        code="DisabledDemo"
        caption="A disabled composer lies flat and is skipped by Tab. Say why beside it."
      >
        <DisabledDemo />
      </Stage>

      <Stage
        title="Phone"
        tier="instant"
        size="lg"
        code="PhoneDemo"
        caption="On a phone the model picker and Send grow to 44px, the text is 16px and the chip's remove button has a 44px target. The soft keyboard has no Shift, so Return adds a line and Send sends. The caller keeps the composer above the keyboard with useVisibleScreen. A long file name is cut with an ellipsis."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
