"use client";
/**
 * AgentWorkspace, the Depth body: one white page where a small studio reads what its agents finished. The loud thing is
 * the glass button on the open job.
 *
 * - One header line: Home, Activity (with a yellow count while an agent needs you), Rules and Apps, then search, the three
 *   dots and New. On a phone Rules and Apps sit behind the three dots, so it stays one row.
 * - Home: how many jobs are ready, then the jobs, each led by its agent's own mark. One is open on a paper with what
 *   changed, how it was checked and its one action. The others are rows that open in its place. The action plays through:
 *   the mark moves while it works, then carries the green check, and Undo takes it back. Later sets a job aside.
 * - Activity is the Depth crew, Rules are switches, Apps are what the agents can read, and New is a message to them: your
 *   words in the soft bubble, and the job joins Home when it is ready to read.
 * - No clocks, no code and nothing that moves on its own. The caller's `topActions` sit in the top corner, and at the foot
 *   where the column would run under them.
 *
 * Needs data-material="flat" on <html>.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { AgentWorkspaceProps } from "@/blocks/agent-workspace";
import { AGENTS, type AgentId } from "@/components/agent-mark";
import { Button } from "@/components/button";
import { Composer } from "@/components/composer";
import { CheckCircleIcon, ChevronRightIcon, MoreIcon, PlusIcon, SearchIcon } from "@/components/icons";
import { TextField } from "@/components/input";
import { Menu, MenuItem, MenuLabel } from "@/components/menu";
import { Message, MessageText } from "@/components/message";
import { ParallelAgents, type ParallelAgent } from "@/components/parallel-agents";
import { Switch } from "@/components/switch";
import { CrewFace } from "@/worlds/flat/parallel-agents";
import { useDevice } from "@/motion";

type Phase = "ready" | "working" | "done" | "later";

type Job = {
  id: string;
  agent: AgentId;
  title: string;
  /** The state in words while it waits for you, then while its action runs and once it has. */
  ready: string;
  doing: string;
  done: string;
  text: string;
  /** How the work was checked, in one line that opens to the particulars. */
  check: string;
  checks: string[];
  act: string;
  phase: Phase;
};

const JOBS: Job[] = [
  {
    id: "checkout", agent: "oriel", title: "Fix the slow checkout", ready: "Ready to go live", doing: "Going live", done: "Live now",
    text: "Large pictures slowed the last step on phones. They now load fast and look the same.",
    check: "Tested on phone and desktop", checks: ["A test order went through on a phone and a desktop.", "The pictures were compared side by side."],
    act: "Put it live", phase: "ready",
  },
  {
    id: "invoices", agent: "crocus", title: "Chase three late invoices", ready: "Emails ready to send", doing: "Sending", done: "Emails sent",
    text: "Three clients are two weeks late. Each gets a short, kind note with the invoice attached.",
    check: "Amounts match your books", checks: ["Northwind, Halo and Fern Studio.", "Nobody who has already paid is on the list."],
    act: "Send three emails", phase: "ready",
  },
  {
    id: "mara", agent: "rill", title: "Reply to Mara about the new logo", ready: "Draft ready to read", doing: "Sending", done: "Reply sent",
    text: "Thanks, Mara. The green one reads best on the shop sign, so I would take it. I will send the files on Monday.",
    check: "Written the way you write", checks: ["Based on your last few letters to Mara.", "Monday is free in your calendar."],
    act: "Send reply", phase: "ready",
  },
  {
    id: "photos", agent: "dawn", title: "New photos for the oak table", ready: "Twelve ready to pick from", doing: "Adding them", done: "In the shop",
    text: "Four in morning light, four close on the grain and four in a room. The best three are first.",
    check: "Sized for the shop", checks: ["Each one is sharp on a phone.", "The colour of the oak matches the sample."],
    act: "Use the best three", phase: "ready",
  },
];

const CREW: ParallelAgent[] = [
  { name: "Orders", hue: "bubblegum", agent: "equinox", state: "waiting", question: "wants to refund a damaged order" },
  { name: "Shop", hue: "violet", agent: "oriel", state: "working", line: "Checking every product page" },
  { name: "Money", hue: "sky", agent: "crocus", state: "done", line: "Matched this week's payments" },
  { name: "Mail", hue: "amber", agent: "dawn", state: "queued", line: "Queued" },
];

