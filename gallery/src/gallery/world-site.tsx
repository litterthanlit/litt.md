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
import { Suspense, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { materialOf, type Material } from "./look";
import { WorldWallHome } from "./studies-wall";
import { inWorld, pages } from "./registry";
import { hasNavigated, isPlayerRoute, routeHref, takeOfRoute, useRoute, worldTitle } from "./route";
import { WorldContext } from "./kit";
import { ShowcaseView } from "./showcase";
import { World } from "./world";
import { WorldGallery } from "./world-gallery";
import { Related } from "./discovery";
import { SearchProvider } from "./search";
import { SoundProvider } from "@/motion/sound";
import { FinishKey, useFinishSync } from "./finish";
import { MuteKey, useMuted, useMuteKey } from "./mute";
import { SoundPage } from "./sound-page";
import { ThemeToggle, WorldSwitcher } from "./world-switcher";

const LINK_BASE =
  "matter-target relative h-control-sm items-center rounded-control px-2 text-small font-title text-fg-muted hover:text-fg " +
  "aria-[current=page]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";
const LINK = "inline-flex " + LINK_BASE;
const CRUMB_LINK = "hidden sm:inline-flex " + LINK_BASE;

/** A world's pages of the gallery's own beside about and components: Device's voices (plans/021). No page id may be one. */
const OWN_PAGES: Partial<Record<Material, string[]>> = { device: ["sound"] };

type Here = "home" | "components" | "about" | "own" | "page";

const SLASH = (
  <span aria-hidden="true" className="text-small text-fg-subtle">
    /
  </span>
);

const SM_SLASH = (
  <span aria-hidden="true" className="hidden text-small text-fg-subtle sm:inline">
    /
  </span>
);

/** Unified minimal top bar: Matter UI / [World ▾] (+ quiet breadcrumb on deeper sub-pages from sm up so phones stay single-line). */
function Lead({ material, here, pageTitle, ownLabel }: { material: Material; here: Here; pageTitle?: string; ownLabel?: string }) {
  const world = materialOf(material);
  return (
    <nav aria-label={world.name} className="-mx-2 flex min-w-0 items-center gap-1">
      <a href={routeHref("systems")} aria-label="Matter UI home" className={LINK + " shrink-0"}>
        <span className="matter-wordmark">Matter UI</span>
      </a>
      {SLASH}
      <WorldSwitcher current={material} here={here} label={world.name} activeHere={here === "home"} align="start" />
      {here === "components" && (
        <>
          {SM_SLASH}
          <span aria-current="page" className="hidden px-2 text-small font-title text-fg sm:inline">
            Components
          </span>
        </>
      )}
      {here === "about" && (
        <>
          {SM_SLASH}
          <span aria-current="page" className="hidden px-2 text-small font-title text-fg sm:inline">
            About
          </span>
        </>
      )}
      {here === "own" && ownLabel && (
        <>
          {SM_SLASH}
          <span aria-current="page" className="hidden px-2 text-small font-title text-fg sm:inline">
            {ownLabel}
          </span>
        </>
      )}
      {here === "page" && pageTitle && (
        <>
          {SM_SLASH}
          <a href={routeHref(`${material}/components`)} className={CRUMB_LINK}>
            Components
          </a>
          {SM_SLASH}
          <span aria-current="page" className="hidden truncate px-2 text-small font-title text-fg sm:inline">
            {pageTitle}
          </span>
        </>
      )}
    </nav>
  );
}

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
  const own = !!sub && !!OWN_PAGES[material]?.includes(sub);
  /* Every world currently lands on its curated 3-column wall while the players stay hidden in play-object/.
     /<world>/take/<id> opens that component directly in Showcase Mode. */
  const homeWall = !takeId && isPlayerRoute(route, material);
  const page =
    sub && !takeId && !homeWall && sub !== "about" && sub !== "components" && !own
      ? pages.find((p) => p.id === sub && p.group && p.group !== "Worlds" && !p.world && inWorld(p, material))
      : undefined;
  const here: Here = homeWall ? "home" : sub === "about" ? "about" : sub === "components" ? "components" : own ? "own" : "page";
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
          There is no {takeId ?? sub} in {world.name}.{" "}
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

  return (
    <SearchProvider pageId={page?.id} world={material}>
    <div data-world={material} data-ground={ground["data-ground"]} className={"min-h-dvh text-fg " + (material === "flat" && (here === "home" || here === "components") ? "flat-home" : material === "flat" && page && !page.block ? "flat-home depth-reader" : ground.className)}>
      <div className="mx-auto grid w-full max-w-wide gap-6 px-gutter py-6">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Lead material={material} here={here} pageTitle={page?.title} ownLabel={ownLabel} />
          <div className="flex flex-wrap items-center gap-1">
            {sounds && <FinishKey />}
            {sounds && <MuteKey muted={muted} setMuted={setMuted} />}
            <ThemeToggle />
          </div>
        </header>
        <main ref={main} id="main" tabIndex={-1} className="min-w-0 outline-none">
          <WorldContext.Provider value={material}>
            <SoundProvider muted={muted}>{body}</SoundProvider>
          </WorldContext.Provider>
        </main>
      </div>
    </div>
    </SearchProvider>
  );
}
