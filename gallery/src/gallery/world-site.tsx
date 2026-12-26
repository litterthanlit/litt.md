/**
 * A world: everything at /<world> and under it (or /systems/<world> when mounted under matterui.dev/systems/).
 *
 * Every non-fullscreen page in a world shares one shell on a white page (by night the world's own): a sticky top bar, the
 * list of the world's parts on the left (from 1024px; below that the header's sheet holds it), one column in the middle
 * (breadcrumb above h1, the page, Previous and Next through the list), and On this page on the right (from 1240px,
 * on a part's page and on About).
 *
 * - /<world>: renders the world's Button page directly inside the unified shell (keeping the URL clean).
 * - /<world>/about: the world's system overview (world.tsx): live hero scenes, Foundations, Only here, Install & Copy prompt.
 * - /<world>/components: the wall of the world's components (world-gallery.tsx).
 * - /<world>/blocks and /<world>/screens: what is built from the parts, in this world (pages/00-blocks.tsx, 00-screens.tsx).
 * - /<world>/<component>: that component's page, drawn in the world.
 * - /device/sound: Device's four voices, to hear and tune by ear (sound-page.tsx).
 * - /<world>/take/<id>: fullscreen Showcase view (showcase.tsx).
 */
import { lazy, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { depthStudyOf } from "./catalog";
import { useFinishSync } from "./finish";
import { WorldContext } from "./kit";
import { materialOf, type Material } from "./look";
import { useMuted, useMuteKey } from "./mute";
import { fullScreenApp, partElsewhere, partOrder, type PartSectionId } from "./part-index";
import { noteVisit } from "./recent";
import { Breadcrumb, PageToc, PrevNextNav, type Crumb } from "./page-frame";
import { inWorld, pages, type PageEntry } from "./registry";
import {
  GALLERY_NAME,
  hasNavigated,
  isPlayerRoute,
  routeHref,
  studyOfRoute,
  takeOfRoute,
  useRoute,
  worldTitle,
  WORLD_INDEXES,
} from "./route";
import { SearchProvider } from "./search";
import { ShowcaseView } from "./showcase";
import { SiteHeader } from "./site-header";
import { SoundPage } from "./sound-page";
import { World, WorldAboutRailExtra } from "./world";
import { PartsList } from "./parts-list";
import { WorldGallery } from "./world-gallery";
import type { WorldHere } from "./world-switcher";
import { SoundProvider } from "@/motion/sound";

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

function sectionCrumbRoute(section: PartSectionId, material: Material): string {
  if (section === "docs") return `${material}/about`;
  /* The Instruments page is Matte's. Heat keeps its instruments on its own components page. */
  if (section === "instruments") return material === "heat" ? "heat/components" : section;
  return `${material}/${section}`;
}

/** The fullscreen view. A component of its own, so a visit moving between it and a page never changes either one's hooks. */
function WorldFullscreen({ material, page }: { material: Material; page: PageEntry }) {
  const [muted, setMuted] = useMuted();
  useMuteKey(muted, setMuted, material === "device");
  useFinishSync();
  const world = materialOf(material);
  const title = worldTitle(`${page.title} · Showcase`, world.name);
  useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <div data-world={material} className="min-h-dvh w-full bg-canvas text-fg">
      <WorldContext.Provider value={material}>
        <SoundProvider muted={muted}>
          <ShowcaseView material={material} page={page} muted={muted} setMuted={setMuted} />
        </SoundProvider>
      </WorldContext.Provider>
    </div>
  );
}

export function WorldSite({ material }: { material: Material }) {
  const route = useRoute();
  const takeId = takeOfRoute(route);
  const takePage = takeId
    ? pages.find((p) => p.id === takeId && p.group && p.group !== "Worlds" && !p.world && inWorld(p, material))
    : undefined;
  if (takePage) return <WorldFullscreen material={material} page={takePage} />;
  return <WorldPages material={material} route={route} />;
}

