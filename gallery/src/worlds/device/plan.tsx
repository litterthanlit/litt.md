/**
 * Plan, the Device body: the plan's name and count, a tick for each step, and the steps on the body.
 *
 * - The ticks are a ruler of the plan: a step that is over turns its tick ink, the one being done stands up, and what is
 *   still to come is faint. A skipped step stays faint and a failed one stands in red. Nothing moves until a step does.
 * - The line and its ticks are one button that opens the whole list, as in the shared plan; the rows and their marks are
 *   the plan's own.
 */
import { ChevronRightIcon } from "@/components/icons";
import type { PlanBodyProps } from "@/components/plan";

const TICK: Record<PlanBodyProps["steps"][number]["status"], string> = {
  done: "bg-fg",
  running: "bg-fg scale-y-167",
  pending: "bg-[color-mix(in_oklab,var(--fg)_24%,transparent)]",
  skipped: "bg-[color-mix(in_oklab,var(--fg)_24%,transparent)]",
  failed: "bg-danger-mark scale-y-167",
};

export function PlanDeviceBody({ label, steps, count, open, toggle, listId, labelId, list, status, className }: PlanBodyProps) {
  return (
    <div data-body="device" className={"grid min-w-0 gap-2 text-fg " + className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={toggle}
        className="group/line grid min-h-11 w-full cursor-pointer matter-press content-center gap-2 rounded-control text-left text-small focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus [-webkit-tap-highlight-color:transparent]"
      >
        <span className="flex min-w-0 items-center">
          <span className="relative min-w-0 truncate font-title">
            <span id={labelId}>{label}</span>
            <span className="sr-only">,</span>
          </span>
          <span className="shrink-0 whitespace-pre text-fg-muted">
            <span aria-hidden="true"> · </span>
            {count}
          </span>
          <ChevronRightIcon className={"ms-auto shrink-0 text-fg-muted transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "rotate-0")} />
        </span>
        <span aria-hidden="true" className="flex h-4 items-center">
          {steps.map((s, i) => (
            <span key={i} className="flex min-w-0 max-w-4 flex-1 justify-start">
              <span className={"h-2.5 w-0.5 rounded-pill transition-[scale] duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:bg-[CanvasText] " + TICK[s.status]} />
            </span>
          ))}
        </span>
      </button>
      {list}
      {status}
    </div>
  );
}
