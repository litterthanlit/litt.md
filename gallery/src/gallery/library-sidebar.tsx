/**
 * Persistent library sidebar: quiet Docs links followed by the 4-layer catalog
 * (Components, Blocks, Screens, Instruments) scoped strictly to the active world.
 *
 * Renders as a sticky 240px left rail on lg+ (with hover previews via NavPreview) and a compact
 * "Browse library" trigger opening a native DialogSheet on < lg viewports.
 */
import { useCallback, useMemo, useState, type ReactElement } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { SidebarIcon, XIcon } from "@/components/icons";
import {
  catalogSectionGroups,
  DEPTH_STUDIES,
  SECTION_LABELS,
  SECTION_ORDER,
  type CatalogSection,
} from "./catalog";
import { materialOf, type Material } from "./look";
import { NavPreview } from "./nav-preview";
import { inWorld, pages, prefetchPage } from "./registry";
import { routeHref } from "./route";
import "./library-sidebar.css";

function sectionRoute(section: CatalogSection, material: Material): string {
  return section === "components" ? `${material}/components` : section;
}

const SECTION_LINK =
  "matter-target relative flex min-w-0 items-center justify-between gap-2 rounded-control px-2.5 text-left " +
  "text-small font-title text-fg select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] " +
  "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";

const LINK_BASE =
  "flex items-center justify-between gap-2 rounded-control px-2.5 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "in-[[data-material=plain]]:rounded-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";

const LINK_IDLE =
  "text-fg-subtle hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4";

const LINK_ACTIVE =
  "bg-block font-title text-fg shadow-(--block-lift) in-[[data-material=flat],[data-material=matte]]:bg-surface-2 in-[[data-material=flat],[data-material=matte]]:shadow-none " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline in-[[data-material=plain]]:underline-offset-4 in-[[data-material=plain]]:shadow-none forced-colors:border";

const FLAT_SHEET =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px]";

