/**
 * Agent: a chat with an agent, from the first word to the deploy, and the work it makes. A block: a whole screen built
 * from the Matter UI parts, to copy and make your own.
 *
 * Matter, a studio's agent, fixes a failing build while you watch. At any moment the screen holds the work, one sentence
 * and one thing to do. Everything behind the sentence (why it broke, the thought, the plan, the calls) folds into one grey
 * line. The stage is the thing Matter made most recently: the changed files after the edit, with Keep and Undo, then a
 * preview of the site once the build passes. Until something is made the chat has the frame to itself. In Matte that line stands open
 * while Matter works.
 *
 * The frame decides the layout, not the window. From 56rem (or a short, wide frame) the chat and the stage stand side by
 * side; under that the stage is above the chat; on a phone, or under 40rem, the work is the ground and words come from
 * the bottom, on a panel that drags. Every layout draws the same conversation, question and field.
 *
 * The one accent fill is the answer to the question while it waits; Send when there is something to send; and Keep all
 * while the changed files are on the stage and nothing waits for you.
 *
 * Under Matte the message field is the Composer: model, files, voice, and the "@" and "/" lists. The other worlds keep a
 * one-line field. The models, the names and the voice here are samples: put your own in their place.
 *
 * The run is a script (below), so every state of a turn shows without a model. Keeping or undoing a file is the
 * person's, not the script's: one decision per file, held in React state beside the script. To wire in your own agent,
 * keep MatterTurn and Screen, and replace useRun with your stream: a View is what the screen shows at one moment. The
 * preview's words are at SITE; its picture is the `picture` prop.
 */
import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { Button, type ButtonProps } from "@/components/button";
import { Composer, FileChip, ModelPicker, type ComposerFile, type ModelChoice } from "@/components/composer";
import { FileChanges, type FileChange, type FileDecision } from "@/components/file-changes";
import type { StepStatus } from "@/components/icons";
import { ArrowUpIcon, ChevronDownIcon, StopIcon, XIcon } from "@/components/icons";
import { Textarea } from "@/components/input";
import { LogView, type LogLine } from "@/components/log-view";
import { Conversation, Message, MessageActions, MessageText } from "@/components/message";
import { ClaudeLogo, GeminiLogo, GrokLogo, OpenAILogo } from "@/components/model-logos";
import { Plan } from "@/components/plan";
import { Popover } from "@/components/popover";
import { Citation, SourceList, Sources, unlinkCitations, type Source } from "@/components/sources";
import { Thinking } from "@/components/thinking";
import { ToolCall, ToolCallGroup } from "@/components/tool-call";
import { byWorld, readDismiss, useDevice, useMaterial, useTransition, useVisibleScreen } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import { AGENT_ROWS_MATTE } from "@/worlds/matte/agent";

/* ---------------------------------------------------------------- the script

   One timeline drives the whole run. A beat is a wait and a step of the story: after `ms`, `to` turns one view of the
   chat into the next. The views are folded once, at load, so the chat at any moment is a pure function of the track and
   a cursor. Nothing here is random and nothing reads the clock, so every load plays the same run.

   The run has three tracks. "run" goes from the first message to the approval and stops there: the person decides.
   Allow continues on the "allow" track and Deny on the "deny" track. The phone shows the end of "allow". */

type CallState = "running" | "done" | "failed" | "stopped";

type View = {
  /** Words of the reasoning shown so far. */
  thought: number;
  thinking: boolean;
  plan: boolean;
  steps: StepStatus[];
  /** One entry per tool call shown so far. */
  calls: CallState[];
  /** Lines the running call's log has written so far. A call that has ended shows all of its lines. */
  lines: number;
  approval: "none" | "pending" | "allowed" | "denied";
  deploy: "none" | "running" | "done" | "stopped";
  /** Words of the closing sentence. */
  words: number;
  done: boolean;
};

type Beat = { ms: number; to: (view: View) => View };

/* ---- words */

/** A run of the answer: words, a code span, or a citation of a source by its id. */
type Run = string | { code: string } | { cite: string };

/** One token per word, one per code span and one per citation. A word keeps the space after it, so a join reads as the sentence. */
const tokens = (runs: Run[]): Run[] => runs.flatMap((r): Run[] => (typeof r === "string" ? (r.match(/\s*\S+\s*/g) ?? []) : [r]));
const total = (runs: Run[]) => tokens(runs).length;
const reveal = (runs: Run[], count: number) => tokens(runs).slice(0, Math.max(0, count));

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) =>
        typeof r === "string" ? r : "code" in r ? <code key={i}>{r.code}</code> : <Citation key={i} source={r.cite} />,
      )}
    </>
  );
}

/* ---- the story's words, logs, sources and files */

const ASK = "The Halo site build is failing on main. Can you find out why and fix it?";

const THOUGHT = [
  "The deploy fails on main. I need the build output to see what it could not find.",
  "A missing font file is the likeliest cause. The studio dropped Inter for Geist, and a leftover import of the old package would break the build exactly this way.",
  "I will read the layout, search the repo for any other fontsource imports, then run the build to confirm the error before I change anything.",
];

const PLAN = [
  "Read the layout and its imports",
  "Search for the old font package",
  "Run the build and read the error",
  "Fix the font and rebuild",
  "Publish the fix to halo.studio",
];

const SEARCH_MATCHES = `1 match in 1 file
src/app/layout.tsx:1  import "@fontsource/inter/400.css";`;

const BUILD_FAILED: LogLine[] = [
  { time: "0.0s", text: "> halo-site@1.4.0 build" },
  { time: "0.0s", text: "> next build" },
  { time: "0.4s", text: "▲ Next.js 16.5.3 (Turbopack)" },
  { time: "0.6s", text: "Creating an optimized production build ..." },
  { time: "6.1s", level: "error", text: "> Build error occurred" },
  { time: "6.1s", level: "error", text: "Error: Turbopack build failed with 1 error:" },
  { time: "6.1s", text: "./src/app/layout.tsx:1:1" },
  { time: "6.1s", level: "error", text: "Error: Module not found: Can't resolve '@fontsource/inter/400.css'" },
];

const INSTALLED: LogLine[] = [
  { time: "2.9s", text: "added 1 package, and audited 414 packages in 3s" },
  { time: "3.1s", level: "success", text: "found 0 vulnerabilities" },
];

const BUILD_PASSED: LogLine[] = [
  { time: "0.0s", text: "> halo-site@1.4.0 build" },
  { time: "0.0s", text: "> next build" },
  { time: "0.4s", text: "▲ Next.js 16.5.3 (Turbopack)" },
  { time: "0.6s", text: "Creating an optimized production build ..." },
  { time: "27.9s", level: "success", text: "✓ Compiled successfully in 27.3s" },
  { time: "28.0s", text: "Running TypeScript ..." },
  { time: "35.1s", text: "Collecting page data using 3 workers ..." },
  { time: "39.8s", level: "success", text: "✓ Generating static pages using 3 workers (12/12) in 4.6s" },
  { time: "41.0s", text: "Finalizing page optimization ..." },
];

/** What the answer cites, in the order it cites them. */
const FOUND: Source[] = [
  {
    id: "next-font",
    title: "Font Optimization",
    url: "https://nextjs.org/docs/app/getting-started/fonts",
    passage: "The next/font module automatically optimizes your fonts and removes external network requests for improved privacy and performance.",
  },
  {
    id: "geist",
    title: "geist",
    url: "https://www.npmjs.com/package/geist",
    passage: "GeistSans is exported from geist/font/sans and GeistMono from geist/font/mono.",
  },
];

const LAYOUT_DIFF = `@@ -1,9 +1,9 @@
-import "@fontsource/inter/400.css";
+import { GeistSans } from "geist/font/sans";
 import "./globals.css";

 export default function RootLayout({ children }: { children: React.ReactNode }) {
   return (
-    <html lang="en" className="font-inter">
+    <html lang="en" className={GeistSans.className}>
       <body>{children}</body>
     </html>
   );`;

