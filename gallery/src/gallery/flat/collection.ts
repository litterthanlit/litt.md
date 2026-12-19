import { lazy } from "react";
import type { PageEntry, WallEntry } from "../registry";

/** Standalone interactions live on the wall and in its viewer. Only registered
 * components have documentation and Showcase routes. */
const load = () => import("./objects");
function study(id: string, title: string, lede: string, name: keyof Awaited<ReturnType<typeof load>>): WallEntry {
  return { id, title, lede, study: true, Component: lazy(async () => ({ default: (await load())[name] })) };
}

const agents = [
  study("permission", "Permission request", "Inspect the scope before approving a single run.", "Permission"),
  study("parallel", "Parallel agents", "Pause the investigation or let the three agents finish.", "Parallel"),
  study("context", "Context meter", "Compact the conversation to free up space.", "ContextMeter"),
  study("thinking", "Thinking indicator", "Start the analysis to follow three stages.", "Thinking"),
  study("handoff", "Agent handoff", "Send the investigation files to the next agent.", "Handoff"),
  study("rewind", "Checkpoint rewind", "Scrub between seven checkpoints and restore a previous state.", "Rewind"),
  study("composer", "Agent composer", "Choose a model and permissions to preview a simulated request.", "Composer"),
  study("review", "Change review", "Review the proposed edit, apply it or undo it.", "Review"),
];
const tools = [
  study("image-export", "Image export", "Choose a landscape and format and download the illustration.", "ImageExport"),
  study("sequence", "Step sequencer", "Set a pitch for each beat and play the loop.", "Sequencer"),
];

export const filters = ["All", "Agents", "Tools"] as const;
export type FlatFilter = typeof filters[number];

export function flatCollection(parts: PageEntry[], filter: FlatFilter = "All"): WallEntry[] {
  if (filter === "Agents") return agents;
  const extras = parts.filter(p => p.id === "date-picker" || p.id === "command-menu");
  if (filter === "Tools") return [...tools, ...extras];
  const [permission, parallel, context, thinking, ...rest] = agents;
  return [tools[0], permission, parallel, thinking, tools[1], context, ...rest, ...extras];
}
