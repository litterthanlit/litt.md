import { CodeBlock } from "@/components/code-block";
import { DeviceProvider } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "code-block",
  title: "Code block",
  lede: "Code, quiet and copyable.",
  order: 11.10,
  group: "Agents",
  verbs: ["press"],
  summary:
    "Code in an answer, in a tool's output, or a diff. Mono in one grey well with no header bar and no hairline, the filename as a grey line above it, Copy in the corner on hover or focus, highlighting in the foreground's tones only, and a diff whose sign carries the status color. Long code scrolls inside the well. Nothing moves.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["code-block"],
  exports: ["CodeBlock"],
  usage: `import { CodeBlock } from "@/components/code-block";

// A file in an answer. The language picks the highlighting, and the filename is one grey line above the well.
<CodeBlock lang="ts" filename="next.config.ts" code={source} />

// A diff: the first character of every line is its sign (+, - or a space).
<CodeBlock lang="diff" filename="src/app/layout.tsx" label="Fix for the missing font" code={patch} />

// A terminal session, numbered. Long output scrolls inside the well.
<CodeBlock lang="shell" lineNumbers label="Build output" code={log} />`,
  use: [
    "Code the agent wrote or ran: a file in an answer, the output of a command, or a patch it made.",
    "A change to show as a diff, so the person sees what moved and not the whole file. The sign carries the color, and the words are there for a screen reader.",
    "Long output. A build log scrolls inside the well, so it never pushes the answer off the screen.",
    "Something to copy. Copy shows on hover or focus and puts exactly the text you passed on the clipboard, a diff with its signs included.",
    "More than one block on a page. Give each a label or a filename, so a keyboard user hears which one has focus.",
  ],
  skip: [
    "A word of code inside a sentence. Use the inline code style of Message text.",
    "The input and output of one tool call. Use ToolCall, which shows them under its own row.",
    "A key or a shortcut. Use Kbd.",
    "Code the reader edits. This is a read-only block, so use a code editor.",
    "A language other than tsx, ts, jsx or js that needs colors. It shows as plain mono, because Matter UI does not ship a rainbow theme.",
  ],
  keyboard: [
    [["Tab"], "Moves to the code, then to the Copy button, which appears when it takes focus. The code takes focus so it can be scrolled."],
    [["←", "→", "↑", "↓"], "Scrolls the focused code sideways or down."],
    [["Page Up", "Page Down", "Home", "End"], "Scrolls the focused code by a page, or to its start or end."],
    [["Enter", "Space"], "Presses the focused Copy button."],
  ],
  a11y: [
    "The code sits in a focusable group named by label. It defaults to the filename, or \"Code\". The filename line above the well is hidden from screen readers when it is also the name, so it is heard once. Because the block is focusable, a keyboard user can scroll long lines and tall blocks. Give two blocks on one page two different names.",
    "The Copy button is named for the block (\"Copy next.config.ts\", or \"Copy code\" when there is no name) and has a tooltip that says Copy, then Copied. After a press the icon becomes a check at once, and a polite live region says \"Copied\", or says how to copy by hand if the browser refused. No toast.",
    "In a diff the sign column is hidden from screen readers, and each added or removed line starts with hidden words, \"Added:\" or \"Removed:\". Context lines say nothing. Color is never the only signal: the sign and the words say it too.",
    "Line numbers and diff signs are hidden from screen readers and cannot be selected, so a hand selection gives the code only. Copy gives the text as you passed it.",
    "Comments and removed lines use fg-subtle, and the other tones are fg and fg-muted, all on the grey well. The page's axe run checks them in both themes.",
    "Highlighting never leans on color to carry meaning. Keywords, strings and comments step through tones of the foreground and a hint of the accent text, which the words around them already explain.",
    "On a touch screen the Copy button is always visible and grows to 44px. It sits in the well's corner, outside the scroller, so it stays put while the code scrolls.",
    "Nothing moves. Under reduced motion there is nothing to turn off.",
  ],
};

