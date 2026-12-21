/**
 * Deployment: where one deploy is, as one small object. A block: a whole screen built from the Matter UI parts, to copy
 * and make your own. Swap the sample deploy and `useBuild` (which plays a script) for your build's stream.
 *
 * Where it is is the one loud thing: the project's name in ink with the commit in grey mono, and under it the status,
 * said once as a mark and words ("Building · 12s"). Four thin bars show the steps, the ones done in ink. Logs is a
 * ghost button that opens the build log under the bars; Cancel is secondary while it builds. When it is live, Cancel
 * gives way to Redeploy and Visit site, the one primary.
 */
import { useEffect, useId, useRef, useState } from "react";
import { Button, Spinner } from "@/components/button";
import { ArrowUpRightIcon, StatusDot } from "@/components/icons";
import { LogView, type LogLine } from "@/components/log-view";

/* ----------------------------------------------------------------- data */

/** The deploy. Point the links at your routes. */
const DEPLOY = { id: "8f2ka1c", project: "Halo site", domain: "halo.studio" };

/** The steps, each one the lines of the script it covers: [first line, one past the last]. */
const STEPS = [
  { label: "Install", from: 0, to: 4 },
  { label: "Build", from: 4, to: 9 },
  { label: "Upload", from: 9, to: 11 },
  { label: "Deploy", from: 11, to: 13 },
];

/** The build's output, in order. useBuild plays it; replace it with your build's stream. */
const SCRIPT: LogLine[] = [
  { text: "Cloning github.com/halo-studio/site (branch main, commit 8f2ka1c)" },
  { text: "Restored build cache from the last deploy" },
  { text: 'Running "npm ci"' },
  { text: "added 412 packages in 6s", level: "debug" },
  { text: 'Running "npm run build"' },
  { text: "▲ Next.js 16.3.6" },
  { text: "Creating an optimized production build ..." },
  { text: "Image /public/og.png is 2.4 MB; it will be served as is.", level: "warn" },
  { text: "✓ Compiled successfully in 13.8s" },
  { text: "Generating static pages (12/12)" },
  { text: "Uploading build output: 38 files, 2.1 MB" },
  { text: "Assigning domains: halo.studio, www.halo.studio" },
  { text: "Build completed in 29s. halo.studio is live.", level: "success" },
];

/* ----------------------------------------------------------------- the run */

/** Plays the script a line at a time, unevenly, as a real build writes, until it is stopped. Replace it with your build's stream. */
function useBuild(run: number, stopped: boolean) {
  const [lines, setLines] = useState<LogLine[]>([]);
  const played = useRef({ n: 0, t: 0 });
  useEffect(() => {
    played.current = { n: 0, t: 0 };
    setLines([]);
  }, [run]);
  useEffect(() => {
    if (stopped) return;
    let timer = 0;
    const next = () => {
      const at = played.current;
      const line = SCRIPT[at.n];
      if (!line) return;
      at.t += 0.8 + (at.n % 3) * 1.4;
      const written: LogLine = { ...line, id: at.n, time: `+${at.t.toFixed(1)}s` };
      at.n++;
      setLines((all) => [...all, written]);
      timer = window.setTimeout(next, 260 + (at.n % 4) * 160);
    };
    timer = window.setTimeout(next, 500);
    return () => window.clearTimeout(timer);
  }, [run, stopped]);
  return lines;
}

/* ----------------------------------------------------------------- the object */

/** How far along a step is, from 0 to 1, from the lines written so far. */
const share = (step: (typeof STEPS)[number], written: number) => Math.max(0, Math.min(1, (written - step.from) / (step.to - step.from)));

export function Deployment() {
  const logsId = useId();
  const [run, setRun] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const lines = useBuild(run, stopped);
  const done = lines.length === SCRIPT.length;
  const seconds = Math.round(parseFloat(String(lines[lines.length - 1]?.time ?? "0").replace("+", "")) || 0);
  const state = done ? "Ready" : stopped ? "Cancelled" : "Building";
  const redeploy = () => {
    setStopped(false);
    setRun((r) => r + 1);
  };

  return (
    <section aria-label="Deploy" className="@container w-full max-w-lg min-w-0">
      <div className="matter-paper grid gap-1 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="min-w-0 truncate text-h3 text-fg">{DEPLOY.project}</h2>
          <span className="shrink-0 font-mono text-small font-normal text-fg-subtle">{DEPLOY.id}</span>
        </div>
        <p className="mb-3 flex items-center gap-2 text-small text-fg-subtle">
          {state === "Building" ? <Spinner size={14} /> : <StatusDot tone={done ? "success" : "neutral"} />}
          {state} · {seconds}s
        </p>
        <span role="status" className="sr-only">
          {state}
        </span>

        <ol aria-label="Steps" className="grid grid-cols-4 gap-1.5">
          {STEPS.map((step) => {
            const part = share(step, lines.length);
            return (
              <li key={step.label} className="grid min-w-0 gap-1.5">
                <div
                  role="progressbar"
                  aria-label={step.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(part * 100)}
                  className="h-1 overflow-hidden rounded-pill bg-block"
                >
                  <div data-progress-fill="" className="h-full rounded-pill bg-fg" style={{ width: `${part * 100}%` }} />
                </div>
                <span className={"text-small " + (part > 0 ? "text-fg" : "text-fg-subtle")}>{step.label}</span>
              </li>
            );
          })}
        </ol>

        <div className="-mx-2 -mb-2 mt-4 flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" aria-expanded={showLogs} aria-controls={logsId} onClick={() => setShowLogs((v) => !v)}>
            Logs
          </Button>
          <div className="flex items-center gap-2">
            {state === "Building" ? (
              <Button size="sm" onClick={() => setStopped(true)}>
                Cancel
              </Button>
            ) : (
              <>
                <Button size="sm" onClick={redeploy}>
                  Redeploy
                </Button>
                {done && (
                  <Button size="sm" variant="primary" icon={<ArrowUpRightIcon />}>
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
