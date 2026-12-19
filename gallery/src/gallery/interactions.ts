/**
 * What a hand does to each component, for the discovery toolbar's interaction filter (discovery.tsx) and for Related
 * (a part and the parts that share one of its interactions). Written by hand, one line per page id.
 *
 * - Five words: Drag (hold and move), Press (tap, click or hold), Swipe (flick or throw sideways), Type (the keyboard
 *   writes into it) and Scroll (it has its own scrolling room).
 * - An empty list is a part that only runs or shows (a loader, a stat). A page missing here is unknown: it shows under
 *   All and nowhere else, and it is never a reason for another part to be Related to it.
 * - Covers every id in the seven worlds' sets (play-object/takes.ts); other pages join as they are touched.
 */
export const INTERACTIONS = ["Drag", "Press", "Swipe", "Type", "Scroll"] as const;
export type Interaction = (typeof INTERACTIONS)[number];

const D: Interaction = "Drag";
const P: Interaction = "Press";
const S: Interaction = "Swipe";
const T: Interaction = "Type";
const C: Interaction = "Scroll";

export const INTERACTIONS_BY_PAGE: Readonly<Record<string, readonly Interaction[]>> = {
  /* Flat's set. */
  "checkpoint-rewind": [D, P],
  "agent-swarm": [P],
  "worktree-merge": [D, P],
  "activity-timeline": [P, C],
  "prompt-box": [T, P],
  "tool-connectors": [P],
  "agent-diff": [P, C],
  "tool-use": [P],
  "agent-timeline": [P, C],
  "agent-shapes": [P],
  "working-loader": [],
  "assistant-status": [],
  "subscribe-pill": [T, P],
  "plan-card": [P, S],
  poll: [P],
  "audio-player": [D, P],
  heatmap: [P],
  "gradient-keys": [P, D],
  "agent-status": [],
  "command-menu": [T, P, C],
  fader: [D],
  switch: [P, D],
  "code-input": [T],
  "step-sequencer": [P, D],
  knob: [D],
  "vu-meter": [],
  "agent-run": [P],
  "spotlight-card": [P],
  stat: [],

  /* The other worlds' sets. */
  "autonomy-gate": [P, D],
  "deploy-status": [P],
  "env-switch": [P],
  "release-rail": [P, S],
  button: [P],
  segmented: [P],
  slider: [D],
  input: [T],
  select: [P, T, C],
  menu: [P, C],
  "copy-button": [P],
  "file-browser": [P, C],
  "memory-bank": [P, C],
  "event-tape": [C],
  "context-meter": [],
  "checkpoint-rail": [P, D],
  "agent-dispatch": [P],
  "agent-transcript": [C, P],
  form: [T, P],
  checkbox: [P],
  table: [P, C],
  details: [P],
  callout: [],
  breadcrumb: [P],
  tabs: [P],
  dialog: [P],
  "agent-chain": [P],
  "clip-launcher": [P],
  "device-rack": [D, P],
  "curve-editor": [D],
  pad: [P],
  "time-scrubber": [D],
  inspector: [P, D],
  "number-field": [T, D],
  "agent-throttle": [D, P],
  "pursuit-meter": [],
  "lap-timer": [P],
  "tune-menu": [P, C],
  progress: [],
  toast: [P, S],

  /* Pages that are not in a set. */
  combobox: [T, P, C],
  "date-picker": [P, T],
  "file-drop": [D, P],
  "token-input": [T, P],
  "color-picker": [D, P],
  "confirm": [D],
  "spring-editor": [D],
  "card-picker": [P],
  accordion: [P],
  carousel: [S, D, P],
  "scroll-area": [C],
  resizable: [D],
  tree: [P, C],
  popover: [P],
  tooltip: [],
  "hover-card": [],
  lightbox: [P, S],
  pagination: [P],
  steps: [P],
  list: [P, C, S],
  "log-view": [C],
  timeline: [C],
  composer: [T, P],
  message: [P],
  plan: [P],
  "run-list": [P, C],
  "tool-rack": [P],
  "click-wheel": [D, P],
  "magnetic-button": [P],
  "reaction-bar": [P],
  "option-picker": [P],
  cart: [P, T],
  "product-card": [P, S],
  streak: [],
  "goal-ring": [],
  "seven-segment": [],
  gauge: [],
  sparkline: [],
  funnel: [],
};