/* The Framer code component on the Halo site: a build badge with property controls. */
const BADGE = `import { addPropertyControls, ControlType } from "framer";

type Props = {
  project: string;
  status: "live" | "building" | "failed";
};

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 */
export default function BuildBadge({ project, status }: Props) {
  const label = status === "live" ? "Live" : status === "building" ? "Building" : "Failed";
  return (
    <div style={{ display: "inline-flex", gap: 8, padding: "4px 8px", fontFamily: "Geist Mono" }}>
      <span>{project}</span>
      <span>{label}</span>
    </div>
  );
}

addPropertyControls(BuildBadge, {
  project: { type: ControlType.String, defaultValue: "Halo" },
  status: { type: ControlType.Enum, options: ["live", "building", "failed"], defaultValue: "live" },
});`;

/* The build that failed on the old font import. */
const BUILD_LOG = [
  "$ npm run build",
  "",
  "> halo-site@1.4.0 build",
  "> next build",
  "",
  "▲ Next.js 16.5.3 (Turbopack)",
  "  Creating an optimized production build ...",
  "",
  "> Build error occurred",
  "Error: Turbopack build failed with 1 error:",
  "./src/app/layout.tsx:1:1",
  "Error: Module not found: Can't resolve '@fontsource/inter/400.css'",
  "",
  "https://nextjs.org/docs/messages/module-not-found",
].join("\n");

/* The fix Matter made. The first character of each line is its sign. */
const FIX = [
  "@@ -1,9 +1,9 @@",
  "-import \"@fontsource/inter/400.css\";",
  "+import { GeistSans } from \"geist/font/sans\";",
  " import \"./globals.css\";",
  " ",
  " export default function RootLayout({ children }: { children: React.ReactNode }) {",
  "   return (",
  "-    <html lang=\"en\" className=\"font-inter\">",
  "+    <html lang=\"en\" className={GeistSans.className}>",
  "       <body>{children}</body>",
  "     </html>",
  "   );",
].join("\n");

/* next.config.ts of the Halo site. */
const NEXT_CONFIG = `import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "framerusercontent.com" }],
  },
  async redirects() {
    return [
      { source: "/work/halo", destination: "/projects/halo", permanent: true },
      { source: "/work/northwind", destination: "/projects/northwind", permanent: true },
      { source: "/work/atlas", destination: "/projects/atlas", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
  experimental: {
    optimizePackageImports: ["motion"],
  },
};

export default config;`;

/* One line that is wider than any column. */
const LONG_LINE = `const csp = "default-src 'self'; img-src 'self' framerusercontent.com data:; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; connect-src 'self' https://vitals.vercel-insights.com";`;

/* The lead: one short file, whole, with no line wider than a phone. */
const LIVE_BADGE = `function Badge({ site }) {
  return (
    <p>
      {site.name}
      {site.live && " is live"}
    </p>
  );
}`;

const SHORT_SIGN_UP = `function SignUp() {
  return (
    <form action="/join">
      <input type="email" />
      <button>Join</button>
    </form>
  );
}`;

const SHORT_SLATE = `import { onTake } from "./sdk";

onTake((take) => {
  // 1 dB under clipping
  if (take.peak > -1) {
    take.mark("Check the level");
  }
});`;

function FileDemo() {
  return (
    <div className="w-full min-w-0 max-w-md">
      <CodeBlock lang="tsx" filename="Badge.tsx" code={LIVE_BADGE} />
    </div>
  );
}

function SignUpFileDemo() {
  return (
    <div className="w-full min-w-0 max-w-md">
      <CodeBlock lang="tsx" filename="SignUp.tsx" code={SHORT_SIGN_UP} />
    </div>
  );
}

function SlateFileDemo() {
  return (
    <div className="w-full min-w-0 max-w-md">
      <CodeBlock lang="ts" filename="slate.ts" code={SHORT_SLATE} />
    </div>
  );
}

function FilesDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-6">
      <CodeBlock lang="tsx" filename="BuildBadge.tsx" code={BADGE} />
      <CodeBlock lang="shell" label="Build output for halo-site" code={BUILD_LOG} />
    </div>
  );
}

function DiffDemo() {
  return (
    <div className="w-full min-w-0 max-w-2xl">
      <CodeBlock lang="diff" filename="src/app/layout.tsx" label="Fix for the missing font in src/app/layout.tsx" code={FIX} />
    </div>
  );
}

