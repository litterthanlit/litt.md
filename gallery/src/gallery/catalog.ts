/**
 * Catalog metadata for Matter UI's 4-layer library architecture:
 * Components -> Blocks -> Screens -> Instruments.
 *
 * Pure TypeScript (no JSX), safe to import from navigation, sidebar, and directory pages.
 */
import { pages, type PageEntry } from "./registry";

export type CatalogSection = "components" | "blocks" | "screens" | "instruments";

export type CatalogItemMeta = {
  id: string;
  section: CatalogSection;
  category: string;
};

export type CatalogGroup = {
  section: CatalogSection;
  category: string;
  items: PageEntry[];
};

export type DepthStudyMeta = {
  id: string;
  title: string;
  lede: string;
  category: "Agents" | "Tools";
};

/** The ten standalone interactive Depth studies, matching flat/collection.ts and public/r/depth/<id>.json. */
export const DEPTH_STUDIES: readonly DepthStudyMeta[] = [
  { id: "permission", title: "Permission request", lede: "Inspect the scope before approving a single run.", category: "Agents" },
  { id: "parallel", title: "Parallel agents", lede: "Pause the investigation or let the three agents finish.", category: "Agents" },
  { id: "context", title: "Context meter", lede: "Compact the conversation to free up space.", category: "Agents" },
  { id: "thinking", title: "Thinking indicator", lede: "Start the analysis to follow three stages.", category: "Agents" },
  { id: "handoff", title: "Agent handoff", lede: "Send the investigation files to the next agent.", category: "Agents" },
  { id: "rewind", title: "Checkpoint rewind", lede: "Scrub between seven checkpoints and restore a previous state.", category: "Agents" },
  { id: "composer", title: "Agent composer", lede: "Choose a model and permissions to preview a simulated request.", category: "Agents" },
  { id: "review", title: "Change review", lede: "Review the proposed edit, apply it or undo it.", category: "Agents" },
  { id: "image-export", title: "Image export", lede: "Choose a landscape and format and download the illustration.", category: "Tools" },
  { id: "sequence", title: "Step sequencer", lede: "Set a pitch for each beat and play the loop.", category: "Tools" },
];

export const DEPTH_STUDY_IDS: ReadonlySet<string> = new Set(DEPTH_STUDIES.map((s) => s.id));

export function depthStudyOf(id: string): DepthStudyMeta | undefined {
  return DEPTH_STUDIES.find((s) => s.id === id);
}

export const SECTION_ORDER: readonly CatalogSection[] = ["components", "blocks", "screens", "instruments"];

export const SECTION_LABELS: Record<CatalogSection, string> = {
  components: "Components",
  blocks: "Blocks",
  screens: "Screens",
  instruments: "Instruments",
};

const CATEGORY_ORDER: Record<CatalogSection, readonly string[]> = {
  components: [
    "Foundations",
    "Buttons",
    "Inputs",
    "Selection",
    "Overlays & Menus",
    "Navigation",
    "Layout",
    "Feedback",
    "Data & Tables",
    "Charts",
    "Commerce",
  ],
  blocks: ["AI & Agents", "Analytics", "Auth", "Team & Activity", "Marketing"],
  screens: ["Workspaces", "Dashboards", "Settings", "Projects", "Commerce"],
  instruments: ["AI & Agents", "Hardware & Audio", "Surfaces & Motion"],
};

const SCREEN_CATEGORIES: Record<string, string> = {
  "agent-workspace": "Workspaces",
  "press-agent-workspace": "Workspaces",
  "device-agent-workspace": "Workspaces",
  "flat-analytics": "Dashboards",
  dashboard: "Dashboards",
  "flat-settings": "Settings",
  settings: "Settings",
  projects: "Projects",
  deployment: "Projects",
  collection: "Commerce",
  product: "Commerce",
};

const BLOCK_CATEGORIES: Record<string, string> = {
  agent: "AI & Agents",
  growth: "Analytics",
  insights: "Analytics",
  usage: "Analytics",
  "sign-in": "Auth",
  activity: "Team & Activity",
  team: "Team & Activity",
  "case-study": "Marketing",
};

const HARDWARE_AUDIO_IDS = new Set([
  "knob",
  "fader",
  "step-sequencer",
  "clip-launcher",
  "device-rack",
  "vu-meter",
  "audio-player",
  "waveform-player",
  "click-wheel",
  "seven-segment",
  "lap-timer",
  "pursuit-meter",
  "spring-editor",
  "curve-editor",
  "pad",
  "time-scrubber",
  "tune",
  "tune-menu",
]);

