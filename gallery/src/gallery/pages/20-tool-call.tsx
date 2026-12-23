import { CodeBlock } from "@/components/code-block";
import { LogView, type LogLine } from "@/components/log-view";
import { ToolCall, ToolCallGroup } from "@/components/tool-call";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tool-call",
  title: "Tool call",
  lede: "What an agent did, one grey line per call.",
  order: 11.05,
  group: "Agents",
  verbs: ["open", "watch"],
  summary:
    "What an agent did, one grey line per call: a status mark, the action in grey, the target in ink mono and what it found in grey words. There is no card and no duration. A call with input or output opens it on demand in one grey well, and a run of calls folds into one line that says the count in words. Failed, waiting, denied and stopped say themselves in a word; done and running are a mark alone. Asking before a call runs is Approval.",
  tiers: ["instant", "responsive"],
  mechanism: "The chevron shows when you reach for a row and turns a quarter on the instant tier. Opened details fade in and travel a quarter of the travel token on the responsive tier, and their height snaps. Nothing spins and nothing arrives on its own.",
};

export const docs: PageDocs = {
  components: ["tool-call"],
  exports: ["ToolCall", "ToolCallGroup", "ToolLogo"],
  usage: `import { ToolCall, ToolCallGroup } from "@/components/tool-call";

// A line per call. Give it children and it opens them on demand, in one grey well.
<ToolCall status="done" action="Read" target="src/pages/index.tsx" />
<ToolCall status="failed" action="Ran" target="npm run build" result="Exit 1">{buildLog}</ToolCall>

// A part with its own surface opens as it is, with no well around it. result says what the call found or changed.
<ToolCall status="failed" action="Ran" target="npm run build" result="Exit 1">
  <LogView label="npm run build" lines={lines} />
</ToolCall>
<ToolCall action="Edited" target="src/styles/fonts.css" result="+1 −1">
  <CodeBlock lang="diff" code={diff} />
</ToolCall>

// A run folded under one line. Without a summary it says the count in words: "Four tool calls".
<ToolCallGroup summary="Read two files and ran the build">
  <ToolCall status="done" action="Read" target="package.json" />
  <ToolCall status={busy ? "running" : "done"} action={busy ? "Running" : "Ran"} target="npm run build" />
</ToolCallGroup>

// Asking before a call runs is the Approval part, not a tool call.`,
  use: [
    "The agent did something and the person should see what: a file it read, a command it ran, a search. One grey line per call keeps the answer readable and the record complete.",
    "A call has details worth opening, such as a command's output or a search's matches. Pass them as children, and the line opens them on demand.",
    "A call's result is a part of its own: a command's log, an edit's diff, a search's sources. Pass it as children and it keeps its own surface, and say what it found in `result`.",
    "A run of calls would crowd the turn. ToolCallGroup folds them into one line, with a summary of your own or the count in words.",
    "A call failed, is waiting or was stopped. The line says so in one grey word, and its output opens on demand.",
  ],
  skip: [
    "The agent is asking before it acts. Use Approval.",
    "The agent is thinking, not acting. Use Thinking.",
    "The steps are a checklist the agent ticks off. Use Plan.",
    "You are showing code the agent wrote. Use Code block, which can also be a call's children.",
    "You want a duration on the call, or a card around it. A call keeps no clock and no box.",
    "You want a call to spin or pulse while it runs. Matter does not animate a status: a running call is a still half circle.",
  ],
  keyboard: [
    [["Tab"], "Moves to a line or group that opens, then into an opened well that scrolls. A line with no children is not a stop."],
    [["Enter", "Space"], "Opens or closes the details of the focused line, or the focused group."],
    [["ArrowUp", "ArrowDown", "PageUp", "PageDown"], "Scroll a focused well of text."],
  ],
  a11y: [
    "A line with children is a real button with aria-expanded, named by the whole line: \"Ran npm run build Exit 1 Failed\". While the details are open it points to them with aria-controls. The chevron shows on hover and focus and is hidden from screen readers.",
    "A call that turns failed is said once in a polite status (\"Ran npm run build failed\"), and never on the first render. Status is never color or shape alone. A done or running call carries a hidden word, and a failed, waiting, denied or stopped call says it in its visible word. The mark is hidden from screen readers. Running is a half circle that stays still, so there is nothing to reduce under reduced motion.",
    "A well of text is a focusable region named \"Details of npm run build\", so a keyboard can scroll it. The name comes from the target, or from the action when the target is not text.",
    "ToolCallGroup is a button with aria-expanded. Its calls are a list named by its line, and opening and closing it is not announced; each call inside keeps its own status. A failure inside a folded group shows on its line (\"one failed\") and is said once in the group's polite status, so it is never hidden in the fold.",
    "Text is the small or caption size in fg, fg-muted or fg-subtle, and the target is ink mono. Lines grow to 44px on coarse pointers, and the chevron shows there without hover. Details fade in on the responsive tier, and appear at once under reduced motion.",
  ],
};

