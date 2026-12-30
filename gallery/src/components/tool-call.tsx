/**
 * Tool call: what an agent did, one grey line per call, and a group that folds a run of them into one line
 * (skills/matter-ui/taste/anatomies.md, Tool call). The loud thing is what it touched: the target, in ink mono.
 *
 * - A call is one row: the status mark, the action in grey, the target in ink mono (cut at the end), and the result in grey
 *   words after it ("five sources"). A diff's counts ("+2 −2") keep green and red. No card per call and no duration.
 * - Status: running and done are a mark alone (a hidden word says them to a screen reader; the half circle never spins).
 *   Failed, waiting, denied and stopped say themselves in one grey word, with the mark beside it.
 * - Details: the children of a call open on demand, under the row, when the row is reached for. A string is drawn in one
 *   grey well in mono, which scrolls inside past 16rem and is focusable and named ("Details of npm test"). An element (a
 *   LogView, a SourceList, a CodeBlock) is drawn as given, since it has its own surface, so it is never a well in a well.
 *   The chevron shows on hover and focus, and always on a touch screen.
 * - Failure: a call that turns failed is said once in a polite status ("Ran npm run build failed"), never on the first render.
 *   A folded group says it on its line ("· one failed", with the failed mark) and in its own polite status, so a failure
 *   is never hidden inside a fold.
 * - Group: ToolCallGroup folds a run of calls into one grey line, the caller's `summary` or the count in words ("Four tool
 *   calls"). It is a button that opens the calls, which are a list named by the line.
 * - Asking before a call runs is the Approval part, not a tool call.
 * - Motion: the chevron's quarter turn is the instant tier; the opened details fade in on the responsive tier and leave on
 *   the exit token. Nothing loops and nothing arrives on its own.
 * - Device: a call that waits on a person shows the yellow triangle, a diff's counts are ink, and the text of a call opens in
 *   a well cut into the body.
 * - Phones: rows grow to 44px on a coarse pointer, a long target is cut with an ellipsis, a pressed row takes the hover color.
 * - ToolLogo, at the end of the file, is a helper: a monochrome mark for a tool (Tool permissions and the workspace use it).
 */
