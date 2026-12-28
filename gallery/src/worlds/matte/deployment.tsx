/**
 * Deployment, the Matte body: what is going live, how far it is, and the one thing to press.
 *
 * - The title is the project, with its state at the end as a mark and a word: Building, Live, Failed or Cancelled. One grey
 *   sentence under it says the step it is on, where it is live or why it failed, and the branch and commit stand below.
 * - The build is one bar, and it races your last build: a thin line, "Last time", moves at the pace the last one took. Its
 *   moment is the passing: the line leans as the bar goes by, and the sentence turns from behind to ahead. Live, the bar
 *   turns green and says how much faster or slower it was. Without a last build there is no line, only the step.
 * - One button whose job changes: Cancel, then Visit site or Try again. It is the same button throughout, so focus stays
 *   put, and a double press does one thing.
 * - "Build log" opens the log in place, becomes "Hide log", and follows its newest line until you scroll up.
 *
 * The build is the block's (blocks/deployment.tsx): replace useBuild there with your build's stream.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useAnimate } from "motion/react";
import type { DeploymentBodyProps } from "@/blocks/deployment";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { StatusIcon, WarningIcon } from "@/components/icons";
import { levelWord } from "@/components/log-view";
import { useMotionDial, useTransition } from "@/motion";
import { QuietNumber, Roll } from "@/motion/change";
import { WorkMark, type WorkState } from "./tag";

/** Each state's word, its mark and the colour of the bar. */
const STATE: Record<DeploymentBodyProps["state"], { word: string; mark: WorkState; fill: string }> = {
  Building: { word: "Building", mark: "working", fill: "bg-info-mark" },
  Ready: { word: "Live", mark: "done", fill: "bg-success-mark" },
  Failed: { word: "Failed", mark: "failed", fill: "bg-danger-mark" },
  Cancelled: { word: "Cancelled", mark: "stopped", fill: "bg-fg-subtle" },
};

/** "6 seconds", "1 second". */
const secondsOf = (n: number) => `${n} ${n === 1 ? "second" : "seconds"}`;

/** How near the end of the log still counts as reading along. */
const NEAR = 24;

export function DeploymentMatteBody({ branch, commit, project, domain, reason, state, at, step, steps, progress, seconds, last, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const [open, setOpen] = useState(false);
  const building = state === "Building";
  const news = state === "Ready" ? `${project} is live` : `${project} didn't go live`;
  /* Seconds ahead of the last build: where the bar is, in its time, less the time gone. Live, it is the whole difference. */
  const lead = last === undefined ? undefined : Math.round(state === "Ready" ? last - seconds : progress * last - seconds);
  const gap = lead === undefined ? "" : secondsOf(Math.abs(lead));
  const live = lead === undefined ? domain : `${domain}, ${lead === 0 ? "as fast as" : `${gap} ${lead > 0 ? "faster" : "slower"} than`} last time`;
  const under = building ? step : state === "Ready" ? live : state === "Failed" ? reason : "You cancelled it.";
  const act = building ? cancel : state === "Ready" ? visit : redeploy;

  return (
    <section aria-label="Deploy" data-body="matte" className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-6 rounded-surface p-6 text-fg forced-colors:border @min-[24rem]:p-8">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <Heading level={2} className="min-w-0 text-h2 text-fg [overflow-wrap:anywhere]">
              {project}
            </Heading>
            <span className="flex h-7 items-center gap-1.5 text-small text-fg">
              <WorkMark state={STATE[state].mark} progress={progress} />
              <Roll>{STATE[state].word}</Roll>
            </span>
          </div>
          <p className="text-body text-fg-muted tabular-nums [overflow-wrap:anywhere]">
            {building ? (
              <>
                <Roll>{step}</Roll>,{" "}
                {lead === undefined ? (
                  `step ${at + 1} of ${steps.length}`
                ) : lead === 0 ? (
                  "level with last time"
                ) : (
                  <>
                    <QuietNumber value={String(Math.abs(lead))} /> {Math.abs(lead) === 1 ? "second" : "seconds"} <Roll>{lead > 0 ? "ahead of" : "behind"}</Roll> last time
                  </>
                )}
              </>
            ) : (
              <Roll id={state}>{under}</Roll>
            )}
          </p>
          <p className="text-small text-fg-subtle [overflow-wrap:anywhere]">
            {branch} <span className="ms-1 font-mono text-caption">{commit}</span>
          </p>
        </div>
        <p role="status" className="sr-only">
          {building ? "" : `${news}. ${under}`}
        </p>
        <Race label={`${project}, ${STATE[state].word.toLowerCase()}`} state={state} step={step} progress={progress} seconds={seconds} last={last} />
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
            <Roll>{building ? "Cancel" : state === "Ready" ? "Visit site" : "Try again"}</Roll>
          </Button>
        </div>
      </div>
    </section>
  );
}

/** How the line leans when the bar goes by, in degrees: over with the draught, back past upright, still. */
const LEAN = [0, 24, -13, 6, 0];

/** The build as one bar, and the line that shows where the last one was by now. */
function Race({ label, state, step, progress, seconds, last }: { label: string } & Pick<DeploymentBodyProps, "state" | "step" | "progress" | "seconds" | "last">) {
  const [line, lean] = useAnimate<HTMLSpanElement>();
  const { dial, reduced } = useMotionDial();
  const move = useTransition("responsive");
  const ghost = last ? Math.min(1, seconds / last) : 0;
  const ahead = !!last && progress > ghost && progress > 0;
  /* Only a passing leans it: a build that has led from its first line has passed nothing. */
  const trailed = useRef(false);
  useEffect(() => {
    if (!ahead) {
      trailed.current = progress > 0;
      return;
    }
    if (!trailed.current) return;
    trailed.current = false;
    if (!reduced && line.current) void lean(line.current, { rotate: LEAN }, { duration: dial.expressive.time * 2 });
  }, [ahead, progress, reduced, dial, lean, line]);
  return (
    /* The line's track is as wide as the bar and slides with it, so it is cut at the bar's end or the page scrolls sideways. */
    <div className={"relative overflow-x-clip " + (last ? "mt-1 mb-7" : "")}>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={step || undefined} className="h-2.5 overflow-hidden rounded-[calc(var(--radius-control)-4px)] bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] forced-colors:border">
        <motion.div initial={false} animate={{ x: `${(progress - 1) * 100}%` }} transition={move} className={"h-full rounded-[calc(var(--radius-control)-4px)] transition-colors duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText] " + STATE[state].fill} />
      </div>
      {!!last && (
        <motion.div aria-hidden="true" initial={false} animate={{ x: `${ghost * 100}%` }} transition={move} className="pointer-events-none absolute inset-x-0 -top-2 h-[26px]">
          <span ref={line} className="-ms-px block h-full w-0.5 origin-bottom rounded-pill bg-fg forced-colors:bg-[CanvasText]" />
          {/* The words start at the line and give way to the card's edge, so they never leave it. */}
          <motion.span initial={false} animate={{ x: `${ghost * -100}%` }} transition={move} className="absolute top-full left-0 mt-1 text-small whitespace-nowrap text-fg-muted">
            Last time
          </motion.span>
        </motion.div>
      )}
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