const SURFACES_MOTION_IDS = new Set([
  "dither-card",
  "spotlight-card",
  "card-toss",
  "fling-ruler",
  "gradient-keys",
  "hold-confirm",
  "slide-confirm",
  "toast-stack",
  "kudos",
  "reaction-bar",
  "deploy-status",
  "env-switch",
  "release-rail",
  "plan-card",
  "copy-button",
]);

/**
 * Parts that live in Instruments and not in the core Components list: they stay installable and keep their pages, but the
 * Components sidebar and a world's Components index leave them out (the Instruments page and sidebar section hold them).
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

/** Whether a page belongs in the core Components list (the sidebar's Components section and a world's Components index). */
export const isCoreComponent = (page: Pick<PageEntry, "id">): boolean => !MOVED_TO_INSTRUMENTS.has(page.id);

const GROUP_TO_COMPONENT_CATEGORY: Record<string, string> = {
  Actions: "Buttons",
  Inputs: "Inputs",
  Selection: "Selection",
  Overlays: "Overlays & Menus",
  Navigation: "Navigation",
  Layout: "Layout",
  Feedback: "Feedback",
  Data: "Data & Tables",
  Tools: "Data & Tables",
  Charts: "Charts",
  Commerce: "Commerce",
};

/** Whether a registry page belongs in the component/block/screen/instruments catalog (excludes worlds and wall pages). */
function isCatalogPage(page: Pick<PageEntry, "group" | "world" | "wall">): boolean {
  return Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall);
}

/** Maps any catalog page to its section and subcategory. */
export function itemMeta(page: Pick<PageEntry, "id" | "group" | "category" | "block" | "worlds">): CatalogItemMeta {
  const { id, group, category } = page;

  if (id in SCREEN_CATEGORIES) {
    return {
      id,
      section: "screens",
      category: SCREEN_CATEGORIES[id]!,
    };
  }

  if (group === "Blocks" || id in BLOCK_CATEGORIES) {
    return {
      id,
      section: "blocks",
      category: BLOCK_CATEGORIES[id] ?? "Marketing",
    };
  }

  if (HARDWARE_AUDIO_IDS.has(id)) {
    return {
      id,
      section: "instruments",
      category: "Hardware & Audio",
    };
  }

  if (group === "Agents") {
    return {
      id,
      section: "instruments",
      category: "AI & Agents",
    };
  }

  if (SURFACES_MOTION_IDS.has(id)) {
    return {
      id,
      section: "instruments",
      category: "Surfaces & Motion",
    };
  }

  return {
    id,
    section: "components",
    category: category ?? ((group && GROUP_TO_COMPONENT_CATEGORY[group]) || "Layout"),
  };
}

/** Returns ordered category groups for a single catalog section, optionally filtered to saved items. */
export function catalogSectionGroups(
  section: CatalogSection,
  list: PageEntry[] = pages,
  opts?: { savedIds?: Set<string>; savedOnly?: boolean },
): CatalogGroup[] {
  const savedOnly = opts?.savedOnly ?? false;
  const savedIds = opts?.savedIds;
  const buckets = new Map<string, PageEntry[]>();

  for (const page of list) {
    if (!isCatalogPage(page)) continue;
    const meta = itemMeta(page);
    if (meta.section !== section) continue;
    if (savedOnly && !savedIds?.has(page.id)) continue;

    let items = buckets.get(meta.category);
    if (!items) {
      items = [];
      buckets.set(meta.category, items);
    }
    items.push(page);
  }

  const orderedCategories = CATEGORY_ORDER[section];
  const groups: CatalogGroup[] = [];

  for (const category of orderedCategories) {
    const items = buckets.get(category);
    if (items && items.length > 0) {
      items.sort((a, b) => a.title.localeCompare(b.title, "en"));
      groups.push({ section, category, items });
      buckets.delete(category);
    }
  }

  for (const [category, items] of buckets) {
    if (items.length > 0) {
      items.sort((a, b) => a.title.localeCompare(b.title, "en"));
      groups.push({ section, category, items });
    }
  }

  return groups;
}

/** Counts total catalog items in each of the four library sections. */
export function sectionCounts(list: PageEntry[] = pages): Record<CatalogSection, number> {
  const counts: Record<CatalogSection, number> = {
    components: 0,
    blocks: 0,
    screens: 0,
    instruments: 0,
  };

  for (const page of list) {
    if (!isCatalogPage(page)) continue;
    counts[itemMeta(page).section]++;
  }

  return counts;
}
