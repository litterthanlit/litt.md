/**
 * Plan, the Rack body: every step has a tile, and a finished step joins the one above it, so the done part of the plan
 * grows as one solid green block. The step in hand is four small tiles changing places; the ones to come are small and grey.
 *
 * - The figure says where the plan is ("Step 3 of 5"), with what it is for in grey under it. The whole list always shows:
 *   the block is the reading, and shut there would be nothing to read. So `defaultOpen` changes nothing here.
 * - A failed step is a red tile and a skipped one a small grey tile; both also say so in a word.
 * - The tiles are hidden from a screen reader, which hears each step and its state.
 */
import type { StepStatus } from "@/components/icons";
import type { PlanBodyProps } from "@/components/plan";
import { TileQuad, useTileBeat } from "@/motion/tiles";
import { inWords } from "@/motion/words";

const WORD: Partial<Record<StepStatus, string>> = { failed: "Failed", skipped: "Skipped" };

/** Where the plan is, in a few words. */
function headline(steps: PlanBodyProps["steps"], count: string): string {
  const failed = steps.findIndex((s) => s.status === "failed");
  if (failed >= 0) return `Step ${failed + 1} failed`;
  const running = steps.findIndex((s) => s.status === "running");
  if (running >= 0) return `Step ${running + 1} of ${steps.length}`;
  if (steps.length > 1 && steps.every((s) => s.status === "done")) return `All ${inWords(steps.length)} steps done`;
  return count;
}

export function PlanRackBody({ label, steps, count, listId, labelId, status, className }: PlanBodyProps) {
  const beat = useTileBeat(steps.some((s) => s.status === "running"));
  return (
    <div data-body="rack" className={"grid min-w-0 grid-cols-[minmax(0,25.25rem)] content-start gap-4 text-fg " + className}>
      <div className="min-w-0">
        <p className="text-figure">{headline(steps, count)}</p>
        <p id={labelId} className="text-small text-fg-subtle">
          {label}
        </p>
      </div>
      <ol id={listId} role="list" aria-labelledby={labelId} className="m-0 grid list-none p-0">
        {steps.map((step, i) => {
          const waiting = step.status === "pending" || step.status === "skipped";
          const detail = step.detail != null && step.detail !== false && (step.status === "running" || step.status === "failed");
          return (
            <li key={i} data-step={step.status} aria-current={step.status === "running" ? "step" : undefined} className="grid min-h-11 grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-4">
              {/* A done tile is as tall as its row, so two in a row have no gap between them. */}
              <span className={"grid place-items-center " + (step.status === "done" ? "h-full" : "")}>
                {waiting ? (
                  <span aria-hidden="true" className="size-3.5 bg-slot forced-colors:border" />
                ) : (
                  <TileQuad hue={step.status === "failed" ? "red" : "green"} open={step.status === "running"} beat={beat} className={step.status === "done" ? "size-full" : "size-11"} />
                )}
              </span>
              <span className="min-w-0 py-1">
                <span className={"block text-body " + (waiting ? "text-fg-subtle" : "font-title text-fg")}>
                  {step.label}
                  <span className="sr-only">, {step.status}</span>
                  {WORD[step.status] && (
                    <span aria-hidden="true" className="ml-2 text-small font-normal whitespace-nowrap text-fg-subtle">
                      {WORD[step.status]}
                    </span>
                  )}
                </span>
                {detail && <span className="block text-small text-fg-subtle">{step.detail}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {status}
    </div>
  );
}