import { Children, createContext, isValidElement, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRightIcon, StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import { useExit, useMaterial, useTransition, useTravel } from "@/motion";
import { inWords, sentence } from "@/motion/words";

/* ----------------------------------------------------------------- lookups */

/** Where a call stands. Waiting shows the empty circle, denied and stopped the dashed one. */
export type ToolCallStatus = "running" | "done" | "failed" | "waiting" | "denied" | "stopped";

/** The mark each status draws. Literal strings, so Tailwind sees every class. */
const MARK: Record<ToolCallStatus, StepStatus> = { running: "running", done: "done", failed: "failed", waiting: "pending", denied: "skipped", stopped: "skipped" };
const TONE: Record<ToolCallStatus, string> = {
  running: "text-now-mark",
  done: "text-done-mark",
  failed: "text-danger-mark",
  waiting: "text-fg-subtle",
  denied: "text-fg-subtle",
  stopped: "text-fg-subtle",
};
/** The visible word a status carries. Done and running have none: the mark and the hidden word say it. */
const WORD: Partial<Record<ToolCallStatus, string>> = { failed: "Failed", waiting: "Waiting", denied: "Denied", stopped: "Stopped" };
const HIDDEN_WORD: Partial<Record<ToolCallStatus, string>> = { running: "running", done: "done" };

/** What a call is called when it is spoken: its action and its target, as far as they are text. */
const callName = (action: ReactNode, target: ReactNode) => [action, target].filter((n) => typeof n === "string" && n).join(" ");

/** Says `words` once, when `failed` turns true after the first render, and nothing while it stays so or when it starts so. */
function useFailureVoice(failed: boolean, words: string) {
  const [said, setSaid] = useState("");
  const was = useRef(failed);
  useEffect(() => {
    if (failed && !was.current) setSaid(words);
    else if (!failed) setSaid("");
    was.current = failed;
    // Only a change of `failed` is an announcement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed]);
  return said;
}

const given = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== "";

/** A result that is a diff's counts ("+2 −2") keeps green and red; anything else is grey words. */
function Result({ value }: { value: ReactNode }) {
  const diff = typeof value === "string" ? /^\+(\d+)(?: [−-](\d+))?$|^[−-](\d+)$/.exec(value) : null;
  if (!diff) return <span className="shrink-0 whitespace-nowrap text-small text-fg-subtle tabular-nums">{value}</span>;
  const [, added, removed, only] = diff;
  const gone = removed ?? only;
  return (
    <span className="shrink-0 whitespace-nowrap font-mono text-small tabular-nums">
      {/* status-ok: diff count */}
      {added && <span className="text-success in-[[data-material=device]]:text-fg">+{added}</span>}
      {added && gone && " "}
      {/* status-ok: diff count */}
      {gone && <span className="text-danger in-[[data-material=device]]:text-fg-muted">−{gone}</span>}
    </span>
  );
}

/* ----------------------------------------------------------------- shared pieces */

/** True inside a ToolCallGroup, where a call is a list item. */
const InGroup = createContext(false);

const ROW = "group/row flex min-h-8 w-full flex-wrap items-center gap-x-2 text-left pointer-coarse:min-h-11";
const ROW_BUTTON =
  "cursor-pointer matter-press rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "[-webkit-tap-highlight-color:transparent]";
/* Only a row that opens something brightens: a plain row has nothing to answer. A press does the same on a finger. */
const BRIGHTEN = "matter-press group-hover/row:text-fg group-focus-visible/row:text-fg pointer-coarse:group-active/row:text-fg";

/* A row that opens keeps room at its end for the chevron, which is pinned to the first line: a row that wraps never leaves it alone
   below. A row that does not open keeps the same room, so the status words end on one edge. */
const ENDS = " relative pe-6";

/** The chevron's slot, always 16px wide at the end of the row's first line. It shows when the row is reached for (and on a touch screen), and turns a quarter when open. */
function Chevron({ open }: { open: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        "absolute top-2 right-0 grid size-4 place-items-center text-fg-subtle pointer-coarse:top-3.5 transition-[opacity,color] duration-(--dur-instant) ease-matter " +
        (open ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 pointer-coarse:opacity-100")
      }
    >
      <ChevronRightIcon className={"transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "rotate-0")} />
    </span>
  );
}

/** The body of a disclosure: it fades in and travels a quarter of the travel token on the responsive tier, and leaves on the exit token. Its height snaps. */
function Reveal({ open, id, className = "", children }: { open: boolean; id: string; className?: string; children: ReactNode }) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  /* A body that is open on the first render appears without a fade. Not through AnimatePresence initial={false}:
     that reaches every motion component inside the body and swallows their own entrances (see tabs.tsx). */
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="body"
          id={id}
          className={className}
          initial={mounted.current ? { opacity: 0, y: -travel / 4 } : false}
          animate={{ opacity: 1, y: 0, transition: enter }}
          exit={{ opacity: 0, transition: exit }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ----------------------------------------------------------------- ToolCall */

export type ToolCallProps = {
  /** Where the call stands. Running and done are a mark alone; failed, waiting, denied and stopped say themselves in a grey word. */
  status?: ToolCallStatus;
  /** What the call did, in words: "Read", "Ran", "Searched". Use the present tense while it runs: "Running". */
  action: ReactNode;
  /** What it did it to, in ink mono: a file, a command or a query. It is cut at the end with an ellipsis, and a text target is the full text in a tooltip. */
  target?: ReactNode;
  /** A few grey words on what the call found or changed, after the target: "five sources", "Exit 1". A diff's counts ("+2 −2") keep green and red. */
  result?: ReactNode;
  /** The call's details, opened on demand under its row: its input and output as text (one grey well), or a part with its own surface (a LogView, a SourceList, a FileChanges, a CodeBlock) drawn as given. A call with none does not open. */
  children?: ReactNode;
  /** Extra classes for the call, such as a top margin. */
  className?: string;
};

/**
 * One tool call as a grey line: a status mark, the action, the target in ink mono and what it found. With children the row
 * is a button that opens them under it. In a ToolCallGroup it is a list item.
 */
export function ToolCall({ status = "done", action, target, result, children, className = "" }: ToolCallProps) {
  const id = useId();
  const inGroup = useContext(InGroup);
  const material = useMaterial();
  const [open, setOpen] = useState(false);

  const opens = given(children);
  const name = typeof target === "string" ? target : typeof action === "string" ? action : undefined;
  const word = WORD[status];
  const text = typeof children === "string";
  /* In a group the group speaks, because a call inside a closed group is not mounted. */
  const said = useFailureVoice(status === "failed" && !inGroup, `${callName(action, target) || "A tool call"} failed`);

  const content = (
    <>
      {/* Device keeps one mark for waiting on a person, the yellow triangle, as its runs do. */}
      {status === "waiting" && material === "device" ? (
        <WarningIcon className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
      ) : (
        <StatusIcon status={MARK[status]} className={"shrink-0 " + TONE[status]} />
      )}
      <span className={"shrink-0 whitespace-nowrap text-small text-fg-muted " + (opens ? BRIGHTEN : "")}>{action}</span>
      {given(target) && (
        <span title={typeof target === "string" ? target : undefined} className="max-w-max min-w-0 flex-[1_1_4rem] truncate font-mono text-small text-fg">
          {target}
        </span>
      )}
      {given(result) && <Result value={result} />}
      <span className="ml-auto flex shrink-0 items-center gap-2">
        {word ? (
          <span className="whitespace-nowrap text-small text-fg-muted">{word}</span>
        ) : (
          HIDDEN_WORD[status] && <span className="sr-only">{HIDDEN_WORD[status]}</span>
        )}
      </span>
      {opens && <Chevron open={open} />}
    </>
  );

  return (
    <div role={inGroup ? "listitem" : undefined} data-tool-call={inGroup ? undefined : ""} className={"min-w-0 " + className}>
      {opens ? (
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={ROW + ENDS + " " + ROW_BUTTON}>
          {content}
        </button>
      ) : (
        <div className={ROW + " pe-6"}>{content}</div>
      )}
      {!inGroup && (
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {said}
        </div>
      )}
      {opens && (
        <Reveal open={open} id={id} className="pt-1 pb-2 pl-6">
          {text ? (
            <div
              role="region"
              tabIndex={0}
              aria-label={name ? `Details of ${name}` : "Details"}
              className={
                "max-h-64 overflow-auto rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 p-3 font-mono text-caption font-normal text-fg " +
                "whitespace-pre-wrap [overflow-wrap:anywhere] in-[[data-material=flat]]:bg-surface-3 " +
                /* Matte's grey well is as grey as its ground; the track's shade shows on the ground and on paper. */
                "in-[[data-material=matte]]:bg-(--slot) " +
                "in-[[data-material=device]]:rounded-control in-[[data-material=device]]:bg-tray in-[[data-material=device]]:shadow-(--tray-shade) " +
                (material === "press" ? "bg-cut! shadow-(--cut-shade) " : "") +
                "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
              }
            >
              {children}
            </div>
          ) : (
            <div className="min-w-0">{children}</div>
          )}
        </Reveal>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- ToolCallGroup */

export type ToolCallGroupProps = {
  /** What the run did, in one grey line: "Read two files and ran the tests". Without one the line says the count in words: "Four tool calls". */
  summary?: ReactNode;
  /** The ToolCalls of the run. */
  children: ReactNode;
  /** Extra classes for the group, such as a top margin. */
  className?: string;
};

/** Folds a run of tool calls into one grey line that opens on demand. The calls inside are a list named by the line. */
export function ToolCallGroup({ summary, children, className = "" }: ToolCallGroupProps) {
  const id = useId();
  const summaryId = useId();
  const [open, setOpen] = useState(false);
  const calls = Children.toArray(children).filter(isValidElement);
  const count = calls.length;
  const failed = calls.filter((c) => (c.props as { status?: ToolCallStatus }).status === "failed");
  const failedNames = failed.map((c) => (c.props as { action?: ReactNode; target?: ReactNode })).map((p) => callName(p.action, p.target) || "A tool call");
  /* A failure that arrives while the group is folded is said once, by the call's own name. */
  const [voice, setVoice] = useState("");
  const knew = useRef<Set<string> | null>(null);
  useEffect(() => {
    const keys = new Set(failed.map((c) => String(c.key)));
    if (knew.current) {
      const arrived = failed.map((c, i) => (knew.current!.has(String(c.key)) ? null : failedNames[i])).filter(Boolean);
      if (arrived.length) setVoice(arrived.map((n) => `${n} failed`).join(". "));
      else if (!keys.size) setVoice("");
    }
    knew.current = keys;
    // The calls are read from this render; only the set of failed calls is a change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed.map((c) => String(c.key)).join("|")]);
  const said = summary ?? (count === 1 ? "One tool call" : `${sentence(inWords(count))} tool calls`);

  return (
    <div data-tool-call="" className={"min-w-0 " + className}>
      <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={ROW + ENDS + " " + ROW_BUTTON}>
        {/* One run of text, so a failure wraps with the words it follows. The dot holds to the word before it. */}
        <span className="min-w-0 py-1 text-small text-fg-muted">
          <span id={summaryId} className={BRIGHTEN}>
            {said}
          </span>
          {failed.length > 0 && (
            <>
              <span aria-hidden="true">{"\u00a0· "}</span>
              <span className="whitespace-nowrap">
                <StatusIcon status="failed" aria-hidden="true" className="me-1.5 inline-block align-text-bottom text-danger-mark" />
                <span className="sr-only">, </span>
                {inWords(failed.length)} failed
              </span>
            </>
          )}
        </span>
        <Chevron open={open} />
      </button>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {voice}
      </div>
      <Reveal open={open} id={id} className="pt-1 pb-2 pl-6">
        <InGroup.Provider value>
          <div role="list" aria-labelledby={summaryId}>
            {children}
          </div>
        </InGroup.Provider>
      </Reveal>
    </div>
  );
}

/* ----------------------------------------------------------------- tool marks */

/** The apps a call can name, each drawn as a built-in monochrome mark. */
export type ToolBrand = "github" | "linear" | "figma" | "slack" | "postgres" | "terminal" | "browser" | "notion";

const MARKS = {
  figma: {
    mono: "M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z",
    box: "0 0 256 384",
    colour: [
      ["#0acf83", "M64 384c35.328 0 64-28.672 64-64v-64H64c-35.328 0-64 28.672-64 64s28.672 64 64 64"], // matter-allow: color
      ["#a259ff", "M0 192c0-35.328 28.672-64 64-64h64v128H64c-35.328 0-64-28.672-64-64"], // matter-allow: color
      ["#f24e1e", "M0 64C0 28.672 28.672 0 64 0h64v128H64C28.672 128 0 99.328 0 64"], // matter-allow: color
      ["#ff7262", "M128 0h64c35.328 0 64 28.672 64 64s-28.672 64-64 64h-64z"], // matter-allow: color
      ["#1abcfe", "M256 192c0 35.328-28.672 64-64 64s-64-28.672-64-64s28.672-64 64-64s64 28.672 64 64"], // matter-allow: color
    ],
  },
  slack: {
    mono: "M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z",
    box: "0 0 256 256",
    colour: [
      ["#e01e5a", "M53.841 161.32c0 14.832-11.987 26.82-26.819 26.82S.203 176.152.203 161.32c0-14.831 11.987-26.818 26.82-26.818H53.84zm13.41 0c0-14.831 11.987-26.818 26.819-26.818s26.819 11.987 26.819 26.819v67.047c0 14.832-11.987 26.82-26.82 26.82c-14.83 0-26.818-11.988-26.818-26.82z"], // matter-allow: color
      ["#36c5f0", "M94.07 53.638c-14.832 0-26.82-11.987-26.82-26.819S79.239 0 94.07 0s26.819 11.987 26.819 26.819v26.82zm0 13.613c14.832 0 26.819 11.987 26.819 26.819s-11.987 26.819-26.82 26.819H26.82C11.987 120.889 0 108.902 0 94.069c0-14.83 11.987-26.818 26.819-26.818z"], // matter-allow: color
      ["#2eb67d", "M201.55 94.07c0-14.832 11.987-26.82 26.818-26.82s26.82 11.988 26.82 26.82s-11.988 26.819-26.82 26.819H201.55zm-13.41 0c0 14.832-11.988 26.819-26.82 26.819c-14.831 0-26.818-11.987-26.818-26.82V26.82C134.502 11.987 146.489 0 161.32 0s26.819 11.987 26.819 26.819z"], // matter-allow: color
      ["#ecb22e", "M161.32 201.55c14.832 0 26.82 11.987 26.82 26.818s-11.988 26.82-26.82 26.82c-14.831 0-26.818-11.988-26.818-26.82V201.55zm0-13.41c-14.831 0-26.818-11.988-26.818-26.82c0-14.831 11.987-26.818 26.819-26.818h67.25c14.832 0 26.82 11.987 26.82 26.819s-11.988 26.819-26.82 26.819z"], // matter-allow: color
    ],
  },
};

/** A crisp 16px mark for a tool, monochrome in currentColor (no external assets). Decorative: the tool's name sits beside it. */
export function ToolLogo({
  brand,
  colored = false,
}: {
  brand: ToolBrand;
  /** Figma and Slack in their own colours. Other marks stay in currentColor. */
  colored?: boolean;
}) {
  switch (brand) {
    case "github":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="currentColor" aria-hidden="true">
          <path d="M8 1.25a6.75 6.75 0 0 0-2.13 13.15c.34.06.46-.15.46-.32v-1.15c-1.88.41-2.28-.91-2.28-.91-.31-.78-.75-.99-.75-.99-.62-.42.05-.41.05-.41.68.05 1.04.7 1.04.7.61 1.04 1.59.74 1.98.57.06-.44.24-.74.43-.91-1.5-.17-3.08-.75-3.08-3.34 0-.74.26-1.34.7-1.82-.07-.17-.3-.86.07-1.79 0 0 .57-.18 1.86.69a6.47 6.47 0 0 1 3.38 0c1.29-.87 1.86-.69 1.86-.69.37.93.14 1.62.07 1.79.44.48.7 1.08.7 1.82 0 2.6-1.58 3.17-3.09 3.33.24.21.46.62.46 1.25v1.85c0 .18.12.39.47.32A6.75 6.75 0 0 0 8 1.25Z" />
        </svg>
      );
    case "linear":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="currentColor" aria-hidden="true">
          <path d="M2.1 9.55a6.2 6.2 0 0 0 4.35 4.35L2.1 9.55Zm-.32-1.88 6.55 6.55c.5-.06.98-.17 1.44-.33L2.11 6.23c-.16.46-.27.94-.33 1.44Zm1.04-2.66 8.17 8.17c.39-.23.76-.5 1.1-.8L3.62 3.91c-.3.34-.57.71-.8 1.1Zm1.83-1.9 8.24 8.24A6.25 6.25 0 0 0 4.65 3.11Z" />
        </svg>
      );
    case "figma":
    case "slack": {
      // Figma and Slack paths: Simple Icons 13.21.0 (mono) and gilbarbara/logos (colour), both CC0. The marks belong to their owners.
      const mark = MARKS[brand];
      return colored ? (
        <svg viewBox={mark.box} width={15} height={15} aria-hidden="true">
          {mark.colour.map(([fill, d]) => <path key={d} fill={fill} d={d} />)}
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width={15} height={15} fill="currentColor" aria-hidden="true">
          <path d={mark.mono} />
        </svg>
      );
    }
    case "postgres":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="8" cy="4" rx="4.75" ry="2" />
          <path d="M3.25 4v8c0 1.1 2.13 2 4.75 2s4.75-.9 4.75-2V4" />
          <path d="M3.25 8c0 1.1 2.13 2 4.75 2s4.75-.9 4.75-2" />
        </svg>
      );
    case "terminal":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 4.5 3.75 3.5L3 11.5M8.25 11.5H13" />
        </svg>
      );
    case "browser":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <circle cx="8" cy="8" r="5.75" />
          <path d="M2.5 8h11M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25Z" />
        </svg>
      );
    case "notion":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="2.25" width="11" height="11.5" rx="2" />
          <path d="M5.75 11V5.25L10.25 11V5.25" />
        </svg>
      );
  }
}
