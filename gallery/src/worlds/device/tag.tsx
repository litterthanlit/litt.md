/**
 * Tag, the Device body (proposals/worlds.md, Bodies; material.md, 8): a state is a mark and a word on the body, a label
 * is a small plate.
 *
 * - A status tag has no box: the mark the plan, the run list and the agents use (StatusIcon, WarningIcon), then the word
 *   in ink. Success is the green check, info the blue half disc, warning the yellow triangle, danger the red cross and
 *   neutral the empty ring. A box round a word reads as a key, and a state is not one. The word still says it (R5).
 * - A label tag, and any tag with a ×, keeps the plate (--block with --plate-lift; `data-part="plate"`), 24px tall at the
 *   chip's corner, because it is a thing you can pick up and take off. Its × is always drawn: a hidden one left a blank
 *   gap after the word.
 * - Static: nothing moves. Forced colors drops shadows, so the plate keeps a border.
 */
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import type { TagBodyProps, TagStatus } from "@/components/tag";

const MARK: Record<TagStatus, { tone: string; step: StepStatus | "waiting" }> = {
  success: { tone: "text-done-mark", step: "done" },
  info: { tone: "text-now-mark", step: "running" },
  warning: { tone: "text-warning-mark", step: "waiting" },
  danger: { tone: "text-danger-mark", step: "failed" },
  neutral: { tone: "text-fg-subtle", step: "pending" },
};

function Mark({ status }: { status: TagStatus }) {
  const { tone, step } = MARK[status];
  return (
    <span aria-hidden="true" className={"grid shrink-0 place-items-center " + tone}>
      {step === "waiting" ? <WarningIcon /> : <StatusIcon status={step} />}
    </span>
  );
}

const PLATE = "rounded-chip bg-block px-2 shadow-(--plate-lift) forced-colors:border ";

/** Device, a state as a mark and a word on the body, or a label on a small plate. */
export function TagDeviceBody({ status, label, remove, rest, className }: TagBodyProps) {
  const plate = !status || !!remove;
  return (
    <span
      data-body="device"
      data-part={plate ? "plate" : undefined}
      className={"group/tag [&_button]:opacity-100 inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap text-caption matter-legend " + (plate ? PLATE : "") + (status ? "text-fg" : "text-fg-muted") + " " + className}
      {...rest}
    >
      {status ? <Mark status={status} /> : null}
      {label}
      {remove}
    </span>
  );
}