const PACKAGE_DIFF = `@@ -11,5 +11,6 @@
   "dependencies": {
+    "geist": "^1.10.0",
     "next": "16.5.3",
     "react": "19.3.1",
     "react-dom": "19.3.1"
   },`;

const LAYOUT = "src/app/layout.tsx";

/** The preview on the stage: the site as it will be once it is live. */
const SITE = {
  name: "Halo",
  nav: ["Work", "Studio", "Contact"],
  line: "Light, made to measure.",
};

/**
 * The picture on the site's preview, yours to serve. It sits on pale paper in every theme, so a picture on that paper
 * joins it. A picture with another ground gives it as `ground`, a pale colour of its own that the words still read on.
 */
export type AgentPicture = { src: string; srcSet?: string; width: number; height: number; alt: string; ground?: string };

const PictureContext = createContext<AgentPicture | undefined>(undefined);

/** What Matter is doing on each plan step, for the one line a phone has for it. */
const DOING = ["reading the layout", "looking for the old font", "running the build", "fixing the font", "putting Halo live"];

/** What Matter changed, in the order to review it. The lockfile's diff is long, so it comes as counts only. */
const CHANGES: FileChange[] = [
  { id: LAYOUT, path: LAYOUT, kind: "modified", diff: LAYOUT_DIFF },
  { id: "package.json", path: "package.json", kind: "modified", diff: PACKAGE_DIFF },
  { id: "package-lock.json", path: "package-lock.json", kind: "modified", added: 11, removed: 0 },
];

type CallSpec = {
  action: string;
  doing: string;
  target: string;
  /** The demo compresses a call: it shows as running for `runs` ms. */
  runs: number;
  /** The plan step the call belongs to. */
  step: number;
  fail?: boolean;
  /** A few words on what it found or changed, once it has ended. */
  result?: string;
  /** What opens under the call's row: its output as text, or its log. */
  shows?: string | LogLine[];
};

const CALLS: CallSpec[] = [
  { action: "Read", doing: "Reading", target: LAYOUT, runs: 900, step: 0 },
  { action: "Searched", doing: "Searching", target: '"fontsource"', runs: 1000, step: 1, result: "one match", shows: SEARCH_MATCHES },
  { action: "Ran", doing: "Running", target: "npm run build", runs: 1600, step: 2, fail: true, result: "Exit 1", shows: BUILD_FAILED },
  { action: "Searched the web", doing: "Searching the web", target: '"next.js geist font"', runs: 1200, step: 3, result: `${inWords(FOUND.length)} sources` },
  { action: "Edited", doing: "Editing", target: LAYOUT, runs: 900, step: 3, result: "+2 −2" },
  { action: "Ran", doing: "Running", target: "npm install geist", runs: 1000, step: 3, result: "Exit 0", shows: INSTALLED },
  { action: "Ran", doing: "Running", target: "npm run build", runs: 1800, step: 3, result: "Exit 0", shows: BUILD_PASSED },
];

const COMMAND = "npm run deploy -- --prod";
const QUESTION = "Put Halo live?";

/** What Matter says when it asks, in the conversation and beside the question. */
const FIXED = "I moved it to Geist. The build passes.";

/** All the work in one line, once it is over. */
const DID = "Found it, fixed the font, ran the build";

const WHAT_BROKE: Run[] = [
  "The build failed because ",
  { code: LAYOUT },
  " still imported Inter from ",
  { code: "@fontsource/inter" },
  ", a package the studio removed when it moved to Geist. Next.js loads a font through ",
  { code: "next/font" },
  ", which serves it from the site itself",
  { cite: "next-font" },
  ", and the ",
  { code: "geist" },
  " package ships Geist for it as ",
  { code: "GeistSans" },
  { cite: "geist" },
  ". I installed ",
  { code: "geist" },
  ", pointed the layout at it and ran the build again.",
];
const LIVE: Run[] = ["The build passes and Halo is live again."];
const LEFT: Run[] = ["The build passes. I left the deploy to you: run ", { code: COMMAND }, " when you are ready."];

const REPLY = "Understood. I will keep watching the Halo build on main and say here if it fails again.";

/** The answer as markdown, the way a model writes it: a citation is a "#cite-" link. */
const markdown = (runs: Run[]) =>
  runs.map((r) => (typeof r === "string" ? r : "code" in r ? "`" + r.code + "`" : `[${FOUND.findIndex((s) => s.id === r.cite) + 1}](#cite-${r.cite})`)).join("");

/** What Copy puts on the clipboard: the answer with its "#cite-" links undone, and the sources as reference links, so a "[1]" pasted into markdown still leads somewhere. */
const copyText = (closing: Run[]) =>
  unlinkCitations([closing, WHAT_BROKE].map(markdown).join("\n\n")) + "\n\n" + FOUND.map((s, i) => `[${i + 1}]: ${s.url} "${s.title}"`).join("\n");

/* ---- the beats */

const WORD_MS = 55;
const THOUGHT_MS = 62;

const INITIAL: View = {
  thought: 0,
  thinking: true,
  plan: false,
  steps: PLAN.map(() => "pending"),
  calls: [],
  lines: 0,
  approval: "none",
  deploy: "none",
  words: 0,
  done: false,
};

type Counter = "thought" | "lines" | "words";
const bump = (key: Counter) => (view: View): View => ({ ...view, [key]: view[key] + 1 });
const stream = (count: number, key: Counter, ms: number): Beat[] => Array.from({ length: count }, () => ({ ms, to: bump(key) }));
const mark = (steps: StepStatus[], at: number, status: StepStatus) => steps.map((s, i) => (i === at ? status : s));
const logOf = (call: CallSpec) => (Array.isArray(call.shows) ? call.shows : []);

/** Call `i` ends and the next one starts in the same beat, so a group is never open with nothing running in it. */
const advance = (i: number) => (view: View): View => {
  let { calls, steps } = view;
  if (i >= 0) {
    const spec = CALLS[i]!;
    calls = calls.map((c, j) => (j === i ? (spec.fail ? "failed" : "done") : c));
  }
  const next = CALLS[i + 1];
  if (next) {
    if (i >= 0 && next.step !== CALLS[i]!.step) steps = mark(steps, CALLS[i]!.step, "done");
    calls = [...calls, "running"];
    steps = mark(steps, next.step, "running");
  }
  return { ...view, calls, steps, lines: 0 };
};

/** One call's beats: its log's lines arrive across its run, then it ends and the next one starts. */
const callBeats = (call: CallSpec, i: number): Beat[] => {
  const gap = Math.round(call.runs / (logOf(call).length + 1));
  return [...stream(logOf(call).length, "lines", gap), { ms: gap, to: advance(i) }];
};

/** The answer: one sentence word by word, then the end. */
const answer = (words: Run[]): Beat[] => [...stream(total(words), "words", WORD_MS), { ms: 400, to: (view) => ({ ...view, done: true }) }];

const RUN: Beat[] = [
  ...stream(total(THOUGHT), "thought", THOUGHT_MS),
  { ms: 300, to: (view) => ({ ...view, thinking: false }) },
  { ms: 500, to: (view) => advance(-1)({ ...view, plan: true }) },
  ...CALLS.flatMap(callBeats),
  { ms: 800, to: (view) => ({ ...view, approval: "pending", steps: mark(mark(view.steps, 3, "done"), 4, "running") }) },
];

const ALLOW: Beat[] = [
  { ms: 700, to: (view) => ({ ...view, deploy: "running" }) },
  { ms: 1800, to: (view) => ({ ...view, deploy: "done", steps: mark(view.steps, 4, "done") }) },
  ...answer(LIVE),
];

const DENY: Beat[] = [{ ms: 600, to: (view) => view }, ...answer(LEFT)];

const fold = (start: View, beats: Beat[]): View[] => {
  const views = [start];
  for (const beat of beats) views.push(beat.to(views[views.length - 1]!));
  return views;
};

type Track = "run" | "allow" | "deny";

