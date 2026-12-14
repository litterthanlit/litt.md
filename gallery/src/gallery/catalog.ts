/**
 * Catalog metadata for Matter UI's 4-layer library architecture:
 * Components -> Blocks -> Screens -> Special Components.
 *
 * Pure TypeScript (no JSX), safe to import from navigation, sidebar, and directory pages.
 */
import { pages, type PageEntry } from "./registry";

export type CatalogSection = "components" | "blocks" | "screens" | "special";
export type CatalogTier = "free" | "pro";

export type CatalogItemMeta = {
  id: string;
  section: CatalogSection;
  category: string;
  tier: CatalogTier;
  badge?: "new";
};

export type CatalogGroup = {
  section: CatalogSection;
  category: string;
  items: PageEntry[];
};

export const SECTION_ORDER: readonly CatalogSection[] = ["components", "blocks", "screens", "special"];

export const SECTION_LABELS: Record<CatalogSection, string> = {
  components: "Components",
  blocks: "Blocks",
  screens: "Screens",
  special: "Special Components",
};

const CATEGORY_ORDER: Record<CatalogSection, readonly string[]> = {
  components: [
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
  special: ["AI & Agents", "Hardware & Audio", "Surfaces & Motion"],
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

const FREE_BLOCKS = new Set(["sign-in", "activity"]);

const FREE_AGENT_SPECIALS = new Set(["code-block", "message", "thinking", "tool-call"]);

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
  "magnetic-button",
  "gradient-keys",
  "hold-confirm",
  "slide-confirm",
  "toast-stack",
  "kudos",
  "reaction-bar",
  "poll",
  "streak",
  "goal-ring",
  "reading-progress",
  "subscribe-pill",
  "deploy-status",
  "env-switch",
  "release-rail",
  "plan-card",
  "copy-button",
]);

const FREE_SURFACES_MOTION = new Set(["copy-button", "hold-confirm", "toast-stack"]);

const PRO_COMPONENTS = new Set([
  "table",
  "table-filter",
  "chart",
  "cohort-grid",
  "funnel",
  "heatmap",
  "range-chart",
  "spread",
  "rule-builder",
  "inspector",
  "color-picker",
  "date-picker",
  "combobox",
  "command-menu",
  "lightbox",
]);

const NEW_ITEMS = new Set([
  "agent-workspace",
  "press-agent-workspace",
  "device-agent-workspace",
  "flat-analytics",
  "flat-settings",
  "agent-swarm",
  "checkpoint-rewind",
  "gradient-keys",
  "dither-card",
  "spotlight-card",
]);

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

/** Whether a registry page belongs in the component/block/screen/special catalog (excludes worlds and wall pages). */
function isCatalogPage(page: Pick<PageEntry, "group" | "world" | "wall">): boolean {
  return Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall);
}

/** Maps any catalog page to its section, subcategory, tier, and optional badge. */
export function itemMeta(page: Pick<PageEntry, "id" | "group" | "block" | "worlds">): CatalogItemMeta {
  const { id, group } = page;
  const badge: "new" | undefined = NEW_ITEMS.has(id) ? "new" : undefined;

  if (id in SCREEN_CATEGORIES) {
    return {
      id,
      section: "screens",
      category: SCREEN_CATEGORIES[id]!,
      tier: "pro",
      ...(badge ? { badge } : {}),
    };
  }

  if (group === "Blocks" || id in BLOCK_CATEGORIES) {
    return {
      id,
      section: "blocks",
      category: BLOCK_CATEGORIES[id] ?? "Marketing",
      tier: FREE_BLOCKS.has(id) ? "free" : "pro",
      ...(badge ? { badge } : {}),
    };
  }

  if (HARDWARE_AUDIO_IDS.has(id)) {
    return {
      id,
      section: "special",
      category: "Hardware & Audio",
      tier: "pro",
      ...(badge ? { badge } : {}),
    };
  }

  if (group === "Agents") {
    return {
      id,
      section: "special",
      category: "AI & Agents",
      tier: FREE_AGENT_SPECIALS.has(id) ? "free" : "pro",
      ...(badge ? { badge } : {}),
    };
  }

  if (SURFACES_MOTION_IDS.has(id)) {
    return {
      id,
      section: "special",
      category: "Surfaces & Motion",
      tier: FREE_SURFACES_MOTION.has(id) ? "free" : "pro",
      ...(badge ? { badge } : {}),
    };
  }

  return {
    id,
    section: "components",
    category: (group && GROUP_TO_COMPONENT_CATEGORY[group]) || "Layout",
    tier: PRO_COMPONENTS.has(id) ? "pro" : "free",
    ...(badge ? { badge } : {}),
  };
}

/** Returns ordered category groups for a single catalog section, optionally filtered by tier or saved items. */
export function catalogSectionGroups(
  section: CatalogSection,
  list: PageEntry[] = pages,
  opts?: { tier?: "all" | CatalogTier; savedIds?: Set<string>; savedOnly?: boolean },
): CatalogGroup[] {
  const tierFilter = opts?.tier ?? "all";
  const savedOnly = opts?.savedOnly ?? false;
  const savedIds = opts?.savedIds;
  const buckets = new Map<string, PageEntry[]>();

  for (const page of list) {
    if (!isCatalogPage(page)) continue;
    const meta = itemMeta(page);
    if (meta.section !== section) continue;
    if (tierFilter !== "all" && meta.tier !== tierFilter) continue;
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
    special: 0,
  };

  for (const page of list) {
    if (!isCatalogPage(page)) continue;
    counts[itemMeta(page).section]++;
  }

  return counts;
}