/* ---------------------------------------------------------------- data

   Matter is fixing the Halo site's failing build. The log is long on purpose: past 16rem the well scrolls inside. */

const SEARCH_MATCHES = `src/styles/fonts.css:1    @import "@fontsource/geist-sans/400.css";
src/styles/fonts.css:2    @import "@fontsource/geist-mono/400.css";
package.json:17           "@fontsource/geist-sans": "^5.3.0",`;

const BUILD_LOG = `> halo-site@0.4.0 build
> vite build

vite v5.4.8 building for production...
transforming (38) src/styles/fonts.css
error during build:
[vite:css] Failed to resolve import "@fontsource/geist-mono/400.css" from "src/styles/fonts.css".
Did you forget to install "@fontsource/geist-mono"?
    at ensureVersion (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:38218:11)
    at resolveId (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:38041:13)
    at PluginContainer.resolveId (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:49024:34)
    at async TransformContext.resolve (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:48853:17)
    at async Object.resolveId (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:46790:21)
    at async PluginContainer.resolveId (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:49022:15)
    at async resolve (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:36120:20)
    at async Promise.all (index 0)
    at async compileCSS (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:36308:25)
    at async TransformContext.transform (node_modules/vite/dist/node/chunks/dep-D_zLpgQd.js:35990:18)
npm ERR! Lifecycle script \`build\` failed with error: exit code 1`;

const TEST_LOG = `> vitest run

 PASS  src/pages/index.test.tsx (3 tests)
 PASS  src/styles/fonts.test.ts (2 tests)

 Test Files  2 passed (2)
      Tests  5 passed (5)`;

const BUILD_LINES: LogLine[] = [
  { time: "0.0s", text: "> halo-site@0.4.0 build" },
  { time: "0.1s", text: "> vite build" },
  { time: "0.4s", text: "vite v5.4.8 building for production..." },
  { time: "1.2s", text: "transforming (38) src/styles/fonts.css" },
  { time: "1.3s", level: "error", text: '[vite:css] Failed to resolve import "@fontsource/geist-mono/400.css" from "src/styles/fonts.css".' },
  { time: "1.3s", level: "warn", text: 'Did you forget to install "@fontsource/geist-mono"?' },
  { time: "1.4s", level: "error", text: "npm ERR! Lifecycle script `build` failed with error: exit code 1" },
];

const FONTS_DIFF = `@@ -1,2 +1,2 @@
 @import "@fontsource/geist-sans/400.css";
-@import "@fontsource/geist-mono/400.css";
+@import "geist/font/mono.css";`;

/* ---------------------------------------------------------------- demos */

function RunDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is fixing the failing Halo build</p>
      <div className="grid">
        <ToolCall status="done" action="Read" target="src/pages/index.tsx" />
        <ToolCall status="done" action="Searched" target={'"fontsource"'} result="three matches">
          {SEARCH_MATCHES}
        </ToolCall>
        <ToolCall status="failed" action="Ran" target="npm run build" result="Exit 1">
          {BUILD_LOG}
        </ToolCall>
        <ToolCall status="running" action="Running" target="npm test" />
        <ToolCall status="denied" action="Run" target="git push --force origin main" />
        <ToolCall status="waiting" action="Run" target="git push origin fix/fontsource" />
      </div>
    </div>
  );
}

function FoundDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl">
      <ToolCall status="failed" action="Ran" target="npm run build" result="Exit 1">
        <LogView label="npm run build" lines={BUILD_LINES} height="12rem" />
      </ToolCall>
      <ToolCall action="Edited" target="src/styles/fonts.css" result="+1 −1">
        <CodeBlock lang="diff" filename="src/styles/fonts.css" code={FONTS_DIFF} />
      </ToolCall>
      <ToolCall action="Ran" target="npm run build" result="Exit 0" />
    </div>
  );
}

function GroupDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is fixing the failing Halo build</p>
      <ToolCallGroup summary="Read two files and ran the build">
        <ToolCall status="done" action="Read" target="package.json" />
        <ToolCall status="done" action="Read" target="src/styles/fonts.css" />
        <ToolCall status="done" action="Ran" target="npm run build" result="Exit 0">
          {TEST_LOG}
        </ToolCall>
      </ToolCallGroup>
      <ToolCallGroup>
        <ToolCall status="done" action="Read" target="package.json" />
        <ToolCall status="done" action="Read" target="src/styles/fonts.css" />
        <ToolCall status="done" action="Edited" target="package.json" result="+1 −0" />
        <ToolCall status="running" action="Running" target="npm run build" />
      </ToolCallGroup>
    </div>
  );
}

