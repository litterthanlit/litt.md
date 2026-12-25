/**
 * Crew (ParallelAgents), the Matte body: Depth's crew with Matte's own marks and two things to read before you answer.
 *
 * - One set of marks, the same as every Matte part: a green check, a blue half disc while it works, a yellow triangle
 *   when it needs you, a red cross, an empty ring while it waits its turn and a dashed one when stopped.
 * - The first agent that asks sits on a pale yellow tint, the one tinted row (R13). The others that ask do not.
 * - Under its question, one grey line says what the answer touches (`touches`): "Halo site, for everyone".
 */
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import type { CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";
import { ParallelAgentsFlatBody, type CrewSkin } from "@/worlds/flat/parallel-agents";

const MARK: Record<Exclude<CrewState, "waiting">, { status: StepStatus; tone: string }> = {
  queued: { status: "pending", tone: "text-fg-subtle" },
  working: { status: "running", tone: "text-now-mark" },
  done: { status: "done", tone: "text-done-mark" },
  failed: { status: "failed", tone: "text-danger-mark" },
  stopped: { status: "skipped", tone: "text-fg-subtle" },
};

/** Matte's mark for where an agent stands. */
export function MatteCrewMark({ state }: { state: CrewState }) {
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  return <StatusIcon status={MARK[state].status} size={14} aria-hidden="true" className={cls + MARK[state].tone} />;
}

const SKIN: CrewSkin = {
  Mark: MatteCrewMark,
  /* Behind the row and past it by 8px, so nothing in the row moves. */
  answer: "relative isolate before:absolute before:-inset-2 before:-z-10 before:rounded-control before:bg-warning-fill",
  /* 8px in from the tint on both sides. */
  buttons: "me-0",
  touches: true,
};

export function ParallelAgentsMatteBody(props: ParallelAgentsBodyProps) {
  return <ParallelAgentsFlatBody {...props} skin={SKIN} data-body="matte" />;
}
