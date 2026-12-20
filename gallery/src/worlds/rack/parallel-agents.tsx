/**
 * ParallelAgents, the Rack body: a modular strip of agents. Each agent is a module with a header strip in its clip hue and a
 * value bar filled in the same hue; one color means one agent. The tasks done and Merge sit in the module's foot.
 *
 * - Crisp 1px outlines only (no shadows), no `--accent` fill (R6), and nothing moves on mount (R4): a bar changes on the
 *   frame as the caller passes progress.
 * - Every state is also in words. The agents are a list; each bar is a progressbar named by its agent.
 */
import { crewLabel, type CrewHue, type CrewState } from "@/components/agent-crew";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

const TONE: Record<CrewHue, { header: string; fill: string }> = {
  sky: { header: "bg-data-blue-tint text-data-blue-text", fill: "bg-data-blue" },
  violet: { header: "bg-data-violet-tint text-data-violet-text", fill: "bg-data-violet" },
  bubblegum: { header: "bg-data-rose-tint text-data-rose-text", fill: "bg-data-rose" },
  amber: { header: "bg-data-amber-tint text-data-amber-text", fill: "bg-data-amber" },
};
const WORD: Record<CrewState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };

/** Rack: hue-coded modules, one per agent, with a value bar and the tasks done in the foot. */
export function ParallelAgentsRackBody({ title, agents, done, total, head, said, mergeSlot, className = "" }: ParallelAgentsBodyProps) {
  return (
    <div role="group" aria-label={title} data-body="rack" className={"grid w-full max-w-xl min-w-0 gap-0 rounded-panel border border-line-strong bg-surface-1 text-fg forced-colors:border " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line px-2.5 py-1.5">
        <span className="min-w-0 truncate text-small font-title">{title}</span>
        <span className="shrink-0 text-caption text-fg-subtle">{WORD[head]}</span>
      </div>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] gap-2 p-2.5">
        {agents.map((a) => (
          <li key={a.name} className="grid min-w-0 content-between gap-2 rounded-well border border-line-strong bg-surface-2 p-2 forced-colors:border">
            <span className={"inline-flex min-w-0 items-center gap-1.5 rounded-control px-2 py-0.5 text-caption font-label forced-colors:border " + TONE[a.hue].header}>
              <span className="truncate">{crewLabel(a)}</span>
            </span>
            {a.line && <span className="truncate text-caption text-fg-muted">{a.line}</span>}
            <span className="flex items-baseline justify-between gap-2 text-caption tabular-nums">
              <span>{WORD[a.state]}</span>
              <span className="text-fg-subtle">{Math.round(a.progress * 100)}%</span>
            </span>
            <span
              role="progressbar"
              aria-label={crewLabel(a)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(a.progress * 100)}
              className="h-1.5 overflow-hidden rounded-control bg-surface-3 forced-colors:border"
            >
              <span className={"block h-full origin-left forced-colors:bg-[CanvasText] " + TONE[a.hue].fill} style={{ transform: `scaleX(${Math.max(0, Math.min(1, a.progress))})` }} />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line px-2.5 py-2">
        <span className="text-small tabular-nums text-fg-muted">
          {done} of {total} tasks done
        </span>
        {mergeSlot}
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
