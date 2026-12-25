import { useEffect, useState } from "react";
import { LogView, type LogLine } from "@/components/log-view";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "log-view",
  title: "Log view",
  lede: "A run's output, as it arrives.",
  order: 9.07,
  group: "Data",
  verbs: ["watch"],
  summary:
    "The lines a build or a deploy writes as it runs, on the code block's quiet surface: numbered, timed, with warnings and errors with a mark in their status color and the word before the line. It follows the newest line while you are at the bottom; scroll up to read and it stays put, with a button that says how many lines came since. Nothing moves on its own.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["log-view"],
  exports: ["LogView"],
  usage: `import { LogView, type LogLine } from "@/components/log-view";

const [lines, setLines] = useState<LogLine[]>([]);
// Append as the run writes: setLines((all) => [...all, { time: "12:04:31", text: "Compiled successfully" }]).

<LogView label="Build log" lines={lines} height="24rem" />

// Warnings and errors get a mark in their color and start with the word.
<LogView label="Deploy log" wrap lines={[
  { time: "+12.1s", level: "warn", text: "Image is 2.4 MB; it will be served as is." },
  { time: "+31.0s", level: "error", text: "Module not found: Can't resolve '@fontsource/inter/400.css'" },
]} />`,
  use: [
    "Output a person watches or reads after the fact: a build, a deploy, a job, a migration.",
    "Lines that keep arriving, where staying on the newest one matters until someone scrolls back to read.",
  ],
  skip: [
    "Source code or a diff. That is a CodeBlock.",
    "Events people filter and act on, with who and when. That is the Activity block's list, or a Table.",
    "A run's steps and their times at a glance. That is a Plan with a time on each step, which can sit above the log.",
  ],
  keyboard: [
    [["Tab"], "Moves to the lines, then to Jump to latest when it shows."],
    [["ArrowDown", "ArrowUp", "PageDown", "PageUp"], "Scroll the lines."],
    [["End"], "Scroll to the newest line, and follow again."],
  ],
  a11y: [
    "The lines are a region named by the label and a Tab stop, so a keyboard can scroll them.",
    "A warning or an error starts with \"Warning:\" or \"Error:\" and has an alert mark, so color is never the only signal. A line that already starts with the word does not get it twice, and Copy leaves it out.",
    "Line numbers are hidden from screen readers and are not copied or selected.",
    "New lines are not read out one by one. Say how the run ended in a status of your own, such as a Progress or a Toast.",
    "Under reduced motion the jump back to the newest line is instant.",
  ],
};

const BUILD: LogLine[] = [
  { time: "12:04:00", text: "Cloning github.com/halo-studio/site (branch main, commit 7be04d1)" },
  { time: "12:04:01", text: "Running \"npm ci\"" },
  { time: "12:04:07", text: "added 412 packages in 6s", level: "debug" },
  { time: "12:04:07", text: "Running \"npm run build\"" },
  { time: "12:04:08", text: "▲ Next.js 16.5.3 (Turbopack)" },
  { time: "12:04:09", text: "Image /public/og.png is 2.4 MB; it will be served as is.", level: "warn" },
  { time: "12:04:23", text: "✓ Compiled successfully in 14.2s" },
  { time: "12:04:23", text: "Running TypeScript ..." },
  { time: "12:04:28", text: "✓ Generating static pages using 3 workers (12/12) in 1.6s" },
  { time: "12:04:28", text: "Finalizing page optimization ..." },
  { time: "12:04:29", text: "Route (app)" },
  { time: "12:04:29", text: "┌ ○ /" },
  { time: "12:04:29", text: "├ ○ /_not-found" },
  { time: "12:04:29", text: "├ ○ /work" },
  { time: "12:04:29", text: "└   /work/[slug]" },
  { time: "12:04:29", text: "  ├ ● /work/atlas" },
  { time: "12:04:29", text: "  ├ ● /work/lumen" },
  { time: "12:04:29", text: "  ├ ● /work/northwind" },
  { time: "12:04:29", text: "  └ ● [+5 more paths]" },
  { time: "12:04:29", text: "Uploading build output: 38 files, 2.1 MB" },
  { time: "12:04:30", text: "Assigning domains: halo.studio, www.halo.studio" },
  { time: "12:04:31", text: "Build completed in 31s. halo.studio is live.", level: "success" },
];

