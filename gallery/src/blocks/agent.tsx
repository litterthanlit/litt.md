/**
 * Agent: a chat with an agent, from the first word to the deploy, and the work it makes. A block: a whole screen built
 * from the Matter UI parts, to copy and make your own.
 *
 * Matter, a studio's agent, fixes a failing build while you watch: the conversation, the thinking, a plan, a run of tool
 * calls folded under one line, an approval, the answer with its citations, and the composer. Beside the chat stands the
 * stage, the thing Matter made most recently: the changed files after the edit, with Keep and Undo, then a preview of
 * the site once the build passes. Until something is made there is no stage and the chat has the frame to itself.
 *
 * The frame decides the layout, not the window. From 56rem (or a short, wide frame) the chat and the stage stand side by
 * side; under that the stage is above the chat; on a phone, or under 40rem, the work is the ground and words come from
 * the bottom. A phone shows one of four views (PhoneView): Matter asks, you look, you talk, or you switch runs. Its
 * panel drags between down and up, and its handle is a button that does the same.
 *
 * The one accent fill is the answer to the approval while it waits; Send when there is something to send; and Keep all
 * while the changed files are on the stage and nothing waits for you.
 *
 * The run is a script (below), so every state of a turn shows without a model. Keeping or undoing a file is the
 * person's, not the script's: one decision per file, held in React state beside the script and shared by the edit call
 * and the stage. To wire in your own agent, keep MatterTurn and Screen, and replace useRun with your stream: a View is
 * what the screen shows at one moment. The preview's words are at SITE; its picture is the `picture` prop.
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
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { Button } from "@/components/button";
import { Composer, FileChip } from "@/components/composer";
import { FileChanges, type FileChange, type FileDecision } from "@/components/file-changes";
import type { StepStatus } from "@/components/icons";
import { ArrowUpIcon, ChevronDownIcon, StopIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { LogView, type LogLine } from "@/components/log-view";
import { Conversation, Message, MessageActions, MessageText } from "@/components/message";
import { Plan } from "@/components/plan";
import { Popover } from "@/components/popover";
import { RunList, type AgentRun } from "@/components/run-list";
import { Select } from "@/components/select";
import { Citation, SourceList, Sources, unlinkCitations, type Source } from "@/components/sources";
import { Thinking } from "@/components/thinking";
import { Approval } from "@/components/approval";
import type { CrewAgent } from "@/components/agent-crew";
import { ToolCall, ToolCallGroup } from "@/components/tool-call";
import { readDismiss, useDevice, useTransition } from "@/motion";
import { inWords, sentence } from "@/motion/words";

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
  /** Words of the answer's two paragraphs. */
  words1: number;
  words2: number;
  done: boolean;
};

type Beat = { ms: number; to: (view: View) => View };

/* ---- words */

/** A run of the answer: words, a code span, or a citation of a source by its id. */
type Run = string | { code: string } | { cite: string };

/** One token per word, one per code span and one per citation. A word keeps the space after it, so a join reads as the sentence. */
const tokens = (runs: Run[]): Run[] => runs.flatMap((r): Run[] => (typeof r === "string" ? (r.match(/\s*\S+\s*/g) ?? []) : [r]));
const total = (paragraphs: Run[][]) => paragraphs.reduce((n, p) => n + tokens(p).length, 0);

/** The first `count` tokens of some paragraphs, as the paragraphs they fall in. */
function reveal(paragraphs: Run[][], count: number): Run[][] {
  let left = count;
  const out: Run[][] = [];
  for (const paragraph of paragraphs) {
    if (left <= 0) break;
    const part = tokens(paragraph).slice(0, left);
    left -= part.length;
    out.push(part);
  }
  return out;
}

/** The ids the paragraphs cite, in the order they first cite them: a source's number is its place here. */
const citesIn = (paragraphs: Run[][]) => [...new Set(paragraphs.flat().flatMap((r) => (typeof r !== "string" && "cite" in r ? [r.cite] : [])))];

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

const THOUGHT: Run[][] = [
  ["The screenshot shows the deploy failing on main, but the error is cut off. I need the build output to see what it could not find."],
  ["A missing font file is the likeliest cause. The studio dropped Inter for Geist, and a leftover import of the old package would break the build exactly this way."],
  ["I will read the layout, search the repo for any other fontsource imports, then run the build to confirm the error before I change anything."],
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
  { time: "0.4s", text: "▲ Next.js 15.1.0" },
  { time: "0.6s", text: "Creating an optimized production build ..." },
  { time: "6.1s", level: "error", text: "Failed to compile." },
  { time: "6.1s", text: "./src/app/layout.tsx" },
  { time: "6.1s", level: "error", text: "Module not found: Can't resolve '@fontsource/inter/400.css'" },
  { time: "6.4s", level: "error", text: "> Build failed because of webpack errors" },
];

const INSTALLED: LogLine[] = [
  { time: "2.9s", text: "added 1 package, and audited 318 packages in 3s" },
  { time: "3.1s", level: "success", text: "found 0 vulnerabilities" },
];

const BUILD_PASSED: LogLine[] = [
  { time: "0.0s", text: "> halo-site@1.4.0 build" },
  { time: "0.0s", text: "> next build" },
  { time: "0.4s", text: "▲ Next.js 15.1.0" },
  { time: "0.6s", text: "Creating an optimized production build ..." },
  { time: "27.9s", level: "success", text: "✓ Compiled successfully" },
  { time: "33.6s", level: "success", text: "✓ Linting and checking validity of types" },
  { time: "35.1s", level: "success", text: "✓ Collecting page data" },
  { time: "39.8s", level: "success", text: "✓ Generating static pages (14/14)" },
  { time: "41.0s", level: "success", text: "✓ Finalizing page optimization" },
];

