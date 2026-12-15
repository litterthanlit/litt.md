/**
 * A world: everything at /<world> and under it (or /systems/<world> when mounted under matterui.dev/systems/).
 *
 * - /<world>: the world's curated set laid out as Flat's efficient 3-column wall of live tiles (WorldWallHome), each
 *   wearing that world's own materials and opening in the focus viewer. The players stay intact in play-object/ while
 *   hidden for now.
 * - /<world>/components: the world's gallery view (world-gallery.tsx), every component in the world as a live tile.
 * - /<world>/<component>: that component's page, drawn in the world.
 * - /<world>/about: the world's system page (world.tsx): its scenes, foundations, Only here and Install.
 * - /device/sound: Device's four voices, to hear and tune by ear (sound-page.tsx, plans/021), a page of the gallery's own.
 */
import { lazy, Suspense, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { depthStudyOf } from "./catalog";
import { materialOf, type Material } from "./look";
import { WorldWallHome } from "./studies-wall";
import { inWorld, pages } from "./registry";
import { hasNavigated, isPlayerRoute, routeHref, studyOfRoute, takeOfRoute, useRoute, worldTitle } from "./route";
import { WorldContext } from "./kit";
import { ShowcaseView } from "./showcase";
import { World } from "./world";
import { WorldGallery } from "./world-gallery";
import { Related } from "./discovery";
import { SearchProvider } from "./search";
import { SoundProvider } from "@/motion/sound";
import { useFinishSync } from "./finish";
import { LibrarySidebar } from "./library-sidebar";
import { useMuted, useMuteKey } from "./mute";
import { SiteHeader } from "./site-header";
import { SoundPage } from "./sound-page";
import type { WorldHere } from "./world-switcher";

const DepthStudyPage = lazy(() => import("./flat/study-page").then((m) => ({ default: m.DepthStudyPage })));

/** A world's pages of the gallery's own beside about and components: Device's voices (plans/021). No page id may be one. */
const OWN_PAGES: Partial<Record<Material, string[]>> = { device: ["sound"] };

/** Focus lands on the new page's h1 whenever the visit arrives at a page in the world, never on the first load. */
function useFocusOnArrival(route: string) {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!hasNavigated()) return;
    window.scrollTo({ top: 0 });
    const h1 = main.current?.querySelector<HTMLElement>("h1");
    (h1 ?? main.current)?.focus({ preventScroll: true });
  }, [route]);
  return main;
}