const RUN_VIEWS = fold(INITIAL, RUN);
const WAITING = RUN_VIEWS[RUN_VIEWS.length - 1]!;
const TRACKS: Record<Track, { beats: Beat[]; views: View[] }> = {
  run: { beats: RUN, views: RUN_VIEWS },
  allow: { beats: ALLOW, views: fold({ ...WAITING, approval: "allowed" }, ALLOW) },
  deny: { beats: DENY, views: fold({ ...WAITING, approval: "denied", steps: mark(WAITING.steps, 4, "skipped") }, DENY) },
};
const FINISHED = TRACKS.allow.views[TRACKS.allow.views.length - 1]!;

/** What Stop leaves behind: the work in flight is marked as stopped, and nothing runs on. */
const halt = (view: View): View => ({
  ...view,
  thinking: false,
  calls: view.calls.map((c) => (c === "running" ? "stopped" : c)),
  steps: view.steps.map((s) => (s === "running" ? "skipped" : s)),
  deploy: view.deploy === "running" ? "stopped" : view.deploy,
});

/* ---- the state machine: a track, a cursor into its beats, and whether the person pressed Stop */

type State = { track: Track; cursor: number; stopped: boolean };
type Action = { type: "next" } | { type: "decide"; track: "allow" | "deny" } | { type: "undo" } | { type: "stop" };

const atEnd = (s: State) => s.cursor >= TRACKS[s.track].beats.length;

function reduce(s: State, action: Action): State {
  if (s.stopped) return s;
  switch (action.type) {
    case "next":
      return atEnd(s) ? s : { ...s, cursor: s.cursor + 1 };
    case "decide":
      return s.track === "run" && atEnd(s) ? { track: action.track, cursor: 0, stopped: false } : s;
    case "undo":
      /* Undo on the approval takes the answer back: the chat returns to the question, waiting. */
      return s.track === "run" ? s : { track: "run", cursor: TRACKS.run.beats.length, stopped: false };
    case "stop":
      return atEnd(s) ? s : { ...s, stopped: true };
  }
}

/** Plays the script. Each beat is one timer, and the cleanup clears it, so a replay or an unmount leaves nothing running. */
function useRun(asking: boolean) {
  const [state, dispatch] = useReducer(reduce, { track: "run", cursor: asking ? TRACKS.run.beats.length : 0, stopped: false });
  useEffect(() => {
    const beat = TRACKS[state.track].beats[state.cursor];
    if (!beat || state.stopped) return;
    const timer = window.setTimeout(() => dispatch({ type: "next" }), beat.ms);
    return () => window.clearTimeout(timer);
  }, [state.track, state.cursor, state.stopped]);

  const view = TRACKS[state.track].views[state.cursor]!;
  return {
    view: state.stopped ? halt(view) : view,
    stopped: state.stopped,
    allow: () => dispatch({ type: "decide", track: "allow" }),
    deny: () => dispatch({ type: "decide", track: "deny" }),
    undo: () => dispatch({ type: "undo" }),
    stop: () => dispatch({ type: "stop" }),
  };
}

/* ---------------------------------------------------------------- the person's review

   Keep and Undo are the person's, never the script's: one decision per file, beside the script. */

type Review = { changes: FileChange[]; decide?: (ids: string[], decision: FileDecision) => void };

/** A finished chat's review: every file kept, and nothing left to press. */
const KEPT: Review = { changes: CHANGES.map((c): FileChange => ({ ...c, state: "kept" })) };

function useReview(): Review {
  const [decided, setDecided] = useState<Record<string, FileDecision>>({});
  const changes = useMemo(() => CHANGES.map((c): FileChange => ({ ...c, state: decided[c.id] ?? "pending" })), [decided]);
  const decide = (ids: string[], decision: FileDecision) =>
    setDecided((all) => ({ ...all, ...Object.fromEntries(ids.map((id) => [id, decision])) }));
  return { changes, decide };
}

/* ---------------------------------------------------------------- the studio's runs */

/** One run as a row: its title, and one line on where it stands. */
export type RunRowStatus = "needs" | "working" | "done" | "failed" | "stopped";
type StudioRun = { title: string; under: string; status: RunRowStatus };

/** The studio's other runs, the one that needs you first. The Halo run joins them from the chat. */
const STUDIO: StudioRun[] = [
  { title: "Write the Halo case study", under: "Pick one of three intros", status: "needs" },
  { title: "Compress the Framer site images", under: "Working", status: "working" },
  { title: "Move the Northwind site", under: "Failed: font file missing", status: "failed" },
  { title: "Import the Cosmos catalog", under: "Done", status: "done" },
  { title: "Rename the Atelier Nord pages", under: "Stopped", status: "stopped" },
];

const TITLE = "Fix the Halo build";

/** The Halo run as a row, read from the moment the chat shows: no state of its own, so the two never disagree. */
const haloRun = ({ view, stopped }: Chat): StudioRun =>
  view.approval === "pending"
    ? { title: TITLE, under: QUESTION, status: "needs" }
    : stopped
      ? { title: TITLE, under: "Stopped", status: "stopped" }
      : view.done
        ? { title: TITLE, under: "Done", status: "done" }
        : { title: TITLE, under: "Working", status: "working" };

/** How many of some runs wait on the person, said as a sentence starts: "Two need you". */
const needing = (runs: StudioRun[], other = "") => {
  const n = runs.filter((r) => r.status === "needs").length;
  return `${sentence(inWords(n))}${other}${n > 1 && other ? "s" : ""} ${n > 1 ? "need" : "needs"} you`;
};
const OTHERS = needing(STUDIO, " other");

/* ---------------------------------------------------------------- what is on the screen

   The screen is read from the View and a little of the person's own state. The stage is derived here and nowhere else,
   so the parts below cannot disagree about it. */

/** The newest thing Matter has made. */
type Stage = "none" | "changes" | "site";
const EDIT = CALLS.findIndex((c) => c.action === "Edited");
const made = (view: View): Stage => (view.calls[CALLS.length - 1] === "done" ? "site" : view.calls[EDIT] === "done" ? "changes" : "none");

/** The files changed so far: before the install has run, only the layout. */
const changedBy = (view: View) => (view.calls[EDIT + 1] === "done" ? CHANGES : CHANGES.slice(0, 1));

/** How much room the frame has. */
type Layout = "phone" | "column" | "wide";

/** What the person has done to the screen. */
type Ui = {
  /** The phone's panel is up: the conversation is in front of the work. */
  up: boolean;
  /** The phone shows the runs. */
  runs: boolean;
  /** The changed files are on the stage in place of the newer preview. */
  files: boolean;
  /** An answer just given on the phone's panel, with its Undo still beside the field. */
  receipt: boolean;
  /** The message being written, kept when the frame changes its layout. */
  draft: string;
  /** Files added to the message being written. */
  attached: Attached[];
  model: string;
  thinking: string;
  work?: boolean;
};
type Attached = Pick<ComposerFile, "id" | "name" | "size" | "preview">;
/** A message the person sent after the first ask. */
type Sent = { text: string; files: Attached[] };
const UI: Ui = { up: false, runs: false, files: false, receipt: false, draft: "", attached: [], model: "Claude Opus 5.6", thinking: "Medium" };

/** What Matter is doing at this moment. */
const doing = (view: View): string => (view.thinking || !view.plan ? "thinking" : (DOING[view.steps.indexOf("running")] ?? "writing the answer"));

/** The one line under the phone's title: what Matter is doing, or who else is waiting. */
function nowLine(view: View, stopped: boolean): string {
  if (stopped) return "You stopped Matter";
  if (view.done || view.approval === "pending") return OTHERS;
  return "Matter is " + doing(view);
}

/** Everything a screen shows and can do, from the live script or from a finished chat. */
type Chat = {
  view: View;
  stopped: boolean;
  frozen: boolean;
  review: Review;
  /** What the person said after the first ask. */
  asked: Sent[];
  /** The work line, if opened or folded by hand. Kept here so it outlasts a change of layout. */
  work?: boolean;
  chooseWork: (open: boolean) => void;
  send?: (text: string, files: Attached[]) => void;
  stop?: () => void;
  allow?: () => void;
  deny?: () => void;
  undo?: () => void;
  restart?: () => void;
};

