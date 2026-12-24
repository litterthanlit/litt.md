/**
 * Crew (ParallelAgents), the Rack body (skills/matter-ui/taste/anatomies.md, Crew): the calm crew in one outlined panel.
 *
 * - The drawing is CalmCrew's (components/parallel-agents.tsx), which Press and Device share; this file is Rack's skin.
 * - Crisp 1px outlines only (no shadows). No modules, hue headers, bars or figures; nothing moves on mount (R4).
 */
import { CalmCrew, type CalmCrewSkin, type ParallelAgentsBodyProps } from "@/components/parallel-agents";

const RACK: CalmCrewSkin = {
  box: "rounded-panel border border-line-strong bg-surface-1 forced-colors:border",
  ask: "p-3.5",
  rule: "border-t border-line-strong",
  fold: "px-3.5 py-2.5",
  row: "px-3.5 pb-2.5",
};

/** Rack: the calm crew in one outlined panel. */
export function ParallelAgentsRackBody(props: ParallelAgentsBodyProps) {
  return <CalmCrew {...props} world="rack" skin={RACK} />;
}