function PhoneDemo() {
  return (
    <div className="w-full min-w-0 max-w-[22.375rem]">
      <div role="region" aria-label="Matter on a phone" className="grid rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0">
        <ToolCallGroup summary="Read a file and ran the tests">
          <ToolCall status="done" action="Read" target="src/styles/fonts.css" />
          <ToolCall status="done" action="Ran" target="npm test" result="Exit 0">
            {TEST_LOG}
          </ToolCall>
        </ToolCallGroup>
        <ToolCall status="failed" action="Ran" target="npm run build -- --mode production" result="Exit 1">
          {BUILD_LOG}
        </ToolCall>
      </div>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): an agent cleaning up a card of takes ---------- */

const PEAK_MATCHES = `take_02.wav   peak  −0.1 dB   clips at 00M 07S
take_04.wav   peak  +0.0 dB   clips at 00M 41S
take_06.wav   peak  −0.4 dB`;

const CONVERT_LOG = `$ ffmpeg -i take_04.wav -af loudnorm take_04_norm.wav
Input #0, wav, from 'take_04.wav':
  Duration: 00:00:14.24, bitrate: 2304 kb/s
  Stream #0:0: Audio: pcm_s24le, 48000 Hz, stereo, s32 (24 bit)
[out#0/wav] Could not write header: Permission denied
/Volumes/CARD_A/take_04_norm.wav: card is locked
Conversion failed!`;

const NORMALIZE_LOG = `$ rec normalize --card A --to -1dB
take_02.wav  −0.1 dB → −1.0 dB
take_04.wav  +0.0 dB → −1.0 dB
take_06.wav  −0.4 dB → −1.0 dB

3 takes normalized`;

const CONVERT_LINES: LogLine[] = [
  { time: "0.0s", text: "$ ffmpeg -i take_04.wav -af loudnorm take_04_norm.wav" },
  { time: "0.1s", text: "Input #0, wav, from 'take_04.wav'" },
  { time: "0.1s", text: "Stream #0:0: Audio: pcm_s24le, 48000 Hz, stereo" },
  { time: "0.3s", level: "error", text: "[out#0/wav] Could not write header: Permission denied" },
  { time: "0.3s", level: "warn", text: "/Volumes/CARD_A is locked. Slide the card's switch to unlock it." },
  { time: "0.4s", level: "error", text: "Conversion failed!" },
];

const SLATE_DIFF = `@@ -1,2 +1,2 @@
 scene: 12
-take: 3
+take: 4`;

function TakesRunDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is fixing the takes that clip on card A</p>
      <div className="grid">
        <ToolCall status="done" action="Read" target="take_04.wav" />
        <ToolCall status="done" action="Searched" target="peaks over −1 dB" result="three takes">
          {PEAK_MATCHES}
        </ToolCall>
        <ToolCall status="failed" action="Ran" target="ffmpeg -i take_04.wav -af loudnorm" result="Exit 1">
          {CONVERT_LOG}
        </ToolCall>
        <ToolCall status="running" action="Running" target="rec normalize --card A" />
        <ToolCall status="denied" action="Run" target="rec erase --card A" />
        <ToolCall status="waiting" action="Run" target="rec normalize --card A --to -1dB" />
      </div>
    </div>
  );
}

function TakesFoundDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl">
      <ToolCall status="failed" action="Ran" target="ffmpeg -i take_04.wav" result="Exit 1">
        <LogView label="ffmpeg -i take_04.wav" lines={CONVERT_LINES} height="12rem" />
      </ToolCall>
      <ToolCall action="Edited" target="take_04.slate" result="+1 −1">
        <CodeBlock lang="diff" filename="take_04.slate" code={SLATE_DIFF} />
      </ToolCall>
      <ToolCall action="Ran" target="rec normalize --card A" result="Exit 0" />
    </div>
  );
}

function TakesGroupDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is fixing the takes that clip on card A</p>
      <ToolCallGroup summary="Read two takes and normalized the card">
        <ToolCall status="done" action="Read" target="take_02.wav" />
        <ToolCall status="done" action="Read" target="take_04.wav" />
        <ToolCall status="done" action="Ran" target="rec normalize --card A" result="Exit 0">
          {NORMALIZE_LOG}
        </ToolCall>
      </ToolCallGroup>
      <ToolCallGroup>
        <ToolCall status="done" action="Read" target="take_02.wav" />
        <ToolCall status="done" action="Read" target="take_04.wav" />
        <ToolCall status="done" action="Edited" target="take_04.slate" result="+1 −1" />
        <ToolCall status="running" action="Running" target="rec normalize --card A" />
      </ToolCallGroup>
    </div>
  );
}

