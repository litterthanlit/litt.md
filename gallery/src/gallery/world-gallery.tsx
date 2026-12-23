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
import { materialOf, type Material } from "./look";
import { shelvesOf } from "./play-object/takes";
import { ViewerHost, openViewer } from "./viewer";
import { routeHref } from "./route";
import { TALL, WallTile } from "./wall-tile";

const JUMP =
  "flex min-h-7 items-center gap-2 rounded-control px-3 py-1 text-small text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function WorldGallery({ material }: { material: Material }) {
  if (material === "flat") return <DepthCatalog />;
  return <GroupedGallery material={material} />;
}

function GroupedGallery({ material }: { material: Material }) {
  const world = materialOf(material);
  const everything = useMemo(
    () => shelvesOf(material).map((s) => ({ ...s, pages: s.pages.filter(isCoreComponent) })).filter((s) => s.pages.length),
    [material],
  );
  const id = useId();
  const discovery = useDiscovery(everything.flatMap((s) => s.pages));
  const shelves = useMemo(
    () => everything.map((s) => ({ ...s, pages: discovery.pass(s.pages) })).filter((s) => s.pages.length),
    [everything, discovery.pass],
  );
  const all = shelves.flatMap((s) => s.pages);
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
  const sectionId = (k: number) => `${id}-group-${k}`;
  const titleId = (k: number) => `${id}-group-${k}-title`;
  return (
    <article aria-labelledby={`${id}-title`} className="grid gap-12 pb-24">
      <header className="grid gap-6">
        <h1 id={`${id}-title`} tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
          Every component in {world.name}
        </h1>
        <DiscoveryBar
          discovery={discovery}
          shown={all.length}
          onRandom={(button) => openRandom({ material, list: all, hrefOf, from: button })}
        />
        <nav aria-label="Groups" className="-mx-[min(0.75rem,16px)]">
          <ul className="flex flex-wrap">
            {shelves.map((s, k) => (
              <li key={s.group}>
                <a
                  href={routeHref(`${material}/components`)}
                  /* Scroll to the group and put focus on its title without navigating. */
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(sectionId(k))?.scrollIntoView({ block: "start" });
                    document.getElementById(titleId(k))?.focus({ preventScroll: true });
                  }}
                  className={JUMP}
                >
                  {s.group}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <Toaster>
        {!shelves.length && <NoMatches discovery={discovery} />}
        {shelves.map((s, k) => (
          <section key={s.group} id={sectionId(k)} aria-labelledby={titleId(k)} className="grid scroll-mt-6 gap-6">
            <h2 id={titleId(k)} tabIndex={-1} className="text-small font-title text-fg-muted outline-none">
              {s.group}
            </h2>
            <ul className="grid gap-4 md:grid-flow-row-dense md:grid-cols-2">
              {s.pages.map((p) => (
                <li key={p.id} className={"grid min-w-0 " + (TALL.has(p.id) ? "md:row-span-2" : "")}>
                  <WallTile
                    page={p}
                    href={hrefOf(p)}
                    heading="h3"
                    saveable
                    onOpen={(tile, button) => openViewer({ pages: all, at: all.indexOf(p), hrefOf, tile, returnTo: button ?? tile })}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        <ViewerHost />
      </Toaster>
    </article>
  );
}
