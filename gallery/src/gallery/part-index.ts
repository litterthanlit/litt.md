/**
 * Every part of a world, by section and group, in the one order that the names list (parts-list.tsx), ⌘K
 * (search-menu.tsx), the breadcrumb and Previous and Next (page-frame.tsx) share, so they never disagree; and the one
 * search over it (findParts).
 */
import { COMPONENT_GROUPS, componentGroup, DEPTH_STUDIES, isCoreComponent, itemMeta, type CatalogSection } from "./catalog";
import { materialOf, type Material } from "./look";
import { inWorld, pages, type PageEntry } from "./registry";
import { MISSPELT, SYNONYMS } from "./synonyms";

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

const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, "en");

/** Builds (and caches) the five sections (Components, Instruments, Blocks, Screens, Docs) for a world. */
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

  const worldPages = pages
    .filter((page) => Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall && inWorld(page, material)))
    .sort(byTitle);

  const toItem = (page: PageEntry, section: PartSectionId, sectionLabel: string, category?: string): PartItem => ({
    id: page.id,
    title: page.title,
    route: `${material}/${page.id}`,
    section,
    sectionLabel,
    category,
    page,
  });

  const inSection = (page: PageEntry): CatalogSection => itemMeta(page).section;
  const built = (section: CatalogSection) => section === "blocks" || section === "screens";
  const core = worldPages.filter((p) => isCoreComponent(p) && !built(inSection(p)));

  const componentGroups: PartGroup[] = [
    ...COMPONENT_GROUPS.map((category) => ({
      category,
      items: core.filter((p) => componentGroup(p) === category).map((p) => toItem(p, "components", "Components", category)),
    })).filter((g) => g.items.length),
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
  ];

  /* Instruments, Blocks and Screens are short: one heading each. */
  const one = (id: PartSectionId, label: string, list: PageEntry[]): PartSection => ({
    id,
    label,
    groups: list.length ? [{ items: list.map((p) => toItem(p, id, label)) }] : [],
    total: list.length,
  });

  const raw: PartSection[] = [
    {
      id: "components",
      label: "Components",
      groups: componentGroups,
      total: componentGroups.reduce((n, g) => n + g.items.length, 0),
    },
    one("instruments", "Instruments", worldPages.filter((p) => !isCoreComponent(p) && !built(inSection(p)))),
    one("blocks", "Blocks", worldPages.filter((p) => inSection(p) === "blocks")),
    one("screens", "Screens", worldPages.filter((p) => inSection(p) === "screens")),
    { id: "docs", label: "Docs", groups: [{ items: docsItems }], total: docsItems.length },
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

/** The apps that fill the window in a world, with no header, list or foot around them (world-site.tsx). */
export const fullScreenApp = (material: Material, id: string) =>
  (id === "agent-workspace" && (material === "flat" || material === "press" || material === "device")) || (id === "dashboard" && material === "flat");

/** The parts either side of one in the whole list, first part to last. Docs pages step among themselves, and a
    full-screen app, which has no foot to step on from, is passed over. */
export function neighbours(material: Material, id: string): { prev?: PartItem; next?: PartItem } {
  const all = partOrder(material);
  const here = all.find((item) => item.id === id);
  if (!here) return {};
  const run = all.filter((item) => item === here || ((item.section === "docs") === (here.section === "docs") && !fullScreenApp(material, item.id)));
  const at = run.indexOf(here);
  return { prev: run[at - 1], next: run[at + 1] };
}

/* ---------------------------------------------------------------- search */

/* Where a part this world lacks is opened: the gallery's own world first. */
const ELSEWHERE: readonly Material[] = ["matte", "flat", "press", "device", "plain", "rack", "heat"];

/** The world that has a part `material` lacks, to point at from "Not in Heat"; undefined when none does. */
export const partElsewhere = (material: Material, id: string): PartItem | undefined => partsElsewhere(material).find((p) => p.id === id);

const elsewhereCache = new Map<Material, PartItem[]>();
/**
 * The parts other worlds have and this one does not, each once, in the world it opens in. The first call reads every
 * world's list, so the names list makes it while the page is idle and the first letter typed does not wait for it.
 */
export function partsElsewhere(material: Material): PartItem[] {
  const cached = elsewhereCache.get(material);
  if (cached) return cached;
  const seen = new Set(partOrder(material).map((p) => p.id));
  const result = ELSEWHERE.filter((m) => m !== material).flatMap((m) =>
    partOrder(m).filter((p) => {
      if (p.section === "docs" || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    }),
  );
  elsewhereCache.set(material, result);
  return result;
}

export type PartMatch = PartItem & {
  /** The other name that found it, or the world that has it, shown in grey on the row. Absent when the title explains the match. */
  word?: string;
};

/* "é" is typed for "e" often enough. */
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const wordsOf = (text: string) => fold(text).split(/[^a-z0-9]+/).filter(Boolean);
/* "menus" is Menu and "step" is Steps: a title and a query are read without their last s. */
const single = (text: string) => wordsOf(text).join(" ").replace(/s$/, "");

/** Whether two words differ by one letter: one wrong, missing, extra, or two neighbours swapped. */
function oneLetterOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.slice(i) === long.slice(i + 1);
}

/**
 * The parts that answer to a query, best first. The names list, the phone's sheet and ⌘K all ask here.
 * In order: the title is it, or its plural, with or without its spaces; the title starts with it; a word of the title
 * does (several words in any order); another name (synonyms.ts); the title holds it. Only when none of those find
 * anything, one letter wrong in a word of five letters or more, a whole title first. A group's name lists its group,
 * after everything else. A part only another world has is found when this world has no answer of its own, or when it
 * is named whole, and its row says the world, where it opens.
 */
export function findParts(material: Material, query: string): PartMatch[] {
  const trimmed = fold(query).trim().replace(/\s+/g, " ");
  const q = MISSPELT[trimmed] ?? trimmed;
  const typed = wordsOf(q);
  if (!typed.length) return [];
  const others = (id: string) =>
    SYNONYMS.flatMap(([names, ids]) => {
      const rank = (ids as readonly string[]).indexOf(id);
      return rank < 0 ? [] : names.map((name) => ({ name, rank }));
    });

  type Found = { item: PartItem; score: number; word?: string };
  const joined = (text: string) => single(text).replace(/ /g, "");

  const direct = (items: PartItem[]) => {
    const found: Found[] = [];
    for (const item of items) {
      const title = item.title.toLowerCase();
      const own = wordsOf(title);
      if (joined(title) === joined(q)) found.push({ item, score: -1 });
      else if (title.startsWith(q) || (typed.length === 1 && wordsOf(title).join("").startsWith(typed[0]!))) found.push({ item, score: 0 });
      else if (typed.every((t) => own.some((w) => w.startsWith(t)))) found.push({ item, score: 100 });
      else {
        let best: { score: number; word: string } | undefined;
        for (const { name, rank } of others(item.id)) {
          const parts = wordsOf(name);
          /* Two letters are too few to guess another name from, unless they are the whole of it. */
          const kind =
            name === q ? 0
            : q.length >= 3 && name.startsWith(q) ? 1
            : typed.length > 1 && typed.every((t) => [...parts, ...own].some((w) => w.startsWith(t))) ? 2
            : -1;
          if (kind < 0) continue;
          const score = 200 + kind * 10 + rank;
          if (!best || score < best.score) best = { score, word: name };
        }
        if (best) found.push({ item, ...best });
        else if (title.includes(q)) found.push({ item, score: 300 });
      }
    }
    return found;
  };

  const near = (items: PartItem[]) => {
    const close = (typedWord: string, word: string) =>
      word.startsWith(typedWord) || (typedWord.length >= 5 && oneLetterOff(typedWord, word));
    const found: Found[] = [];
    for (const item of items) {
      const own = wordsOf(item.title);
      if (typed.every((t) => own.some((w) => close(t, w)))) {
        found.push({ item, score: q.length >= 5 && oneLetterOff(q, fold(item.title)) ? 390 : 400 });
        continue;
      }
      const other = others(item.id).find(({ name }) => typed.every((t) => wordsOf(name).some((w) => close(t, w))));
      if (other) found.push({ item, score: 410 + other.rank, word: other.name });
    }
    return found;
  };

  const all = partOrder(material);
  const away = partsElsewhere(material);
  const worldOf = (item: PartItem) => materialOf(item.route.split("/")[0] as Material).name;
  const abroad = (hits: Found[]) => hits.map((hit): Found => ({ ...hit, word: worldOf(hit.item) }));
  const here = direct(all);
  /* With an answer at home, a half-typed word must not fill the list from elsewhere: only a part named whole joins it. */
  let found = [...here, ...abroad(direct(away).filter((hit) => !here.length || hit.score < 0))];
  if (!found.length) found = [...near(all), ...abroad(near(away))];

  /* A group's own name, whole or three letters of it, lists what is under it. */
  const named = (group: string) => {
    const name = wordsOf(group).join(" ");
    return name === typed.join(" ") || single(name) === single(q) || (q.length >= 3 && name.startsWith(q));
  };
  for (const section of partSections(material)) {
    for (const group of section.groups) {
      const label = group.category ?? section.label;
      if (section.id === "docs" || !named(label)) continue;
      for (const item of group.items) {
        if (!found.some((f) => f.item === item)) found.push({ item, score: 500, word: label.toLowerCase() });
      }
    }
  }

  /* Ties keep the list's order. */
  const hits = found.sort((a, b) => a.score - b.score).map(({ item, word }): PartMatch => (word ? { ...item, word } : item));
  /* Two parts can share a title across kinds (Depth's Context meter and its study), and matches have no heading to tell
     them apart. */
  return hits.map((hit) =>
    !hit.word && hit.route.includes("/study/") && hits.some((o) => o !== hit && o.title === hit.title) ? { ...hit, word: "study" } : hit,
  );
}
