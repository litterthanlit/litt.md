/**
 * The ten groups of the Components section, and which of them a part sits in. This file imports nothing, so catalog.ts
 * and scripts/gen-llms.mjs both read it and llms.txt names the groups the menu names.
 */

/**
 * The ten groups of the Components section, in the order the names list shows them. The list, ⌘K, the breadcrumb's
 * sections and Previous and Next all read them through part-index.ts, so a group has one name everywhere.
 */
export const COMPONENT_GROUPS = ["Actions", "Inputs", "Selection", "Overlays", "Navigation", "Layout", "Data", "Charts", "Commerce", "AI & Agents"] as const;
export type ComponentGroup = (typeof COMPONENT_GROUPS)[number];

/**
 * Parts that live in Instruments and not in the core Components list: they stay installable and keep their pages, but the
 * names list's Components section and a world's Components index leave them out (the Instruments page and section hold them).
 */
const MOVED_TO_INSTRUMENTS: ReadonlySet<string> = new Set([
  "memory-bank",
  "schedule-deck",
  "file-browser",
  "event-tape",
  "click-wheel",
  "seven-segment",
  "knob",
  "fader",
  "pad",
  "step-sequencer",
  "clip-launcher",
  "device-rack",
  "vu-meter",
  "lap-timer",
  "pursuit-meter",
  "spring-editor",
  "curve-editor",
  "tune",
  "tune-menu",
  "agent-throttle",
  "env-switch",
  "card-toss",
  "fling-ruler",
  "spotlight-card",
  "dither-card",
]);

/** Whether a page belongs in the core Components list (the names list's Components section and a world's Components index). */
export const isCoreComponent = (page: { id: string }): boolean => !MOVED_TO_INSTRUMENTS.has(page.id);

/* A page's own group (meta.group) decides where it sits; these few sit elsewhere. */
const GROUP_TO_COMPONENT_GROUP: Record<string, ComponentGroup> = {
  Actions: "Actions",
  Inputs: "Inputs",
  Selection: "Selection",
  Overlays: "Overlays",
  Navigation: "Navigation",
  Layout: "Layout",
  Feedback: "Data",
  Data: "Data",
  Tools: "Data",
  Charts: "Charts",
  Agents: "AI & Agents",
  Commerce: "Commerce",
};

const PLACED: Record<string, ComponentGroup> = {
  "action-bar": "Actions",
  confirm: "Actions",
  form: "Inputs",
  "time-scrubber": "Selection",
  icons: "Layout",
  "audio-player": "Layout",
};

/** The group of the Components section a core part sits in. */
export const componentGroup = (page: { id: string; group?: string }): ComponentGroup =>
  PLACED[page.id] ?? (page.group && GROUP_TO_COMPONENT_GROUP[page.group]) ?? "Layout";