function TakesPhoneDemo() {
  return (
    <div className="w-full min-w-0 max-w-[22.375rem]">
      <div role="region" aria-label="Matter on a phone" className="grid rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0">
        <ToolCallGroup summary="Read a take and normalized the card">
          <ToolCall status="done" action="Read" target="take_04.wav" />
          <ToolCall status="done" action="Ran" target="rec normalize --card A" result="Exit 0">
            {NORMALIZE_LOG}
          </ToolCall>
        </ToolCallGroup>
        <ToolCall status="failed" action="Ran" target="ffmpeg -i take_04.wav -af loudnorm take_04_norm.wav" result="Exit 1">
          {CONVERT_LOG}
        </ToolCall>
      </div>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): Matter mends the spring series' picture links ---------- */

const PICTURE_MATCHES = `posts/spring/open-water.md:6   ![Open water](/photos/open-water.jpg)
posts/spring/dusk-tide.md:3    ![](/photos/dusk-tide.jpg)
letter/issue-12.md:14          ![The garden](/photos/garden.jpg)`;

const CHECK_LOG = `Checking 38 posts and 14 letters for pictures that do not load

posts/spring/open-water.md    /photos/open-water.jpg    not found
posts/spring/dusk-tide.md     /photos/dusk-tide.jpg     not found
letter/issue-12.md            /photos/garden.jpg        not found

3 pictures do not load. The pictures moved to /pictures on 12 November.`;

function PicturesRunDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is mending the spring series' pictures</p>
      <div className="grid">
        <ToolCall status="done" action="Read" target="posts/spring/open-water.md" />
        <ToolCall status="done" action="Searched" target={'"/photos/"'} result="three matches">
          {PICTURE_MATCHES}
        </ToolCall>
        <ToolCall status="failed" action="Checked" target="every picture link" result="three missing">
          {CHECK_LOG}
        </ToolCall>
        <ToolCall status="running" action="Mending" target="posts/spring/open-water.md" />
        <ToolCall status="denied" action="Send" target="issue 14 to 412 readers now" />
        <ToolCall status="waiting" action="Publish" target="the mended posts" />
      </div>
    </div>
  );
}

export default function ToolCallPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A run of calls"
        tier="responsive"
        size="lg"
        code="RunDemo"
        byWorld={{
          flat: {
            demo: <PicturesRunDemo />,
            title: "A run on a small site",
            code: "PicturesRunDemo",
            caption:
              "Matter mending the pictures that stopped loading. Each call is one grey line: a mark, the action in grey, the target in ink mono and what it found. Done and running are a mark alone, and failed, waiting and denied say themselves in a word. Nothing spins, because running is a still half circle. Open the failed check: its output opens in one grey well, in ink, since the mark already says it failed. The chevron shows when you reach for a line.",
          },
          device: {
            demo: <TakesRunDemo />,
            title: "A run on a card",
            code: "TakesRunDemo",
            caption:
              "An agent fixing the takes that clip on card A. Each call is one grey line: a mark, the action in grey, the target in ink mono and what it found. Done and running are a mark alone, and failed, waiting and denied say themselves in a word. Nothing spins, because running is a still half circle. Open the failed conversion: its output opens in one grey well. The erase was denied, and the normalize waits for your OK.",
          },
        }}
        caption="Each call is one grey line: a mark, the action in grey, the target in ink mono and what it found. Done and running are a mark alone, and failed, waiting and denied say themselves in a word. Nothing spins, because running is a still half circle. Open the failed build: its output opens in one grey well, in ink, since the mark already says it failed. The chevron shows when you reach for a line, turns on the instant tier, and the output fades in and travels a quarter of the travel token on the responsive tier."
      >
        <RunDemo />
      </Stage>

      <Stage
        title="What a call found"
        tier="responsive"
        size="lg"
        code="FoundDemo"
        byWorld={{ device: { demo: <TakesFoundDemo />, code: "TakesFoundDemo" } }}
        caption="A call says what it found after its target, in grey words, and that stays when a long target is cut, so a folded run still reads Exit 1. A diff's counts keep green and red. Open the build and its log opens as itself, with its own header, lines and Copy: a part with its own surface is drawn as given, never a well inside a well. The edit opens to its diff the same way."
      >
        <FoundDemo />
      </Stage>

      <Stage
        title="A run folded into one line"
        tier="responsive"
        code="GroupDemo"
        byWorld={{ device: { demo: <TakesGroupDemo />, code: "TakesGroupDemo" } }}
        caption="A group folds a run into one grey line, and opens to its calls on demand. Give it a summary of your own, or leave it out and the line says the count in words: Four tool calls. Its calls fade in on the responsive tier and leave on the exit token."
      >
        <GroupDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{ device: { demo: <TakesPhoneDemo />, code: "TakesPhoneDemo" } }}
        caption="In a phone-wide column a long target is cut with an ellipsis and the output wraps instead of scrolling sideways. On a finger the lines grow to 44px and the chevron shows without hover."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
