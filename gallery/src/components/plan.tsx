/**
 * Plan: an agent's steps for a task, ticked off as it works, such as "Move the Northwind site to the new grid"
 * (skills/matter-ui/taste/anatomies.md, Plan). It sits on the page with no paper and no rail. The loud thing is the step
 * that is running, in ink at weight; everything else is grey.
 *
 * - The label line: the label and how far the plan has got, said once in words ("Three of seven done"), as one grey
 *   line that is a button. At rest it shows only the running step under it (or the failed one); pressing the line opens
 *   the whole list. The count is the steps whose status is done, over all the steps, in words up to twenty and digits
 *   above that. A failed step has not been done and a skipped step never will be, so neither counts, and the step says
 *   "Skipped" in a word, so the number is never read as a miss.
 * - Steps: an ordered list named by the label, each row the 16px StatusIcon and the label at the small size. Done is grey
 *   with a tick, waiting is grey with an empty ring. Running, the current step, is ink at the title weight with the
 *   half-filled circle (never spinning or pulsing) and carries aria-current="step". Failed takes the x in danger, its label
 *   stays ink and "Failed" follows in a word. Skipped is the dashed circle with "Skipped".
 * - A step's `detail` is one grey line under it, shown while the step runs or fails, and nowhere else. There are no times.
 * - Words: every status is also said in hidden text after the label ("Run the build, running"), and the visible "Failed" and
 *   "Skipped" are hidden from assistive tech so the status is said once.
 * - Live region: a polite status says "Step 4 of 7: Run the build" when the running step changes, "Plan done" when every
 *   step is done or skipped, and "Step 4 of 7 failed: Run the build" when a step fails, so a stalled plan is never silent.
 *   It never speaks on the first render, so a plan loaded from history stays quiet.
 * - Motion: none on the steps. A status swaps at once and its colors fade on the instant tier. The list opening is the
 *   reader's own press, and it snaps.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronRightIcon, StatusIcon, type StepStatus } from "@/components/icons";
import { inWords, sentence } from "@/motion/words";
import { byWorld, useMaterial } from "@/motion";
import { PlanRackBody } from "@/worlds/rack/plan";
import { PlanDeviceBody } from "@/worlds/device/plan";

/** One step of a plan. */
export type PlanStep = {
  /** What the step does, in sentence case: "Run the build". It wraps in a narrow column and it is what a screen reader hears when the step starts. */
  label: string;
  /** How the step stands: pending, running (the current step), done, failed or skipped. The icon, the label's weight and a hidden word say it. */
  status: StepStatus;
  /** One grey line under the label, shown while the step runs or fails, such as why it failed: "Build failed: font file missing". */
  detail?: ReactNode;
};

export type PlanProps = {
  /** What the plan is for, in a few words: "Move the Northwind site to the new grid". It leads the grey line above the list and names the list for assistive tech. */
  label: string;
  /** The steps in order. Update a step's status in place as the agent works. */
  steps: PlanStep[];
  /** Start with the whole list open, where the plan is the thing being read. At rest it shows only the running or failed step. Rack always shows the whole list. */
  defaultOpen?: boolean;
  /** Extra classes for the plan, such as a width. It fills its container. */
  className?: string;
};

/** What a world's own plan gets: the steps and how far they have got, the open state, and the list and live region built here. */
export type PlanBodyProps = {
  label: string;
  steps: PlanStep[];
  /** "Three of seven done". */
  count: string;
  open: boolean;
  toggle: () => void;
  listId: string;
  labelId: string;
  list: ReactNode;
  status: ReactNode;
  className: string;
};

/* ----------------------------------------------------------------- lookups */

/** The icon takes the text color, so the tone is set here: the world's now and done marks, failed danger, the rest faint. */
const ICON_TONE: Record<StepStatus, string> = {
  pending: "text-fg-subtle",
  running: "text-now-mark",
  done: "text-done-mark",
  failed: "text-danger-mark",
  skipped: "text-fg-subtle",
};

/** The label's color and weight. Running is the one step in ink at weight; a failed step's label stays ink: the x and the word say it. */
const LABEL_LOOK: Record<StepStatus, string> = {
  pending: "text-fg-subtle",
  running: "text-fg font-title",
  done: "text-fg-muted",
  failed: "text-fg",
  skipped: "text-fg-subtle",
};

/** What a screen reader hears after the label. */
const SAID: Record<StepStatus, string> = {
  pending: "pending",
  running: "running",
  done: "done",
  failed: "failed",
  skipped: "skipped",
};

/** The words that follow the label on screen. Pending, running and done say it with their mark and hidden text alone. */
const SHOWN: Partial<Record<StepStatus, string>> = { failed: "Failed", skipped: "Skipped" };

const FADE = "transition-[color] duration-(--dur-instant) ease-matter";

/* ----------------------------------------------------------------- what to announce */

type Reading = { running: number; finished: boolean; failed: Set<number> };