function SidebarContent({
  currentId,
  material,
  touch = false,
  onPick,
}: {
  currentId?: string;
  material: Material;
  touch?: boolean;
  onPick?: () => void;
}): ReactElement {
  const docsLinks = useMemo(() => {
    const items: { label: string; route: string }[] = [
      { label: `About ${materialOf(material).name}`, route: `${material}/about` },
      { label: "AI & MCP", route: "ai" },
      { label: "Changelog", route: "changelog" },
    ];
    if (material === "device") {
      items.push({ label: "Sound", route: "device/sound" });
    }
    return items;
  }, [material]);

  const worldPages = useMemo(
    () =>
      pages.filter((page) =>
        Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall && inWorld(page, material)),
      ),
    [material],
  );

  const depthStudies = material === "flat" ? DEPTH_STUDIES : [];

  const sections = useMemo(
    () =>
      SECTION_ORDER.map((section) => {
        const groups = catalogSectionGroups(section, worldPages);
        const studiesCount = section === "instruments" ? depthStudies.length : 0;
        const total = groups.reduce((acc, g) => acc + g.items.length, 0) + studiesCount;
        return { section, label: SECTION_LABELS[section], groups, total };
      }),
    [worldPages, depthStudies.length],
  );

  const prefix = touch ? "m-" : "";
  const rowSize = touch ? "min-h-11 " : "h-8 pointer-coarse:min-h-11 ";
  const docsHeadingId = `lib-docs-${prefix}heading`;

  return (
    <div className="grid content-start gap-1">
      {/* Quiet top Docs group */}
      <div role="group" aria-labelledby={docsHeadingId} className="grid gap-1 pt-1 pb-3">
        <p id={docsHeadingId} className="px-2.5 pb-0.5 text-small font-title text-fg">
          Docs
        </p>
        <ul className="grid gap-0.5">
          {docsLinks.map((item) => (
            <li key={item.route}>
              <a href={routeHref(item.route)} onClick={onPick} className={LINK_BASE + rowSize + LINK_IDLE}>
                <span className="min-w-0 truncate">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* 4 library sections */}
      {sections.map(({ section, label, groups, total }) => {
        if (total === 0) return null;
        return (
          <div
            key={section}
            className="grid gap-2.5 border-t border-line py-3 in-[[data-material=flat],[data-material=matte]]:border-t-0"
          >
            <a
              href={routeHref(sectionRoute(section, material))}
              onClick={onPick}
              className={SECTION_LINK + (touch ? "min-h-11" : "h-8 pointer-coarse:min-h-11")}
            >
              <span className="truncate">{label}</span>
              <span className="shrink-0 text-caption font-normal text-fg-subtle tabular-nums">{total}</span>
            </a>

            <div className="grid gap-3">
              {section === "instruments" && depthStudies.length > 0 && (
                <div
                  role="group"
                  aria-labelledby={`lib-cat-${prefix}instruments-interactive-studies`}
                  className="grid gap-0.5"
                >
                  <p className="flex items-baseline justify-between px-2.5 pb-1 text-caption">
                    <span
                      id={`lib-cat-${prefix}instruments-interactive-studies`}
                      className="font-normal text-fg-muted"
                    >
                      Interactive Studies
                    </span>
                    <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">
                      {depthStudies.length}
                    </span>
                  </p>
                  <ul className="grid gap-0.5">
                    {depthStudies.map((study) => {
                      const studyKey = `depth-${study.id}`;
                      const active = currentId === studyKey;
                      return (
                        <li key={studyKey}>
                          <a
                            href={routeHref(`flat/study/${study.id}`)}
                            aria-current={active ? "page" : undefined}
                            onClick={onPick}
                            className={LINK_BASE + rowSize + (active ? LINK_ACTIVE : LINK_IDLE)}
                          >
                            <span className="min-w-0 truncate">{study.title}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {groups.map((group) => {
                const headingId = `lib-cat-${prefix}${section}-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                return (
                  <div key={group.category} role="group" aria-labelledby={headingId} className="grid gap-0.5">
                    <p className="flex items-baseline justify-between px-2.5 pb-1 text-caption">
                      <span id={headingId} className="font-normal text-fg-muted">
                        {group.category}
                      </span>
                      <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">
                        {group.items.length}
                      </span>
                    </p>
                    <ul className="grid gap-0.5">
                      {group.items.map((page) => {
                        const active = page.id === currentId;
                        return (
                          <li key={page.id}>
                            <a
                              href={routeHref(`${material}/${page.id}`)}
                              aria-current={active ? "page" : undefined}
                              data-preview={touch ? undefined : page.id}
                              onPointerEnter={() => prefetchPage(page)}
                              onFocus={() => prefetchPage(page)}
                              onClick={onPick}
                              className={LINK_BASE + rowSize + (active ? LINK_ACTIVE : LINK_IDLE)}
                            >
                              <span className="min-w-0 truncate">{page.title}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LibrarySidebar({
  currentId,
  material,
}: {
  currentId?: string;
  material: Material;
}): ReactElement {
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <aside aria-label="Library navigation" className="min-w-0">
      {/* Compact mobile/tablet trigger (< lg) */}
      <div className="flex items-center pb-4 lg:hidden">
        <RadixDialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
          <RadixDialog.Trigger asChild>
            <Button size="sm" variant="secondary" icon={<SidebarIcon />}>
              Browse library
            </Button>
          </RadixDialog.Trigger>
          <DialogSheet open={sheetOpen} onDismiss={closeSheet} described={false} className={FLAT_SHEET}>
            <div style={{ gridArea: "head" }} className="px-4 pt-5 pb-2">
              <RadixDialog.Title className="text-body font-title text-fg">Library</RadixDialog.Title>
            </div>
            <div style={{ gridArea: "close" }} className="px-3 pt-4 pb-2">
              <RadixDialog.Close asChild>
                <Button iconOnly size="sm" variant="ghost" aria-label="Close">
                  <XIcon />
                </Button>
              </RadixDialog.Close>
            </div>
            <div
              style={{ gridArea: "body" }}
              className="overflow-y-auto overscroll-contain px-4 pt-1 pb-(--sheet-foot)"
            >
              <SidebarContent currentId={currentId} material={material} touch onPick={closeSheet} />
            </div>
          </DialogSheet>
        </RadixDialog.Root>
      </div>

      {/* Persistent sticky desktop rail (lg+) */}
      <nav aria-label="Library" className="hidden lg:block">
        <NavPreview className="h-full">
          <div className="library-sidebar-scroll sticky top-6 max-h-[calc(100svh-3rem)] overflow-y-auto overscroll-contain pr-2 pb-12">
            <SidebarContent currentId={currentId} material={material} />
          </div>
        </NavPreview>
      </nav>
    </aside>
  );
}
