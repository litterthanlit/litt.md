/**
 * Deployment: where one deploy is, as one small object. A block: a piece for your own page, built from the Matter
 * UI parts, to copy and make your own. Swap the sample deploy and `useBuild` (which plays a script) for your build's stream.
 *
 * Where it is is the one loud thing: the project's name in ink with the commit in grey mono, and the step names are the
 * progress: the steps behind are in ink, the current one at the title weight, the rest grey. There are no bars. The
 * state says itself in one word beside its mark in every state (Building, Failed, Ready, Cancelled), so nothing rests on
 * position or colour alone. Logs is a ghost button that opens the build log under the steps; Cancel is secondary while
 * it builds. When it is live, Cancel gives way to Redeploy and Visit site, the one primary; after a failure Redeploy is
 * what is left.
 *
 * Matte draws it another way from the same build (worlds/matte/deployment.tsx): the state is a mark and a word beside the
 * project, the build is one bar that races the last one, and one button is Cancel, then Visit site or Try again. Rack
 * (worlds/rack/deployment.tsx) runs the log across a black panel and draws a check mark in tiles behind it.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, Spinner } from "@/components/button";
import { ArrowUpRightIcon, StatusIcon } from "@/components/icons";
import { LogView, type LogLine } from "@/components/log-view";
import { byWorld, useMaterial } from "@/motion";
import { DeploymentMatteBody } from "@/worlds/matte/deployment";
import { DeploymentRackBody } from "@/worlds/rack/deployment";

/* ----------------------------------------------------------------- data */

/** The deploy. Point the links at your routes. */
const DEPLOY = { id: "7be04d1", branch: "main", project: "Halo site", domain: "halo.studio" };

/** How long the last build took, in seconds, for Matte's race. Take yours from your build history. */
const LAST_BUILD = 34;

/** Why a build failed, in one sentence, as Matte says it. Take yours from the error. */
const REASON = "The home page needs hero.png, and it was not found.";

/** The steps, each one the lines of the script it covers: [first line, one past the last]. */
const STEPS = [
  { label: "Install", from: 0, to: 4 },
  { label: "Build", from: 4, to: 9 },
  { label: "Upload", from: 9, to: 11 },
  { label: "Deploy", from: 11, to: 13 },
];

/** When the sample writes each line, in seconds from the start. A real build's lines bring their own time. */
const AT = [3.1, 6.2, 8.4, 14.6, 14.9, 15.8, 17.1, 19.2, 22.4, 24, 25.9, 27.6, 29];

/** The build's output, in order. useBuild plays it; replace it with your build's stream. */
const SCRIPT: LogLine[] = [
  { text: "Cloning github.com/halo-studio/site (branch main, commit 7be04d1)" },
  { text: "Restored build cache from the last deploy" },
  { text: 'Running "npm ci"' },
  { text: "added 412 packages in 6s", level: "debug" },
  { text: 'Running "npm run build"' },
  { text: "▲ Next.js 16.5.3 (Turbopack)" },
  { text: "Creating an optimized production build ..." },
  { text: "Image /public/og.png is 2.4 MB; it will be served as is.", level: "warn" },
  { text: "✓ Compiled successfully in 7.2s" },
  { text: "✓ Generating static pages using 3 workers (12/12) in 1.6s" },
  { text: "Uploading build output: 38 files, 2.1 MB" },
  { text: "Assigning domains: halo.studio, www.halo.studio" },
  { text: "Build completed in 29s. halo.studio is live.", level: "success" },
];

/** What the build writes when it fails: the script up to that line, then the error. */
const failing = (at: number): LogLine[] => [...SCRIPT.slice(0, at), { text: "Error: /public/hero.png was not found.", level: "error" }];

/* ----------------------------------------------------------------- the run */

const NONE: LogLine[] = [];

/** Plays the script a line at a time, unevenly, as a real build writes, until it is stopped. Replace it with your build's stream. */
function useBuild(run: number, stopped: boolean, script: LogLine[]) {
  /* Kept with the run they belong to, so the last run's lines are never counted as this one's. */
  const [log, setLog] = useState<{ run: number; lines: LogLine[] }>({ run, lines: [] });
  const played = useRef(0);
  useEffect(() => {
    played.current = 0;
    setLog({ run, lines: [] });
  }, [run]);
  useEffect(() => {
    if (stopped) return;
    let timer = 0;
    const next = () => {
      const n = played.current;
      const line = script[n];
      if (!line) return;
      const written: LogLine = { ...line, id: n, time: `+${AT[n]!.toFixed(1)}s` };
      played.current = n + 1;
      setLog((now) => ({ run, lines: [...now.lines, written] }));
      timer = window.setTimeout(next, 260 + (played.current % 4) * 160);
    };
    timer = window.setTimeout(next, 500);
    return () => window.clearTimeout(timer);
  }, [run, stopped, script]);
  return log.run === run ? log.lines : NONE;
}

/* ----------------------------------------------------------------- the object */

type State = "Building" | "Failed" | "Ready" | "Cancelled";

/** The mark beside a state's word. */
function StateMark({ state }: { state: State }) {
  if (state === "Building") return <Spinner size={14} />;
  if (state === "Ready") return <StatusIcon status="done" size={14} aria-hidden="true" className="shrink-0 text-success-mark forced-colors:text-[CanvasText]" />;
  if (state === "Failed") return <StatusIcon status="failed" size={14} aria-hidden="true" className="shrink-0 text-danger-mark forced-colors:text-[CanvasText]" />;
  return <StatusIcon status="skipped" size={14} aria-hidden="true" className="shrink-0 text-fg-subtle forced-colors:text-[CanvasText]" />;
}