/** Matter is doing something now. While it waits for an answer it is not, and the person can write. */
const working = ({ view, stopped, frozen }: Chat) => !frozen && !stopped && !view.done && view.approval !== "pending";

/** What a layout draws from. */
type ScreenProps = {
  run: Chat;
  label: string;
  ui: Ui;
  setUi: (next: Partial<Ui>) => void;
  /** The newest thing made, and the one in view: the files can stand in front of a newer preview. */
  stage: Stage;
  shown: Stage;
  /** Names the element (its data-spot) that takes focus once the next screen is drawn. */
  next: (spot: string) => void;
};

/* ---------------------------------------------------------------- shared looks */

/** One margin for the title, the conversation and the field. Large text does not grow it. */
const SIDE = "px-[min(1.25rem,20px)]";
const COLUMN = "mx-auto w-full max-w-[48rem]";
const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:outline-focus ";
const RING = FOCUS + "focus-visible:outline-offset-(--focus-gap) ";
/** For an element a clipped edge would cut. */
const INSET = FOCUS + "focus-visible:-outline-offset-(--focus-width) ";
/** A held Enter must not press the button that takes this one's place. */
const once = (e: KeyboardEvent) => e.repeat && e.key === "Enter" && e.preventDefault();

/** A second thing to do: grey words that answer when reached for, the same in every world. */
function Quiet({ className = "", ...rest }: ButtonProps) {
  const { coarse } = useDevice();
  return (
    <Button
      {...rest}
      variant="ghost"
      size="sm"
      className={
        "h-auto! bg-transparent! bg-none! px-0! py-1 font-normal! whitespace-normal! shadow-none! not-hover:text-fg-muted! " +
        (coarse ? "min-h-control-md " : "min-h-control-sm ") + className
      }
    />
  );
}

/* ---------------------------------------------------------------- the conversation */

/**
 * What opens under a call's row. `written` is how many lines a call that has not ended (running, or stopped) has
 * written, and null once it ends: a log streams while the call runs, and text arrives when it ends.
 */
function found({ shows, target }: CallSpec, written: number | null): ReactNode {
  if (Array.isArray(shows)) return <LogView label={target} lines={shows.slice(0, written ?? undefined)} height="12rem" />;
  return written === null ? shows : undefined;
}

/** Everything behind the answer in one grey line that opens: why it broke, the thought, the plan and the calls. */
function Work({ view, stopped, phone, chosen, choose }: { view: View; stopped: boolean; phone: boolean; chosen?: boolean; choose: (open: boolean) => void }) {
  const { coarse } = useDevice();
  const id = useId();
  const matte = useMaterial() === "matte";
  /* In Matte the steps stand open while Matter works and fold to their line when it asks, ends or is stopped.
     Elsewhere only a phone stands them open, until something is made: the work is all there is until then. A choice
     made by hand wins over both. */
  const open = chosen ?? (matte ? !stopped && !view.done && view.approval === "none" : phone && made(view) === "none");
  const thought = THOUGHT.map((words, i) => (
    <p key={i} className="m-0 empty:hidden">
      <Runs runs={reveal([words], view.thought - total(THOUGHT.slice(0, i)))} />
    </p>
  ));
  const line = view.approval !== "none" ? DID : stopped ? "The work so far" : sentence(doing(view));
  return (
    <div className="min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => choose(!open)}
        className={
          "matter-press flex max-w-full cursor-pointer items-center gap-2 rounded-control text-start text-small text-fg-muted hover:text-fg " +
          RING + (coarse ? "min-h-11" : "min-h-8")
        }
      >
        {line}
        {/* Matte's turns at once: it also moves on its own and by keyboard. */}
        <ChevronDownIcon size={14} className={"shrink-0 " + (matte ? "" : "transition-[rotate] duration-(--dur-instant) ease-matter ") + (open ? "rotate-180" : "")} />
      </button>
      <div id={id} className={open ? "grid gap-3 pt-1" : "hidden"}>
        {view.done && (
          <Sources sources={FOUND}>
            <MessageText>
              <p>
                <Runs runs={WHAT_BROKE} />
              </p>
            </MessageText>
            <SourceList />
          </Sources>
        )}
        {/* While the line above already says "Thinking", the words stand under it without saying it twice. */}
        {(phone || matte) && !view.plan ? <div className="grid gap-2 text-small text-fg-muted">{thought}</div> : <Thinking active={view.thinking}>{thought}</Thinking>}
        {view.plan && <Plan label="Plan" steps={PLAN.map((label, i) => ({ label, status: view.steps[i]! }))} />}
        {view.calls.length > 0 && (
          <ToolCallGroup>
            {view.calls.map((state, i) => {
              const call = CALLS[i]!;
              const live = state === "running";
              return (
                <ToolCall key={i} status={state} action={live ? call.doing : call.action} target={call.target} result={live ? undefined : call.result}>
                  {found(call, live || state === "stopped" ? view.lines : null)}
                </ToolCall>
              );
            })}
            {view.approval === "denied" && <ToolCall status="denied" action="Run" target={COMMAND} />}
            {view.deploy !== "none" && <ToolCall status={view.deploy} action={view.deploy === "done" ? "Published" : "Publishing"} target="halo.studio" />}
          </ToolCallGroup>
        )}
      </div>
    </div>
  );
}

/** The question: what it asks, one sentence, the command it will run, and two buttons. */
function Question({ run, say }: { run: Chat; say: string }) {
  const id = useId();
  const button = "h-auto! min-h-control-lg in-[[data-material=matte]]:min-h-11! w-full px-3! py-2 whitespace-normal! in-[[data-material=plain]]:px-0!";
  return (
    <div role="group" aria-labelledby={id} tabIndex={-1} data-spot="ask" className="grid gap-5 pt-1 pb-2 outline-none">
      <div className="grid gap-2 wrap-anywhere">
        <h3 id={id} className="m-0 text-figure in-[[data-material=matte]]:text-[length:1.25rem]! in-[[data-material=matte]]:leading-7! font-title! text-fg">
          {QUESTION}
        </h3>
        <p className="m-0 text-body text-fg-muted">{say}</p>
        <code id={id + "c"} className="font-mono text-small text-fg-muted">
          {COMMAND}
        </code>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="min-w-28 flex-[1_1_0] in-[[data-material=plain]]:min-w-0 in-[[data-material=plain]]:flex-none">
          <Button size="lg" className={button} aria-describedby={id + "c"} onKeyDown={once} onClick={run.deny}>
            Not yet
          </Button>
        </div>
        <div className="min-w-36 flex-[1.6_1_0] in-[[data-material=plain]]:min-w-0 in-[[data-material=plain]]:flex-none">
          <Button data-spot="live" size="lg" variant="primary" className={button} aria-describedby={id + "c"} onKeyDown={once} onClick={run.allow}>
            Put it live
          </Button>
        </div>
      </div>
    </div>
  );
}

/** What Matter did in this turn: the work in one line, one sentence, and the one thing to do. Once answered, the sentence leads. */
function MatterTurn({ run, question, files, phone = false }: { run: Chat; question: ReactNode; files?: ReactNode; phone?: boolean }) {
  const { view, stopped, frozen } = run;
  const { coarse } = useDevice();
  const answered = view.approval === "allowed" || view.approval === "denied";
  const closing = view.approval === "denied" ? LEFT : LIVE;
  const undo = answered && !frozen && !stopped;

  const work = <Work key="work" view={view} stopped={stopped} phone={phone} chosen={run.work} choose={run.chooseWork} />;
  const says = view.approval !== "none" && (
    <MessageText key="says">
      <p className={view.words ? "text-fg" : view.deploy === "running" ? "text-fg-muted" : undefined}>{view.words ? <Runs runs={reveal(closing, view.words)} /> : view.deploy === "running" ? "Putting Halo live." : FIXED}</p>
    </MessageText>
  );
  return (
    <Message streaming={!view.done && !stopped} error={stopped ? "You stopped Matter before it finished." : undefined} stopped={stopped} onRetry={run.restart}>
      {answered ? [says, work] : [work, says]}
      {(files || undo) && (
        <div className={"flex flex-wrap items-center justify-between gap-x-3 " + (answered ? "-mt-2" : "")}>
          {files}
          {undo && (
            <Quiet data-spot="undo" onKeyDown={once} onClick={run.undo}>
              Undo
            </Quiet>
          )}
        </div>
      )}
      {view.approval === "pending" && question}
      <MessageActions
        copyText={copyText(closing)}
        onRetry={run.restart}
        className={"-mt-2 " + (coarse ? "" : "not-group-hover/turn:not-group-focus-within/turn:opacity-0!")}
      />
    </Message>
  );
}