function WorldPages({ material, route }: { material: Material; route: string }) {
  const sub = route.split("/").slice(1).join("/");
  const takeId = takeOfRoute(route);
  const studyId = material === "flat" ? studyOfRoute(route) : null;
  const studyEntry = studyId ? depthStudyOf(studyId) : undefined;
  const own = !!sub && !!OWN_PAGES[material]?.includes(sub);
  const homeOpening = !takeId && !studyId && isPlayerRoute(route, material);
  const buttonPage = useMemo(
    () => pages.find((p) => p.id === "button" && inWorld(p, material)),
    [material],
  );
  const index = WORLD_INDEXES.includes(sub) ? pages.find((p) => p.id === sub) : undefined;
  const subPage =
    index ??
    (sub && !takeId && !studyId && !homeOpening && sub !== "about" && sub !== "components" && !own
      ? pages.find((p) => p.id === sub && p.group && p.group !== "Worlds" && !p.world && inWorld(p, material))
      : undefined);
  const page = homeOpening ? buttonPage : subPage;
  const here: WorldHere = homeOpening
    ? "home"
    : sub === "about"
      ? "about"
      : sub === "components"
        ? "components"
        : own
          ? "own"
          : "page";
  const main = useFocusOnArrival(route);
  const world = materialOf(material);
  const [muted, setMuted] = useMuted();
  const sounds = material === "device";
  useMuteKey(muted, setMuted, sounds);
  useFinishSync();
  const ownLabel = own ? sub.charAt(0).toUpperCase() + sub.slice(1) : undefined;

  /* Every address keeps a unique tab title: /<world> uses "<World> · Matter UI Gallery",
     /<world>/button uses "Button · <World> · Matter UI Gallery". */
  const tabTitle = takeId
    ? worldTitle(`Not in ${world.name}`, world.name)
    : studyId
      ? worldTitle(studyEntry ? studyEntry.title : `Not in ${world.name}`, world.name)
      : here === "home"
        ? `${world.name} · ${GALLERY_NAME}`
        : here === "about"
          ? worldTitle("About", world.name)
          : here === "components"
            ? worldTitle("Components", world.name)
            : here === "own"
              ? worldTitle(ownLabel ?? sub, world.name)
              : worldTitle(page ? page.title : `Not in ${world.name}`, world.name);

  useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);

  const elsewhere = partElsewhere(material, takeId ?? studyId ?? sub);
  let body: ReactNode;
  if (here === "about") body = <World material={material} />;
  else if (here === "components") body = <WorldGallery material={material} />;
  else if (here === "own") body = <SoundPage />;
  else if (studyEntry)
    body = (
      <Suspense fallback={<div aria-hidden="true" className="min-h-svh" />}>
        <DepthStudyPage key={studyEntry.id} id={studyEntry.id} />
        <FocusPageTitle key={`focus-study-${studyEntry.id}`} main={main} />
      </Suspense>
    );
  else if (page)
    body = (
      <>
        {/* Holds the page's room while its chunk loads, so Previous and Next do not sit under the breadcrumb and then jump away. */}
        <Suspense fallback={<div aria-hidden="true" className="min-h-svh" />}>
          <page.Component key={page.id} />
          <FocusPageTitle key={`focus-${page.id}`} main={main} />
        </Suspense>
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
          {elsewhere && (
            <>
              <a href={routeHref(elsewhere.route)} className="underline underline-offset-4">
                {materialOf(elsewhere.route.split("/")[0] as Material).name} has {elsewhere.title}
              </a>
              .{" "}
            </>
          )}
          <a href={routeHref(material)} className="underline underline-offset-4">
            Back to {world.name}
          </a>
          .
        </p>
      </section>
    );

  const fullApp = here === "page" && fullScreenApp(material, sub);

  const partId =
    here === "about"
      ? "about"
      : here === "own"
        ? sub
        : studyEntry
          ? `depth-${studyEntry.id}`
          : index
            ? undefined
            : page?.id;

  useEffect(() => noteVisit(partId), [partId]);

  const partEntry = useMemo(
    () => (partId ? partOrder(material).find((item) => item.id === partId) : undefined),
    [material, partId],
  );

  const crumbs: Crumb[] = useMemo(() => {
    if (here === "components") {
      return [{ label: world.name, route: material }, { label: "Components" }];
    }
    if (partEntry) {
      return [
        { label: world.name, route: material },
        { label: partEntry.sectionLabel, route: sectionCrumbRoute(partEntry.section, material) },
        { label: partEntry.title },
      ];
    }
    if (here === "about") {
      return [
        { label: world.name, route: material },
        { label: "Docs", route: `${material}/about` },
        { label: `About ${world.name}` },
      ];
    }
    return [{ label: world.name, route: material }, { label: ownLabel ?? page?.title ?? studyEntry?.title ?? sub }];
  }, [here, world.name, material, partEntry, ownLabel, page?.title, studyEntry?.title, sub]);

  /* After every hook: a return above one breaks React's hook order when a visit moves between an app and a page. */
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

  const toc = here === "about" || (here !== "components" && !index && !page?.block);
  const activeRouteStr = sub ? `${material}/${sub}` : material;

  return (
    <SearchProvider pageId={page?.id} world={material}>
      <div
        data-world={material}
        className={
          "site-page min-h-dvh text-fg " +
          (material === "flat" && ((page && !page.block && !index) || studyEntry) ? "flat-home depth-reader" : "bg-canvas")
        }
      >
        <button
          type="button"
          onClick={() => main.current?.focus()}
          className="sr-only z-50 bg-fg px-4 py-2 font-title text-canvas focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </button>

        <SiteHeader
          material={material}
          here={here}
          activeRoute={activeRouteStr}
          pageTitle={page?.title ?? studyEntry?.title ?? (here === "about" ? `About ${world.name}` : undefined)}
          ownLabel={ownLabel}
          currentId={partId}
          muted={muted}
          onToggleMute={() => setMuted(!muted)}
          showMute={sounds}
          listed
        />

        <div className="mx-auto w-full max-w-[90rem] px-gutter pb-6">
          {/* The side columns give way to large text, so the part keeps most of the page at 200%. */}
          <div
            data-library=""
            className={
              "mx-auto grid grid-cols-[minmax(0,1fr)] gap-x-[min(3.5rem,4.5vw)] min-[1024px]:grid-cols-[min(13.5rem,20vw)_minmax(0,1fr)] " +
              (toc ? "min-[1240px]:grid-cols-[min(13.5rem,20vw)_minmax(0,1fr)_min(10rem,14vw)]" : "")
            }
          >
            <aside aria-label="Library" className="hidden min-w-0 min-[1024px]:block">
              <nav aria-label="All parts" className="sticky top-14 -mx-2 flex max-h-[calc(100dvh-3.5rem)] flex-col px-2">
                <PartsList material={material} currentId={partId} heading="h2" layout="rail" />
              </nav>
            </aside>
            <div className="min-w-0 pt-6">
              <main ref={main} id="main" tabIndex={-1} className="min-w-0 outline-none">
                <WorldContext.Provider value={material}>
                  <SoundProvider muted={muted}>
                    <Breadcrumb crumbs={crumbs} />
                    {body}
                  </SoundProvider>
                </WorldContext.Provider>
              </main>
              <PrevNextNav material={material} currentId={partId} activeRoute={activeRouteStr} pageTitle={page?.title} />
            </div>
            {toc && <PageToc mainRef={main} routeKey={route} footer={here === "about" ? <WorldAboutRailExtra material={material} /> : undefined} />}
          </div>
        </div>
      </div>
    </SearchProvider>
  );
}
