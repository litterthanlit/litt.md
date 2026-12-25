"use client";
/**
 * AgentWorkspace: the one agent workspace screen, drawn by each world. Press's body, here, is the calm one: what needs
 * you is one question with its two keys, what is going on is a quiet list of plain rows that open one at a time, and
 * there is one place to ask for more.
 *
 * - The heading says the count in words ("One thing needs you", then "Nothing needs you").
 * - The question is the one raised plate. Its changes are read on demand. Answering leaves what happened, with Undo,
 *   and focus goes to Undo.
 * - A row is its status mark, the job in ink and where it stands in grey. No clocks and no file names.
 * - The composer adds a job to the end of the list. While the question waits its Send is quiet, so the screen has one
 *   primary key.
 * - Nothing moves on arrival, and nothing loops.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { byWorld, useMaterial } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import { Button } from "@/components/button";
import { Composer, ModelPicker } from "@/components/composer";
import { ChevronRightIcon, StatusIcon, type StepStatus } from "@/components/icons";
import { ClaudeLogo, OpenAILogo } from "@/components/model-logos";
import { AgentWorkspaceFlatBody } from "@/worlds/flat/agent-workspace";
import { AgentWorkspaceDeviceBody } from "@/worlds/device/agent-workspace";

export type AgentWorkspaceProps = {
  /** Heading level for the workspace's primary title ("h1" when it is the whole page, "h2" inside another page). */
  headingAs?: "h1" | "h2";
  /** Quiet utility actions in the top corner: a world switcher, a theme toggle. */
  topActions?: ReactNode;
  className?: string;
};

/**
 * The agent workspace: one full-bleed screen, carried into each world. Press draws one question, a quiet list and a
 * message box, Depth a pure-white canvas with hairline cards, Device a machined workstation with a screen, a tape and a
 * click wheel. The props, the heading level and the corner actions are the same in all three.
 */
export function AgentWorkspace(props: AgentWorkspaceProps) {
  const Body = byWorld(useMaterial(), { press: AgentWorkspacePressBody, flat: AgentWorkspaceFlatBody, device: AgentWorkspaceDeviceBody });
  return <Body {...props} />;
}

/* ---------- Press body (the default): the sample day ---------- */

type Job = { id: string; title: string; state: StepStatus; line: string; more: string };

const JOBS: Job[] = [
  { id: "images", title: "Compress the Northwind images", state: "running", line: "24 of 41 done", more: "The large photos on the project pages went first, so those already load faster. Seventeen small ones are left." },
  { id: "proposal", title: "Write the Marlow Labs proposal", state: "running", line: "On the second page", more: "The first page says what gets built. Price and dates are being written now, from last week's notes." },
  { id: "catalog", title: "Import the Cosmos catalog", state: "done", line: "1,240 products are in", more: "Every product kept its price and photos. Nothing was skipped." },
  { id: "phone", title: "Check the pages on a phone", state: "pending", line: "Starts when the images are done", more: "The home page, one project and the contact form, on a narrow screen." },
];

const CHANGES = ["Payment is on one page instead of three.", "Phones get Apple Pay above the card form.", "Tax is in the total before anyone pays."];

const MARK: Partial<Record<StepStatus, string>> = { running: "text-now-mark", done: "text-done-mark" };
const SAID: Partial<Record<StepStatus, string>> = { running: "working", done: "done", pending: "waiting" };
const MODELS = [
  { name: "Claude Opus 5.6", short: "Opus 5.6", note: "Hard work", logo: <ClaudeLogo />, thinking: ["Low", "Medium", "High"] },
  { name: "GPT-6.3 Astra", logo: <OpenAILogo />, thinking: ["Low", "Medium", "High"] },
];
const RING = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