const clock = (s: number) => `12:04:${String(Math.floor(s) % 60).padStart(2, "0")}`;

/** At rest the log is whole. With `live` (after Replay) the lines arrive again, unevenly, as a real run writes them. */
function useRunLog(all: LogLine[], live: boolean) {
  const settled = () => {
    let at = 3;
    return all.map((line, i) => ({ ...line, id: i, time: line.time ?? clock((at += 0.4 + (i % 4) * 0.6)) }));
  };
  const [count, setCount] = useState(live ? 0 : all.length);
  useEffect(() => {
    if (count >= all.length) return;
    const timer = window.setTimeout(() => setCount(count + 1), count === 0 ? 400 : 180 + (count % 3) * 140);
    return () => window.clearTimeout(timer);
  }, [count, all.length]);
  return settled().slice(0, count);
}

/* Shorter than the log, so there is something to scroll back to; it ends on a whole line. */
const RUN_HEIGHT = "14.5rem";

function BuildDemo({ live = false }: { live?: boolean }) {
  return <LogView label="Build log" lines={useRunLog(BUILD, live)} height={RUN_HEIGHT} className="w-full max-w-3xl" />;
}

const FAILED: LogLine[] = [
  { time: "+0.0s", text: "Running \"npm run build\"" },
  { time: "+1.2s", text: "▲ Next.js 16.5.3 (Turbopack)" },
  { time: "+12.1s", level: "warn", text: "Image /public/og.png is 2.4 MB; it will be served as is. Smaller images load faster on a phone." },
  { time: "+31.0s", level: "error", text: "Error: Turbopack build failed with 1 error:" },
  { time: "+31.0s", level: "error", text: "./src/app/layout.tsx:1:1 Module not found: Can't resolve '@fontsource/inter/400.css'" },
  { time: "+31.1s", level: "error", text: "Build failed. Fix the import in src/app/layout.tsx, then deploy again." },
];

function FailedDemo() {
  return <LogView label="Deploy log" lines={FAILED} wrap lineNumbers={false} height="auto" className="w-full max-w-3xl" />;
}

/* ---------- Device's own (plans/024, phase 3): a card offloaded to the library, and an export that stopped ---------- */

const OFFLOAD: LogLine[] = [
  { text: "Card A mounted: SDXC, 128 GB, 24 takes" },
  { text: "Read the card's index in 412 ms", level: "debug" },
  { text: "Copying to Library / Scene 12 (18.6 GB)" },
  { text: "take_01.wav · 48 kHz · 24 bit · 00M 42S 11F" },
  { text: "take_02.wav · 48 kHz · 24 bit · 01M 06S 03F" },
  { text: "take_03.wav · 48 kHz · 24 bit · 00M 58S 20F" },
  { text: "take_04.wav · 48 kHz · 24 bit · 02M 14S 06F" },
  { text: "take_05.wav · 48 kHz · 24 bit · 00M 31S 17F" },
  { text: "take_07.wav clips at −0.1 dBFS for 12 ms; copied as it is.", level: "warn" },
  { text: "take_08.wav · 48 kHz · 24 bit · 00M 27S 09F" },
  { text: "take_09 to take_24 copied: 16 takes, 11.2 GB" },
  { text: "Checking checksums ..." },
  { text: "Checksums match: 24 of 24", level: "debug" },
  { text: "Slate written: Scene 12, Card A, 17 Nov" },
  { text: "Waveforms drawn for 24 takes" },
  { text: "Offload complete in 2M 14S. Card A is safe to format.", level: "success" },
];

function OffloadDemo({ live = false }: { live?: boolean }) {
  return <LogView label="Offload log" lines={useRunLog(OFFLOAD, live)} height={RUN_HEIGHT} className="w-full max-w-3xl" />;
}