/** The whole conversation, the same in every layout: even gaps, on the screen's own margin. */
function Turns({ run, label, question, files, phone }: { run: Chat; label: string; question: ReactNode; files?: ReactNode; phone?: boolean }) {
  const { coarse } = useDevice();
  return (
    <Conversation
      label={label}
      agentName="Matter"
      busy={working(run)}
      className={
        "flex-1 [&>[role=region]]:px-[min(1.25rem,20px)] [&>[role=region]>div]:gap-5 [&>[role=region]>div]:pt-1 [&>[role=region]>div]:pb-4 " +
        /* A finger scrolls without a scrollbar. */
        (coarse ? "[&>[role=region]]:[scrollbar-width:none]" : "")
      }
    >
      <Message from="user">{ASK}</Message>
      <MatterTurn run={run} question={question} files={files} phone={phone} />
      {run.asked.map(({ text, files: sent }, i) => (
        <Fragment key={i}>
          <Message from="user">
            {sent.map((file) => (
              <FileChip key={file.id} name={file.name} size={file.size} preview={file.preview} />
            ))}
            {text}
          </Message>
          <Message>
            <MessageText>{REPLY}</MessageText>
          </Message>
        </Fragment>
      ))}
    </Conversation>
  );
}

type FieldProps = Pick<ScreenProps, "run" | "ui" | "setUi"> & { quiet?: boolean; onFocus?: () => void };

function Field(props: FieldProps) {
  return useMaterial() === "matte" ? <FullField {...props} /> : <LineField {...props} />;
}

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

/** What "@" and "/" offer in this project. */
const SUGGEST = {
  "@": [
    { name: "layout.tsx", note: "src/app" },
    { name: "package.json", note: "Project root" },
    { name: "Halo site", note: "Project" },
  ],
  "/": [
    { name: "review", note: "Read the changes" },
    { name: "test", note: "Write and run tests" },
    { name: "deploy", note: "Put it live" },
  ],
};

/** What the sample hears. A real app opens the microphone here and puts what it hears in the field. */
const HEARD = "Check the other sites for the same font import.".split(" ");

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
  }, [listening]);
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

/** Matte's field: the Composer, whose draft, files and model the screen keeps across its layouts. */
function FullField({ run, ui, setUi, quiet = false, onFocus }: FieldProps) {
  const { model, thinking, attached } = ui;
  const voice = useSampleVoice(ui.draft, (draft) => setUi({ draft }));
  const next = useRef(0);
  const uid = useId();
  const add = (picked: File[]) =>
    setUi({
      attached: [
        ...attached,
        ...picked.map((file) => ({
          id: `${uid}-${next.current++}`,
          name: file.name,
          size: file.size,
          preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        })),
      ],
    });
  const files = attached.map((file) => ({
    ...file,
    onRemove: () => {
      if (file.preview) URL.revokeObjectURL(file.preview);
      setUi({ attached: attached.filter((f) => f.id !== file.id) });
    },
  }));
  return (
    <Composer
      aria-label="Message Matter"
      placeholder="Message Matter"
      autoComplete="off"
      disabled={run.frozen}
      quiet={quiet}
      value={ui.draft}
      onChange={(e) => setUi({ draft: e.target.value })}
      onFocus={onFocus}
      streaming={working(run)}
      onStop={run.stop}
      onSend={(text) => {
        run.send?.(text, attached);
        setUi({ draft: "", attached: [], receipt: false });
      }}
      files={files}
      onFiles={add}
      suggest={SUGGEST}
      voice={run.frozen ? undefined : voice}
      tools={
        run.frozen ? undefined : (
          <ModelPicker
            models={MODELS}
            value={model}
            onValueChange={(model) => setUi({ model })}
            thinking={{ value: thinking, onValueChange: (thinking) => setUi({ thinking }) }}
          />
        )
      }
    />
  );
}

/** The message field: one line at rest, taller as the words wrap, with Send or Stop in its end corner. */
function LineField({ run, ui, setUi, quiet = false, onFocus }: FieldProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const streaming = working(run);
  const text = ui.draft.trim();
  const ready = !streaming && !run.frozen && text !== "";
  const send = () => {
    if (!ready) return;
    run.send?.(text, []);
    setUi({ draft: "", receipt: false });
  };
  return (
    <div
      className={
        "relative min-w-0 [&_label]:sr-only [&_textarea]:field-sizing-content [&_textarea]:max-h-40 [&_textarea]:min-h-control-md " +
        "[&_textarea]:resize-none! [&_textarea]:py-[max(0.25rem,(var(--control-md)-1lh)/2)]! [&_textarea]:pe-13!"
      }
    >
      <Textarea
        ref={field}
        label="Message Matter"
        placeholder="Message Matter"
        rows={1}
        autoComplete="off"
        enterKeyHint="send"
        disabled={run.frozen}
        value={ui.draft}
        onValueChange={(draft) => setUi({ draft })}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (e.key === "Escape" && streaming) run.stop?.();
          else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send();
          else return;
          e.preventDefault();
        }}
      />
      {/* Device's key is a raised one, so it stands inside the field's outline and not across it. */}
      <div className="absolute end-0 bottom-0 in-[[data-material=plain]]:end-3.5 in-[[data-material=heat]]:end-1.5 in-[[data-material=heat]]:bottom-1.5 in-[[data-material=device]]:end-1 in-[[data-material=device]]:bottom-1 in-[[data-material=device]]:[&_button]:size-9!">
        <Button
          type="button"
          variant={streaming ? "secondary" : ready && !quiet ? "primary" : "ghost"}
          icon={streaming ? <StopIcon /> : <ArrowUpIcon />}
          aria-label={streaming ? "Stop" : "Send"}
          disabled={!streaming && !ready}
          className="disabled:border-transparent! disabled:bg-transparent! disabled:shadow-none! in-[[data-material=heat]]:size-control-sm!"
          onClick={(e) => {
            if (streaming) run.stop?.();
            else send();
            /* After a tap the field is left alone, so the keyboard does not open. */
            if (e.detail === 0) field.current?.focus();
          }}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the stage */

/** The site is a customer's, not the interface: its paper, its ink and its face are its own in every world and theme. */
const PAPER = {
  background: "rgb(237 233 228)", // matter-allow: color
  color: "rgb(17 17 17)", // matter-allow: color
  fontFamily: '"Geist", "Geist Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
};

/* A picture with a ground of its own fades into it over the edge the words are on, so no hard line shows. */
function Picture({ className, fade }: { className: string; fade: string }) {
  const picture = useContext(PictureContext);
  if (!picture) return null;
  const { ground, ...image } = picture;
  return (
    <img
      {...image}
      sizes="(min-width: 56rem) 36rem, 100vw"
      /* A picture that does not load leaves the paper and the words, not a broken frame. */
      onError={(e) => (e.currentTarget.hidden = true)}
      className={"absolute inset-0 size-full object-cover " + className + (ground ? " " + fade : "")}
    />
  );
}

/** The paper, or the picture's own ground where it names one. */
function usePaper() {
  const ground = useContext(PictureContext)?.ground;
  return ground ? { ...PAPER, background: ground } : PAPER;
}