export type DeploymentProps = {
  /** Makes the sample's first build fail after this many lines. The next one finishes. */
  failsAt?: number;
};

export type DeploymentBodyProps = {
  project: string;
  /** The branch being built, and the commit. */
  branch: string;
  commit: string;
  /** Where it goes live. */
  domain: string;
  /** Why it failed, in one sentence. */
  reason: string;
  state: State;
  /** The step it is in, by its place in STEPS. */
  at: number;
  /** That step's name. */
  step: string;
  /** Every step: its name, and how much of it is behind, 0 to 1. */
  steps: { label: string; done: number }[];
  /** How much of the build is behind it, 0 to 1. */
  progress: number;
  /** How long it has run, and how long the last build took, in seconds. Leave `last` out when there is none. */
  seconds: number;
  last?: number;
  lines: LogLine[];
  cancel: () => void;
  redeploy: () => void;
  visit: () => void;
};

export function Deployment({ failsAt }: DeploymentProps) {
  const [run, setRun] = useState(0);
  const [stopped, setStopped] = useState(false);
  const fails = failsAt !== undefined && run === 0;
  const script = useMemo(() => (fails ? failing(failsAt) : SCRIPT), [fails, failsAt]);
  const lines = useBuild(run, stopped, script);
  const finished = lines.length === script.length;
  const state: State = finished ? (fails ? "Failed" : "Ready") : stopped ? "Cancelled" : "Building";
  /* How many of the lines are work done: the error a failed build ends on is not. */
  const done = state === "Failed" ? lines.length - 1 : lines.length;
  /* The step the build is in: the first one not yet written out. A finished build has none; a failed one stops in its step. */
  const at = state === "Ready" ? STEPS.length : Math.max(0, STEPS.findIndex((step) => done < step.to));
  const redeploy = () => {
    setStopped(false);
    setRun((r) => r + 1);
  };
  const Body = byWorld(useMaterial(), { press: DeploymentPressBody, matte: DeploymentMatteBody, rack: DeploymentRackBody });

  return (
    <Body
      project={DEPLOY.project}
      branch={DEPLOY.branch}
      commit={DEPLOY.id}
      domain={DEPLOY.domain}
      reason={REASON}
      state={state}
      at={at}
      step={STEPS[at]?.label ?? ""}
      steps={STEPS.map((s) => ({ label: s.label, done: Math.max(0, Math.min(1, (done - s.from) / (s.to - s.from))) }))}
      progress={done / SCRIPT.length}
      seconds={lines.length ? AT[lines.length - 1]! : 0}
      last={LAST_BUILD}
      lines={lines}
      cancel={() => setStopped(true)}
      redeploy={redeploy}
      /* Open your site here. */
      visit={() => {}}
    />
  );
}

function DeploymentPressBody({ project, state, at, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const logsId = useId();
  const [showLogs, setShowLogs] = useState(false);

  return (
    <section aria-label="Deploy" className="@container w-full max-w-lg min-w-0">
      <div className="matter-paper grid grid-cols-[minmax(0,1fr)] gap-1 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border in-[[data-material=heat]]:shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="min-w-0 truncate text-h3 text-fg">{project}</h2>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-small text-fg-subtle">
            <StateMark state={state} />
            {state}
          </span>
        </div>
        <p className="font-mono text-small font-normal text-fg-subtle">{DEPLOY.id}</p>
        <span role="status" className="sr-only">
          {state}
        </span>

        <ol aria-label="Steps" className="m-0 mt-3 grid list-none gap-1.5 p-0">
          {STEPS.map((step, i) => {
            const past = i < at;
            const current = i === at;
            return (
              <li key={step.label} aria-current={current ? "step" : undefined} className="flex min-w-0 items-center gap-2.5 text-body">
                <StatusIcon
                  status={past ? "done" : current ? (state === "Failed" ? "failed" : state === "Cancelled" ? "skipped" : "running") : "pending"}
                  size={14}
                  aria-hidden="true"
                  className={"shrink-0 forced-colors:text-[CanvasText] " + (past ? "text-done-mark" : current ? (state === "Failed" ? "text-danger-mark" : state === "Cancelled" ? "text-fg-subtle" : "text-now-mark") : "text-fg-subtle")}
                />
                <span className={past ? "text-fg" : current ? "font-title text-fg" : "text-fg-subtle"}>{step.label}</span>
                <span className="sr-only">{past ? ", done" : current ? (state === "Failed" ? ", failed" : state === "Cancelled" ? ", stopped" : ", now") : ", waiting"}</span>
              </li>
            );
          })}
        </ol>

        <div data-hook="deployment-actions" className="-mx-2 -mb-2 mt-4 in-[[data-material=rack]]:mr-0 in-[[data-material=rack]]:mb-0 in-[[data-material=rack]]:-ml-3 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" aria-expanded={showLogs} aria-controls={logsId} onClick={() => setShowLogs((v) => !v)}>
            Logs
          </Button>
          <div className="flex items-center gap-2">
            {state === "Building" ? (
              <Button size="sm" onClick={cancel}>
                Cancel
              </Button>
            ) : (
              <>
                <Button size="sm" onClick={redeploy}>
                  Redeploy
                </Button>
                {state === "Ready" && (
                  <Button size="sm" variant="primary" icon={<ArrowUpRightIcon />} onClick={visit}>
                    Visit site
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <div id={logsId} hidden={!showLogs} className="mt-3">
          {showLogs && <LogView label="Build log" lines={lines} height="14rem" />}
        </div>
      </div>
    </section>
  );
}
