import { useEffect, useRef, useState } from "react";
import { Composer, ModelPicker, type ComposerFile, type ModelChoice } from "@/components/composer";
import { ClaudeLogo, GeminiLogo, GrokLogo, OpenAILogo } from "@/components/model-logos";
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
    matte: "One sheet of white paper you write on. Click anywhere on it and type; nothing lights up, and the ring is for the keyboard. Under the words are add, the model, your voice and Send. Files can be picked, dropped or pasted, @ offers files and / offers skills. Speaking turns the row into your voice as a line of bars while the words arrive in the field.",
    device: "Where the person writes to an agent: a prompt typed in one well cut into the body, the files as chips in it, and a row of keys along its foot, where Send is the accent key and turns into Stop while the agent answers. Focus rings the well in steps on the instant tier, and the box never moves.",
  },
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["composer", "model-logos"],
  exports: ["Composer", "ModelPicker", "FileChip"],
  usage: `import { useState } from "react";
import { Composer, ModelPicker, type ComposerFile } from "@/components/composer";
import { ClaudeLogo, OpenAILogo } from "@/components/model-logos";
import { useDevice, useVisibleScreen } from "@/motion";

const [files, setFiles] = useState<ComposerFile[]>([
  { id: "plans", name: "plans.ts", onRemove: () => setFiles((all) => all.filter((f) => f.id !== "plans")) },
]);
const [streaming, setStreaming] = useState(false);
const [model, setModel] = useState("Claude Opus 5.6");
const [thinking, setThinking] = useState("Medium");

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
  onFiles={(picked) => upload(picked)}
  suggest={{ "@": [{ name: "checkout.tsx", note: "src/pages" }], "/": [{ name: "review", note: "Read the changes" }] }}
  tools={
    <ModelPicker
      models={[
        { name: "Claude Opus 5.6", short: "Opus 5.6", note: "Hard work", logo: <ClaudeLogo />, thinking: ["Low", "Medium", "High", "Extra high", "Max"] },
        { name: "GPT-6.3 Astra", logo: <OpenAILogo />, thinking: ["Low", "Medium", "High", "Extra high", "Max"] },
      ]}
      value={model}
      onValueChange={setModel}
      thinking={{ value: thinking, onValueChange: setThinking }}
    />
  }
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
    [["ArrowUp"], "In an empty field with no list open, brings back the last message sent."],
    [["@", "/"], "Offers files or skills above the field. Up and Down choose, Enter or Tab writes the name, and Esc closes the list."],
    [["Esc"], "Stops the answer while it streams and the field has focus."],
    [["Tab"], "Moves through each chip's remove button, the field, your tools and Send. A disabled Send is skipped."],
    [["Enter", "Space"], "On a button, presses it. Removing a chip moves focus to the next chip, or to the field."],
  ],
  a11y: [
    "The field is a real textarea with a visually hidden label (the aria-label prop, \"Message\" by default). The placeholder is never the name.",
    "Send and Stop are one button whose name changes, so focus stays on it when they swap. After Send or Stop is pressed from the keyboard or a mouse, focus goes back to the field; after a tap it is left alone, so the keyboard does not open. If the answer ends while Stop has focus, focus moves to the field instead of falling to the page.",
    "A disabled Send is out of the Tab order and says nothing about why, so say it next to the composer: an approval is waiting, the thread is archived.",
    "Pass blocked when only sending is stopped. The field and every control stay on, Send is off, and the reason describes the field and Send. It is announced once when it appears and once when it goes.",
    "Enter never sends while an input method is composing (isComposing, or the keyCode 229 that Safari reports), so confirming a candidate in Japanese or Chinese does not send half a word.",
    "The chips are a list, and each remove button is named for its file (\"Remove brief.pdf\"). A polite message says \"Attached\" and \"Removed\". An upload's percent is read with the chip (\"uploading 64 percent\") and is not announced on every change.",
    "Text is 16px on coarse pointers so iOS does not zoom. Send, Stop and the tools are 44px on coarse pointers and on compact screens, and each chip's remove button has a 44px target on touch.",
    "On a touch screen the soft keyboard has no Shift, so Return adds a line and Send sends. A compact screen adds the bottom safe-area inset under the composer, and the caller keeps it above the keyboard (useVisibleScreen in @/motion).",
    "The focus ring wraps the field from the keyboard, and the buttons draw their own. Under forced colors the edge is a real border and focus is an outline.",
    "The composer does not announce the answer. Say \"answering\" and \"answered\" in the chat's own live region, and never the words as they stream.",
  ],
};

/** Real models with the thinking levels each one has. Names move fast: check the maker's page before you ship yours. */
const DEEP = ["Low", "Medium", "High", "Extra high"];
const MODELS: ModelChoice[] = [
  { name: "Claude Opus 5.6", short: "Opus 5.6", logo: <ClaudeLogo />, thinking: [...DEEP, "Max"] },
  { name: "Claude Sonnet 5.6", short: "Sonnet 5.6", logo: <ClaudeLogo />, thinking: [...DEEP, "Max"] },
  { name: "Claude Haiku 5.5", short: "Haiku 5.5", logo: <ClaudeLogo />, thinking: ["Off", ...DEEP, "Max"] },
  { name: "GPT-6.3 Astra", logo: <OpenAILogo />, thinking: [...DEEP, "Max"] },
  { name: "Gemini Neon", logo: <GeminiLogo />, thinking: DEEP },
  { name: "Grok 4.7", logo: <GrokLogo />, thinking: DEEP },
];

const SUGGEST = {
  "@": [
    { name: "checkout.tsx", note: "src/pages" },
    { name: "pay.ts", note: "src/lib" },
    { name: "Northwind brief", note: "Document" },
    { name: "Halo site", note: "Project" },
  ],
  "/": [
    { name: "review", note: "Read the changes" },
    { name: "test", note: "Write and run tests" },
    { name: "deploy", note: "Put it live" },
  ],
};

/** The model and how hard it thinks, as the app would hold them. */
function Model() {
  const [model, setModel] = useState("Claude Opus 5.6");
  const [level, setLevel] = useState("Medium");
  return <ModelPicker models={MODELS} value={model} onValueChange={setModel} thinking={{ value: level, onValueChange: setLevel }} />;
}

/** Files as the app would hold them: each goes up a little at a time, and a picture shows itself. */
function useFiles() {
  const [files, setFiles] = useState<ComposerFile[]>([]);
  const next = useRef(0);
  /* The pictures' addresses, let go when a file leaves, a message is sent or the page is left. */
  const urls = useRef(new Set<string>());
  const letGo = (url: string) => {
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  };
  useEffect(() => {
    const all = urls.current;
    return () => all.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const uploading = files.some((f) => (f.progress ?? 100) < 100);
  useEffect(() => {
    if (!uploading) return;
    const timer = window.setInterval(() => setFiles((all) => all.map((f) => ((f.progress ?? 100) < 100 ? { ...f, progress: (f.progress ?? 0) + 10 } : f))), 120);
    return () => window.clearInterval(timer);
  }, [uploading]);
  const add = (picked: File[]) =>
    setFiles((all) => [
      ...all,
      ...picked.map((file) => {
        const id = `file-${next.current++}`;
        const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
        if (preview) urls.current.add(preview);
        const onRemove = () => {
          if (preview) letGo(preview);
          setFiles((now) => now.filter((f) => f.id !== id));
        };
        return { id, name: file.name, size: file.size, progress: 0, preview, onRemove };
      }),
    ]);
  return { files, add, clear: () => {
      urls.current.forEach(letGo);
      setFiles([]);
    },
  };
}

/** What the sample hears. A real app opens the microphone here and puts what it hears in the field. */
const HEARD = "The last step of checkout feels slow. Can you find out why and fix it?".split(" ");

function useSampleVoice(text: string, setText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const before = useRef("");
  useEffect(() => {
    if (!listening) return;
    let beat = 0;
    const timer = window.setInterval(() => {
      beat++;
      const words = Math.floor(beat / 3);
      const speaking = words <= HEARD.length;
      setLevel(speaking ? 0.25 + 0.6 * Math.abs(Math.sin(beat * 1.7) * Math.cos(beat * 0.6)) : 0);
      if (speaking) setText([before.current, ...HEARD.slice(0, words)].filter(Boolean).join(" "));
    }, 90);
    return () => window.clearInterval(timer);
  }, [listening, setText]);
  return {
    listening,
    level,
    onStart: () => {
      before.current = text;
      setListening(true);
    },
    onDone: () => setListening(false),
    onCancel: () => {
      setListening(false);
      setText(before.current);
    },
  };
}

function StudioDemo() {
  const { files, add, clear } = useFiles();
  const [text, setText] = useState("");
  const voice = useSampleVoice(text, setText);
  const [streaming, setStreaming] = useState(false);
  const [note, setNote] = useState("");
  const answer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(answer.current), []);

  return (
    <div className="w-full max-w-2xl max-sm:w-[calc(100%+2.5rem)] max-sm:max-w-none max-sm:-mx-5">
      <p role="status" className="sr-only">
        {note}
      </p>
      <Composer
        placeholder="What are we making?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        streaming={streaming}
        onSend={(sent) => {
          setText("");
          clear();
          setStreaming(true);
          setNote(`Matter is answering: “${sent}”`);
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
        onFiles={add}
        suggest={SUGGEST}
        voice={voice}
        tools={<Model />}
      />
    </div>
  );
}

function FilesDemo() {
  const [names, setNames] = useState(["northwind-brief.pdf", "atlas-moodboard.pdf"]);
  const files: ComposerFile[] = names.map((name, i) => ({ id: name, name, ...(i === 1 ? { progress: 64 } : { size: 2516582, progress: 100 }), onRemove: () => setNames((all) => all.filter((x) => x !== name)) }));
  return (
    <div className="grid w-full max-w-md max-sm:w-[calc(100%+2.5rem)] max-sm:max-w-none max-sm:-mx-5">
      <Composer aria-label="Ask about these files" placeholder="Ask about these files" files={files} tools={<Model />} />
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

/** The model picked has run out. The message stays, every control works, and one press moves to a model that has not. */
function BlockedDemo() {
  const { files, add, clear } = useFiles();
  const [text, setText] = useState("The Halo build failed again. Can you look?");
  const voice = useSampleVoice(text, setText);
  const [model, setModel] = useState("Claude Opus 5.6");
  const [level, setLevel] = useState("Medium");
  const [note, setNote] = useState("");
  const usedUp = model === "Claude Opus 5.6";

  return (
    <div className="w-full max-w-2xl">
      <p role="status" className="sr-only">
        {note}
      </p>
      <Composer
        placeholder="Message Matter"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onSend={(sent) => {
          setText("");
          clear();
          setNote(`Sent: “${sent}”`);
        }}
        files={files}
        onFiles={add}
        voice={voice}
        tools={<ModelPicker models={MODELS} value={model} onValueChange={setModel} thinking={{ value: level, onValueChange: setLevel }} />}
        blocked={usedUp ? { reason: "Opus 5.6 is used up until Monday", action: { label: "Use Sonnet 5.6", onPress: () => setModel("Claude Sonnet 5.6") } } : undefined}
      />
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
      className="flex h-136 w-full max-w-sm flex-col overflow-hidden rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=matte]]:bg-surface-1"
    >
      <div className="grid flex-1 content-start gap-4 p-4">
        <p className="matter-raised max-w-[85%] justify-self-end rounded-surface px-4 py-3 text-body text-fg in-[[data-material=matte]]:bg-fg in-[[data-material=matte]]:text-canvas in-[[data-material=matte]]:shadow-none">The Halo build failed again. Can you look?</p>
      </div>
      <div className="px-4 pb-4">
        <Composer placeholder="Message Matter" files={files} tools={<Model />} />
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
        code="StudioDemo"
        caption="Click and write. The plus takes files, and so does a drop or a paste; a picture shows as a picture. Type @ for a file or / for a skill, and choose with the arrows and Enter. The model button also sets how hard it thinks. The microphone plays a sample here: the words arrive in the field and you keep them or go back. Send becomes Stop while Matter answers."
      >
        <StudioDemo />
      </Stage>

      <Stage
        title="With files"
        tier="instant"
        code="FilesDemo"
        caption="Two files the ask is about, one still on its way up. Point at one, or Tab to it, for its remove button."
      >
        <FilesDemo />
      </Stage>

      <Stage
        title="Disabled"
        tier="instant"
        size="lg"
        code="DisabledDemo"
        byWorld={{
          matte: {
            demo: <BlockedDemo />,
            title: "Why it cannot send",
            code: "BlockedDemo",
            caption:
              "Opus 5.6 is used up, and only Send knows it. The message stays, and the plus, the model and the microphone all work. Under the composer the reason sits beside a warning mark, with a button that switches to Sonnet 5.6 and frees Send. Pick Opus again and the reason comes back.",
          },
        }}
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
