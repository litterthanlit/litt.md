/**
 * The gallery's search menu (search.tsx opens it): Matter UI's Command menu over every component in the names list's groups,
 * then the site's own pages and a few of the Customize choices as actions. It loads the first time someone searches.
 *
 * - With a `world`, it lists only that world's components and opens each in that world (the discovery toolbar's search).
 * - A page's row is its title, so it matches what people call a component; picking it opens the page by its hash.
 * - The actions say what they will do from where you are ("Turn fun mode on", "Dark theme"), so the list only offers
 *   a change, never the current state.
 */
import { CommandMenu, type CommandGroup, type CommandItem } from "@/components/command-menu";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { PAGE_GROUPS } from "./kit";
import { pages } from "./registry";
import { isScreen } from "./sections";
import { useCustomize, type ThemeChoice } from "./customize-state";
import { inWorld } from "./registry";
import { navigate, routeFromHref } from "./route";
import type { Material } from "./look";

type Action = { id: string; label: string; icon?: CommandItem["icon"]; run: () => void };

export default function SearchMenu({ open, onOpenChange, world }: { open: boolean; onOpenChange: (open: boolean) => void; world?: Material }) {
  const { shownTheme, setTheme, look } = useCustomize();
  /* Inside a world the menu finds that world's components and opens them there, and leaves the site's own pages out. */
  const material = world ?? look.material;

  const themes: [ThemeChoice, string, CommandItem["icon"]][] = [
    ["light", "Light theme", <SunIcon />],
    ["dark", "Dark theme", <MoonIcon />],
    ["system", "System theme", <MonitorIcon />],
  ];
  const actions: Action[] = [
    ...themes.filter(([t]) => t !== shownTheme).map(([t, label, icon]) => ({ id: `do:theme-${t}`, label, icon, run: () => setTheme(t) })),
  ];

  const toItem = (p: (typeof pages)[number]): CommandItem => ({ id: p.id, label: p.title });
  const explicitCategories = [...new Set(pages.map((p) => p.category).filter((c): c is string => Boolean(c)))];
  const groupNames = [
    ...(!world ? ["Worlds"] : []),
    ...explicitCategories,
    ...PAGE_GROUPS.filter((g) => g !== "Worlds" && (!world || g !== "Blocks") && !explicitCategories.includes(g)),
  ];
  /* Components first, since they are what people come to find; the site's own pages and the actions after them. */
  const listed = (g: string) => pages.filter((p) => (p.category ?? p.group) === g && !(world && p.world) && inWorld(p, material));
  const groups: CommandGroup[] = [
    /* The "Blocks" page group holds both sides of the rule (sections.ts); search names them apart. */
    ...groupNames.flatMap((g) =>
      g === "Blocks"
        ? [
            { id: "Screens", heading: "Screens", items: listed(g).filter((p) => isScreen(p.id)).map(toItem) },
            { id: "Blocks", heading: "Blocks", items: listed(g).filter((p) => !isScreen(p.id)).map(toItem) },
          ]
        : [{ id: g, heading: g, items: listed(g).map(toItem) }],
    ),
    ...(world ? [] : [{ id: "site", heading: "Pages", items: pages.filter((p) => !p.group).map(toItem) }]),
    { id: "actions", heading: "Customize", items: actions.map(({ id, label, icon }) => ({ id, label, icon })) },
  ];

  const select = (item: CommandItem) => {
    const action = actions.find((a) => a.id === item.id);
    if (action) action.run();
    else if (world) navigate(`${world}/${item.id}`);
    else {
      /* From the home page a part opens in the world the wall is drawn in. */
      const part = pages.find((p) => p.id === item.id && p.group && !p.world && inWorld(p, material));
      navigate(part && routeFromHref(location.pathname) === pages[0]?.id ? `${material}/${part.id}` : item.id);
    }
  };

  return <CommandMenu open={open} onOpenChange={onOpenChange} groups={groups} onSelect={select} placeholder={world ? "Search components" : "Search pages and actions"} />;
}
