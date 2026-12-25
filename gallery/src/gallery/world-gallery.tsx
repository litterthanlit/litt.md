/**
 * A world's gallery view (/<world>/components): a wall of equal boxes, three across on a wide screen, led by one large
 * scene from the world, with a row of worlds above it. Each box is one real part, live, on the world's own ground
 * (home-tile.tsx), with its name in its corner linking to its page. The home page's parts come first, in its order; the
 * rest follow shelf by shelf, each once. Finding a part is the list beside the page (parts-list.tsx), so the wall has no
 * filters, captions or buttons of its own. Nothing here links out of the world but the row of worlds (plans/019).
 */
import { useId, useMemo } from "react";
import { isCoreComponent } from "./catalog";
import { Toaster } from "@/components/toast";
import { materialOf, MATERIALS, type Material } from "./look";
import { HomeLead, HomeTile } from "./home-tile";
import { shelvesOf } from "./play-object/takes";
import { routeHref } from "./route";

/* The wall opens with the home page's own parts, in its order; the rest follow shelf by shelf. */
const FIRST = ["button", "switch", "slider", "segmented", "input", "select", "checkbox", "tabs", "progress", "number-field", "menu"];
/* Heat's own instruments stand near the top of its page: they are the parts that are most Heat's. */
const OWN: Partial<Record<Material, string[]>> = { heat: ["agent-throttle", "lap-timer", "pursuit-meter", "tune-menu", "tune", "pad", "curve-editor", "spring-editor"] };
const WORLD =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center justify-center rounded-control px-1.5 text-small sm:px-3 font-title whitespace-nowrap select-none " +
  "[-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus ";

export function WorldGallery({ material }: { material: Material }) {
  const world = materialOf(material);
  const list = useMemo(() => {
    const own = OWN[material] ?? [];
    const all = shelvesOf(material).flatMap((s) => s.pages).filter((p) => isCoreComponent(p) || own.includes(p.id));
    const first = [...own, ...FIRST].flatMap((id) => all.find((p) => p.id === id) ?? []);
    return [...first, ...all.filter((p) => !first.includes(p))];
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
            <HomeLead fit world={material} href={routeHref(material)} />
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
