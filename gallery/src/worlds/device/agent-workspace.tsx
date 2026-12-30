/**
 * AgentWorkspace, the Device body: the agent home on the silver body. What needs you is one question with its two keys,
 * what is going on is a few plain rows that open one at a time, and there is one place to ask for more.
 *
 * - Body, then parts: the plate and the message box sit straight on the body. No display, dial, wells or tape.
 * - The heading says the count in words ("One thing needs you", then "Nothing needs you").
 * - The black key is the one loud thing. Send is a white key.
 * - A row is its light (blue running, green done, grey waiting), the job in ink and where it stands in grey.
 * - Sound is the keys' own. Nothing moves on arrival, and nothing loops.
 */
import { useEffect, useId, useRef, useState } from "react";
import type { AgentWorkspaceProps } from "@/blocks/agent-workspace";
import { Button } from "@/components/button";
import { Composer, ModelPicker } from "@/components/composer";
import { ChevronRightIcon, StatusIcon, type StepStatus } from "@/components/icons";
import { ClaudeLogo, OpenAILogo } from "@/components/model-logos";
import { inWords, sentence } from "@/motion/words";
import { DEVICE_PLATE } from "@/worlds/device/composer";

type JobState = "running" | "done" | "pending";
type Job = { id: string; title: string; state: JobState; line: string; more: string };

const JOBS: Job[] = [
  { id: "images", title: "Compress the Northwind images", state: "running", line: "24 of 41 done", more: "The large photos on the project pages went first, so those already load faster. Seventeen small ones are left." },
  { id: "proposal", title: "Write the Marlow Labs proposal", state: "running", line: "On the second page", more: "The first page says what gets built. Price and dates are being written now, from last week's notes." },
  { id: "catalog", title: "Import the Cosmos catalog", state: "done", line: "1,240 products are in", more: "Every product kept its price and photos. Nothing was skipped." },
];

const CHANGES = ["Payment is on one page instead of three.", "Phones get Apple Pay above the card form.", "Tax is in the total before anyone pays."];

const MARK: Record<JobState, { is: StepStatus; tone: string }> = { running: { is: "running", tone: "text-now-mark" }, done: { is: "done", tone: "text-done-mark" }, pending: { is: "pending", tone: "text-fg-subtle" } };
const SAID: Record<JobState, string> = { running: "working", done: "done", pending: "waiting" };
const MODELS = [
  { name: "Claude Opus 5.6", short: "Opus 5.6", note: "Hard work", logo: <ClaudeLogo />, thinking: ["Low", "Medium", "High"] },
  { name: "GPT-6.3 Astra", logo: <OpenAILogo />, thinking: ["Low", "Medium", "High"] },
];
const RING = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** Device's agent home, drawn as the one Agent workspace. */
export function AgentWorkspaceDeviceBody({ headingAs: Heading = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  const id = useId();
  const [answer, setAnswer] = useState<"live" | "later" | null>(null);
  const [changes, setChanges] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [asked, setAsked] = useState<Job[]>([]);
  const [model, setModel] = useState(MODELS[0]!.name);
  const [thinking, setThinking] = useState("Medium");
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
    <div data-body="device" className={"min-h-screen w-full px-5 pt-5 pb-10 text-fg [background:var(--plate-face)] sm:px-10 " + className}>
      {topActions && <div className="flex flex-wrap items-center justify-end gap-2">{topActions}</div>}
      <div className="mx-auto w-full max-w-[40rem] pt-5">
        <Heading className="m-0 text-figure font-title">{answer ? "Nothing needs you" : "One thing needs you"}</Heading>

        <section data-part="plate" aria-labelledby={`${id}-ask`} className={"mt-6 p-5 " + DEVICE_PLATE}>
          <p id={`${id}-ask`} className="m-0 text-h1 font-title wrap-anywhere">
            {answer === "live" ? "The new Halo checkout is live." : answer === "later" ? "The new Halo checkout is kept for later." : "Put the new Halo checkout live?"}
          </p>
          <p className="m-0 mt-1 text-body text-fg-muted">
            {answer === "live" ? "Everyone can see it now." : answer === "later" ? "Nothing changed for your visitors." : `Everyone will see it. ${sentence(inWords(CHANGES.length))} files changed, and every test passed.`}
          </p>
          {changes && !answer && (
            <ul id={`${id}-changes`} className="m-0 mt-3 grid list-disc gap-1 pl-5 text-body">
              {CHANGES.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            {answer ? (
              <Button ref={undo} variant="secondary" type="button" onClick={() => setAnswer(null)}>
                Undo
              </Button>
            ) : (
              <>
                <button
                  type="button"
                  aria-expanded={changes}
                  aria-controls={changes ? `${id}-changes` : undefined}
                  onClick={() => setChanges((v) => !v)}
                  className={"matter-target matter-press relative me-auto min-h-8 cursor-pointer rounded-control text-left text-body text-fg-muted hover:text-fg " + RING}
                >
                  {changes ? "Hide the changes" : "See the changes"}
                </button>
                <div ref={keys} className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" type="button" onClick={() => setAnswer("later")}>
                    Not now
                  </Button>
                  <Button variant="primary" type="button" onClick={() => setAnswer("live")}>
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

        <ul aria-label={`${sentence(inWords(jobs.length))} jobs`} className="m-0 mt-4 list-none p-0">
          {jobs.map((job) => {
            const shown = open === job.id;
            return (
              <li key={job.id}>
                <button
                  type="button"
                  aria-expanded={shown}
                  aria-controls={shown ? `${id}-${job.id}` : undefined}
                  onClick={() => setOpen(shown ? null : job.id)}
                  className={"group matter-press grid min-h-13 w-full cursor-pointer grid-cols-[1rem_minmax(0,1fr)_min(1rem,5vw)] items-start gap-x-[min(0.875rem,4.5vw)] rounded-control px-[min(1.125rem,6vw)] py-1.5 text-left " + RING}
                >
                  <StatusIcon status={MARK[job.state].is} className={"mt-0.5 shrink-0 " + MARK[job.state].tone} />
                  <span className="min-w-0 text-body wrap-anywhere">
                    {job.title}
                    <span className="sr-only">, {SAID[job.state]}, </span>
                    <span className="block text-body text-fg-muted">{job.line}</span>
                  </span>
                  <ChevronRightIcon
                    size={16}
                    aria-hidden="true"
                    className={"self-center text-fg-muted " + (shown ? "rotate-90" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100")}
                  />
                </button>
                {shown && (
                  <p id={`${id}-${job.id}`} className="m-0 pt-0.5 pr-[min(1.125rem,6vw)] pb-3 pl-[min(2.5rem,13vw)] text-body text-fg-muted wrap-anywhere">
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
          className="mt-5"
          quiet={!answer}
          onSend={(text) => {
            setAsked((all) => [...all, { id: `asked-${all.length}`, title: text, state: "pending", line: "Starts next", more: "It waits its turn behind the jobs above." }]);
            setFiles([]);
          }}
          files={files.map((name) => ({ id: name, name, onRemove: () => setFiles((all) => all.filter((f) => f !== name)) }))}
          onFiles={(picked) => setFiles((all) => [...new Set([...all, ...picked.map((f) => f.name)])])}
          tools={<ModelPicker models={MODELS} value={model} onValueChange={setModel} thinking={{ value: thinking, onValueChange: setThinking }} />}
        />
      </div>
    </div>
  );
}