/** A long output, to show the well's own scrolling. */
const LONG_OUTPUT = Array.from({ length: 36 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return `Resized case-study-${n}.jpg  4096 x 2730  ${(5.8 + (i % 7) * 0.4).toFixed(1)} MB`;
}).join("\n");

function LongDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-6">
      <CodeBlock lang="ts" filename="next.config.ts" lineNumbers code={NEXT_CONFIG} />
      <CodeBlock lang="shell" label="Image resize output" lineNumbers code={LONG_OUTPUT} />
      <CodeBlock lang="ts" filename="headers.ts" label="A long line from headers.ts" code={LONG_LINE} />
    </div>
  );
}

function PhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <div className="mx-auto grid w-full min-w-0 max-w-sm gap-4 rounded-surface bg-canvas p-4 in-[[data-material=matte]]:bg-surface-1 shadow-[inset_0_0_0_1px_var(--line-strong)]">
        <p className="text-body text-fg-muted in-[[data-material=matte]]:text-fg">Matter fixed the font import in src/app/layout.tsx. The build passes now.</p>
        <CodeBlock lang="diff" filename="src/app/layout.tsx" label="Fix for the missing font on a phone" code={FIX} />
        <CodeBlock lang="ts" filename="headers.ts" label="A long line from headers.ts on a phone" code={LONG_LINE} />
      </div>
    </DeviceProvider>
  );
}

/* ---------- the overview's tile ---------- */

const TILE_CODE = `export function DeployButton({ site }: { site: Site }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="primary" disabled={busy} onClick={() => setBusy(true)}>
      Deploy {site.name}
    </Button>
  );
}`;

function CodeBlockTile() {
  return (
    <div className="w-full max-w-md">
      <CodeBlock filename="deploy-button.tsx" lang="tsx" lineNumbers code={TILE_CODE} />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a recorder's scripts, its export log and the fix ---------- */

const SLATE = `import { onTake, type Take } from "@recorder/sdk";

/** Names each take after its scene and number: S12_T04.wav. */
export function slateName(take: Take) {
  const scene = String(take.scene).padStart(2, "0");
  const n = String(take.number).padStart(2, "0");
  return \`S\${scene}_T\${n}.wav\`;
}

// Peaks are in dBFS, so -1 is 1 dB under clipping.
onTake((take) => {
  take.rename(slateName(take));
  if (take.peak > -1) take.mark("Check the level");
});`;

/* The export that stopped on a full card. */
const EXPORT_LOG = [
  "$ rec export take_04 --to card-b",
  "",
  "Rendering Mix · take_04",
  "  02M 14S 06F, 4 channels, 48 kHz · 24 bit",
  "  Writing take_04_mix.wav to Card B ...",
  "Failed to export.",
  "",
  "Card B is full",
  "  The export needs 2.1 GB and 0.4 GB is free.",
  "",
  "> Export failed. Nothing was written to Card B.",
].join("\n");

/* The fix the agent made. The first character of each line is its sign. */
const EXPORT_FIX = [
  "@@ -1,8 +1,8 @@",
  " import type { ExportConfig } from \"@recorder/sdk\";",
  " ",
  " const config: ExportConfig = {",
  "   format: \"wav\",",
  "   sampleRate: 48000,",
  "-  destination: \"card-b\",",
  "+  destination: \"library\",",
  "   normalize: -1,",
  " };",
].join("\n");

/* recorder.config.ts for a five-channel shoot. */
const RECORDER_CONFIG = `import type { RecorderConfig } from "@recorder/sdk";

const config: RecorderConfig = {
  sampleRate: 48000,
  bitDepth: 24,
  timecode: { fps: 25, mode: "free-run" },
  preRoll: 2,
  inputs: [
    { channel: 1, name: "Boom", gain: 42, lowCut: 80 },
    { channel: 2, name: "Lav 1", gain: 30, lowCut: 120 },
    { channel: 3, name: "Lav 2", gain: 30, lowCut: 120 },
    { channel: 4, name: "Room L", gain: 36 },
    { channel: 5, name: "Room R", gain: 36 },
  ],
  limiter: { threshold: -1, release: 50 },
  naming: "S{scene}_T{take}",
  backup: { card: "b", mode: "mirror" },
};

export default config;`;

/* One routing line that is wider than any column. */
const ROUTE_LINE = `const route = "in1:boom -> mix.L,mix.R; in2:lav1 -> mix.C; in3:lav2 -> mix.C; in4:room.L -> mix.L; in5:room.R -> mix.R; mix -> card-a,card-b,usb";`;

function RecorderFilesDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-6">
      <CodeBlock lang="ts" filename="slate.ts" code={SLATE} />
      <CodeBlock lang="shell" label="Export output for take_04" code={EXPORT_LOG} />
    </div>
  );
}