/** The preview. The words and the picture each have their own cell, so nothing crosses the words at any size. */
function Site() {
  const paper = usePaper();
  return (
    <div dir="ltr" lang="en" className="h-full w-full overflow-y-auto forced-color-adjust-none [container-type:size]" style={paper}>
      <figure
        aria-label={`Preview of the ${SITE.name} site`}
        className="m-0 grid min-h-full grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)] [@container(min-aspect-ratio:1/1)]:grid-cols-[auto_minmax(0,1fr)] [@container(min-aspect-ratio:1/1)]:grid-rows-[auto_minmax(0,1fr)]"
      >
        <div aria-hidden="true" className="col-span-full flex flex-wrap justify-between gap-x-6 gap-y-1 px-[max(1.25rem,5cqi)] pt-[max(1rem,5cqmin)] text-small">
          <span className="font-title">{SITE.name}</span>
          <span className="flex flex-wrap gap-x-5">
            {SITE.nav.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </span>
        </div>
        {/* At the foot it keeps clear of a phone's sheet, whose top covers the preview's last 20px. */}
        <figcaption
          className="max-w-[6em] px-[max(1.25rem,5cqi)] pt-[max(1rem,6cqmin)] leading-none [@container(min-aspect-ratio:1/1)]:self-end [@container(min-aspect-ratio:1/1)]:pb-[max(2.25rem,6cqmin)]"
          style={{ fontSize: "clamp(1.5rem, min(10cqi, 14cqh), 3.5rem)", boxSizing: "content-box" }} // matter-allow: type, a picture's words are sized by the picture
        >
          {SITE.line}
        </figcaption>
        <div className="relative min-h-0">
          <Picture
            className="object-[center_45%] [@container(min-aspect-ratio:1/1)]:object-[center_26%]"
            fade="[mask-image:linear-gradient(to_bottom,transparent,black_12%)] [@container(min-aspect-ratio:1/1)]:[mask-image:linear-gradient(to_right,transparent,black_12%),linear-gradient(to_bottom,transparent,black_12%)] [@container(min-aspect-ratio:1/1)]:[mask-composite:intersect]"
          />
        </div>
      </figure>
    </div>
  );
}

const filesWords = (n: number) => `${sentence(inWords(n))} ${n === 1 ? "file" : "files"} changed`;

/** The work when a phone's panel is up: the preview as a strip, or the files as one line. */
function Strip({ stage, changed }: { stage: Stage; changed: number }) {
  const paper = usePaper();
  if (stage !== "site") return <p className="m-0 rounded-surface bg-surface-2 px-5 py-4 text-body text-fg-muted">{filesWords(changed)}</p>;
  return (
    <figure dir="ltr" lang="en" aria-label={`Preview of the ${SITE.name} site`} className="m-0 flex min-h-20 overflow-hidden rounded-surface forced-color-adjust-none" style={paper}>
      <figcaption className="min-w-0 flex-1 self-center px-5 py-3 text-h3 leading-tight!">
        <span className="block max-w-[6em]">{SITE.line}</span>
      </figcaption>
      <div className="relative w-1/3 shrink-0">
        <Picture className="object-[center_30%]" fade="[mask-image:linear-gradient(to_right,transparent,black_25%)]" />
      </div>
    </figure>
  );
}

/**
 * The work on its ground: the site, or the changed files with nothing drawn around them. A decision on a file keeps the
 * files in view when the preview arrives, and while the question waits there is no Keep all, so the answer stays the one accent.
 */
function Ground({ run, ui, setUi, shown, className, children }: Pick<ScreenProps, "run" | "ui" | "setUi" | "shown"> & { className: string; children?: ReactNode }) {
  /* A message ready to send takes the one ink button, so Keep steps back. */
  const ready = useMaterial() === "matte" && !working(run) && ui.draft.trim() !== "";
  if (shown === "site") return <Site />;
  const { decide, changes } = run.review;
  return (
    <div className={"h-full w-full overflow-y-auto bg-surface-2 in-[[data-material=matte]]:bg-surface-1 " + className}>
      <div className="mx-auto grid w-full max-w-[44rem] min-w-0 gap-3">
        {children}
        <FileChanges
          /* Depth draws a paper with a margin of its own: here its rows start at the edge. */
          className="max-w-none! bg-transparent! p-0! shadow-none! in-[[data-material=flat]]:-mx-3 in-[[data-material=flat]]:w-auto!"
          changes={changes.slice(0, changedBy(run.view).length)}
          onDecide={
            decide &&
            ((ids, decision) => {
              setUi({ files: true });
              decide(ids, decision);
            })
          }
          summary={run.view.approval !== "pending"}
          quiet={ready}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the runs */

const AMBER_DOTS = {
  Mark: ({ status }: { status: RunRowStatus }) => (
    <span aria-hidden="true" className={"size-2 shrink-0 rounded-pill " + (status === "needs" ? "bg-data-amber forced-colors:bg-[CanvasText]" : "")} />
  ),
};

/** The runs, the ones that need you first, with an amber dot and heavier words (Matte draws every run's mark). The one on the screen takes focus as "run". */
function RunRows({ run, onPick }: { run: Chat; onPick: () => void }) {
  const halo = haloRun(run);
  const look = byWorld(useMaterial(), { press: AMBER_DOTS, matte: AGENT_ROWS_MATTE });
  const needs = (r: StudioRun) => r.status === "needs";
  return (
    <ul role="list" className="m-0 grid list-none p-0">
      {[halo, ...STUDIO]
        .sort((a, b) => Number(needs(b)) - Number(needs(a)))
        .map((r) => (
          <li key={r.title}>
            <button
              data-spot={r === halo ? "run" : undefined}
              type="button"
              aria-current={r === halo ? "true" : undefined}
              onClick={onPick}
              className={"matter-press flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-control py-2 text-start " + RING}
            >
              <look.Mark status={r.status} />
              <span className="grid min-w-0 wrap-anywhere">
                <span className={"text-body " + (needs(r) ? "font-title text-fg" : "text-fg-muted")}>
                  {needs(r) && <span className="sr-only">Needs you: </span>}
                  {r.title}
                </span>
                <span className="text-small text-fg-muted">{r.under}</span>
              </span>
            </button>
          </li>
        ))}
    </ul>
  );
}

/** The other runs, opened from the words that count them. */
function Others({ run }: { run: Chat }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Quiet className="ms-auto">
          {OTHERS} <ChevronDownIcon />
        </Quiet>
      }
    >
      <RunRows run={run} onPick={() => setOpen(false)} />
    </Popover>
  );
}

/* ---------------------------------------------------------------- the wide screen */

/** Side by side, or stacked: the run's title and chat, and the stage once there is one. */
function Desk({ wide, ...screen }: ScreenProps & { wide: boolean }) {
  const { run, label, ui, setUi, stage } = screen;
  const split = wide && stage !== "none";

  const chat = (
    <div key="chat" className={"flex min-h-0 min-w-0 flex-col " + (split ? "col-start-1 row-start-2" : stage === "none" ? "" : "pt-3")}>
      <Turns run={run} label={label} question={<div className="pt-3"><Question run={run} say="This publishes to halo.studio." /></div>} />
      <div className={SIDE + " pb-4"}>
        <div className={COLUMN}>
          <Field run={run} ui={ui} setUi={setUi} quiet={run.view.approval === "pending"} />
        </div>
      </div>
    </div>
  );
  const work = stage !== "none" && (
    <div key="work" className={"flex min-h-0 min-w-0 flex-col gap-2 " + (split ? "col-start-2 row-span-2 row-start-1 p-4 ps-0" : SIDE)}>
      <div className={"min-h-0 flex-1 overflow-hidden rounded-surface " + (screen.shown === "site" ? "" : "in-[[data-material=matte]]:border in-[[data-material=matte]]:border-line")}>
        <Ground {...screen} className="p-[max(1rem,4%)]" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {stage === "site" && <Quiet onClick={() => setUi({ files: !ui.files })}>{ui.files ? "Back to the site" : filesWords(CHANGES.length)}</Quiet>}
        <Others run={run} />
      </div>
    </div>
  );

  return (
    <div
      className={
        "grid h-full min-h-0 w-full min-w-0 " +
        (split
          ? "grid-cols-[minmax(22rem,28rem)_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)]"
          : "grid-cols-[minmax(0,1fr)] " + (stage === "none" ? "grid-rows-[auto_minmax(0,1fr)]" : "grid-rows-[auto_minmax(10rem,2fr)_minmax(0,3fr)]"))
      }
    >
      <div key="title" className={SIDE + (split ? " col-start-1 row-start-1" : "")}>
        <p className={COLUMN + " my-0 py-4 text-body font-title"}>{TITLE}</p>
      </div>
      {/* The reading order is the order on screen: across when the two stand side by side, down when stacked. */}
      {split ? [chat, work] : [work, chat]}
    </div>
  );
}

/* ---------------------------------------------------------------- the phone */

/**
 * The phone's panel over the ground: down it shows its handle, up it covers all but a strip of the work. It follows the
 * finger and settles on the responsive tier with the finger's speed; a tap settles the same way, a key at once, and so
 * does a change the person did not make. Only transform moves.
 */
function usePanel(up: boolean, setUp: (next: boolean) => void, present: boolean) {
  const ground = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState({ top: 0, closed: 0, tiny: false });
  const [dragging, setDragging] = useState(false);
  const y = useMotionValue(0);
  /* The strip takes the work's place once the panel hides the rest of it, so no bare ground shows on the way. */
  const [arrived, setArrived] = useState(true);
  useMotionValueEvent(y, "change", (at) => setArrived(at < 8));
  const settle = useTransition("responsive");
  const drag = useRef<{ at: number; from: number; last: number; time: number; velocity: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const el = ground.current;
    if (!el) return;
    const read = () => {
      const all = el.clientHeight;
      const tall = strip.current?.offsetHeight ?? 0;
      const grip = handle.current?.offsetHeight ?? 0;
      /* In a short frame the strip gives its room to the words. */
      const top = all >= tall * 4 ? tall : 0;
      const closed = grip ? Math.max(0, all - top - grip) : 0;
      /* Too little ground to show the work whole, as with very large text: none of it shows, so no words are cut. */
      const tiny = grip > 0 && all < grip * 4;
      setSize((s) => (s.top === top && s.closed === closed && s.tiny === tiny ? s : { top, closed, tiny }));
    };
    read();
    const watch = new ResizeObserver(read);
    for (const part of [el, strip.current, handle.current]) if (part) watch.observe(part);
    return () => watch.disconnect();
  }, [present]);

  const target = up ? 0 : size.closed;
  const heading = useRef(0);
  const go = (to: number, velocity = 0) => {
    heading.current = to;
    animate(y, to, { ...settle, velocity });
  };
  /* A panel on its way keeps going; one at rest is put there. */
  useLayoutEffect(() => {
    if (drag.current?.moved) return;
    if (!y.isAnimating()) y.jump(target);
    else if (heading.current !== target) go(target, y.getVelocity());
  }, [target]);

  /** Opens or closes by a press: a pointer's settles, a key's is at once. */
  const press = (next: boolean, e: { detail: number }) => {
    const to = next ? 0 : size.closed;
    if (e.detail === 0) y.jump(to);
    else go(to);
    setUp(next);
  };

  const release = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    /* A press can stop a panel on its way: it goes on, and the click that follows turns it around. */
    if (!d.moved) return y.get() === target ? undefined : go(target);
    dragged.current = true;
    const velocity = performance.now() - d.time > 80 ? 0 : d.velocity;
    const next = Math.abs(velocity) > readDismiss().velocity ? velocity < 0 : y.get() < size.closed / 2;
    go(next ? 0 : size.closed, velocity * 1000);
    setDragging(false);
    setUp(next);
  };

  const grip = {
    ref: handle,
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      dragged.current = false;
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      y.stop();
      drag.current = { at: e.clientY, from: y.get(), last: e.clientY, time: performance.now(), velocity: 0, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const d = drag.current;
      if (!d) return;
      const by = e.clientY - d.at;
      if (!d.moved && Math.abs(by) < 6) return;
      if (!d.moved) setDragging(true);
      d.moved = true;
      const to = d.from + by;
      /* Past either end it gives a quarter as much. */
      y.set(to < 0 ? to / 4 : to > size.closed ? size.closed + (to - size.closed) / 4 : to);
      const now = performance.now();
      if (now > d.time) d.velocity = (e.clientY - d.last) / (now - d.time);
      d.last = e.clientY;
      d.time = now;
    },
    onPointerUp: release,
    onPointerCancel: release,
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      /* The click that ends a drag is not a press; a key's click always is. */
      if (dragged.current && e.detail !== 0) dragged.current = false;
      else press(!up, e);
    },
  };

  return { ground, strip, grip, y, top: size.top, tiny: size.tiny, dragging, arrived, press };
}

