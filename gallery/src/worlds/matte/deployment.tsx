/**
 * Deployment, the Matte body: what is going live, how far it is, and the one thing to press.
 *
 * - The title is the project, with its state at the end as a mark and a word: Building, Live, Failed or Cancelled. One grey
 *   sentence under it says the step it is on, where it is live or why it failed, and the branch and commit stand below.
 * - The four steps are the low bar the context meter has, a piece each: green behind, blue filling, red where it failed. It
 *   goes when the site is live, because then there is nothing left to follow.
 * - One button whose job changes: Cancel, then Visit site or Try again. It is the same button throughout, so focus stays
 *   put, and a double press does one thing.
 * - "Build log" opens the log in place, becomes "Hide log", and follows its newest line until you scroll up.
 *
 * Nothing animates. The build is the block's (blocks/deployment.tsx): replace useBuild there with your build's stream.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { DeploymentBodyProps } from "@/blocks/deployment";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import { levelWord } from "@/components/log-view";
import { BAR_ROW, IDLE_PIECE, PIECE } from "./context-meter";

/** Each state's word, its mark, and the colour of the step it is in. */
const STATE: Record<DeploymentBodyProps["state"], { word: string; mark: StepStatus; ink: string; fill: string }> = {
  Building: { word: "Building", mark: "running", ink: "text-now-mark", fill: "bg-info-mark" },
  Ready: { word: "Live", mark: "done", ink: "text-done-mark", fill: "bg-success-mark" },
  Failed: { word: "Failed", mark: "failed", ink: "text-danger-mark", fill: "bg-danger-mark" },
  Cancelled: { word: "Cancelled", mark: "skipped", ink: "text-fg-subtle", fill: "bg-fg-subtle" },
};

/** How near the end of the log still counts as reading along. */
const NEAR = 24;

export function DeploymentMatteBody({ branch, commit, project, domain, reason, state, at, step, steps, progress, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const [open, setOpen] = useState(false);
  const building = state === "Building";
  const news = state === "Ready" ? `${project} is live` : `${project} didn't go live`;
  const under = building ? `${step}, step ${at + 1} of ${steps.length}` : state === "Ready" ? domain : state === "Failed" ? reason : "You cancelled it.";
  const act = building ? cancel : state === "Ready" ? visit : redeploy;

  return (
    <section aria-label="Deploy" data-body="matte" className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-6 rounded-surface p-6 text-fg forced-colors:border @min-[24rem]:p-8">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <Heading level={2} className="min-w-0 text-h3 text-fg [overflow-wrap:anywhere]">
              {project}
            </Heading>
            <span className="flex h-7 items-center gap-1.5 text-small text-fg">
              <StatusIcon status={STATE[state].mark} size={14} aria-hidden="true" className={STATE[state].ink + " forced-colors:text-[CanvasText]"} />
              {STATE[state].word}
            </span>
          </div>
          <p className="text-body text-fg-muted [overflow-wrap:anywhere]">{under}</p>
          <p className="text-small text-fg-subtle [overflow-wrap:anywhere]">
            {branch} <span className="ms-1 font-mono text-caption">{commit}</span>
          </p>
        </div>
        <p role="status" className="sr-only">
          {building ? "" : `${news}. ${under}`}
        </p>
        {state !== "Ready" && <Steps label={`${project}, ${state.toLowerCase()}`} state={state} at={at} step={step} steps={steps} progress={progress} />}
        {open && <Log lines={lines} />}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="matter-press matter-target relative min-h-11 cursor-pointer rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            {open ? "Hide log" : "Build log"}
          </button>
          <Button
            variant={building ? "secondary" : "primary"}
            onClick={(e) => {
              if (e.detail <= 1) act();
            }}
            onKeyDown={(e) => {
              if (e.repeat && e.key === "Enter") e.preventDefault();
            }}
          >
            {building ? "Cancel" : state === "Ready" ? "Visit site" : "Try again"}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** The four steps as four pieces of one low bar. */
function Steps({ label, state, at, step, steps, progress }: { label: string } & Pick<DeploymentBodyProps, "state" | "at" | "step" | "steps" | "progress">) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={step} className={BAR_ROW}>
      {steps.map((s, i) => (
        <span key={s.label} className={PIECE + " flex-1 overflow-hidden forced-colors:border " + IDLE_PIECE}>
          <span style={{ width: `${i < at || (i === at && state === "Failed") ? 100 : i === at ? s.done * 100 : 0}%` }} className={"block h-full forced-colors:bg-[CanvasText] " + (i < at ? "bg-success-mark" : STATE[state].fill)} />
        </span>
      ))}
    </div>
  );
}

/** The build's output on a grey well: newest at the end, warnings and errors said in words for a screen reader. */
function Log({ lines }: Pick<DeploymentBodyProps, "lines">) {
  const box = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [lines.length]);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Build log"
      tabIndex={0}
      dir="ltr"
      onScroll={(e) => {
        const el = e.currentTarget;
        following.current = el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR;
      }}
      className="max-h-48 overflow-y-auto overscroll-contain rounded-well bg-surface-2 px-4 py-3 text-start focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border"
    >
      {lines.length === 0 ? (
        <p className="font-mono text-caption leading-6! font-normal text-fg-muted">Waiting for the build.</p>
      ) : (
        <ol className="m-0 list-none p-0 font-mono text-caption leading-6! font-normal">
          {lines.map((line, i) => (
            <li key={line.id ?? i} className={"-mx-2 flex items-start gap-2 rounded-[calc(var(--radius-control)-4px)] px-2 [overflow-wrap:anywhere] " + (line.level === "error" ? "bg-danger-fill text-fg" : "text-fg")}>
              <span aria-hidden="true" className="flex h-6 w-3 shrink-0 items-center">
                {line.level === "error" ? <StatusIcon status="failed" size={12} aria-hidden="true" className="text-danger-mark" /> : line.level === "warn" ? <WarningIcon size={12} className="text-warning-mark" /> : null}
              </span>
              <span className="min-w-0">
                {levelWord(line)}
                {line.text}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
