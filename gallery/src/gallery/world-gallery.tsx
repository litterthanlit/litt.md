/**
 * A world's gallery view (#<world>/components). Depth (the flat material) shows the whole collection in its searchable
 * catalog (depth-catalog.tsx). Every other world leads with its set and a row of jump links to each shelf: every
 * component in the world, live, as the overview's wall draws them (wall-tile.tsx), the world's set first, then the
 * remaining groups in the gallery's order (PAGE_GROUPS) deduplicated so each component appears once. A tile's name
 * opens its page in the world and its viewer (viewer.tsx) steps through the view. Nothing here links out of the
 * world (plans/019). Above the groups sits the discovery row (discovery.tsx): Search, a category, the interactions,
 * Recently added, Saved and Random. A filter keeps the sections and the two-column masonry, hides the sections and
 * tiles that do not pass, and is written to the address.
 */
import { useId, useMemo } from "react";
import { isCoreComponent } from "./catalog";
import { DepthCatalog } from "./depth-catalog";
import { Toaster } from "@/components/toast";
import { DiscoveryBar, NoMatches, openRandom, useDiscovery } from "./discovery";
import { materialOf, MATERIALS, type Material } from "./look";
import { HomeLead, HomeTile } from "./home-tile";
import { shelvesOf } from "./play-object/takes";
import { ViewerHost, openViewer } from "./viewer";
import { routeHref } from "./route";

const JUMP =
  "flex min-h-7 items-center gap-2 rounded-control px-3 py-1 text-small text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function WorldGallery({ material }: { material: Material }) {
  if (material === "flat") return <DepthCatalog />;
  return <GroupedGallery material={material} />;
}

/* The wall opens with the home page's own parts, in its order; the rest follow shelf by shelf. */
const FIRST = ["button", "switch", "slider", "segmented", "input", "select", "checkbox", "tabs", "progress", "number-field", "menu"];
const WORLD =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center rounded-control px-1.5 text-small sm:px-3 font-title whitespace-nowrap select-none " +
  "[-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus ";

function GroupedGallery({ material }: { material: Material }) {
  const world = materialOf(material);
  const list = useMemo(() => {
    const all = shelvesOf(material).flatMap((s) => s.pages).filter(isCoreComponent);
    const first = FIRST.flatMap((id) => all.find((p) => p.id === id) ?? []);
    return [...first, ...all.filter((p) => !FIRST.includes(p.id))];
  }, [material]);
  const id = useId();
  return (
    <article aria-labelledby={`${id}-title`} className="grid gap-6 pb-24">
      <h1 id={`${id}-title`} tabIndex={-1} className="pt-6 text-h1 text-balance text-fg outline-none">
        Every component in {world.name}
      </h1>
      <nav aria-label="World" className="-mx-gutter flex gap-0 overflow-x-auto px-gutter sm:-ml-[calc(var(--spacing)*3+var(--gutter,0px))] sm:gap-1">
        {MATERIALS.map((m) => (
          <a key={m.id} href={routeHref(`${m.id}/components`)} aria-current={m.id === material ? "page" : undefined}
            className={WORLD + (m.id === material ? "bg-surface-2 text-fg underline underline-offset-4" : "text-fg-muted hover:text-fg")}>
            {m.name}
          </a>
        ))}
      </nav>
      <Toaster>
        <ul aria-label={`Every component in ${world.name}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <li className="grid min-w-0 sm:col-span-2 xl:row-span-2">
            <HomeLead world={material} href={routeHref(material)} />
          </li>
          {list.map((p) => (
            <li key={p.id} className="grid min-w-0">
              <HomeTile fit page={p} href={routeHref(`${material}/${p.id}`)} />
            </li>
          ))}
        </ul>
      </Toaster>
    </article>
  );
}
