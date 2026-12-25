/**
 * Agent, Matte's run rows (the screen is blocks/agent.tsx): every run has its mark from the one set, and the one that
 * needs you sits on a pale yellow tint (R13).
 */
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";

export type RunRowStatus = "needs" | "working" | "done" | "failed" | "stopped";

const MARK: Record<Exclude<RunRowStatus, "needs">, { status: StepStatus; tone: string }> = {
  working: { status: "running", tone: "text-now-mark" },
  done: { status: "done", tone: "text-done-mark" },
  failed: { status: "failed", tone: "text-danger-mark" },
  stopped: { status: "skipped", tone: "text-fg-subtle" },
};

export const AGENT_ROWS_MATTE = {
  tint: " -mx-2 w-[calc(100%+1rem)]! bg-warning-fill px-2",
  Mark: ({ status }: { status: RunRowStatus }) =>
    status === "needs" ? (
      <WarningIcon data-body="matte" aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
    ) : (
      <StatusIcon data-body="matte" status={MARK[status].status} aria-hidden="true" className={"shrink-0 forced-colors:text-[CanvasText] " + MARK[status].tone} />
    ),
};