function AgentWorkspacePressBody({ headingAs: Heading = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  const id = useId();
  const [answer, setAnswer] = useState<"live" | "later" | null>(null);
  const [changes, setChanges] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [asked, setAsked] = useState<Job[]>([]);
  const [model, setModel] = useState(MODELS[0]!.name);
  const [thinking, setThinking] = useState("Medium");
  const [listening, setListening] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const jobs = [...JOBS, ...asked];

  /* Focus follows an answer to Undo, and Undo hands it back to the key that was pressed. */
  const undo = useRef<HTMLButtonElement>(null);
  const keys = useRef<HTMLDivElement>(null);
  const last = useRef<"live" | "later" | null>(null);
  useEffect(() => {
    if (answer) undo.current?.focus();
    else if (last.current) keys.current?.querySelectorAll("button")[last.current === "later" ? 0 : 1]?.focus();
    last.current = answer;
  }, [answer]);

  return (
    <div data-body="press" className={"min-h-screen w-full bg-canvas px-5 pt-5 pb-10 text-fg sm:px-10 " + className}>
      {topActions && <div className="flex flex-wrap items-center justify-end gap-2">{topActions}</div>}
      <div className="mx-auto w-full max-w-[35rem] pt-5">
        <Heading className="m-0 text-[1.5rem] leading-8 font-title tracking-[-0.02em]">{answer ? "Nothing needs you" : "One thing needs you"}</Heading>

        <section aria-labelledby={`${id}-ask`} className="mt-7 rounded-surface bg-block p-5 shadow-(--plate-lift) forced-colors:border">
          <p id={`${id}-ask`} className="m-0 text-[1rem] leading-6 font-title wrap-anywhere">
            {answer === "live" ? "The new Halo checkout is live." : answer === "later" ? "The new Halo checkout is kept for later." : "Put the new Halo checkout live?"}
          </p>
          <p className="m-0 mt-1 text-small text-fg-muted">
            {answer === "live" ? "Everyone can see it now." : answer === "later" ? "Nothing changed for your visitors." : `Everyone will see it. ${sentence(inWords(CHANGES.length))} files changed, and every test passed.`}
          </p>
          {changes && !answer && (
            <ul id={`${id}-changes`} className="m-0 mt-3 grid list-disc gap-1 pl-5 text-small">
              {CHANGES.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            {answer ? (
              <Button ref={undo} size="sm" variant="secondary" type="button" onClick={() => setAnswer(null)}>
                Undo
              </Button>
            ) : (
              <>
                <button
                  type="button"
                  aria-expanded={changes}
                  aria-controls={changes ? `${id}-changes` : undefined}
                  onClick={() => setChanges((v) => !v)}
                  className={"matter-target matter-press relative me-auto h-8 cursor-pointer rounded-control text-small font-title text-fg-muted hover:text-fg " + RING}
                >
                  {changes ? "Hide the changes" : "See the changes"}
                </button>
                <div ref={keys} className="flex gap-2">
                  <Button size="sm" variant="secondary" type="button" onClick={() => setAnswer("later")}>
                    Not now
                  </Button>
                  <Button size="sm" variant="primary" type="button" onClick={() => setAnswer("live")}>
                    Put it live
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
        <p role="status" className="sr-only">
          {answer === "live" ? "The new Halo checkout is live." : answer === "later" ? "Kept for later." : ""}
        </p>

        <ul aria-label={`${sentence(inWords(jobs.length))} jobs`} className="m-0 mt-6 list-none p-0">
          {jobs.map((job) => {
            const shown = open === job.id;
            return (
              <li key={job.id}>
                <button
                  type="button"
                  aria-expanded={shown}
                  aria-controls={shown ? `${id}-${job.id}` : undefined}
                  onClick={() => setOpen(shown ? null : job.id)}
                  className={"group matter-press grid min-h-14 w-full cursor-pointer grid-cols-[1rem_minmax(0,1fr)_1rem] items-center gap-x-3.5 rounded-control px-5 py-1.5 text-left " + RING}
                >
                  <StatusIcon status={job.state} size={16} aria-hidden="true" className={"forced-colors:text-[CanvasText] " + (MARK[job.state] ?? "text-fg-muted")} />
                  <span className="min-w-0 text-body wrap-anywhere">
                    {job.title}
                    <span className="sr-only">, {SAID[job.state]}, </span>
                    <span className="block text-small text-fg-muted">{job.line}</span>
                  </span>
                  <ChevronRightIcon
                    size={16}
                    aria-hidden="true"
                    className={"text-fg-muted " + (shown ? "rotate-90" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100")}
                  />
                </button>
                {shown && (
                  <p id={`${id}-${job.id}`} className="m-0 pt-0.5 pr-5 pb-3 pl-[3.125rem] text-small text-fg-muted wrap-anywhere">
                    {job.more}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        <Composer
          aria-label="Ask for something"
          placeholder="What are we making?"
          className="mt-7"
          quiet={!answer}
          onSend={(text) => {
            setAsked((all) => [...all, { id: `asked-${all.length}`, title: text, state: "pending", line: "Starts next", more: "It waits its turn behind the jobs above." }]);
            setFiles([]);
          }}
          voice={{ listening, onStart: () => setListening(true), onDone: () => setListening(false), onCancel: () => setListening(false) }}
          files={files.map((name) => ({ id: name, name, onRemove: () => setFiles((all) => all.filter((f) => f !== name)) }))}
          onFiles={(picked) => setFiles((all) => [...new Set([...all, ...picked.map((f) => f.name)])])}
          tools={<ModelPicker models={MODELS} value={model} onValueChange={setModel} thinking={{ value: thinking, onValueChange: setThinking }} />}
        />
      </div>
    </div>
  );
}