function ExportFixDemo() {
  return (
    <div className="w-full min-w-0 max-w-2xl">
      <CodeBlock lang="diff" filename="export.config.ts" label="Fix for the full card in export.config.ts" code={EXPORT_FIX} />
    </div>
  );
}

const RECORDER_OUTPUT = Array.from({ length: 36 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return `Offloaded S12_T${n}.wav  48 kHz · 24 bit  ${(1.2 + (i % 5) * 0.3).toFixed(1)} GB`;
}).join("\n");

function RecorderConfigDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-6">
      <CodeBlock lang="ts" filename="recorder.config.ts" lineNumbers code={RECORDER_CONFIG} />
      <CodeBlock lang="shell" label="Offload output" lineNumbers code={RECORDER_OUTPUT} />
      <CodeBlock lang="ts" filename="routing.ts" label="A long line from routing.ts" code={ROUTE_LINE} />
    </div>
  );
}

function RecorderPhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <div className="mx-auto grid w-full min-w-0 max-w-sm gap-4 rounded-surface bg-canvas p-4 shadow-[inset_0_0_0_1px_var(--line-strong)]">
        <p className="text-body text-fg-muted">The agent pointed exports at the library. take_04 exports now.</p>
        <CodeBlock lang="diff" filename="export.config.ts" label="Fix for the full card on a phone" code={EXPORT_FIX} />
        <CodeBlock lang="ts" filename="routing.ts" label="A long line from routing.ts on a phone" code={ROUTE_LINE} />
      </div>
    </DeviceProvider>
  );
}

const EXPORT_TILE_CODE = `export function ExportButton({ take }: { take: Take }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="primary" disabled={busy} onClick={() => setBusy(true)}>
      Export {take.name}
    </Button>
  );
}`;

function ExportCodeTile() {
  return (
    <div className="w-full max-w-md">
      <CodeBlock filename="export-button.tsx" lang="tsx" lineNumbers code={EXPORT_TILE_CODE} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the letter's sign-up box, to paste into another site ---------- */

const SIGN_UP = `export function SignUp() {
  // Paste this where readers should find the letter.
  return (
    <form action="https://example.com/subscribe" method="post">
      <label htmlFor="email">Your email</label>
      <input id="email" name="email" type="email" required />
      <button type="submit">Subscribe</button>
      <p>One letter every Friday. Leave any time.</p>
    </form>
  );
}`;

const TEST_SEND = [
  "$ letter send --test issue-14",
  "",
  "Issue 14, the last of the spring series",
  "To: you, only",
  "6 pictures, made smaller for email: 9.4 MB saved",
  "9 links, all fine",
  "",
  "Sent a test to hello@example.com. It goes to 412 readers on Friday at 9:00.",
].join("\n");

function SignUpFilesDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-6">
      <CodeBlock lang="tsx" filename="SignUp.tsx" code={SIGN_UP} />
      <CodeBlock lang="shell" label="A test send of issue 14" code={TEST_SEND} />
    </div>
  );
}

function SignUpTile() {
  return (
    <div className="w-full max-w-md">
      <CodeBlock filename="SignUp.tsx" lang="tsx" lineNumbers code={SIGN_UP} />
    </div>
  );
}

