import { useState } from "react";
import { FileBrowser, WaveformGlyph, WaveformPreview, type FileItem } from "@/components/file-browser";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "file-browser",
  title: "File browser",
  lede: "A session file list with Quick Look preview, cobalt screen selection, and micro-keycap transport.",
  order: 1.05,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Browse session takes or workspace files on a clean light screen parted by 1px hairlines. Arrow keys or pointer move the cobalt selection bar; Space opens the Quick Look split preview pane beside the list with a monochrome waveform and red playhead. Built for Device.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Focus stays on the listbox. Arrow keys move the cobalt selection bar cleanly between rows and play Device's detent voice; Space, ArrowRight, or the space keycap opens the Quick Look preview pane beside the list, drawing the rows in from the right so names stay clear. Nothing moves or sounds on load.",
};

export const docs: PageDocs = {
  components: ["file-browser"],
  exports: ["FileBrowser", "WaveformGlyph", "WaveformPreview"],
  usage: `import { useState } from "react";
import { FileBrowser, WaveformGlyph, WaveformPreview, type FileItem } from "@/components/file-browser";

const takes: (FileItem & { seed: number; spec: string })[] = [
  { id: "1188", name: "take_1188.wav", icon: <WaveformGlyph seed={1188} />, meta: "0:04", lengthSec: 4, seed: 1188, spec: "0:04 · 48 kHz · 24 bit · Mono" },
  { id: "1191", name: "take_1191.wav", icon: <WaveformGlyph seed={1191} />, meta: "0:03", lengthSec: 3, seed: 1191, spec: "0:03 · 48 kHz · 24 bit · Mono" },
];

export function SessionFiles() {
  const [selected, setSelected] = useState("1191");
  const [previewing, setPreviewing] = useState(true);
  return (
    <FileBrowser
      path={["Library", "Session 12"]}
      items={takes}
      value={selected}
      onChange={setSelected}
      previewing={previewing}
      onPreviewChange={setPreviewing}
      noun="take"
      renderPreview={(item) => <WaveformPreview seed={item.seed} name={item.name} spec={item.spec} />}
    />
  );
}`,
  use: [
    "Browsing session recordings, diffs, or workspace files where an inline Quick Look preview beats opening a separate dialog.",
    "Hardware-styled Device workspaces that keep path, list, preview, and footer micro-keycaps on one clean screen parted by hairlines.",
  ],
  skip: [
    "Deep nested directory trees with multi-level expand/collapse. Use Tree.",
    "Global jump-to-anything search across pages and actions. Use Command menu.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through the file list."],
    [["Space", "ArrowRight"], "Opens or toggles the Quick Look split preview pane."],
    [["ArrowLeft", "Escape"], "Closes the Quick Look preview pane."],
    [["Home", "End"], "Jumps to the first or last file in the list."],
    [["Enter"], "Opens the selected file."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant pointing at the selected option, keeping one tab stop for the entire list.",
    "Status updates and preview changes announce politely through a live region.",
    "Under reduced motion the selection bar and split preview switch immediately with zero travel.",
  ],
};

type TakeFile = FileItem & { seed: number; spec: string; playhead: number };

const SESSION_TAKES: TakeFile[] = [
  { id: "1188", name: "take_1188.wav", icon: <WaveformGlyph seed={1188} />, meta: "0:04", lengthSec: 4, seed: 1188, spec: "0:04 · 48 kHz · 24 bit · Mono", playhead: 0.22 },
  { id: "1189", name: "take_1189.wav", icon: <WaveformGlyph seed={1189} />, meta: "0:06", lengthSec: 6, seed: 1189, spec: "0:06 · 48 kHz · 24 bit · Mono", playhead: 0.34 },
  { id: "1190", name: "take_1190.wav", icon: <WaveformGlyph seed={1190} />, meta: "0:05", lengthSec: 5, seed: 1190, spec: "0:05 · 48 kHz · 24 bit · Mono", playhead: 0.18 },
  { id: "1191", name: "take_1191.wav", icon: <WaveformGlyph seed={1191} />, meta: "0:03", lengthSec: 3, seed: 1191, spec: "0:03 · 48 kHz · 24 bit · Mono", playhead: 0.12 },
  { id: "1192", name: "take_1192.wav", icon: <WaveformGlyph seed={1192} />, meta: "0:07", lengthSec: 7, seed: 1192, spec: "0:07 · 48 kHz · 24 bit · Mono", playhead: 0.41 },
  { id: "1193", name: "take_1193.wav", icon: <WaveformGlyph seed={1193} />, meta: "0:04", lengthSec: 4, seed: 1193, spec: "0:04 · 48 kHz · 24 bit · Mono", playhead: 0.28 },
];

function SessionBrowserDemo() {
  const [selected, setSelected] = useState("1191");
  const [previewing, setPreviewing] = useState(true);
  const [opened, setOpened] = useState<{ text: string; detail?: string } | null>(null);
  const run = useSelfRun(
    (n) => {
      setSelected(SESSION_TAKES[(n + 4) % SESSION_TAKES.length]!.id);
      setOpened(null);
    },
    { every: 2200, first: 1200 },
  );

  return (
    <div ref={run.ref} className="w-full max-w-xl">
      <FileBrowser
        path={["Library", "Session 12"]}
        items={SESSION_TAKES}
        value={selected}
        onChange={(id) => {
          setSelected(id);
          setOpened(null);
        }}
        previewing={previewing}
        onPreviewChange={setPreviewing}
        onOpen={(item) => setOpened({ text: "Loaded", detail: item.name })}
        status={opened}
        noun="take"
        renderPreview={(item) => (
          <WaveformPreview seed={item.seed} name={item.name} spec={item.spec} playhead={item.playhead} />
        )}
      />
    </div>
  );
}

function ListOnlyDemo() {
  const [selected, setSelected] = useState("1189");
  const [previewing, setPreviewing] = useState(false);

  return (
    <div className="w-full max-w-xl">
      <FileBrowser
        path={["Library", "Session 12"]}
        items={SESSION_TAKES}
        value={selected}
        onChange={setSelected}
        previewing={previewing}
        onPreviewChange={setPreviewing}
        noun="take"
        bezel={false}
        renderPreview={(item) => (
          <WaveformPreview seed={item.seed} name={item.name} spec={item.spec} playhead={item.playhead} />
        )}
      />
    </div>
  );
}

export default function FileBrowserPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SessionBrowserDemo />}>
      <Stage
        title="Session 12 with Quick Look"
        tier="responsive"
        size="lg"
        code="SessionBrowserDemo"
        caption="Arrow through the takes or press Space to toggle Quick Look. The cobalt selection bar tracks the active row and the monochrome waveform preview sits behind a single hairline with a red playhead."
      >
        <SessionBrowserDemo />
      </Stage>

      <Stage
        title="Frameless on the faceplate"
        tier="responsive"
        size="lg"
        code="ListOnlyDemo"
        caption="Pass bezel={false} when the browser sits directly on an existing hardware screen. Right-aligned durations stay visible until Space opens Quick Look."
      >
        <ListOnlyDemo />
      </Stage>
    </Page>
  );
}
