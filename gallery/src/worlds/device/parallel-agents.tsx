/**
 * Crew (ParallelAgents), the Device body (skills/matter-ui/taste/anatomies.md, Crew): the calm crew straight on the
 * device's body, with no box. What needs you goes first; a hairline sets the grey line that folds the rest apart from it.
 *
 * - The drawing is CalmCrew's (components/parallel-agents.tsx), which Press and Rack share; this file is Device's skin.
 * - Monochrome but for the state marks and the yellow dot on an asking agent, still and silent at rest. No bars, figure, head, listbox or readout.
 */
import { CalmCrew, type CalmCrewSkin, type ParallelAgentsBodyProps } from "@/components/parallel-agents";

const DEVICE: CalmCrewSkin = { box: "", ask: "px-1 pt-1 pb-5 not-first:pt-5", rule: "border-t border-line", fold: "px-1 py-4", row: "px-1 pb-3", now: "text-now-mark" };

/** Device: the calm crew on the body, a hairline and no box. */
export function ParallelAgentsDeviceBody(props: ParallelAgentsBodyProps) {
  return <CalmCrew {...props} world="device" skin={DEVICE} />;
}