/** Runs inside Suspense after a lazy component page's chunk lands so focus moves from main onto its h1. */
function FocusPageTitle({ main }: { main: RefObject<HTMLElement | null> }) {
  useEffect(() => {
    if (!hasNavigated()) return;
    main.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [main]);
  return null;
}

/** The ground a Quiet page is painted on: the page's own paper for every other world. ?ground=sky or lime picks another pair. */
const GROUNDS = ["meadow", "sky", "lime"] as const;
function useGround(material: Material): { className: string; "data-ground"?: string } {
  if (material !== "quiet") return { className: "bg-canvas" }; // Quiet Flat (calm) is painted on --canvas, its own ground
  const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("ground");
  const ground = GROUNDS.find((g) => g === asked);
  return { className: "quiet-ground", "data-ground": ground && ground !== "meadow" ? ground : undefined };
}

export function WorldSite({ material }: { material: Material }) {
  const ground = useGround(material);
  const route = useRoute();
  const sub = route.split("/").slice(1).join("/");
  const takeId = takeOfRoute(route);
  const takePage = takeId
    ? pages.find((p) => p.id === takeId && p.group && p.group !== "Worlds" && !p.world && inWorld(p, material))
    : undefined;
  const studyId = material === "flat" ? studyOfRoute(route) : null;
  const studyEntry = studyId ? depthStudyOf(studyId) : undefined;
  const own = !!sub && !!OWN_PAGES[material]?.includes(sub);
  /* Every world currently lands on its curated 3-column wall while the players stay hidden in play-object/.
     /<world>/take/<id> opens that component directly in Showcase Mode. */
  const homeWall = !takeId && !studyId && isPlayerRoute(route, material);
  const page =
    sub && !takeId && !studyId && !homeWall && sub !== "about" && sub !== "components" && !own
      ? pages.find((p) => p.id === sub && p.group && p.group !== "Worlds" && !p.world && inWorld(p, material))
      : undefined;
  const here: WorldHere = homeWall ? "home" : sub === "about" ? "about" : sub === "components" ? "components" : own ? "own" : "page";
  const main = useFocusOnArrival(route);
  const world = materialOf(material);
  const [muted, setMuted] = useMuted();
  const sounds = material === "device";
  useMuteKey(muted, setMuted, sounds);
  useFinishSync();
  const ownLabel = own ? sub.charAt(0).toUpperCase() + sub.slice(1) : undefined;

  /* Every address names itself in the tab. */
  const named = takeId
    ? takePage
      ? `${takePage.title} · Showcase`
      : `Not in ${world.name}`
    : studyId
      ? studyEntry
        ? studyEntry.title
        : `Not in ${world.name}`
      : here === "home"
        ? material === "flat"
          ? "Studies"
          : "Set"
        : here === "about"
          ? "About"
          : here === "components"
            ? "Components"
            : here === "own"
              ? ownLabel ?? sub
              : page
                ? page.title
                : `Not in ${world.name}`;
  useEffect(() => {
    document.title = worldTitle(named, world.name);
  }, [named, world.name]);

  if (takeId && takePage) {
    return (
      <div data-world={material} data-ground={ground["data-ground"]} className={"min-h-dvh w-full text-fg " + ground.className}>
        <WorldContext.Provider value={material}>
          <SoundProvider muted={muted}>
            <ShowcaseView material={material} page={takePage} muted={muted} setMuted={setMuted} />
          </SoundProvider>
        </WorldContext.Provider>
      </div>
    );
  }

  let body: ReactNode;
  if (here === "home") body = <WorldWallHome material={material} />;
  else if (here === "about") body = <World material={material} />;
  else if (here === "components") body = <WorldGallery material={material} />;
  else if (here === "own") body = <SoundPage />;
  else if (studyEntry)
    body = (
      <Suspense fallback={null}>
        <DepthStudyPage key={studyEntry.id} id={studyEntry.id} />
        <FocusPageTitle key={`focus-study-${studyEntry.id}`} main={main} />
      </Suspense>
    );
  else if (page)
    body = (
      <>
        <Suspense fallback={null}>
          <page.Component key={page.id} />
          <FocusPageTitle key={`focus-${page.id}`} main={main} />
        </Suspense>
        {material !== "flat" && <Related key={`related-${page.id}`} page={page} material={material} />}
      </>
    );
  else
    body = (
      <section className="grid gap-4 py-24">
        <h1 tabIndex={-1} className="text-h3 text-fg outline-none">
          Not in {world.name}
        </h1>
        <p className="text-body text-fg-muted">
          There is no {takeId ?? studyId ?? sub} in {world.name}.{" "}
          <a href={routeHref(material)} className="underline underline-offset-4">
            Back to {world.name}
          </a>
          .
        </p>
      </section>
    );

  const fullApp =
    (material === "flat" && here === "page" && (sub === "agent-workspace" || sub === "flat-analytics" || sub === "flat-settings")) ||
    (material === "press" && here === "page" && sub === "press-agent-workspace") ||
    (material === "device" && here === "page" && sub === "device-agent-workspace");

  if (fullApp) {
    return (
      <div data-world={material} className={"min-h-dvh w-full text-fg " + (material === "flat" ? "bg-surface-1" : "bg-canvas")}>
        <main ref={main} id="main" tabIndex={-1} className="min-h-dvh min-w-0 outline-none">
          <WorldContext.Provider value={material}>
            <SoundProvider muted={muted}>{body}</SoundProvider>
          </WorldContext.Provider>
        </main>
      </div>
    );
  }

  const sidebarId = studyEntry ? `depth-${studyEntry.id}` : page?.id;

  return (
    <SearchProvider pageId={page?.id} world={material}>
    <div
      data-world={material}
      data-ground={ground["data-ground"]}
      className={
        "min-h-dvh text-fg " +
        (material === "flat" && (here === "home" || here === "components")
          ? "flat-home"
          : material === "flat" && ((page && !page.block) || studyEntry)
            ? "flat-home depth-reader"
            : ground.className)
      }
    >
      <div className="mx-auto grid w-full max-w-wide gap-6 px-gutter py-6">
        <SiteHeader
          material={material}
          here={here}
          activeRoute={page ? `${material}/${page.id}` : sub ? `${material}/${sub}` : material}
          pageTitle={page?.title ?? studyEntry?.title}
          ownLabel={ownLabel}
          muted={muted}
          onToggleMute={() => setMuted(!muted)}
          showMute={sounds}
        />
        {here === "page" && sidebarId ? (
          <div className="grid gap-y-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-x-10">
            <LibrarySidebar currentId={sidebarId} material={material} />
            <main ref={main} id="main" tabIndex={-1} className="min-w-0 outline-none">
              <WorldContext.Provider value={material}>
                <SoundProvider muted={muted}>{body}</SoundProvider>
              </WorldContext.Provider>
            </main>
          </div>
        ) : (
          <main ref={main} id="main" tabIndex={-1} className="min-w-0 outline-none">
            <WorldContext.Provider value={material}>
              <SoundProvider muted={muted}>{body}</SoundProvider>
            </WorldContext.Provider>
          </main>
        )}
      </div>
    </div>
    </SearchProvider>
  );
}
