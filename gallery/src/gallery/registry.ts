/** Pages register themselves: any src/gallery/pages/*.tsx exporting `meta` and a default component. */
import { lazy, type ComponentType } from "react";
import type { PageGroup, PageMeta } from "./kit";
import { MATERIALS, type Material, type MaterialInfo } from "./look";

/* The nav needs every page's meta at once, but not every page's code. So meta comes
   from a tiny module holding only `export const meta` (the page-meta plugin in
   vite.config.ts), and each component loads on demand as its own chunk. */
const metas = import.meta.glob<PageMeta>("./pages/*.tsx", { eager: true, query: "?page-meta", import: "meta" });
const loaders = import.meta.glob<{ default: ComponentType }>("./pages/*.tsx");

export type PageEntry = PageMeta & { Component: ComponentType; preload: () => Promise<unknown> };

export type WallEntry = PageEntry | (Pick<PageEntry, "id" | "title" | "lede" | "Component"> & { study: true });

export const pages: PageEntry[] = Object.entries(metas)
  .map(([file, meta]) => {
    const load = () =>
      loaders[file]!().then((m) => {
        if (!m.default) throw new Error(`${file}: no default export. A page exports its meta and a default component.`);
        return m;
      });
    return { ...meta, Component: lazy(load), preload: load };
  })
  .sort((a, b) => a.order - b.order);

/**
 * The worlds that have a page, in the materials' order (proposals/worlds.md): the way in, in the order the header and the foot offer them. Empty until the world pages exist.
 */
export const worlds: (MaterialInfo & { page: PageEntry })[] = MATERIALS.flatMap((m) => {
  const page = pages.find((p) => p.world === m.id);
  return page ? [{ ...m, page }] : [];
});

/** Whether a page belongs in a world: every page does unless its meta.worlds leaves that world out. */
export const inWorld = (page: Pick<PageMeta, "worlds">, material: Material): boolean => !page.worlds || page.worlds.includes(material);
/** The world a page shows in for someone in `here`: that one wherever the page exists there, else Depth, else its first. */
export const worldFor = (page: Pick<PageMeta, "worlds">, here: Material): Material =>
  inWorld(page, here) ? here : inWorld(page, "flat") ? "flat" : page.worlds![0]!;
/** The parts that exist in one world alone, in names-list order, for its Only here section. */
export const onlyIn = (material: Material): PageEntry[] => pages.filter((p) => p.worlds?.length === 1 && p.worlds[0] === material);

let settling: Promise<void> | undefined;

/**
 * Resolves once the visit has settled: the window has loaded, the browser is idle, the fonts are in (the swap into
 * Geist is the page's largest paint, and must not share the line) and a second has passed. What the first paint does
 * not need waits for this.
 */
export function settled(): Promise<void> {
  return (settling ??= new Promise((resolve) => {
    const run = () => void document.fonts.ready.then(() => setTimeout(resolve, 1000));
    const idle = () => (typeof requestIdleCallback === "function" ? requestIdleCallback(run, { timeout: 10_000 }) : setTimeout(run, 1500)); // Safari has no requestIdleCallback
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  }));
}

const prefetched = new Set<string>();

/** Whether background chunk warming is appropriate on the current connection. */
export function canPrefetch(): boolean {
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !(net?.saveData || /2g/.test(net?.effectiveType ?? ""));
}

/**
 * Warm a single page's chunk on hover, focus or viewport intent, respecting Save-Data and 2G connections.
 * Never downloads the rest of the gallery in the background while the visitor sits idle.
 */
export function prefetchPage(page: Pick<PageEntry, "id" | "preload">): void {
  if (!canPrefetch() || prefetched.has(page.id)) return;
  prefetched.add(page.id);
  void page.preload().catch(() => {
    prefetched.delete(page.id);
  });
}

/** Pages in names-list order, split into runs that share a group. A run with no group has no heading. */
export function pageRuns(list: PageEntry[] = pages): { group?: PageGroup; pages: PageEntry[] }[] {
  const runs: { group?: PageGroup; pages: PageEntry[] }[] = [];
  for (const p of list) {
    const last = runs[runs.length - 1];
    if (last && last.group === p.group) last.pages.push(p);
    else runs.push({ group: p.group, pages: [p] });
  }
  return runs;
}
