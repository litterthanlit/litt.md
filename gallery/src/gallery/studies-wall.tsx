/**
 * Each world's curated set opens in the focus viewer. Flat packs its variable-height
 * studies into stable columns while keeping the viewer and tab order.
 */
import { useLayoutEffect, useRef } from "react";
import { Toaster } from "@/components/toast";
import { useMemo } from "react";
import { DiscoveryBar, NoMatches, openRandom, useDiscovery } from "./discovery";
import { WorldContext } from "./kit";
import { ViewerHost, openViewer } from "./flat-viewer";
import { materialOf, type Material } from "./look";
import { shelvesOf } from "./play-object/takes";
import { routeHref } from "./route";
import type { PageEntry } from "./registry";
import { WallTile } from "./wall-tile";

const setOf = (material: Material) => shelvesOf(material)[0]?.pages ?? [];

<<<<<<< HEAD
// Short grid tracks let each study span just its own height plus the gutter.
// Measure the unstretched items so changing their spans never changes the measurement.
const TRACK = 4;
// Assign columns in reading order. Auto-placement alone would move a demo
// sideways whenever a neighboring study adds a row during playback.
const TWO = ["@min-[704px]:col-start-1", "@min-[704px]:col-start-2"];
const THREE = ["@min-[1068px]:col-start-1", "@min-[1068px]:col-start-2", "@min-[1068px]:col-start-3"];

function useMasonry(enabled: boolean) {
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const wall = list.current;
    if (!enabled || !wall) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const item = entry.target as HTMLElement;
        item.style.gridRowEnd = `span ${Math.ceil(entry.borderBoxSize[0]!.blockSize / TRACK)}`;
      }
    });
    for (const item of wall.children) observer.observe(item, { box: "border-box" });
    return () => {
      observer.disconnect();
      for (const item of wall.children) (item as HTMLElement).style.gridRowEnd = "";
    };
  }, [enabled]);
  return list;
}

export function WorldWall({ material, heading = "h2" }: { material: Material; heading?: "h2" | "h3" }) {
  const flat = material === "flat";
  const list = useMasonry(flat);
  const all = setOf(material);
=======
/**
 * A world's curated set as a 3-column wall of live tiles opening in the focus viewer. `pages` is the part of the set to
 * draw (the discovery row's filters), and `saveable` gives each tile a heart.
 */
export function WorldWall({ material, heading = "h2", pages, saveable }: { material: Material; heading?: "h2" | "h3"; pages?: PageEntry[]; saveable?: boolean }) {
  const all = pages ?? setOf(material);
>>>>>>> worktree-agent-a697be3dcd351ce90
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
  const world = materialOf(material);
  return (
    <WorldContext.Provider value={material}>
      <Toaster>
        <ul
          ref={list}
          style={flat ? { gridAutoRows: TRACK } : undefined}
          aria-label={flat ? "Studies" : `${world.name} set`}
          className={
            "mx-auto grid w-full min-w-0 " +
            (flat
              ? "grid-flow-row-dense grid-cols-1 items-start gap-x-4 @min-[704px]:grid-cols-2 @min-[1068px]:grid-cols-3"
              : "grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-x-4 gap-y-6")
          }
        >
          {all.map((p, i) => (
            <li key={p.id} className={flat ? `grid min-w-0 pb-4 ${TWO[i % 2]} ${THREE[i % 3]}` : "grid min-w-0"}>
              <WallTile
                page={p}
                href={hrefOf(p)}
                heading={heading}
                layout="wall"
                saveable={saveable}
                onOpen={(tile, button) => openViewer({ pages: all, at: i, hrefOf, tile, returnTo: button ?? tile })}
              />
            </li>
          ))}
        </ul>
        <ViewerHost />
      </Toaster>
    </WorldContext.Provider>
  );
}

/** Backwards-compatible Flat studies wall used on the landing page (/). */
export function StudiesWall({ heading = "h2" }: { heading?: "h2" | "h3" }) {
  return <WorldWall material="flat" heading={heading} />;
}

const SPACE_LINK =
  "matter-target relative inline-flex h-8 items-center rounded-control border border-line bg-surface-1 px-2.5 text-caption font-title text-fg " +
  "transition-colors duration-(--dur-instant) ease-matter hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const FLAT_LINK =
  "matter-target relative inline-flex h-8 items-center rounded-control text-small text-fg-muted hover:text-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const WORLD_LEDES: Record<Exclude<Material, "flat">, string> = {
  press: "Lit from above, objects you can hold. Open any piece to try it larger, or browse every component.",
  device: "Keys, wells and LCD glass in monochrome and orange lamps. Open any piece to test it larger.",
  plain: "Paper, ink and native controls with zero decoration. Open any piece to inspect it larger.",
  rack: "Dense instrument modules, clips and values in reach. Open any piece to dial it larger.",
  heat: "Night menus in dark slabs, cream type and amber brackets. Open any piece to run it larger.",
};

const WORLD_SPACES: Partial<Record<Material, { label: string; route: string }[]>> = {
  flat: [
    { label: "Agent workspace", route: "flat/agent-workspace" },
    { label: "Usage & analytics", route: "flat/flat-analytics" },
    { label: "Studio settings", route: "flat/flat-settings" },
  ],
  press: [{ label: "Agent workspace", route: "press/press-agent-workspace" }],
};

/** A world's landing page: title, concise world line, quick links into its spaces & catalog, and its 3-column wall. */
export function WorldWallHome({ material }: { material: Material }) {
  const world = materialOf(material);
  const spaces = WORLD_SPACES[material] ?? [];
<<<<<<< HEAD
  const flat = material === "flat";
=======
  const set = useMemo(() => setOf(material), [material]);
  const discovery = useDiscovery(set);
  const shown = useMemo(() => discovery.pass(set), [discovery.pass, set]);
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
>>>>>>> worktree-agent-a697be3dcd351ce90
  const titleId = `${material}-wall-title`;
  return (
    <article aria-labelledby={titleId} className={flat ? "@container grid gap-6 pb-24" : "grid gap-10 pb-24"}>
      <header className={flat ? "flex flex-wrap items-center justify-between gap-x-6 gap-y-2" : "mx-auto grid w-full max-w-310 gap-4"}>
        <div className="grid gap-2">
          <h1 id={titleId} tabIndex={-1} className="text-h1 text-fg outline-none">
            {world.name}
          </h1>
          {!flat && <p className="max-w-[54ch] text-body text-fg-muted">{WORLD_LEDES[material]}</p>}
        </div>
        {spaces.length > 0 && (
          <nav aria-label={`${world.name} spaces`} className={flat ? "flex flex-wrap items-center gap-x-4 sm:gap-x-6" : "flex flex-wrap items-center gap-2"}>
            {spaces.map((s) => (
              <a key={s.route} href={routeHref(s.route)} className={flat ? FLAT_LINK : SPACE_LINK}>
                {s.label}
              </a>
            ))}
          </nav>
        )}
        <DiscoveryBar discovery={discovery} shown={shown.length} onRandom={(button) => openRandom({ material, list: shown, hrefOf, from: button })} />
      </header>
      {shown.length ? <WorldWall material={material} pages={shown} saveable /> : <NoMatches discovery={discovery} />}
    </article>
  );
}

/** Backwards-compatible alias for Flat's wall home. */
export function FlatStudiesHome() {
  return <WorldWallHome material="flat" />;
}
