/**
 * Every part of a world, by section and category, in the one order that the names list (parts-list.tsx), the breadcrumb
 * and Previous and Next (page-frame.tsx) share, so the three never disagree.
 */
import { catalogSectionGroups, DEPTH_STUDIES, isCoreComponent } from "./catalog";
import { materialOf, type Material } from "./look";
import { inWorld, pages, type PageEntry } from "./registry";

export type PartSectionId = "docs" | "components" | "instruments" | "blocks" | "screens";

export type PartItem = {
  /** Matches `currentId` passed by WorldSite/Shell ("about", "sound", "button", "depth-permission", "ai", ...). */
  id: string;
  title: string;
  route: string;
  section: PartSectionId;
  sectionLabel: string;
  category?: string;
  page?: PageEntry;
};

export type PartGroup = {
  category?: string;
  items: PartItem[];
};

export type PartSection = {
  id: PartSectionId;
  label: string;
  groups: PartGroup[];
  total: number;
};

const sectionCache = new Map<Material, PartSection[]>();
const orderCache = new Map<Material, PartItem[]>();

/** Builds (and caches) the five sections (Docs, Components, Instruments, Blocks, Screens) for a world. */
export function partSections(material: Material): PartSection[] {
  const cached = sectionCache.get(material);
  if (cached) return cached;

  const worldName = materialOf(material).name;

  const docsItems: PartItem[] = [
    { id: "about", title: `About ${worldName}`, route: `${material}/about`, section: "docs", sectionLabel: "Docs" },
    ...(material === "device"
      ? [{ id: "sound", title: "Sound", route: "device/sound", section: "docs" as const, sectionLabel: "Docs" }]
      : []),
    { id: "ai", title: "AI & MCP", route: "ai", section: "docs", sectionLabel: "Docs" },
    { id: "changelog", title: "Changelog", route: "changelog", section: "docs", sectionLabel: "Docs" },
  ];

  const worldPages = pages.filter((page) =>
    Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall && inWorld(page, material)),
  );

  const toItem = (page: PageEntry, section: PartSectionId, sectionLabel: string, category: string): PartItem => ({
    id: page.id,
    title: page.title,
    route: `${material}/${page.id}`,
    section,
    sectionLabel,
    category,
    page,
  });

  const componentGroups: PartGroup[] = [
    ...catalogSectionGroups("components", worldPages.filter(isCoreComponent)).map((g) => ({
      category: g.category,
      items: g.items.map((p) => toItem(p, "components", "Components", g.category)),
    })),
    ...(material === "flat" && DEPTH_STUDIES.length > 0
      ? [
          {
            category: "Interactive Studies",
            items: DEPTH_STUDIES.map((study) => ({
              id: `depth-${study.id}`,
              title: study.title,
              route: `flat/study/${study.id}`,
              section: "components" as const,
              sectionLabel: "Components",
              category: "Interactive Studies",
            })),
          },
        ]
      : []),
    ...catalogSectionGroups("instruments", worldPages.filter(isCoreComponent)).map((g) => ({
      category: g.category,
      items: g.items.map((p) => toItem(p, "components", "Components", g.category)),
    })),
  ];

  const instrumentGroups: PartGroup[] = catalogSectionGroups("instruments", worldPages.filter((p) => !isCoreComponent(p))).map((g) => ({
    category: g.category,
    items: g.items.map((p) => toItem(p, "instruments", "Instruments", g.category)),
  }));

  const blockGroups: PartGroup[] = catalogSectionGroups("blocks", worldPages).map((g) => ({
    category: g.category,
    items: g.items.map((p) => toItem(p, "blocks", "Blocks", g.category)),
  }));

  const screenGroups: PartGroup[] = catalogSectionGroups("screens", worldPages).map((g) => ({
    category: g.category,
    items: g.items.map((p) => toItem(p, "screens", "Screens", g.category)),
  }));

  const raw: PartSection[] = [
    { id: "docs", label: "Docs", groups: [{ items: docsItems }], total: docsItems.length },
    {
      id: "components",
      label: "Components",
      groups: componentGroups,
      total: componentGroups.reduce((n, g) => n + g.items.length, 0),
    },
    {
      id: "instruments",
      label: "Instruments",
      groups: instrumentGroups,
      total: instrumentGroups.reduce((n, g) => n + g.items.length, 0),
    },
    {
      id: "blocks",
      label: "Blocks",
      groups: blockGroups,
      total: blockGroups.reduce((n, g) => n + g.items.length, 0),
    },
    {
      id: "screens",
      label: "Screens",
      groups: screenGroups,
      total: screenGroups.reduce((n, g) => n + g.items.length, 0),
    },
  ];

  const result = raw.filter((s) => s.total > 0);
  sectionCache.set(material, result);
  return result;
}

/** Every part of a world in the order the names list shows them. */
export function partOrder(material: Material): PartItem[] {
  const cached = orderCache.get(material);
  if (cached) return cached;
  const result = partSections(material).flatMap((s) => s.groups.flatMap((g) => g.items));
  orderCache.set(material, result);
  return result;
}

/** The parts either side of one, inside its own group, so a step never leaves the kind of thing you were reading. */
export function neighbours(material: Material, id: string): { prev?: PartItem; next?: PartItem } {
  const all = partOrder(material);
  const here = all.find((item) => item.id === id);
  if (!here) return {};
  /* A group of one (Button) would be a dead end, so it walks its section instead. */
  const own = all.filter((item) => item.section === here.section && item.category === here.category);
  const group = own.length > 1 ? own : all.filter((item) => item.section === here.section);
  const at = group.indexOf(here);
  return { prev: group[at - 1], next: group[at + 1] };
}
