/**
 * The crew's identity and state, shared by every part that names an agent of a crew (Crew, Approval, Run). Not a part of its own: the types and the agent's label and glyph id. Each world's own look lives
 * in its body.
 */
import { AGENTS, type AgentId, type AgentMarkState } from "@/components/agent-mark";

/** A crew agent's hue, from Flat's data hues. Give a crew's agents sky, violet, bubblegum then amber, in that order. */
export type CrewHue = "sky" | "violet" | "bubblegum" | "amber";

/** Where a crew agent is. Only working is live. */
export type CrewState = "queued" | "working" | "waiting" | "done" | "stopped" | "failed";

/** One agent of a crew: its name, optional Depth agent id, and the hue it keeps across every part. */
export type CrewAgent = {
  /** Role shown beside the mark’s name, for example "Builder". A matching agent name appears just once. */
  name: string;
  hue: CrewHue;
  /** Optional Depth AgentMark id; defaults from its name or hue. */
  agent?: AgentId;
};

const HUE_AGENT: Record<CrewHue, AgentId> = {
  sky: "crocus",
  violet: "oriel",
  bubblegum: "equinox",
  amber: "dawn",
};

/** Maps a crew hue to a distinct Depth AgentMark id. */
export const hueToAgent = (hue: CrewHue): AgentId => HUE_AGENT[hue];

/** Resolves a CrewAgent to its Depth AgentMark id. */
export function crewAgentId(agent: CrewAgent): AgentId {
  if (agent.agent) return agent.agent;
  const byName = AGENTS.find((a) => a.id === agent.name.toLowerCase());
  return byName ? byName.id : HUE_AGENT[agent.hue];
}

/** Use the same identity as the mark, including for crews that only supply a hue. */
export function crewLabel(agent: CrewAgent): string {
  const id = crewAgentId(agent);
  const { name } = AGENTS.find((a) => a.id === id)!;
  const role = agent.name.trim();
  return !role || role.toLowerCase() === id ? name : `${name} · ${role}`;
}

/** Maps a CrewState to the matching AgentMark state. */
export function crewToMarkState(state: CrewState): AgentMarkState {
  if (state === "working") return "working";
  if (state === "waiting") return "waiting";
  if (state === "done") return "done";
  if (state === "failed") return "sorry";
  return "idle";
}

/** The hue's fill, for an avatar, a bar, a square or a mark. */
export const HUE_FILL: Record<CrewHue, string> = {
  sky: "bg-data-sky",
  violet: "bg-data-violet",
  bubblegum: "bg-data-bubblegum",
  amber: "bg-data-amber",
};

/** Flat's order for a crew: the first agent is sky, the second violet, then bubblegum and amber. */
export const CREW_ORDER: CrewHue[] = ["sky", "violet", "bubblegum", "amber"];

/** Each state in words. The icon says it on screen; the word stays as text for a screen reader. */
export const STATE_WORD: Record<CrewState, string> = {
  queued: "Queued",
  working: "Working",
  waiting: "Needs you",
  done: "Done",
  stopped: "Stopped",
  failed: "Didn't finish",
};

/** One agent in the roster. A row has no clock: when something happened belongs to the history. */
export type CrewRow = CrewAgent & {
  /** Where it is. */
  state: CrewState;
  /** What it is doing or did, in grey: "Running tests". */
  line?: string;
  /** What it asks while waiting: "wants to run npm run db:migrate". Shown only for the state "waiting". */
  question?: string;
  /** What saying yes would touch, in a few words: "Halo site, for everyone". Matte shows it under the question. */
  touches?: string;
};

export type AgentAnswer = "deny" | "allow";

/** The states in the order a roster sorts them: the one that needs you first. */
export const URGENCY: CrewState[] = ["waiting", "failed", "working", "done", "queued", "stopped"];

