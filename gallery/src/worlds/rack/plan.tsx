/**
 * Plan, the Rack body: a row of cells, one for each step, as a sequencer shows a bar. Done cells are green with a tick,
 * the running one blue and half filled, the rest empty, so the cells replace the count. The label and cells are one
 * button that opens the list. Shut, the running (or failed) step stands under them with its note, without a second
 * mark, since its cell already carries it.
 */
import { CheckIcon, StatusIcon, type StepStatus } from "@/components/icons";
import type { PlanBodyProps } from "@/components/plan";

const CELL: Record<StepStatus, string> = {
  done: "bg-success-fill text-done-mark shadow-[inset_0_0_0_1px_var(--status-success-mark)]",
  running: "bg-info-fill text-now-mark shadow-[inset_0_0_0_1px_var(--status-info-mark)]",
  failed: "bg-danger-fill text-danger-mark shadow-[inset_0_0_0_1px_var(--status-danger-mark)]",
  skipped: "border border-dashed border-line-control text-fg-subtle",
  pending: "bg-surface-3 shadow-[inset_0_0_0_1px_var(--line-strong)]",
};

export function PlanRackBody({ label, steps, count, open, toggle, listId, labelId, list, status, className }: PlanBodyProps) {
  return (
    <div
      data-body="rack"
      data-shut={open ? undefined : ""}
      className={"grid grid-cols-[minmax(0,25.25rem)] content-start min-w-0 [&[data-shut]_li]:grid-cols-1 [&[data-shut]_li]:py-0 [&[data-shut]_li>span]:hidden [&[data-shut]_li_p:first-child]:text-body " + className}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={toggle}
        className="mb-3 grid w-full cursor-pointer grid-cols-[minmax(0,1fr)] gap-2 rounded-control text-left text-small text-fg-subtle matter-press focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      >
        <span className="flex min-h-8 items-center">
          <span className="min-w-0">
            <span id={labelId}>{label}</span>
            <span className="sr-only">, {count}</span>
          </span>
        </span>
        <span aria-hidden="true" className="grid grid-flow-col gap-1 [grid-auto-columns:minmax(0,1fr)]">
          {steps.map((step, i) => (
            <span key={i} data-cell={step.status} className={"grid h-8 place-items-center overflow-hidden rounded-control forced-colors:border " + CELL[step.status]}>
              {step.status === "done" ? <CheckIcon size={16} /> : step.status !== "pending" && <StatusIcon status={step.status} />}
            </span>
          ))}
        </span>
      </button>
      {list}
      {status}
    </div>
  );
}