/** What the web search found. The answer cites the first two; the list in the search call says the others are not cited. */
const FOUND: Source[] = [
  {
    id: "next-font",
    title: "Optimizing: Fonts",
    url: "https://nextjs.org/docs/app/building-your-application/optimizing/fonts",
    passage: "next/font will automatically optimize your fonts (including custom fonts) and remove external network requests for improved privacy and performance.",
  },
  {
    id: "geist",
    title: "geist",
    url: "https://www.npmjs.com/package/geist",
    passage: "Import GeistSans from geist/font/sans and add its className to the html element of your root layout.",
  },
  {
    id: "vercel-font",
    title: "Geist font",
    url: "https://vercel.com/font",
    passage: "Geist is a typeface made for developers and designers, embodying Vercel's design principles of simplicity, minimalism, and speed.",
  },
  {
    id: "fontsource",
    title: "Geist Sans",
    url: "https://fontsource.org/fonts/geist-sans",
    passage: "Self-host the Geist Sans font in a neatly bundled npm package.",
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

const PACKAGE_DIFF = `@@ -11,6 +11,7 @@
   "dependencies": {
+    "geist": "^1.3.1",
     "next": "15.1.0",
     "react": "19.0.0",
     "react-dom": "19.0.0"
   },`;

const LAYOUT = "src/app/layout.tsx";

/** The preview on the stage: the site as it will be once it is live, on the picture's own paper. */
const SITE = {
  name: "Halo",
  nav: ["Work", "Studio", "Contact"],
  line: "Light, made to measure.",
};

/** The picture on the site's preview, yours to serve. It sits on pale paper in every theme, so a picture on that paper joins it. */
export type AgentPicture = { src: string; srcSet?: string; width: number; height: number; alt: string };

const PictureContext = createContext<AgentPicture | undefined>(undefined);

/** What Matter is doing on each plan step, for the one line a phone has for it. */
const DOING = ["reading the layout", "looking for the old font", "running the build", "fixing the font", "putting Halo live"];

/** What Matter changed, in the order to review it. The lockfile's diff is long, so it comes as counts only. */
const CHANGES: FileChange[] = [
  { id: LAYOUT, path: LAYOUT, kind: "modified", diff: LAYOUT_DIFF },
  { id: "package.json", path: "package.json", kind: "modified", diff: PACKAGE_DIFF },
  { id: "package-lock.json", path: "package-lock.json", kind: "modified", added: 11, removed: 0 },
];

/** What opens under a call's row: text in the Output well, or a part with its own surface. */
type Shows =
  | { kind: "output"; text: string }
  | { kind: "log"; lines: LogLine[] }
  | { kind: "sources"; sources: Source[] }
  | { kind: "edit"; file: string };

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
  shows?: Shows;
};

const CALLS: CallSpec[] = [
  { action: "Read", doing: "Reading", target: LAYOUT, runs: 900, step: 0 },
  { action: "Searched", doing: "Searching", target: '"fontsource"', runs: 1000, step: 1, result: "one match", shows: { kind: "output", text: SEARCH_MATCHES } },
  { action: "Ran", doing: "Running", target: "npm run build", runs: 1600, step: 2, fail: true, result: "Exit 1", shows: { kind: "log", lines: BUILD_FAILED } },
  {
    action: "Searched the web",
    doing: "Searching the web",
    target: '"next.js geist font"',
   
    runs: 1200,
    step: 3,
    result: `${inWords(FOUND.length)} sources`,
    shows: { kind: "sources", sources: FOUND },
  },
  { action: "Edited", doing: "Editing", target: LAYOUT, runs: 900, step: 3, result: "+2 −2", shows: { kind: "edit", file: LAYOUT } },
  { action: "Ran", doing: "Running", target: "npm install geist", runs: 1000, step: 3, result: "Exit 0", shows: { kind: "log", lines: INSTALLED } },
  { action: "Ran", doing: "Running", target: "npm run build", runs: 1800, step: 3, result: "Exit 0", shows: { kind: "log", lines: BUILD_PASSED } },
];

const COMMAND = "npm run deploy -- --prod";
const QUESTION = "Put Halo live?";

/** The agent that asks, for the Approval. */
const MATTER: CrewAgent = { name: "Matter", hue: "sky" };

const WHAT_BROKE: Run[][] = [
  [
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
  ],
];
const LIVE: Run[][] = [["The build passes and Halo is live again."]];
const LEFT: Run[][] = [["The build passes. I left the deploy to you: run ", { code: COMMAND }, " when you are ready."]];

const REPLY = "Understood. I will keep watching the Halo build on main and say here if it fails again.";

/* ---- what the answer cites */

const SOURCE = new Map(FOUND.map((s) => [s.id, s]));
const CITED = citesIn([...WHAT_BROKE, ...LIVE, ...LEFT]).map((id) => SOURCE.get(id)!);
/** The turn's sources once k of them are cited, one array per k, so the numbering never changes under a reader. */
const CITED_SO_FAR = CITED.map((_, k) => CITED.slice(0, k)).concat([CITED]);

/** The answer as markdown, the way a model writes it: a citation is a "#cite-" link. */
const markdown = (runs: Run[]) =>
  runs.map((r) => (typeof r === "string" ? r : "code" in r ? "`" + r.code + "`" : `[${CITED.findIndex((s) => s.id === r.cite) + 1}](#cite-${r.cite})`)).join("");

/** What Copy puts on the clipboard: the answer with its "#cite-" links undone, and the sources as reference links, so a "[1]" pasted into markdown still leads somewhere. */
const copyText = (closing: Run[][]) =>
  unlinkCitations([...WHAT_BROKE, ...closing].map(markdown).join("\n\n")) + "\n\n" + CITED.map((s, i) => `[${i + 1}]: ${s.url} "${s.title}"`).join("\n");
const COPY_LIVE = copyText(LIVE);
const COPY_LEFT = copyText(LEFT);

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
  words1: 0,
  words2: 0,
  done: false,
};

type Counter = "thought" | "lines" | "words1" | "words2";
const bump = (key: Counter) => (view: View): View => ({ ...view, [key]: view[key] + 1 });
const stream = (count: number, key: Counter, ms: number): Beat[] => Array.from({ length: count }, () => ({ ms, to: bump(key) }));
const mark = (steps: StepStatus[], at: number, status: StepStatus) => steps.map((s, i) => (i === at ? status : s));
const lastOfStep = (i: number) => !CALLS.slice(i + 1).some((c) => c.step === CALLS[i]!.step);
const logOf = (call: CallSpec) => (call.shows?.kind === "log" ? call.shows.lines : []);

