/**
 * The gallery's search menu (search.tsx opens it): Matter UI's Command menu over the names list itself (part-index.ts).
 * It loads the first time someone searches.
 *
 * - Before you type: Recent (the last four pages, without the one you are on), then Components, Instruments, Blocks,
 *   Screens and Docs in the list's order, and last the two themes not in use. Outside a world, the worlds and the
 *   gallery's own pages stand before the themes.
 * - Typing gives matches only, best first, from the same search as the list (findParts), so the two answer alike,
 *   parts of other worlds included.
 * - The themes say what they will do from where you are, so the menu only offers a change, never the current state.
 */
import { useCallback, useMemo } from "react";
import { CommandMenu, type CommandGroup, type CommandItem } from "@/components/command-menu";
import { FileIcon, GlobeIcon, MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { useMaterial } from "@/motion";
import { HEADING_ICONS } from "./parts-list";
import { pages } from "./registry";
import { lastWorld, useCustomize, type ThemeChoice } from "./customize-state";
import { navigate, routeFromHref } from "./route";
import { findParts, partOrder, partSections, type PartItem, type PartMatch } from "./part-index";
import { recentVisits } from "./recent";
import type { Material } from "./look";

export default function SearchMenu({ open, onOpenChange, world }: { open: boolean; onOpenChange: (open: boolean) => void; world?: Material }) {
  const { shownTheme, setTheme, look } = useCustomize();
  /* Inside a world the menu finds that world's parts and opens them there; outside, the world the home wall is drawn in. */
  const material = world ?? lastWorld() ?? look.material;

  const themes: [ThemeChoice, string, CommandItem["icon"]][] = [
    ["light", "Light theme", <SunIcon />],
    ["dark", "Dark theme", <MoonIcon />],
    ["system", "System theme", <MonitorIcon />],
  ];
  const actions = themes.filter(([t]) => t !== shownTheme).map(([t, label, icon]) => ({ id: `do:theme-${t}`, label, icon }));

  /* Matte starts each row with what it is: a part takes its group's icon, the one the list beside the page shows. */
  const marked = useMaterial() === "matte";
  const icon = (of: string | undefined) => {
    const Glyph = marked ? HEADING_ICONS[of as keyof typeof HEADING_ICONS] : undefined;
    return Glyph ? <Glyph /> : undefined;
  };
  const row = (part: PartItem & Partial<PartMatch>): CommandItem => ({ id: part.route, label: part.title, note: part.word, icon: icon(part.category ?? part.section) });

  /* The gallery's own pages, which no world's list holds. Inside a world only Docs, in the list, is offered. */
  const listed = new Set(partOrder(material).map((p) => p.id));
  const elsewhere = world
    ? []
    : [
        { id: "Worlds", heading: "Worlds", items: pages.filter((p) => p.world).map((p) => ({ id: p.id, label: p.title, icon: marked ? <GlobeIcon /> : undefined })) },
        { id: "site", heading: "Pages", items: pages.filter((p) => !p.group && !listed.has(p.id)).map((p) => ({ id: p.id, label: p.title, icon: marked ? <FileIcon /> : undefined })) },
      ];
  const theme: CommandGroup = { id: "theme", heading: "Theme", items: actions };

  const resting = useMemo<CommandGroup[]>(() => {
    if (!open) return [];
    const all = partOrder(material);
    const recent = recentVisits()
      .flatMap((id) => all.find((p) => p.id === id) ?? [])
      .slice(0, 4);
    return [
      { id: "recent", heading: "Recent", kind: "recent", items: recent.map((p) => ({ ...row(p), id: `recent:${p.route}` })) },
      ...partSections(material).map((s) => ({ id: s.id, heading: s.label, items: s.groups.flatMap((g) => g.items.map(row)) })),
      ...elsewhere,
      theme,
    ];
  }, [open, material, shownTheme, marked]);

  const groups = useCallback(
    (query: string): CommandGroup[] => {
      if (!query) return resting;
      const q = query.toLowerCase();
      const rest = [...elsewhere, theme].flatMap((g) => g.items.filter((item) => item.label.toLowerCase().includes(q)));
      return [{ id: "results", heading: "Results", hideHeading: true, items: [...findParts(material, query).map(row), ...rest] }];
    },
    [resting, material, shownTheme, marked],
  );

  const select = (item: CommandItem) => {
    const id = item.id.replace(/^recent:/, "");
    const theme = /^do:theme-(\w+)$/.exec(id)?.[1];
    if (theme) return setTheme(theme as ThemeChoice);
    const part = partOrder(material).find((p) => p.route === id);
    /* From a gallery page that is not the home page, a part with a page opens in the world the gallery picks for it. */
    if (part?.page && !world && !lastWorld() && routeFromHref(location.pathname) !== pages[0]?.id) navigate(part.id);
    else navigate(part?.route ?? id);
  };

  return <CommandMenu open={open} onOpenChange={onOpenChange} groups={groups} onSelect={select} placeholder={world ? "Search components, screens and blocks" : "Search pages and actions"} />;
}