const RULES = [
  { id: "live", name: "Ask before anything goes live", on: true },
  { id: "mail", name: "Ask before an email is sent", on: true },
  { id: "late", name: "Chase invoices after two weeks", on: true },
  { id: "photos", name: "Tidy new photos as they arrive", on: false },
];

const APPS = [
  { id: "shop", name: "Shop", what: "Products and orders", on: true },
  { id: "mail", name: "Mail", what: "Your studio inbox", on: true },
  { id: "files", name: "Files", what: "Photos and invoices", on: true },
  { id: "calendar", name: "Calendar", what: "Meetings and dates", on: false },
];

const nameOf = (id: AgentId) => AGENTS.find((a) => a.id === id)!.name;
const phaseWord = (job: Job) => (job.phase === "working" ? job.doing : job.phase === "done" ? job.done : job.phase === "later" ? "Set aside for later" : job.ready);

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

type View = "home" | "activity" | "rules" | "apps" | "new";

/** Depth: one line of header, the jobs led by their agents, and one glass button on the open one. */
export function AgentWorkspaceFlatBody({ headingAs: Heading = "h2", topActions, className = "" }: AgentWorkspaceProps) {
  const { compact } = useDevice();
  const [view, setView] = useState<View>("home");
  const [jobs, setJobs] = useState(JOBS);
  const [open, setOpen] = useState<string | null>(JOBS[0]!.id);
  const [query, setQuery] = useState<string | null>(null);
  const [crew, setCrew] = useState(CREW);
  const [rules, setRules] = useState(RULES);
  const [apps, setApps] = useState(APPS);
  const [asks, setAsks] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const later = (ms: number, run: () => void) => void timers.current.push(window.setTimeout(run, ms));

  const waiting = crew.filter((a) => a.state === "waiting").length;
  const ready = jobs.filter((j) => j.phase === "ready").length;
  const go = (to: View) => {
    setView(to);
    setQuery(null);
  };
  const move = (job: Job, phase: Phase) => {
    setJobs((all) => all.map((j) => (j.id === job.id ? { ...j, phase } : j)));
    setSaid(`${job.title}: ${phaseWord({ ...job, phase })}`);
  };
  const run = (job: Job) => {
    move(job, "working");
    later(1600, () => move(job, "done"));
  };
  const hand = (text: string) => {
    setAsks((all) => [...all, text]);
    const id = `ask-${asks.length}`;
    later(2400, () => {
      setJobs((all) => [
        ...all,
        { id, agent: "moss", title: text, ready: "Ready to read", doing: "Saving", done: "Kept", text: "A first pass is ready. Read it and keep it, or set it aside.", check: "Nothing has been sent", checks: ["Your files and mail are as they were."], act: "Keep it", phase: "ready" },
      ]);
      setSaid(`Ready to read: ${text}`);
    });
  };

  const needle = (query ?? "").trim().toLowerCase();
  const shown = jobs
    .filter((j) => !needle || `${j.title} ${nameOf(j.agent)}`.toLowerCase().includes(needle))
    .sort((a, b) => Number(a.phase === "later") - Number(b.phase === "later"));

  const nav = (to: View, label: string, extra?: ReactNode) => (
    <button
      type="button"
      aria-current={view === to ? "page" : undefined}
      onClick={() => go(to)}
      className={"matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control text-body matter-press " + (view === to ? "font-title text-fg " : "text-fg-muted hover:text-fg ") + FOCUS}
    >
      {label}
      {extra}
    </button>
  );
  const title = (text: ReactNode, under: string) => (
    <header className="grid gap-2">
      <Heading data-part="lettering" className="m-0 text-display font-label text-fg-muted">{text}</Heading>
      <p className="m-0 text-body text-fg-muted">{under}</p>
    </header>
  );

  return (
    <div data-body="flat" data-depth-part="workspace" className={"min-h-dvh bg-surface-1 text-fg " + className}>
      <div className="mx-auto flex min-h-dvh w-full max-w-190 flex-col px-6 py-4 sm:px-14 sm:py-6">
        <nav aria-label="Workspace" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 max-[24rem]:gap-3 sm:gap-6">
          {nav("home", "Home")}
          {nav(
            "activity",
            "Activity",
            waiting > 0 && (
              <span className="grid h-4.5 min-w-4.5 place-items-center rounded-pill bg-warning-mark px-1 text-small font-label text-(color:--flat-on-warning)">
                {waiting}
                <span className="sr-only"> waiting for you</span>
              </span>
            ),
          )}
          {!compact && nav("rules", "Rules")}
          {!compact && nav("apps", "Apps")}
          <div className="ms-auto flex flex-wrap items-center justify-end gap-1 max-[24rem]:gap-0">
            <Button
              variant="ghost"
              size="sm"
              icon={<SearchIcon />}
              aria-label="Search"
              aria-expanded={query !== null}
              onClick={() => {
                setView("home");
                setQuery((q) => (q === null ? "" : null));
              }}
              className="pointer-coarse:size-control-md"
            />
            <Menu aria-label="More" trigger={<Button variant="ghost" size="sm" icon={<MoreIcon />} aria-label="More" className="pointer-coarse:size-control-md" />}>
              {compact && <MenuItem onSelect={() => go("rules")}>Rules</MenuItem>}
              {compact && <MenuItem onSelect={() => go("apps")}>Apps</MenuItem>}
              <MenuItem
                onSelect={() => {
                  setSaid("Looking for new work");
                  later(1200, () => setSaid("Nothing new since this morning"));
                }}
              >
                Look for new work
              </MenuItem>
              <MenuLabel>Memory is just over half full</MenuLabel>
            </Menu>
            {/* The narrowest phones have no room for the word, so the plus stands alone. */}
            <Button size="sm" icon={<PlusIcon />} onClick={() => go("new")} className="ms-1 pointer-coarse:h-control-md max-[24rem]:ms-0 max-[24rem]:w-control-md max-[24rem]:px-0!">
              <span className="max-[24rem]:sr-only">New</span>
            </Button>
          </div>
        </nav>

        <div className="grid min-w-0 content-start gap-8 pt-10 sm:pt-14">
          {view === "home" && (
            <>
              {title(
                ready ? (
                  <>
                    <span data-part="figure" className="text-fg">{ready}</span> ready for you
                  </>
                ) : (
                  "All done for now"
                ),
                "From your shop, mail and files.",
              )}
              {query !== null && (
                <TextField
                  label="Search your work"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.currentTarget.value)}
                  onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === "Escape" && setQuery(null)}
                />
              )}
              <ul aria-label="Jobs" className="m-0 -mx-3 grid list-none p-0 sm:-mx-6">
                {shown.map((job) => (
                  <JobRow key={job.id} job={job} open={open === job.id} onOpen={() => setOpen(open === job.id ? null : job.id)} onRun={() => run(job)} onMove={(p) => move(job, p)} />
                ))}
              </ul>
              {shown.length === 0 && <p className="m-0 text-body text-fg-muted">Nothing by that name.</p>}
            </>
          )}

          {view === "activity" && (
            <>
              {title("Activity", waiting ? "One agent needs a yes from you." : "Nothing needs you.")}
              <ParallelAgents
                className="max-w-none!"
                agents={crew}
                onAnswer={(a, answer) =>
                  setCrew((all) => all.map((x) => (x.name === a.name ? { ...x, state: answer === "allow" ? "working" : "stopped", line: answer === "allow" ? "Refunding the order" : "Denied", question: undefined } : x)))
                }
              />
            </>
          )}

          {view === "rules" && (
            <>
              {title("Rules", "What your agents may do on their own.")}
              <ul aria-label="Rules" className="m-0 grid list-none p-0">
                {rules.map((r) => (
                  <li key={r.id} className="flex min-h-14 items-center border-b border-line last:border-0">
                    <Switch label={r.name} checked={r.on} onCheckedChange={(on) => setRules((all) => all.map((x) => (x.id === r.id ? { ...x, on } : x)))} className="w-full" />
                  </li>
                ))}
              </ul>
            </>
          )}

          {view === "apps" && (
            <>
              {title("Apps", "What your agents can read.")}
              <ul aria-label="Apps" className="m-0 grid list-none p-0">
                {apps.map((a) => (
                  <li key={a.id} className="flex min-h-18 items-center justify-between gap-4 border-b border-line last:border-0">
                    <span className="min-w-0">
                      <span className="block text-body font-label">{a.name}</span>
                      <span className="block text-body text-fg-muted">{a.on ? a.what : `${a.what}, not connected`}</span>
                    </span>
                    <Button size="sm" variant={a.on ? "ghost" : "secondary"} aria-label={`${a.on ? "Disconnect" : "Connect"} ${a.name}`} onClick={() => setApps((all) => all.map((x) => (x.id === a.id ? { ...x, on: !x.on } : x)))}>
                      {a.on ? "Disconnect" : "Connect"}
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {view === "new" && (
            <>
              {title("A new job", "Say it the way you would to a person.")}
              {asks.map((text, i) => {
                const job = jobs.find((j) => j.id === `ask-${i}`);
                return (
                  <div key={i} className="grid gap-4">
                    <Message from="user">{text}</Message>
                    <Message streaming={!job}>
                      <MessageText>{job ? "Done. It is on Home, ready to read." : "On it. It will be on Home when it is ready."}</MessageText>
                    </Message>
                  </div>
                );
              })}
              <Composer aria-label="What should they do?" placeholder="What should they do?" onSend={hand} />
            </>
          )}
        </div>

        {topActions && <div className="mt-auto flex flex-wrap items-center justify-center gap-2 pt-10 xl:fixed xl:top-5 xl:right-6 xl:mt-0 xl:pt-0">{topActions}</div>}
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
    </div>
  );
}

/** One job: a row led by its agent's mark, and while open a paper with what changed, the check and the one action. */
function JobRow({ job, open, onOpen, onRun, onMove }: { job: Job; open: boolean; onOpen: () => void; onRun: () => void; onMove: (phase: Phase) => void }) {
  const [checked, setChecked] = useState(false);
  const foot = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const had = useRef(false);
  /* The pressed button leaves when its work ends or the job is set aside: focus goes to what took its place, else the row. */
  useEffect(() => {
    if (!had.current || job.phase === "working") return;
    had.current = false;
    if (document.activeElement && document.activeElement !== document.body && !foot.current?.contains(document.activeElement)) return;
    (foot.current?.querySelector("button") ?? head.current)?.focus({ preventScroll: true });
  }, [job.phase]);
  const act = (then: () => void) => {
    had.current = !!foot.current?.contains(document.activeElement);
    then();
  };
  const panelId = `job-${job.id}`;
  return (
    <li data-state={job.phase} data-part={open ? "paper" : undefined} className={"min-w-0 px-3 sm:px-6 " + (open ? "matter-paper my-2 rounded-panel bg-surface-1 py-3 forced-colors:border sm:py-4" : "")}>
      <button ref={head} type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onOpen} className={"flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-control text-start matter-press matter-press-wide sm:gap-4 " + (open ? "min-h-16 " : "min-h-17 ") + FOCUS}>
        <CrewFace agent={job.agent} state={job.phase === "working" || job.phase === "done" ? job.phase : "queued"} size={32} />
        <span className="min-w-0">
          <span className={"block text-body wrap-anywhere " + (open ? "font-title" : "font-label")}>{job.title}</span>
          <span className="block text-body text-fg-muted">
            {nameOf(job.agent)} · {phaseWord(job)}
          </span>
        </span>
      </button>
      {open && (
        <div id={panelId} className="grid justify-items-start gap-3 pb-2 sm:ps-13.5">
          <p className="m-0 mt-2 text-body">{job.text}</p>
          <button type="button" aria-expanded={checked} onClick={() => setChecked((v) => !v)} className={"matter-target relative inline-flex min-h-6 cursor-pointer items-center gap-2 rounded-control text-body text-fg-muted matter-press hover:text-fg " + FOCUS}>
            <CheckCircleIcon size={16} aria-hidden="true" className="shrink-0 text-success-mark" />
            {job.check}
            <ChevronRightIcon size={14} aria-hidden="true" className={"shrink-0 " + (checked ? "rotate-90" : "")} />
          </button>
          {checked && (
            <ul aria-label="Checks" className="m-0 grid list-none gap-1 p-0 ps-6 text-small text-fg-muted">
              {job.checks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
          <div ref={foot} className="mt-3 flex min-h-control-md flex-wrap items-center gap-3">
            {job.phase === "done" ? (
              <Button variant="secondary" onClick={() => act(() => onMove("ready"))}>
                Undo
              </Button>
            ) : (
              <>
                <Button variant="primary" pending={job.phase === "working"} onClick={() => act(onRun)}>
                  {job.act}
                </Button>
                {job.phase === "ready" && (
                  <Button variant="ghost" onClick={() => act(() => onMove("later"))}>
                    Later
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