/** Call `i` ends and the next one starts in the same beat, so a group is never open with nothing running in it. */
const advance = (i: number) => (view: View): View => {
  let { calls, steps } = view;
  if (i >= 0) {
    const spec = CALLS[i]!;
    calls = calls.map((c, j) => (j === i ? (spec.fail ? "failed" : "done") : c));
    if (lastOfStep(i)) steps = mark(steps, spec.step, "done");
  }
  const next = CALLS[i + 1];
  if (next) {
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

/** The answer: the first paragraph word by word, a breath, then the last paragraph word by word, then the end. */
const answer = (words2: number): Beat[] => [
  { ms: 600, to: bump("words1") },
  ...stream(total(WHAT_BROKE) - 1, "words1", WORD_MS),
  { ms: 950, to: bump("words2") },
  ...stream(words2 - 1, "words2", WORD_MS),
  { ms: 400, to: (view) => ({ ...view, done: true }) },
];

const RUN: Beat[] = [
  ...stream(total(THOUGHT), "thought", THOUGHT_MS),
  { ms: 300, to: (view) => ({ ...view, thinking: false }) },
  { ms: 500, to: (view) => ({ ...view, plan: true }) },
  { ms: 500, to: advance(-1) },
  ...CALLS.flatMap(callBeats),
  { ms: 800, to: (view) => ({ ...view, approval: "pending", steps: mark(view.steps, 4, "running") }) },
];

const ALLOW: Beat[] = [
  { ms: 700, to: (view) => ({ ...view, deploy: "running" }) },
  { ms: 1800, to: (view) => ({ ...view, deploy: "done", steps: mark(view.steps, 4, "done") }) },
  ...answer(total(LIVE)),
];

const DENY: Beat[] = [{ ms: 600, to: (view) => ({ ...view, steps: mark(view.steps, 4, "skipped") }) }, ...answer(total(LEFT))];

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
  deny: { beats: DENY, views: fold({ ...WAITING, approval: "denied" }, DENY) },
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
function useRun() {
  const [state, dispatch] = useReducer(reduce, { track: "run", cursor: 0, stopped: false });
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

   Keep and Undo are the person's, never the script's: one decision per file, beside the script. The edit call's row
   and the review at the end read the same decisions, so keeping the layout in one shows it kept in the other. */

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

/** The studio's other runs, newest change first. The Halo run joins them from the chat. */
const STUDIO: AgentRun[] = [
  { id: "case", title: "Write the Halo case study", status: "needs-you", detail: "Pick one of three intros" },
  { id: "framer", title: "Compress the Framer site images", status: "running", progress: 0.62 },
  { id: "northwind", title: "Move the Northwind site", status: "failed", detail: "Font file missing" },
  { id: "cosmos", title: "Import the Cosmos catalog", status: "done", detail: "1,240 products" },
  { id: "atelier", title: "Rename the Atelier Nord pages", status: "stopped", detail: "Left partway" },
];

/** The Halo run as a Run list row, read from the moment the chat shows: no state of its own, so the two never disagree. */
function haloRun(view: View, stopped: boolean): AgentRun {
  const row = { id: "halo", title: "Fix the Halo build" };
  if (stopped) return { ...row, status: "stopped" };
  if (view.done) return { ...row, status: "done", detail: view.approval === "denied" ? "Deploy left to you" : "Live on halo.studio" };
  if (view.approval === "pending") return { ...row, status: "needs-you", detail: QUESTION };
  if (!view.plan) return { ...row, status: "running", detail: "Thinking" };
  const at = view.steps.findIndex((s) => s === "running" || s === "pending");
  const settled = view.steps.filter((s) => s === "done" || s === "skipped").length;
  return { ...row, status: "running", detail: at < 0 ? "Writing the answer" : undefined, progress: settled / PLAN.length };
}

/** How many of some runs wait on the person, said as a sentence starts: "Two need you". */
const needing = (runs: AgentRun[], other = "") => {
  const n = runs.filter((r) => r.status === "needs-you").length;
  if (!n) return other ? "Other runs" : "Runs";
  return `${sentence(inWords(n))}${other}${n > 1 && other ? "s" : ""} ${n > 1 ? "need" : "needs"} you`;
};
const OTHERS = needing(STUDIO, " other");

/* ---------------------------------------------------------------- what is on the screen

   The screen is read from the View and a little of the person's own state. The stage and the phone's view are derived
   here and nowhere else, so the parts below cannot disagree about them. */

/** The newest thing Matter has made. */
type Stage = "none" | "changes" | "site";
const EDIT = CALLS.findIndex((c) => c.shows?.kind === "edit");
const made = (view: View): Stage => (view.calls[CALLS.length - 1] === "done" ? "site" : view.calls[EDIT] === "done" ? "changes" : "none");

/** The files changed so far: before the install has run, only the layout. */
const changedBy = (view: View) => (view.calls[EDIT + 1] === "done" ? CHANGES : CHANGES.filter((c) => c.id === LAYOUT));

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
};
const UI: Ui = { up: false, runs: false, files: false, receipt: false };

type PhoneView = "ask" | "rest" | "talk" | "runs";
const phoneView = (ui: Ui, stage: Stage, asking: boolean): PhoneView =>
  ui.runs ? "runs" : ui.up || stage === "none" ? "talk" : asking ? "ask" : "rest";

/** The one line under the phone's title: what Matter is doing, or who else is waiting. */
function nowLine(view: View, stopped: boolean): string {
  if (stopped) return "You stopped Matter";
  if (view.done || view.approval === "pending") return OTHERS;
  if (view.thinking || !view.plan) return "Matter is thinking";
  const at = view.steps.indexOf("running");
  return "Matter is " + (at < 0 ? "writing the answer" : DOING[at]);
}

/* ---------------------------------------------------------------- the chat */

const MODELS = [
  { value: "fast", label: "Matter Fast" },
  { value: "matter", label: "Matter" },
  { value: "deep", label: "Matter Deep" },
];

/** The model picker in the composer's toolbar. */
function ModelSelect() {
  return (
    <div className="w-36">
      <Select aria-label="Model" options={MODELS} defaultValue="matter" />
    </div>
  );
}

const CALL_STATUS = { running: "running", done: "done", failed: "failed", stopped: "stopped" } as const;

/**
 * What opens under a call's row. `written` is how many lines a call that has not ended (running, or stopped) has
 * written, and null once it ends: a log streams while the call runs, and everything else arrives when it ends.
 */
function found(call: CallSpec, written: number | null, review: Review): ReactNode {
  const shows = call.shows;
  const ended = written === null;
  if (!shows) return undefined;
  switch (shows.kind) {
    case "log":
      return <LogView label={call.target} lines={ended ? shows.lines : shows.lines.slice(0, written)} height="12rem" />;
    case "output":
      return ended ? shows.text : undefined;
    case "sources":
      return ended ? <Sources sources={shows.sources}><SourceList label="Search results" /></Sources> : undefined;
    case "edit":
      return ended ? <FileChanges changes={review.changes.filter((c) => c.id === shows.file)} onDecide={review.decide} summary={false} /> : undefined;
  }
}

/** What Matter did in this turn, from the plan to the answer. `frozen` is a chat that is already over. */
function MatterTurn({
  view,
  stopped,
  frozen,
  review,
  onAllow,
  onDeny,
  onUndo,
  onRetry,
  question,
  files,
}: {
  view: View;
  stopped: boolean;
  frozen: boolean;
  review: Review;
  onAllow?: () => void;
  onDeny?: () => void;
  onUndo?: () => void;
  onRetry?: () => void;
  /** Stands where the approval would while it waits: a phone asks in its panel. */
  question?: ReactNode;
  /** A way to the changed files, where they are not beside the chat. */
  files?: ReactNode;
}) {
  const busy = !view.done && !stopped;
  const running = view.calls.includes("running");
  const closing = view.approval === "denied" ? LEFT : LIVE;
  const [p1] = reveal(WHAT_BROKE, view.words1);
  const [p2] = reveal(closing, view.words2);
  const cited = CITED_SO_FAR[citesIn([p1 ?? [], p2 ?? []]).length]!;

  return (
    <Message
      streaming={busy}
      error={stopped ? "You stopped Matter before it finished." : undefined}
      onRetry={onRetry}
    >
      {/* The sources the answer has cited so far, numbered in the order it cites them, for the marks, the search's results and the list. */}
      <Sources sources={cited}>
        {/* One measure for every part, the prose's, so the rows end where the words do. */}
        <div className="grid min-w-0 max-w-(--measure) gap-3">
          <Thinking active={view.thinking}>
            {reveal(THOUGHT, view.thought).map((runs, i) => (
              <p key={i}>
                <Runs runs={runs} />
              </p>
            ))}
          </Thinking>

          {view.plan && (
            <Plan
              label="Fix the Halo build"
              steps={PLAN.map((label, i) => ({
                id: String(i),
                label,
                status: view.steps[i]!,
                detail: i === 4 && view.steps[i] === "skipped" && !stopped ? "Left for you to run." : undefined,
              }))}
            />
          )}

          {view.calls.length > 0 && (
            <ToolCallGroup summary={running ? "Working on the build" : "Looked up Geist, fixed the layout and ran the build twice"}>
              {view.calls.map((state, i) => {
                const call = CALLS[i]!;
                const live = state === "running";
                return (
                  <ToolCall
                    key={i}
                    status={CALL_STATUS[state]}
                    action={live ? call.doing : call.action}
                    target={call.target}
                    result={live ? undefined : call.result}
                  >
                    {found(call, live || state === "stopped" ? view.lines : null, review)}
                  </ToolCall>
                );
              })}
            </ToolCallGroup>
          )}

          {view.approval === "pending" && question}

          {view.approval !== "none" && !(view.approval === "pending" && question) && (
            <div className="grid">
              {view.approval === "pending" || !(frozen || stopped) ? (
                <Approval
                  request={{ command: COMMAND, question: `${QUESTION} {command}`, risk: "Publishes to halo.studio" }}
                  agent={MATTER}
                  answer={view.approval === "pending" ? null : view.approval === "allowed" ? "once" : "deny"}
                  onAnswer={(answer) => (answer === null ? onUndo?.() : answer === "deny" ? onDeny?.() : onAllow?.())}
                />
              ) : (
                view.approval === "denied" && <ToolCall status="denied" action="Run" target={COMMAND} />
              )}
              {view.deploy !== "none" && (
                <ToolCall
                  status={view.deploy === "running" ? "running" : view.deploy === "stopped" ? "stopped" : "done"}
                  action={view.deploy === "done" ? "Published" : "Publishing"}
                  target="halo.studio"
                />
              )}
            </div>
          )}

          {p1 && (
            <MessageText>
              <p>
                <Runs runs={p1} />
              </p>
            </MessageText>
          )}
          {p2 && (
            <MessageText>
              <p>
                <Runs runs={p2} />
              </p>
            </MessageText>
          )}
          {files}
          {view.done && <SourceList />}
        </div>
      </Sources>
      <MessageActions copyText={view.approval === "denied" ? COPY_LEFT : COPY_LIVE} onRetry={onRetry} />
    </Message>
  );
}

/* ---------------------------------------------------------------- the stage */

/** The site's words stay dark on the picture's paper in every theme: it is a picture of the site, not the interface. */
const PAPER = { background: "rgb(237 233 228)", color: "rgb(17 17 17)" }; // matter-allow: color

function Picture({ className }: { className: string }) {
  const picture = useContext(PictureContext);
  if (!picture) return null;
  return (
    <img
      src={picture.src}
      srcSet={picture.srcSet}
      sizes="(min-width: 56rem) 36rem, 100vw"
      width={picture.width}
      height={picture.height}
      alt={picture.alt}
      /* A picture that does not load leaves the paper and the words, not a broken frame. */
      onError={(e) => (e.currentTarget.hidden = true)}
      className={"object-cover object-bottom " + className}
    />
  );
}

/** The preview. The words and the picture each have their own cell, so nothing crosses the words at any size. */
function Site({ className = "" }: { className?: string }) {
  return (
    <div dir="ltr" lang="en" className={"h-full w-full overflow-y-auto [container-type:size] " + className} style={PAPER}>
      <figure
        aria-label={`Preview of the ${SITE.name} site`}
        className="m-0 grid min-h-full grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)] forced-color-adjust-none [@container(min-aspect-ratio:1/1)]:grid-cols-[auto_minmax(0,1fr)] [@container(min-aspect-ratio:1/1)]:grid-rows-[auto_minmax(0,1fr)]"
      >
        <div aria-hidden="true" className="col-span-full flex flex-wrap justify-between gap-x-6 gap-y-1 px-[max(1.25rem,5cqi)] pt-[max(1rem,5cqmin)] text-small">
          <span className="font-title">{SITE.name}</span>
          <span className="flex flex-wrap gap-x-5">
            {SITE.nav.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </span>
        </div>
        <figcaption
          className="max-w-[6em] px-[max(1.25rem,5cqi)] pt-[max(1rem,6cqmin)] leading-none [@container(min-aspect-ratio:1/1)]:self-end [@container(min-aspect-ratio:1/1)]:pb-[max(1rem,6cqmin)]"
          style={{ fontSize: "clamp(1.5rem, min(10cqi, 14cqh), 3.5rem)", boxSizing: "content-box" }} // matter-allow: type, a picture's words are sized by the picture
        >
          {SITE.line}
        </figcaption>
        <div className="relative min-h-0">
          <Picture className="absolute inset-0 size-full object-[center_45%]!" />
        </div>
      </figure>
    </div>
  );
}

const filesWords = (n: number) => `${sentence(inWords(n))} ${n === 1 ? "file" : "files"} changed`;

/** The work when a phone's panel is up: the preview as a strip, or the files as one line. */
function Strip({ stage, changed }: { stage: Stage; changed: number }) {
  if (stage !== "site") return <p className="m-0 rounded-surface bg-surface-2 px-5 py-4 text-body text-fg-muted">{filesWords(changed)}</p>;
  return (
    <figure dir="ltr" lang="en" aria-label={`Preview of the ${SITE.name} site`} className="m-0 flex min-h-20 overflow-hidden rounded-surface forced-color-adjust-none" style={PAPER}>
      <figcaption className="min-w-0 flex-1 self-center px-5 py-3 text-h3 leading-tight!">
        <span className="block max-w-[11ch]">{SITE.line}</span>
      </figcaption>
      <div className="relative w-1/3 shrink-0">
        <Picture className="absolute inset-0 size-full object-[center_40%]!" />
      </div>
    </figure>
  );
}

/** The changed files as the work. While the approval waits it has no Keep all, so the approval's answer stays the one accent. */
function Files({ view, review, className = "", children }: { view: View; review: Review; className?: string; children?: ReactNode }) {
  const changed = changedBy(view).map((c) => c.id);
  const changes = review.changes.filter((c) => changed.includes(c.id));
  return (
    <div className={"h-full w-full overflow-y-auto bg-surface-2 " + className}>
      <div className="mx-auto grid w-full max-w-[44rem] min-w-0 gap-4">
        {children}
        <FileChanges className="max-w-none!" changes={changes} onDecide={review.decide} summary={view.approval !== "pending"} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the screen */

/** Everything a screen shows and can do, from the live script or from a finished chat. */
type Chat = {
  view: View;
  stopped: boolean;
  frozen: boolean;
  review: Review;
  /** What the person said after the first ask. */
  asked: string[];
  send?: (text: string) => void;
  stop?: () => void;
  allow?: () => void;
  deny?: () => void;
  undo?: () => void;
  restart?: () => void;
};

/** Touch screens hide the conversation's scrollbar; a pointer keeps a stable gutter on both edges, so the column stays centered. */
const scrollbar = (coarse: boolean) => (coarse ? "[&>[role=region]]:[scrollbar-width:none]" : "[&>[role=region]]:[scrollbar-gutter:stable_both-edges]");

/** The layout the frame has room for, read from the frame and never from the window alone. */
function useLayout(): [(el: HTMLElement | null) => void, Layout] {
  const { compact } = useDevice();
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [room, setRoom] = useState<Layout>("column");
  useLayoutEffect(() => {
    if (!el) return;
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
  }, [el]);
  return [setEl, compact ? "phone" : room];
}

function Turns({ run, label, className, question, files }: { run: Chat; label: string; className: string; question?: ReactNode; files?: ReactNode }) {
  const { coarse } = useDevice();
  const { view, stopped } = run;
  return (
    <Conversation label={label} agentName="Matter" busy={!run.frozen && !view.done && !stopped} className={className + " " + scrollbar(coarse)}>
      <Message from="user">
        <FileChip name="halo-deploy-error.png" size={217088} />
        {ASK}
      </Message>
      <MatterTurn
        view={view}
        stopped={stopped}
        frozen={run.frozen}
        review={run.review}
        onAllow={run.allow}
        onDeny={run.deny}
        onUndo={run.undo}
        onRetry={run.restart}
        question={question}
        files={files}
      />
      {run.asked.map((text, i) => (
        <Fragment key={i}>
          <Message from="user">{text}</Message>
          <Message>
            <MessageText>{REPLY}</MessageText>
            <MessageActions copyText={REPLY} />
          </Message>
        </Fragment>
      ))}
    </Conversation>
  );
}

/** The changed files' review on the stage: a decision there keeps the files in view when the preview arrives. */
const pinned = (review: Review, pin: () => void): Review => ({
  changes: review.changes,
  decide: review.decide && ((ids, decision) => (pin(), review.decide!(ids, decision))),
});

/** The other runs, opened from the words that count them. */
function Others({ halo }: { halo: AgentRun }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(halo.id);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="ghost" size="sm" className="ms-auto h-auto! min-h-control-sm whitespace-normal! py-1">
          {OTHERS} <ChevronDownIcon />
        </Button>
      }
    >
      <RunList runs={[halo, ...STUDIO]} selectedId={selected} onSelect={(run) => (setSelected(run.id), setOpen(false))} />
    </Popover>
  );
}

/** Side by side, or stacked: the run's title and chat, and the stage once there is one. */
function Desk({ run, label, ui, setUi, wide }: { run: Chat; label: string; ui: Ui; setUi: (next: Partial<Ui>) => void; wide: boolean }) {
  const { view, stopped } = run;
  const stage = made(view);
  const shown: Stage = stage === "site" && ui.files ? "changes" : stage;
  const split = wide && stage !== "none";
  const centered = stage === "none" ? "mx-auto w-full max-w-[48rem] " : "";

  const chat = (
    <div key="chat" className={"flex min-h-0 min-w-0 flex-col " + (split ? "col-start-1 row-start-2" : "")}>
      <Turns run={run} label={label} className="flex-1" />
      <div className="px-4 pb-4">
        <div className="mx-auto w-full max-w-[48rem]">
          <Composer
            aria-label="Message Matter"
            placeholder="Message Matter"
            disabled={run.frozen}
            streaming={!run.frozen && !view.done && !stopped}
            onStop={run.stop}
            onSend={run.send}
            tools={<ModelSelect />}
          />
        </div>
      </div>
    </div>
  );
  const work = stage !== "none" && (
    <div key="work" className={"flex min-h-0 min-w-0 flex-col gap-2 " + (split ? "col-start-2 row-span-2 row-start-1 p-4 ps-0" : "px-4")}>
      <div className="min-h-0 flex-1 overflow-hidden rounded-surface">
        {shown === "site" ? <Site /> : <Files view={view} review={pinned(run.review, () => setUi({ files: true }))} className="p-[max(1rem,4%)]" />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {stage === "site" && (
          <Button variant="ghost" size="sm" className="h-auto! min-h-control-sm whitespace-normal! py-1" onClick={() => setUi({ files: !ui.files })}>
            {ui.files ? "Back to the site" : filesWords(CHANGES.length)}
          </Button>
        )}
        <Others halo={haloRun(view, stopped)} />
      </div>
    </div>
  );

  return (
    <div
      className={
        "grid h-full min-h-0 w-full min-w-0 " +
        (split
          ? "grid-cols-[minmax(22rem,28rem)_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)]"
          : stage === "none"
            ? "grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)]"
            : "grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(10rem,2fr)_minmax(0,3fr)]")
      }
    >
      <p key="title" className={"m-0 min-w-0 px-4 py-4 text-body font-title " + centered + (split ? "col-start-1 row-start-1" : "")}>
        {haloRun(view, stopped).title}
      </p>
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
  const settle = useTransition("responsive");
  /* Set by the person's hand, spent by the next move. */
  const hand = useRef<{ velocity: number } | null>(null);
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
      const top = all >= tall * 5 ? tall : 0;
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
  useLayoutEffect(() => {
    if (dragging) return;
    const by = hand.current;
    hand.current = null;
    if (by || y.isAnimating()) animate(y, target, { ...settle, velocity: by?.velocity ?? y.getVelocity() });
    else y.jump(target);
  }, [target, dragging]);

  /** Opens or closes by a press: a pointer's settles, a key's is at once. */
  const press = (next: boolean, e: { detail: number }) => {
    hand.current = e.detail === 0 ? null : { velocity: 0 };
    if (e.detail === 0) y.jump(next ? 0 : size.closed);
    setUp(next);
  };

  const release = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return;
    dragged.current = true;
    const velocity = performance.now() - d.time > 80 ? 0 : d.velocity;
    const next = Math.abs(velocity) > readDismiss().velocity ? velocity < 0 : y.get() < size.closed / 2;
    hand.current = { velocity: velocity * 1000 };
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
      if (dragged.current) dragged.current = false;
      else press(!up, e);
    },
  };

  return { ground, strip, grip, y, top: size.top, tiny: size.tiny, dragging, press };
}

/** The phone's one-line message field, with Send or Stop inside its end. */
function Field({
  inputRef,
  streaming,
  disabled,
  onFocus,
  onSend,
  onStop,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  streaming: boolean;
  disabled: boolean;
  onFocus: () => void;
  onSend?: (text: string) => void;
  onStop?: () => void;
}) {
  const [text, setText] = useState("");
  const ready = !streaming && !disabled && text.trim() !== "";
  const send = () => {
    if (!ready) return;
    onSend?.(text.trim());
    setText("");
  };
  return (
    <form className="relative min-w-0" onSubmit={(e) => (e.preventDefault(), send())}>
      <Input
        ref={inputRef}
        aria-label="Message Matter"
        placeholder="Message Matter"
        autoComplete="off"
        enterKeyHint="send"
        disabled={disabled}
        value={text}
        onValueChange={setText}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (e.key === "Escape" && streaming) {
            e.preventDefault();
            onStop?.();
          }
        }}
        className="h-control-md pe-13!"
      />
      <div className="absolute inset-y-0 end-0 grid content-center">
        <Button
          type="button"
          variant={streaming ? "secondary" : ready ? "primary" : "ghost"}
          icon={streaming ? <StopIcon /> : <ArrowUpIcon />}
          aria-label={streaming ? "Stop" : "Send"}
          disabled={!streaming && !ready}
          onClick={(e) => {
            if (streaming) onStop?.();
            else send();
            /* After a tap the field is left alone, so the keyboard does not open. */
            if (e.detail === 0) inputRef.current?.focus();
          }}
        />
      </div>
    </form>
  );
}

/** The runs, full height: the ones that need you first, with an amber dot and heavier words. */
function RunsView({ halo, firstRef, onClose }: { halo: AgentRun; firstRef: RefObject<HTMLButtonElement | null>; onClose: (e: { detail: number }) => void }) {
  const all = [halo, ...STUDIO];
  const needs = (r: AgentRun) => r.status === "needs-you";
  const under = (r: AgentRun) =>
    needs(r) ? r.detail : r.status === "running" ? "Working" : r.status === "done" ? "Done" : r.status === "stopped" ? "Stopped" : `Failed: ${r.detail}`;
  return (
    <div className={"absolute inset-0 overflow-y-auto bg-canvas pb-4 in-[[data-material=device]]:bg-surface-1 " + SIDE}>
      <h3 className="m-0 pt-[max(2rem,env(safe-area-inset-top))] pb-4 text-figure font-title! text-fg">{needing(all)}</h3>
      <ul role="list" className="m-0 grid list-none p-0">
        {[...all.filter(needs), ...all.filter((r) => !needs(r))].map((r, i) => (
          <li key={r.id}>
            <button
              ref={i === 0 ? firstRef : undefined}
              type="button"
              aria-current={r.id === halo.id ? "true" : undefined}
              onClick={onClose}
              className="matter-press flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-control py-2 text-start focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
            >
              <span aria-hidden="true" className={"size-2 shrink-0 rounded-pill " + (needs(r) ? "bg-data-amber forced-colors:bg-[CanvasText]" : "")} />
              <span className="grid min-w-0 wrap-anywhere">
                <span className={"text-body " + (needs(r) ? "font-title text-fg" : "text-fg-muted")}>
                  {needs(r) && <span className="sr-only">Needs you: </span>}
                  {r.title}
                </span>
                <span className="text-small text-fg-muted">{under(r)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A phone's side room, which large text does not grow. */
const SIDE = "px-[min(1.25rem,20px)]";
const PANEL_TOP = "rounded-t-panel in-[[data-material=rack]]:rounded-t-none";

/** The phone: the work is the ground, and words come from the bottom. */
function Phone({ run, label, ui, setUi }: { run: Chat; label: string; ui: Ui; setUi: (next: Partial<Ui>) => void }) {
  const { view, stopped } = run;
  const stage = made(view);
  const shown: Stage = stage === "site" && ui.files ? "changes" : stage;
  const asking = view.approval === "pending" && !stopped;
  const now = phoneView(ui, stage, asking);
  const halo = haloRun(view, stopped);
  const id = useId();

  const panel = usePanel(ui.up, (up) => setUi(up ? { up, receipt: false } : { up }), stage !== "none");
  const stripped = stage !== "none" && now !== "ask" && ui.up && !panel.dragging && panel.top > 0;
  const hidden = stage !== "none" && !ui.up && !panel.dragging;

  /* Where focus goes once the next screen is drawn. */
  const refs = {
    title: useRef<HTMLButtonElement>(null),
    run: useRef<HTMLButtonElement>(null),
    ask: useRef<HTMLDivElement>(null),
    live: useRef<HTMLButtonElement>(null),
    undo: useRef<HTMLButtonElement>(null),
    answer: useRef<HTMLButtonElement>(null),
    field: useRef<HTMLInputElement>(null),
    files: useRef<HTMLButtonElement>(null),
  };
  const wish = useRef<keyof typeof refs | null>(null);
  useLayoutEffect(() => {
    const el = wish.current && refs[wish.current].current;
    if (!el) return;
    wish.current = null;
    el.focus({ preventScroll: true });
  });

  const decide = (act?: () => void) => {
    wish.current = "undo";
    setUi({ receipt: true });
    act?.();
  };
  const undo = () => {
    wish.current = ui.up ? "answer" : "live";
    setUi({ receipt: false });
    run.undo?.();
  };
  /* A held Enter must not press the button that takes this one's place. */
  const once = (e: KeyboardEvent) => e.repeat && e.key === "Enter" && e.preventDefault();
  const closeRuns = () => {
    wish.current = "title";
    setUi({ runs: false });
  };
  const button = "h-auto! min-h-control-lg w-full px-3! whitespace-normal! py-2";

  const question = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-body font-title text-fg">{QUESTION}</span>
      <Button
        ref={refs.answer}
        size="md"
        onClick={(e) => {
          wish.current = "ask";
          panel.press(false, e);
        }}
      >
        Answer
      </Button>
    </div>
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
      <div className="relative flex flex-1 flex-col">
        <div className={"flex flex-1 flex-col " + (ui.runs ? "invisible" : "")} inert={ui.runs}>
          <header className={SIDE + " shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3"}>
            <button
              ref={refs.title}
              type="button"
              aria-expanded={ui.runs}
              onClick={() => {
                wish.current = "run";
                setUi({ runs: true, receipt: false });
              }}
              className="matter-press flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-control text-start text-body font-title wrap-anywhere focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              {halo.title}
              <ChevronDownIcon className="shrink-0" />
            </button>
            {/* Always here, so a change is said; empty while the panel is up over the work. */}
            <p role="status" className="-mt-2 mb-0 text-small text-fg-muted">
              {ui.up && stage !== "none" ? "" : nowLine(view, stopped)}
              {asking && <span className="sr-only">. Matter asks: {QUESTION}</span>}
            </p>
          </header>

          <div ref={panel.ground} className="relative min-h-11 flex-1 overflow-clip">
            {stage !== "none" && (
              <>
                <div className={"absolute inset-x-0 top-0 bottom-6 " + (stripped || panel.tiny ? "invisible" : "")} inert={stripped || (ui.up && !panel.dragging)}>
                  {shown === "site" ? (
                    <Site />
                  ) : (
                    <Files view={view} review={pinned(run.review, () => setUi({ files: true }))} className="px-5 py-4">
                      {stage === "site" && (
                        <Button ref={refs.files} variant="ghost" size="sm" className="justify-self-start" onClick={() => setUi({ files: false })}>
                          Back to the site
                        </Button>
                      )}
                    </Files>
                  )}
                </div>
                <div ref={panel.strip} className={SIDE + " absolute inset-x-0 top-0 pb-3 " + (stripped ? "" : "invisible")}>
                  <Strip stage={shown} changed={changedBy(view).length} />
                </div>
              </>
            )}
            <motion.div
              className={"absolute inset-x-0 bottom-0 flex min-h-0 flex-col bg-surface-1 " + (stage === "none" ? "" : "shadow-float " + PANEL_TOP)}
              style={{ y: stage === "none" ? 0 : panel.y, top: stage === "none" ? 0 : panel.top }}
            >
              {stage !== "none" && (
                <button
                  {...panel.grip}
                  type="button"
                  aria-expanded={ui.up}
                  aria-controls={id}
                  aria-label={ui.up ? "Hide conversation" : "Show conversation"}
                  className="grid min-h-11 w-full shrink-0 cursor-grab touch-none place-items-center rounded-t-panel select-none focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
                >
                  <span aria-hidden="true" className="h-1 w-9 rounded-pill bg-line-control forced-colors:bg-[ButtonText]" />
                </button>
              )}
              {/* Focus inside the conversation holds it up, so the first thing made never takes it away. */}
              <div id={id} inert={hidden} className="flex min-h-0 flex-1 flex-col" onFocus={() => !ui.up && setUi({ up: true })}>
                <Turns
                  run={{ ...run, undo }}
                  label={label}
                  className="flex-1"
                  question={asking ? question : undefined}
                  files={
                    stage === "site" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ms-3 h-auto! min-h-control-md justify-self-start whitespace-normal!"
                        onClick={(e) => {
                          wish.current = "files";
                          setUi({ files: true });
                          panel.press(false, e);
                        }}
                      >
                        {filesWords(CHANGES.length)}
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            </motion.div>
          </div>
        </div>
        {ui.runs && <RunsView halo={halo} firstRef={refs.run} onClose={closeRuns} />}
      </div>

      {/* Its own element for the question, so it starts at its top. The side room is capped, so large text keeps its width. */}
      <div key={now === "ask" ? "ask" : "field"} className={"min-h-0 max-h-[75%] overflow-y-auto bg-surface-1 pb-[max(1rem,env(safe-area-inset-bottom))] [overflow-anchor:none] " + SIDE}>
        {now === "ask" ? (
          <div ref={refs.ask} role="group" aria-labelledby={id + "q"} tabIndex={-1} className="grid gap-5 pt-1 pb-2 outline-none">
            <div className="grid gap-2 wrap-anywhere">
              <h3 id={id + "q"} className="m-0 text-figure font-title! text-fg">
                {QUESTION}
              </h3>
              <p className="m-0 text-body text-fg-muted">I moved it to Geist. The build passes.</p>
              <code id={id + "c"} className="font-mono text-small text-fg-muted">
                {COMMAND}
              </code>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="min-w-28 flex-[1_1_0]">
                <Button size="lg" className={button} aria-describedby={id + "c"} onKeyDown={once} onClick={() => decide(run.deny)}>
                  Not yet
                </Button>
              </div>
              <div className="min-w-36 flex-[1.6_1_0]">
                <Button ref={refs.live} size="lg" variant="primary" className={button} aria-describedby={id + "c"} onKeyDown={once} onClick={() => decide(run.allow)}>
                  Put it live
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className={"grid gap-3 " + (stage === "none" || now === "runs" ? "pt-2" : "pt-1")}>
            {ui.receipt && now === "rest" && (view.approval === "allowed" || view.approval === "denied") && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-body text-fg">{view.approval === "allowed" ? "Allowed once" : "Not put live"}</span>
                <Button ref={refs.undo} size="md" onKeyDown={once} onClick={undo}>
                  Undo
                </Button>
              </div>
            )}
            <Field
              inputRef={refs.field}
              disabled={run.frozen}
              /* While Matter waits for an answer it is not working, and the person can write. */
              streaming={!run.frozen && !view.done && !stopped && !asking}
              onStop={run.stop}
              onSend={(text) => {
                run.send?.(text);
                setUi({ receipt: false });
              }}
              onFocus={() => (!ui.up || ui.runs) && setUi({ up: true, runs: false, receipt: false })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** One screen for the live run and the finished one: it keeps what the person has done and picks the layout. */
function Screen({ run, label }: { run: Chat; label: string }) {
  const [frame, layout] = useLayout();
  const [ui, set] = useState(UI);
  const setUi = (next: Partial<Ui>) => set((all) => ({ ...all, ...next }));
  return (
    <div ref={frame} className="h-full min-h-0 w-full min-w-0 text-fg">
      {layout === "phone" ? (
        <Phone run={run} label={label} ui={ui} setUi={setUi} />
      ) : (
        <Desk run={run} label={label} ui={ui} setUi={setUi} wide={layout === "wide"} />
      )}
    </div>
  );
}

export type AgentChatProps = {
  /** Show the chat already over, at the end of the run with Allow pressed and every file kept, with Send off. Nothing plays and nothing is left to decide. */
  finished?: boolean;
  /** Names the conversation's landmark. Change it when two chats share a page. */
  label?: string;
  /** Called by Retry on the answer. Remount the chat (a new key) to play the run again. */
  onRestart?: () => void;
  /** The picture on the site's preview. Without one the preview is its paper and words. */
  picture?: AgentPicture;
};

/**
 * The whole screen: the chat and the composer, and beside it what Matter made. It fills its box, so give that box a
 * height (a full-height app pane, or a fixed-height frame); the conversation scrolls inside it.
 */
export function AgentChat({ finished = false, label = "Conversation with Matter", onRestart, picture }: AgentChatProps) {
  return (
    <PictureContext.Provider value={picture}>
      {finished ? <FinishedChat label={label} /> : <LiveChat label={label} onRestart={onRestart} />}
    </PictureContext.Provider>
  );
}

function LiveChat({ label, onRestart }: { label: string; onRestart?: () => void }) {
  const { view, stopped, allow, deny, undo, stop } = useRun();
  const review = useReview();
  const [asked, setAsked] = useState<string[]>([]);
  const send = (text: string) => setAsked((all) => [...all, text]);
  return <Screen label={label} run={{ view, stopped, frozen: false, review, asked, send, stop, allow, deny, undo, restart: onRestart }} />;
}

const FINISHED_RUN: Chat = { view: FINISHED, stopped: false, frozen: true, review: KEPT, asked: [] };

function FinishedChat({ label }: { label: string }) {
  return <Screen label={label} run={FINISHED_RUN} />;
}
