/**
 * AgentTimeline, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): a vertical step-by-step timeline of an
 * agent's run on one white paper, with numbered/checked 24px step circles, an ink progress rail, and expandable notes.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, no outline and nothing cast).
 * - Zero status dots: every step sits on a 24px circle (`size-6 rounded-pill`) — grey bubble with a check once done,
 *   pure Flat ink (`bg-fg text-canvas`) while active, quiet outlined circle (`border-line-control`) while upcoming, and
 *   danger tint with an X on failure.
 * - Completed segments of the vertical rail turn ink (`bg-fg`), upcoming segments stay quiet grey (`bg-block`), so how
 *   far the run has travelled reads in a glance.
 * - Steps with `detail` expand cleanly on Flat's responsive transition into a quiet grey note well.
 */
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon, ChevronRightIcon, XIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type AgentTimelineStatus = "done" | "active" | "pending" | "failed";

export type AgentTimelineStep = {
  /** Stable step id. */
  id: string;
  /** Short step heading, e.g. "Inspect gallery tokens". */
  title: string;
  /** Optional one-line summary under the heading, e.g. "Read 4 files in gallery/src". */
  summary?: string;
  /** Current state of the step. */
  status: AgentTimelineStatus;
  /** Optional elapsed time or timestamp on the right, e.g. "0.8s" or "Now". */
  time?: string;
  /** Optional expandable detail shown in a quiet grey bubble when clicked. */
  detail?: string;
};

export type AgentTimelineProps = {
  /** Run or task title, e.g. "Ship pricing card". */
  title?: string;
  /** Optional text on the right of the header, e.g. "4.6s". Defaults to the run status or "No steps" for an empty timeline. */
  meta?: string;
  /** Ordered list of steps in the run. */
  steps: AgentTimelineStep[];
  /** Controlled expanded step id, or null. Pair with `onOpenChange`. */
  openId?: string | null;
  /** Initial expanded step id when uncontrolled. Default null. */
  defaultOpenId?: string | null;
  /** Fires when the person expands or collapses a step's detail. */
  onOpenChange?: (id: string | null) => void;
  className?: string;
};

const NODE: Record<AgentTimelineStatus, string> = {
  done: "bg-block text-fg",
  active: "bg-fg text-canvas",
  failed: "bg-danger-tint text-danger",
  pending: "border border-line-control bg-surface-1 text-fg-subtle",
};

/** Flat's agent run timeline: one white paper, 24px step circles on an ink rail, and expandable step notes. */
export function AgentTimeline({
  title = "Agent run",
  meta,
  steps,
  openId: controlledOpen,
  defaultOpenId = null,
  onOpenChange,
  className = "",
}: AgentTimelineProps) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const titleId = useId();
  const [ownOpen, setOwnOpen] = useState<string | null>(defaultOpenId);
  const activeOpen = controlledOpen !== undefined ? controlledOpen : ownOpen;

  const doneCount = steps.filter((s) => s.status === "done").length;
  const hasFailed = steps.some((s) => s.status === "failed");
  const allDone = steps.length > 0 && doneCount === steps.length;
  let status = "No steps";
  if (hasFailed) status = "Stopped";
  else if (allDone) status = "Done";
  else if (steps.some((s) => s.status === "active")) status = "Running";
  else if (steps.length > 0) status = "Pending";

  const toggle = (id: string) => {
    const next = activeOpen === id ? null : id;
    if (controlledOpen === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-depth-part="agent-timeline"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3.5 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5"
      >
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p id={titleId} className="min-w-0 truncate text-body font-title text-fg">
            {title}
          </p>
          <span
            className={
              "shrink-0 text-small tabular-nums " +
              (hasFailed ? "font-title text-danger" : allDone ? "font-title text-fg" : "font-normal text-fg-muted")
            }
          >
            {meta ?? status}
          </span>
        </div>

        <div data-summary="" className="grid min-w-0 gap-0.5">
          <span className="text-caption font-normal text-fg-muted">Steps done</span>
          <span className="text-figure tabular-nums text-fg">
            {doneCount}
            <span className="text-small font-normal text-fg-muted"> of {steps.length}</span>
          </span>
        </div>

        <ol className="grid min-w-0 grid-cols-1">
          {steps.map((step, i) => {
            const isLast = i === steps.length - 1;
            const hasDetail = Boolean(step.detail);
            const isOpen = hasDetail && activeOpen === step.id;
            const railFilled = step.status === "done";
            const timeLabel = step.time ?? (step.status === "active" ? "Now" : step.status === "failed" ? "Failed" : "");

            const content = (
              <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5 text-left">
                <span className="flex min-w-0 items-baseline justify-between gap-2">
                  <span
                    data-step-title=""
                    className={
                      "min-w-0 truncate text-small " +
                      (step.status === "pending" ? "font-normal text-fg-muted" : "font-title text-fg")
                    }
                  >
                    {step.title}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {timeLabel && (
                      <span
                        className={
                          "text-small tabular-nums " +
                          (step.status === "failed"
                            ? "font-title text-danger"
                            : step.status === "active"
                              ? "font-title text-fg"
                              : "font-normal text-fg-muted")
                        }
                      >
                        {timeLabel}
                      </span>
                    )}
                    {hasDetail && (
                      <span
                        aria-hidden="true"
                        className={
                          "grid size-4 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
                          (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")
                        }
                      >
                        <ChevronRightIcon size={12} />
                      </span>
                    )}
                  </span>
                </span>
                {step.summary && <span data-step-summary="" className="min-w-0 truncate text-caption font-normal text-fg-muted">{step.summary}</span>}
              </span>
            );

            return (
              <li
                data-step={step.status}
                key={step.id}
                aria-current={step.status === "active" ? "step" : undefined}
                className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3"
              >
                {/* Step circle + connecting rail */}
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    data-depth-bead={step.status === "done" ? "" : undefined}
                    className={
                      "mt-1 grid size-6 shrink-0 place-items-center rounded-pill text-caption font-title tabular-nums transition-colors duration-(--dur-instant) ease-matter " +
                      NODE[step.status]
                    }
                  >
                    {step.status === "done" ? (
                      <CheckIcon size={12} />
                    ) : step.status === "failed" ? (
                      <XIcon size={12} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={
                        "my-1 w-[1.5px] flex-1 rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
                        (railFilled ? "bg-fg" : "bg-block")
                      }
                    />
                  )}
                </div>

                {/* Step body + optional expandable note */}
                <div className={isLast ? "min-w-0 pb-0" : "min-w-0 pb-3 in-[.flat-stage]:pb-2"}>
                  {hasDetail ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggle(step.id)}
                      className="matter-target relative -mx-2 flex min-h-8 min-w-0 w-[calc(100%+1rem)] cursor-pointer items-start rounded-surface px-2 py-1 transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-block motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex min-h-8 min-w-0 items-start py-1">{content}</div>
                  )}

                  <AnimatePresence initial={false}>
                    {isOpen && step.detail && (
                      <motion.div
                        key="note"
                        initial={reduced ? false : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        className="mt-1.5 min-w-0 rounded-[calc(var(--radius-surface)-4px)] bg-block px-3 py-2 text-small font-normal text-fg"
                      >
                        {step.detail}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