function read(steps: PlanStep[]): Reading {
  return {
    running: steps.findIndex((s) => s.status === "running"),
    /* Nothing is left to run and nothing failed: every step is done or skipped, and at least one is done. */
    finished: steps.some((s) => s.status === "done") && steps.every((s) => s.status === "done" || s.status === "skipped"),
    failed: new Set(steps.flatMap((s, i) => (s.status === "failed" ? [i] : []))),
  };
}

/* ----------------------------------------------------------------- Plan */

/** An agent's steps as an ordered list under one grey line that says how far it has got. A polite live region says when the running step changes, when a step fails and when the plan is done. */
export function Plan({ label, steps, defaultOpen = false, className = "" }: PlanProps) {
  const id = useId();
  const listId = useId();
  const [open, setOpen] = useState(defaultOpen);
  /* Press stands the running step up as a white key, so it is found by its shape, and the key moves as the work does. */
  const press = useMaterial() === "press";

  const total = steps.length;
  const done = steps.filter((s) => s.status === "done").length;
  /* At rest only the step in motion shows: the one running, else the one that failed. */
  const current = steps.flatMap((s, i) => (s.status === "running" || s.status === "failed" ? [i] : []));
  const shown = open ? steps.map((_, i) => i) : current;

  /* What the live region says. It stays empty on the first render, and only a change fills it. */
  const [said, setSaid] = useState("");
  const last = useRef<Reading | null>(null);
  useEffect(() => {
    const now = read(steps);
    const before = last.current;
    last.current = now;
    if (!before) return;
    const lines: string[] = [];
    const failedAt = steps.findIndex((_, i) => now.failed.has(i) && !before.failed.has(i));
    if (failedAt >= 0) lines.push(`Step ${failedAt + 1} of ${total} failed: ${steps[failedAt]!.label}`);
    if (now.finished && !before.finished) {
      lines.push("Plan done");
    } else if (now.running >= 0 && now.running !== before.running) {
      lines.push(`Step ${now.running + 1} of ${total}: ${steps[now.running]!.label}`);
    }
    if (lines.length) setSaid(lines.join(". "));
  });

  const list = (
    <ol id={listId} role="list" aria-labelledby={id} className={"m-0 list-none p-0 " + (shown.length ? "" : "hidden")}>
      {shown.map((i) => {
        const step = steps[i]!;
        const word = SHOWN[step.status];
        const detail = step.detail != null && step.detail !== false && (step.status === "running" || step.status === "failed");
        return (
          <li
            key={i}
            aria-current={step.status === "running" ? "step" : undefined}
            className={
              "grid min-h-8 grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-3 py-1.5 " +
              (press && step.status === "running"
                ? "-mx-3.5 mt-1.5 mb-2.5 rounded-control bg-block px-3.5 pt-2.5 pb-[11px] shadow-[var(--tray-skirt),var(--block-lift)] first:mt-1 forced-colors:border"
                : "")
            }
          >
            <span className={`flex h-[1lh] items-center text-small ${FADE} ${ICON_TONE[step.status]}`}>
              <StatusIcon status={step.status} />
            </span>
            <div className="min-w-0">
              <p className={`text-small ${FADE} ${LABEL_LOOK[step.status]}`}>
                {step.label}
                <span className="sr-only">, {SAID[step.status]}</span>
                {word && (
                  <span aria-hidden="true" className="ml-2 text-caption font-normal whitespace-nowrap text-fg-subtle">
                    {word}
                  </span>
                )}
              </p>
              {detail && <p className="mt-0.5 text-caption font-normal text-fg-subtle">{step.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
  const status = (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {said}
    </div>
  );
  const count = `${sentence(inWords(done, "none"))} of ${inWords(total)} done`;
  const Body = byWorld<((props: PlanBodyProps) => ReactNode) | null>(useMaterial(), { press: null, rack: PlanRackBody, device: PlanDeviceBody });
  if (Body) return <Body label={label} steps={steps} count={count} open={open} toggle={() => setOpen(!open)} listId={listId} labelId={id} list={list} status={status} className={className} />;

  return (
    <div className={"min-w-0 " + className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={
          "group/line flex min-h-8 w-full cursor-pointer matter-press items-center gap-2 rounded-control text-left text-small text-fg-subtle pointer-coarse:min-h-11 " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus [-webkit-tap-highlight-color:transparent]"
        }
      >
        {/* A narrow line cuts the label, never the count. */}
        <span className="flex min-w-0">
          <span className="relative min-w-0 truncate">
            <span id={id}>{label}</span>
            <span className="sr-only">,</span>
          </span>
          <span className="shrink-0 whitespace-pre">
            <span aria-hidden="true"> · </span>
            {sentence(inWords(done, "none"))} of {inWords(total)} done
          </span>
        </span>
        <span
          aria-hidden="true"
          className={
            "ml-auto grid size-4 shrink-0 place-items-center transition-[opacity,color] duration-(--dur-instant) ease-matter " +
            (open ? "opacity-100" : "opacity-0 group-hover/line:opacity-100 group-focus-visible/line:opacity-100 pointer-coarse:opacity-100")
          }
        >
          <ChevronRightIcon className={"transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "rotate-0")} />
        </span>
      </button>

      {list}

      {status}
    </div>
  );
}
