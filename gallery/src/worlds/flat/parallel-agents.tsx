/**
 * ParallelAgents, the Depth body (skills/matter-ui/taste/anatomies.md, Crew): a crew by urgency. The loud thing is the agent
 * that needs you.
 *
 * - It draws the same roster as AgentStatus (CrewRosterFlat): the agent that needs you is the one lifted row (a soft fill,
 *   not a frame) with its question and Deny and Allow inline; every other agent is a quiet row: status icon, name in ink,
 *   activity in grey, time in grey.
 * - No bars, no figure, no head: how far along an agent is stays with the other worlds.
 * - Semantics: a list named "Crew"; the lifted row is a group named for its question. A decision is said in a polite status
 *   and focus stays on the answered row.
 */
import { CrewRosterFlat } from "@/worlds/flat/agent-status";
import type { ParallelAgentsBodyProps } from "@/components/parallel-agents";

/** Depth: the crew's roster on one white paper. */
export function ParallelAgentsFlatBody({ roster, className = "" }: ParallelAgentsBodyProps) {
  return <CrewRosterFlat data-body="flat" data-depth-part="parallel-agents" className={className} {...roster} />;
}