/** The phone: the work is the ground, and words come from the bottom. */
function Phone(screen: ScreenProps) {
  const { run, label, ui, setUi, stage, shown, next } = screen;
  const { view, stopped } = run;
  /* One of four: you switch runs, you talk, Matter asks, or you look. */
  const now = ui.runs ? "runs" : ui.up || stage === "none" ? "talk" : view.approval === "pending" ? "ask" : "rest";
  const id = useId();

  const panel = usePanel(ui.up, (up) => setUi(up ? { up, receipt: false } : { up }), stage !== "none");
  const stripped = stage !== "none" && ui.up && panel.arrived && !panel.dragging && panel.top > 0;
  const closeRuns = () => {
    next("title");
    setUi({ runs: false });
  };

  const question = (
    <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
      <span className="text-body font-title text-fg">{QUESTION}</span>
      <Button
        data-spot="live"
        size="md"
        onClick={(e) => {
          next("ask");
          panel.press(false, e);
        }}
      >
        Answer
      </Button>
    </div>
  );
  const files = stage === "site" && (
    <Quiet
      onClick={(e) => {
        next("files");
        setUi({ files: true });
        panel.press(false, e);
      }}
    >
      {filesWords(CHANGES.length)}
    </Quiet>
  );

  return (
    <div
      className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !ui.runs) return;
        e.preventDefault();
        closeRuns();
      }}
    >
      {ui.runs && (
        <div className={"min-h-0 flex-1 overflow-y-auto bg-canvas pb-4 in-[[data-material=device],[data-material=matte]]:bg-surface-1 " + SIDE}>
          <div className="flex items-start justify-between gap-3 pt-[max(1.5rem,env(safe-area-inset-top))] pb-3">
            <h3 className="m-0 min-w-0 pt-1 text-figure in-[[data-material=matte]]:text-[length:1.25rem]! in-[[data-material=matte]]:leading-7! font-title! text-fg">{needing([haloRun(run), ...STUDIO])}</h3>
            <Button variant="ghost" icon={<XIcon />} aria-label="Close runs" className="-me-[min(0.75rem,12px)]" onClick={closeRuns} />
          </div>
          <RunRows run={run} onPick={closeRuns} />
        </div>
      )}
      <div className={ui.runs ? "hidden" : "contents"}>
        <header className={SIDE + " shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3"}>
          <button
            data-spot="title"
            type="button"
            aria-expanded={ui.runs}
            onClick={() => {
              next("run");
              setUi({ runs: true, receipt: false });
            }}
            className={"matter-press flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-control text-start text-body font-title wrap-anywhere " + RING}
          >
            {TITLE}
            <ChevronDownIcon className="shrink-0" />
          </button>
          {/* The conversation says it itself, so the line is for the work alone. Its room stays, so the panel moves over still ground. */}
          {stage !== "none" && <p className="-mt-2 mb-0 min-h-[1lh] text-small text-fg-muted">{now !== "talk" && nowLine(view, stopped)}</p>}
        </header>

        <div ref={panel.ground} className="relative min-h-11 flex-1 overflow-clip">
          {stage !== "none" && (
            <>
              <div className={"absolute inset-x-0 top-0 bottom-6 " + (stripped || panel.tiny ? "invisible" : "")} inert={stripped || (ui.up && !panel.dragging)}>
                <Ground {...screen} className={SIDE + " py-3"}>
                  {stage === "site" && (
                    <Quiet
                      data-spot="files"
                      className="justify-self-start"
                      onClick={() => {
                        next("handle");
                        setUi({ files: false });
                      }}
                    >
                      Back to the site
                    </Quiet>
                  )}
                </Ground>
              </div>
              <div ref={panel.strip} className={SIDE + " absolute inset-x-0 top-0 pb-3 " + (stripped ? "" : "invisible")}>
                <Strip stage={shown} changed={changedBy(view).length} />
              </div>
            </>
          )}
          <motion.div
            className={"absolute inset-x-0 bottom-0 flex min-h-0 flex-col bg-surface-1 " + (stage === "none" ? "" : "rounded-t-panel shadow-float in-[[data-material=rack]]:rounded-t-none")}
            style={{ y: stage === "none" ? 0 : panel.y, top: stage === "none" ? 0 : panel.top }}
          >
            {stage !== "none" && (
              <button
                {...panel.grip}
                data-spot="handle"
                type="button"
                aria-expanded={ui.up}
                aria-controls={id}
                aria-label={ui.up ? "Hide conversation" : "Show conversation"}
                className={"grid min-h-11 w-full shrink-0 cursor-grab touch-none place-items-center rounded-t-panel select-none " + INSET}
              >
                <span aria-hidden="true" className="h-1 w-9 rounded-pill bg-line-control forced-colors:bg-[ButtonText]" />
              </button>
            )}
            {/* Focus inside the conversation holds it up, so the first thing made never takes it away. */}
            <div
              id={id}
              inert={stage !== "none" && !ui.up && !panel.dragging}
              className="flex min-h-0 flex-1 flex-col"
              onFocus={() => !ui.up && setUi({ up: true })}
            >
              <Turns run={run} label={label} question={question} files={files} phone />
            </div>
          </motion.div>
        </div>

        {/* Its own element for the question, so it starts at its top. */}
        <div key={now === "ask" ? "ask" : "field"} className={"max-h-[75%] min-h-0 shrink-0 overflow-y-auto bg-surface-1 pb-[max(1rem,env(safe-area-inset-bottom))] [overflow-anchor:none] " + SIDE}>
          {now === "ask" ? (
            <Question run={run} say={FIXED} />
          ) : (
            <div className="grid gap-3 pt-1">
              {ui.receipt && now === "rest" && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 pt-0.5">
                  <span className="text-body text-fg">{view.approval === "allowed" ? "Put live" : "Not put live"}</span>
                  <Quiet data-spot="undo" onKeyDown={once} onClick={run.undo}>
                    Undo
                  </Quiet>
                </div>
              )}
              <Field run={run} ui={ui} setUi={setUi} onFocus={() => !ui.up && setUi({ up: true, receipt: false })} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the screen */

/** The layout the frame has room for, read from the frame and never from the window alone. */
function useLayout(frame: RefObject<HTMLElement | null>): Layout {
  const { compact } = useDevice();
  const [room, setRoom] = useState<Layout>("column");
  useLayoutEffect(() => {
    const el = frame.current!;
    const read = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const { clientWidth: w, clientHeight: h } = el;
      if (!w) return;
      /* A short frame, such as a phone on its side, has no room to stack the work over the chat. */
      setRoom(w < 40 * rem ? "phone" : w >= 56 * rem || h < 30 * rem ? "wide" : "column");
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return compact ? "phone" : room;
}

/** How much of the frame an on-screen keyboard covers while the person types, in px, so the field can stand above it. */
function useKeyboard(frame: RefObject<HTMLElement | null>) {
  const [typing, setTyping] = useState(false);
  const seen = useVisibleScreen(typing);
  /* A keyboard takes more than 100px; a browser's bars take less. */
  const open = seen && window.innerHeight - seen.height > 100;
  const covered = open && frame.current ? Math.max(0, frame.current.getBoundingClientRect().bottom - seen.top - seen.height) : 0;
  return { covered, onFocus: (e: FocusEvent) => setTyping((e.target as HTMLElement).matches("textarea")), onBlur: () => setTyping(false) };
}

/** One screen for the live run and the finished one: it keeps what the person has done, moves focus and picks the layout. */
function Screen({ run, label, again = false }: { run: Omit<Chat, "work" | "chooseWork">; label: string; again?: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  /* Retry goes away with the run it was in, so focus lands on the chat that takes its place. */
  useLayoutEffect(() => {
    if (again) frame.current!.focus({ preventScroll: true });
  }, [again]);
  const layout = useLayout(frame);
  const { covered, ...typing } = useKeyboard(frame);
  const [ui, set] = useState(UI);
  const setUi = (next: Partial<Ui>) => set((all) => ({ ...all, ...next }));

  const spot = useRef("");
  const next = (name: string) => void (spot.current = name);
  useLayoutEffect(() => {
    if (!spot.current) return;
    const at = [...frame.current!.querySelectorAll<HTMLElement>(`[data-spot="${spot.current}"]`)].find((el) => !el.closest("[inert]"));
    if (!at) return;
    spot.current = "";
    at.focus({ preventScroll: true });
  });

  const act = (to: string, receipt: boolean, does?: () => void) => () => {
    next(to);
    setUi({ receipt });
    does?.();
  };
  const { view, stopped } = run;
  const stage = made(view);
  const screen: ScreenProps = {
    run: { ...run, allow: act("undo", true, run.allow), deny: act("undo", true, run.deny), undo: act("live", false, run.undo), work: ui.work, chooseWork: (work) => setUi({ work }) },
    label, ui, setUi, stage, next,
    shown: stage === "site" && ui.files ? "changes" : stage,
  };
  /* The conversation says when Matter starts and ends. This says the question, and what Matter does while a phone's conversation is away. */
  const away = layout === "phone" && !ui.up && stage !== "none";
  const said = view.approval === "pending" ? `Matter asks: ${QUESTION}` : !away ? "" : view.done ? "Matter answered" : nowLine(view, stopped);
  return (
    <div ref={frame} tabIndex={-1} {...typing} style={{ paddingBottom: covered }} className="relative outline-none h-full min-h-0 w-full min-w-0 text-fg in-[[data-material=matte]]:bg-surface-1">
      {layout === "phone" ? <Phone {...screen} /> : <Desk {...screen} wide={layout === "wide"} />}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export type AgentChatProps = {
  /** Show the chat already over, at the end of the run with Halo live and every file kept, with Send off. Nothing plays and nothing is left to decide. */
  finished?: boolean;
  /** Names the conversation's landmark. Change it when two chats share a page. */
  label?: string;
  /** Called when Retry on the answer plays the run again. */
  onRestart?: () => void;
  /** The picture on the site's preview. Without one the preview is its paper and words. */
  picture?: AgentPicture;
  /** Open on the question the first run stops at, with the answer waiting on you and nothing playing first, as a preview of the screen should. */
  asking?: boolean;
};

/**
 * The whole screen: the chat, and beside it what Matter made. It fills its box, so give that box a
 * height (a full-height app pane, or a fixed-height frame); the conversation scrolls inside it.
 */
export function AgentChat({ finished = false, label = "Conversation with Matter", onRestart, picture, asking = false }: AgentChatProps) {
  const [take, setTake] = useState(0);
  const restart = () => {
    setTake((n) => n + 1);
    onRestart?.();
  };
  return (
    <PictureContext.Provider value={picture}>
      {finished ? <FinishedChat label={label} /> : <LiveChat key={take} label={label} asking={asking && take === 0} again={take > 0} restart={restart} />}
    </PictureContext.Provider>
  );
}

function LiveChat({ label, asking, again, restart }: { label: string; asking: boolean; again: boolean; restart: () => void }) {
  const { view, stopped, allow, deny, undo, stop } = useRun(asking);
  const review = useReview();
  const [asked, setAsked] = useState<Sent[]>([]);
  const send = (text: string, files: Attached[]) => setAsked((all) => [...all, { text, files }]);
  return <Screen label={label} again={again} run={{ view, stopped, frozen: false, review, asked, send, stop, allow, deny, undo, restart }} />;
}

const FINISHED_RUN: Omit<Chat, "work" | "chooseWork"> = { view: FINISHED, stopped: false, frozen: true, review: KEPT, asked: [] };

function FinishedChat({ label }: { label: string }) {
  return <Screen label={label} run={FINISHED_RUN} />;
}
