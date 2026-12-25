/**
 * Showcase (/showcase): dedicated interactive motion gallery celebrating Depth's curated masonry studies wall,
 * Press's tactile instrument set, and Device's hardware controls. Open any piece to inspect code and install.
 */
import { useState } from "react";
import { ArrowUpRightIcon, GridIcon } from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { MaterialProvider } from "@/motion";
import { lastWorld, useDark } from "../customize-state";
import { filters, type FlatFilter } from "../flat/collection";
import type { PageMeta } from "../kit";
import { lookAttributes, materialOf, type Material } from "../look";
import { routeHref } from "../route";
import { WorldWall } from "../studies-wall";

export const meta: PageMeta = {
  id: "showcase",
  title: "Showcase",
  lede: "Interactive studies and flagship components in motion. Open any piece to inspect code and install.",
  order: 0.84,
  wall: true,
  summary:
    "Interactive motion gallery showcasing Depth studies, Press tactile instruments, and Device hardware controls. Open any piece to inspect code and install.",
  tiers: ["instant"],
};

type ShowcaseWorld = "flat" | "press" | "device";

const SHOWCASE_WORLDS: readonly { id: ShowcaseWorld; label: string; note: string }[] = [
  {
    id: "flat",
    label: "Depth",
    note: "Curated agent and tool studies on quiet matte surfaces.",
  },
  {
    id: "press",
    label: "Press",
    note: "Raised blocks in sunken trays, lit from above.",
  },
  {
    id: "device",
    label: "Device",
    note: "Tactile 2px keys, recessed wells, and figures straight on the body.",
  },
];

const QUICK_LINK =
  "matter-target relative inline-flex h-control-sm items-center gap-1.5 rounded-control bg-surface-1 px-3 text-small font-title text-fg outline-1 -outline-offset-1 outline-line select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "in-[[data-material=flat],[data-material=matte]]:rounded-pill in-[[data-material=flat],[data-material=matte]]:outline-0 pointer-coarse:h-control-md";

const SUB_PILL_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center rounded-control px-3 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "in-[[data-material=flat],[data-material=matte]]:rounded-pill pointer-coarse:h-control-md ";
const SUB_PILL_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const SUB_PILL_ACTIVE =
  "bg-block text-fg shadow-(--block-lift) in-[[data-material=flat],[data-material=matte]]:bg-surface-3 in-[[data-material=flat],[data-material=matte]]:shadow-none forced-colors:border";

export default function ShowcasePage() {
  const dark = useDark();
  const [selectedWorld, setSelectedWorld] = useState<ShowcaseWorld>(() => SHOWCASE_WORLDS.find((w) => w.id === lastWorld())?.id ?? "flat");
  const [flatFilter, setFlatFilter] = useState<FlatFilter>("All");

  const activeWorld = SHOWCASE_WORLDS.find((w) => w.id === selectedWorld) ?? SHOWCASE_WORLDS[0];
  const worldInfo = materialOf(selectedWorld as Material);
  const resetRadii = selectedWorld === "press" || selectedWorld === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";

  return (
    <article aria-labelledby="page-showcase" className="@container grid gap-10 pb-24">
      <header className="grid gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-3">
            <h1 id="page-showcase" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
              Showcase
            </h1>
            <p className="max-w-(--measure) text-reading text-fg-muted">{meta.lede}</p>
          </div>

          <nav aria-label="Showcase shortcuts" className="flex flex-wrap items-center gap-2">
            <a href={routeHref(`${selectedWorld}/components`)} className={QUICK_LINK}>
              <GridIcon size={14} aria-hidden="true" />
              <span>Components</span>
            </a>
            <a href={routeHref("instruments")} className={QUICK_LINK}>
              <span>Instruments</span>
            </a>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Segmented
            label="Showcase world"
            value={selectedWorld}
            onValueChange={setSelectedWorld}
            options={SHOWCASE_WORLDS.map((w) => ({ value: w.id, label: w.label }))}
          />

          <div className="flex flex-wrap items-center gap-3">
            {selectedWorld === "flat" && (
              <div role="group" aria-label="Filter Depth studies" className="flex flex-wrap items-center gap-1">
                {filters.map((label) => {
                  const active = flatFilter === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFlatFilter(label)}
                      className={SUB_PILL_BASE + (active ? SUB_PILL_ACTIVE : SUB_PILL_IDLE)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            <a
              href={routeHref(selectedWorld)}
              className="matter-target relative inline-flex h-control-sm items-center gap-1 rounded-control px-2 text-small font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md"
            >
              <span>Open {worldInfo.name}</span>
              <ArrowUpRightIcon size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <section aria-labelledby="showcase-world-heading" className="@container grid gap-6">
        <div className="grid gap-1">
          <h2 id="showcase-world-heading" className="text-h3 text-fg">
            {selectedWorld === "flat" ? `${worldInfo.name} studies` : `${worldInfo.name} showcase`}
          </h2>
          <p className="text-small text-fg-muted">{activeWorld.note}</p>
        </div>

        {/* Every world's wall carries its own material, Depth's too: the page around it is the gallery's (Matte). */}
        <div
          {...lookAttributes({ accent: "world", material: selectedWorld }, dark)}
          className={"rounded-surface bg-canvas p-4 font-sans text-fg outline-1 -outline-offset-1 outline-line sm:p-6" + resetRadii}
        >
          <MaterialProvider material={selectedWorld}>
            <WorldWall key={selectedWorld} material={selectedWorld} filter={selectedWorld === "flat" ? flatFilter : undefined} heading="h3" />
          </MaterialProvider>
        </div>
      </section>
    </article>
  );
}