const STOPPED: LogLine[] = [
  { time: "+0.0s", text: "Exporting Mix · take_04 to Card B" },
  { time: "+1.2s", text: "Rendering 02M 14S 06F at 48 kHz · 24 bit" },
  { time: "+12.1s", level: "warn", text: "Channel 2 peaks at −0.2 dBFS between 01M 12S and 01M 13S. A limiter on the mix would keep it under −1 dB." },
  { time: "+31.0s", level: "error", text: "Card B is full: the export needs 2.1 GB and 0.4 GB is free." },
  { time: "+31.0s", level: "error", text: "Stopped at 01M 40S 12F. Nothing was written to Card B." },
  { time: "+31.1s", level: "error", text: "Export failed. Free 1.7 GB on Card B, or export to Card A, then export again." },
];

function StoppedDemo() {
  return <LogView label="Export log" lines={STOPPED} wrap lineNumbers={false} height="auto" className="w-full max-w-3xl" />;
}

/* ---------- Flat's own (plans/024, phase 3): an issue as it goes out ---------- */

const SENDING: LogLine[] = [
  { text: "Issue 14, the last of the spring series, to 412 subscribers" },
  { text: "Checked every link in the letter: 9 links, all fine", level: "debug" },
  { text: "Made the web copy at example.com/letter/14" },
  { text: "Making each picture smaller for email" },
  { text: "Picture 3 is 6.2 MB; it will go out at 1.1 MB.", level: "warn" },
  { text: "Saved 9.4 MB across 6 pictures", level: "debug" },
  { text: "Sending, 100 at a time" },
  { text: "Sent 100 of 412" },
  { text: "Sent 200 of 412" },
  { text: "Sent 300 of 412" },
  { text: "3 addresses bounced: the mailbox is full or gone", level: "warn" },
  { text: "Sent 409 of 412" },
  { text: "Will try the full mailboxes again tomorrow", level: "debug" },
  { text: "Posted issue 14 under Letter on the site" },
  { text: "First open, from Malmö" },
  { text: "Issue 14 sent to 409 readers in 34 s.", level: "success" },
];

function SendingDemo({ live = false }: { live?: boolean }) {
  return <LogView label="Issue 14, sending" lines={useRunLog(SENDING, live)} height={RUN_HEIGHT} className="w-full max-w-3xl" />;
}

export default function LogViewPage() {
  const [run, replay] = useReplay();
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A build as it runs"
        code="BuildDemo"
        onReplay={replay}
        byWorld={{
          flat: {
            demo: <SendingDemo key={run} live={run > 0} />,
            title: "An issue as it goes out",
            code: "SendingDemo",
            caption:
              "Press Replay and the lines arrive unevenly, as a real send writes them, and the view follows the newest. Scroll up while it runs: it stays where you are, and a button says how many lines came since; press it to go back to the newest and follow again.",
          },
          device: {
            demo: <OffloadDemo key={run} live={run > 0} />,
            title: "A card as it offloads",
            code: "OffloadDemo",
            caption:
              "Press Replay and the lines arrive unevenly, as a real copy writes them, and the view follows the newest. Scroll up while it runs: it stays where you are, and a button says how many lines came since; press it to go back to the newest and follow again. The warning has an alert mark and starts with the word, and the last line says the card is safe to format in its own words.",
          },
        }}
        caption="Press Replay and the lines arrive unevenly, as a real build writes them, and the view follows the newest. Scroll up while it runs: it stays where you are, and a button says how many lines came since; press it to go back to the newest and follow again. The warning has an alert mark and starts with the word, and the last line says the build is live in its own words."
      >
        <BuildDemo key={run} live={run > 0} />
      </Stage>

      <Stage
        title="A failed deploy, wrapped"
        code="FailedDemo"
        byWorld={{
          device: {
            demo: <StoppedDemo />,
            title: "A stopped export, wrapped",
            code: "StoppedDemo",
            caption:
              "Long lines wrap instead of scrolling sideways, and the line numbers are off. Errors have an alert mark and start with “Error:”, so nothing rests on the mark alone. The view is as tall as its lines, so nothing scrolls.",
          },
        }}
        caption="Long lines wrap instead of scrolling sideways, and the line numbers are off. Errors have an alert mark and start with “Error:”, so nothing rests on the mark alone. The view is as tall as its lines, so nothing scrolls."
      >
        <FailedDemo />
      </Stage>
    </Page>
  );
}
