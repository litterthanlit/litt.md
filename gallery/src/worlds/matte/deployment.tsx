/**
 * Deployment, the Matte body: what is going live, how far it is, and the one thing to press.
 *
 * - The title is the news: "Halo site" while it builds, then "Halo site is live" or "Halo site didn't go live" with the
 *   reason in one grey sentence. A mark stands before the words: blue while it builds, green when it is live, red when not.
 * - The four steps are the low bar the context meter has, a piece each with its name under it: green behind, blue filling,
 *   red where it failed. It goes when the site is live, because then there is nothing left to follow.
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
import { StatusIcon, WarningIcon } from "@/components/icons";
import { BAR_ROW, IDLE_PIECE, PIECE } from "./context-meter";
import { Tray } from "./tag";

/** Each state's mark: its shape, its colour, and the colour of the step it is in. */
const MARK = {
  Building: { icon: "running", ink: "text-info-mark", fill: "bg-info-mark" },
  Ready: { icon: "done", ink: "text-success-mark", fill: "bg-success-mark" },
  Failed: { icon: "failed", ink: "text-danger-mark", fill: "bg-danger-mark" },
  Cancelled: { icon: "skipped", ink: "text-fg-subtle", fill: "bg-fg-subtle" },
} as const;

/** How near the end of the log still counts as reading along. */
const NEAR = 24;

export function DeploymentMatteBody({ branch, commit, project, domain, reason, state, at, step, steps, progress, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const [open, setOpen] = useState(false);
  const building = state === "Building";
  const title = building ? project : state === "Ready" ? `${project} is live` : `${project} didn't go live`;
  const under = building ? "Building" : state === "Ready" ? domain : state === "Failed" ? reason : "You cancelled it.";
  const act = building ? cancel : state === "Ready" ? visit : redeploy;

  return (
    <section aria-label="Deploy" data-body="matte" className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-8 rounded-surface p-6 text-fg forced-colors:border @min-[24rem]:p-8">
        <div className="grid gap-2">
          <Heading level={2} className="text-h2 text-[length:1.625rem]! leading-[1.15]! font-normal! tracking-[-0.03em]! text-fg [overflow-wrap:anywhere] @min-[24rem]:text-[length:1.875rem]!">
            {title}
          </Heading>
          <p className="flex min-w-0 items-start gap-2 text-body text-fg-muted">
            <span className="flex h-[1lh] shrink-0 items-center">
              <StatusIcon status={MARK[state].icon} size={16} aria-hidden="true" className={MARK[state].ink + " forced-colors:text-[CanvasText]"} />
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{under}</span>
          </p>
        </div>
        <Tray label="This build" items={[<span key="b">{branch}</span>, <span key="c" className="font-mono text-caption">{commit}</span>]} />
        <p role="status" className="sr-only">
          {building ? "" : `${title}. ${under}`}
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
            size="lg"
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

/** The four steps as four pieces of one low bar, each over its name. Where four names do not fit, only the step it is on is named. */
function Steps({ label, state, at, step, steps, progress }: { label: string } & Pick<DeploymentBodyProps, "state" | "at" | "step" | "steps" | "progress">) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={step} className="@container grid min-w-0 grid-cols-1 gap-3">
      <div aria-hidden="true" data-part="bar" className={BAR_ROW}>
        {steps.map((s, i) => (
          <span key={s.label} className={PIECE + " flex-1 overflow-hidden forced-colors:border " + IDLE_PIECE}>
            <span style={{ width: `${i < at || (i === at && state === "Failed") ? 100 : i === at ? s.done * 100 : 0}%` }} className={"block h-full forced-colors:bg-[CanvasText] " + (i < at ? "bg-success-mark" : MARK[state].fill)} />
          </span>
        ))}
      </div>
      <div aria-hidden="true" className="flex gap-[3px] text-small">
        {steps.map((s, i) => (
          <span key={s.label} className={"min-w-0 flex-1 truncate " + (i <= at ? "text-fg" : "text-fg-muted") + (i === Math.min(at, steps.length - 1) ? "" : " @max-[14rem]:hidden")}>
            {s.label}
          </span>
        ))}
      </div>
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
                {(line.level === "warn" || line.level === "error") && <span className="sr-only">{line.level === "warn" ? "Warning: " : "Error: "}</span>}
                {line.text}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