export default function CodeBlockPage() {
  return (
    <Page meta={meta} docs={docs} tile={<CodeBlockTile />} tileByWorld={{ device: <ExportCodeTile />, flat: <SignUpTile /> }}>
      <Stage
        title="A file"
        code="FileDemo"
        byWorld={{
          matte: {
            demo: <FileDemo />,
            caption: "One short file on white paper, its filename a grey line above it. The code is ink, its strings blue, its signs and comments grey. Copy appears in the corner on hover or focus, and swaps its icon at once.",
          },
          flat: { demo: <SignUpFileDemo />, code: "SignUpFileDemo" },
          device: { demo: <SlateFileDemo />, code: "SlateFileDemo" },
        }}
        caption="One short file in a grey well, its filename a grey line above it. Keywords and signs step back to fg-muted, and strings take a hint of the accent text. Copy appears in the corner on hover or focus, and swaps its icon at once."
      >
        <FileDemo />
      </Stage>

      <Stage
        title="A file and a shell session"
        code="FilesDemo"
        byWorld={{
          matte: {
            demo: <FilesDemo />,
            caption:
              "The Halo site's Framer component sits on white paper with its filename as a grey line above it. The code is ink, its strings blue, its signs and comments grey, so it stays calm. The build log is a shell session, so it shows plain. Copy appears in the corner on hover or focus, and swaps its icon at once.",
          },
          flat: {
            demo: <SignUpFilesDemo />,
            title: "A sign-up box and a test send",
            code: "SignUpFilesDemo",
            caption:
              "The letter's sign-up box, to paste into another site, sits in a grey well with its filename as a grey line above it. Keywords and signs step back to fg-muted, comments to fg-subtle, and strings take a hint of the accent text, so the code stays calm and no data hue appears. The test send is a shell session, so it shows plain. Copy appears in the corner on hover or focus, and swaps its icon at once.",
          },
          device: {
            demo: <RecorderFilesDemo />,
            code: "RecorderFilesDemo",
            caption:
              "The recorder's slate script sits in a grey well with its filename as a grey line above it. Keywords and signs step back to fg-muted and comments to fg-subtle, so the code stays calm and no hue appears. The export log is a shell session, so it shows plain. Copy appears in the corner on hover or focus, and swaps its icon at once.",
          },
        }}
        caption="The Halo site's Framer component sits in a grey well with its filename as a grey line above it. Keywords and signs step back to fg-muted, comments to fg-subtle, and strings take a hint of the accent text, so the code stays calm and no data hue appears. The build log is a shell session, so it shows plain. Copy appears in the corner on hover or focus, and swaps its icon at once."
      >
        <FilesDemo />
      </Stage>

      <Stage
        title="The fix, as a diff"
        code="DiffDemo"
        byWorld={{
          device: {
            demo: <ExportFixDemo />,
            code: "ExportFixDemo",
            caption:
              "The export stopped because Card B was full, and the agent pointed exports at the library. The sign carries the status, removed lines step back to fg-subtle, and both kinds sit on a faint band that runs the full width. A screen reader hears Added or Removed before each changed line. Copy gives the diff as it was written.",
          },
        }}
        caption="The build failed on an import of a font package that was gone, and Matter moved the layout to Geist. The sign carries the status color, removed lines step back to fg-subtle, and both kinds sit on a faint band that runs the full width. A screen reader hears Added or Removed before each changed line. Copy gives the diff as it was written."
      >
        <DiffDemo />
      </Stage>

      <Stage
        title="Line numbers, height and long lines"
        size="lg"
        code="LongDemo"
        byWorld={{ device: { demo: <RecorderConfigDemo />, code: "RecorderConfigDemo" } }}
        caption="Numbers sit in a gutter that cannot be selected and is not copied. The output block stops at its height and scrolls down inside the well. A long line scrolls sideways inside its well. There is no wrap switch. Tab into a block and use the arrow keys, because the scroller takes focus."
      >
        <LongDemo />
      </Stage>

      <Stage
        title="On a phone"
        size="lg"
        code="PhoneDemo"
        byWorld={{ device: { demo: <RecorderPhoneDemo />, code: "RecorderPhoneDemo" } }}
        caption="In a phone-wide frame the block keeps the width of its column, and long lines scroll inside it, so the page never moves sideways. Copy is always visible on a touch screen, in the well's corner, and grows to 44px."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
