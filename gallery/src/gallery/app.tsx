/**
 * The gallery shell: sticky top header, page content in one column with a right-hand TOC (>= 1240px) on long pages,
 * and the app-level polite live announcer. Its page is white by day (.site-page in app.css), as a world's is. Each world
 * shows its own look, the home page the last world visited, and every other page the gallery's, with a header
 * that still points at that last world.
 */
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { MotionDialProvider } from "@/motion";
import { pages, type PageEntry } from "./registry";
import { routeHref, useRoute } from "./route";
import { Arrival, useLinkOrigins } from "./arrival";
import { TooltipProvider } from "@/components/tooltip";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Segmented } from "@/components/segmented";
import { CustomizeProvider, lastWorld, useCustomize, type ThemeChoice } from "./customize-state";
import { LiveAnnouncer } from "./live-announce";
import { PageToc } from "./page-frame";
import { noteVisit } from "./recent";
import { SearchButton, SearchProvider } from "./search";
import { SiteHeader } from "./site-header";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";

/** Catches failed lazy-chunk loads or route render errors so a dropped script never leaves a blank screen. */
class PageErrorBoundary extends Component<{ resetKey: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidUpdate(prev: { resetKey: string }) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto grid max-w-reading gap-4 px-gutter py-16 text-body text-fg">
        <h1 className="text-h2 font-title text-fg">This page could not load</h1>
        <p className="text-body text-fg-muted">
          Something in this view failed. Reload the page to try again.
        </p>
        <div>
          <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        </div>
      </div>
    );
  }
}

/* The language canvas (/canvas) is not a page: it takes the whole window, and only loads when asked for. */
const LanguageCanvas = lazy(() => import("../canvas/canvas"));

const THEMES = [
  { id: "system", label: "System", Icon: MonitorIcon },
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "dark", label: "Dark", Icon: MoonIcon },
] satisfies { id: ThemeChoice; label: string; Icon: typeof SunIcon }[];

/** The theme, one choice for the header, the overview's deck and the canvas (customize-state.tsx owns it). */
export function useTheme(): [ThemeChoice, (t: ThemeChoice) => void] {
  const { shownTheme, setTheme } = useCustomize();
  return [shownTheme, setTheme];
}

/** Segmented theme switch used by the Language Canvas toolbar. */
export function ThemeSwitch({ theme, onChange, full = false }: { theme: ThemeChoice; onChange: (t: ThemeChoice) => void; full?: boolean }) {
  return (
    <Segmented
      label="Theme"
      className={full ? "w-full" : undefined}
      value={theme}
      onValueChange={onChange}
      options={THEMES.map(({ id, label, Icon }) => ({
        value: id,
        label: full ? (
          <span className="flex items-center gap-2">
            <Icon aria-hidden="true" />
            {label}
          </span>
        ) : (
          <>
            <Icon aria-hidden="true" className="sm:hidden" />
            <span className="max-sm:sr-only">{label}</span>
          </>
        ),
      }))}
    />
  );
}

const REPO = "https://github.com/litterthanlit/matter-ui";
const MAKER = { name: "Nick", handle: "@litterthanli7", href: "https://x.com/litterthanli7", photo: `${import.meta.env.BASE_URL}nick.jpg` };

/** GitHub's mark (Octicons, MIT), in the text color. */
function GitHubMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={"size-4 shrink-0 " + className} fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/**
 * A route change that took the focused element with it (a tile on the overview, say) hands focus to the new page's
 * title, so the keyboard and a screen reader start there, not at the top of the document. It mounts beside the page,
 * inside its Suspense boundary, so it runs once the page's chunk has landed: a route change can commit the fallback
 * first. A link that stays on screen keeps its focus.
 */
function FocusOnArrival({ main }: { main: RefObject<HTMLElement | null> }) {
  useEffect(() => {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    (main.current?.querySelector<HTMLElement>("h1[tabindex]") ?? main.current)?.focus({ preventScroll: true });
  }, [main]);
  return null;
}

/** An address nothing answers to: it says so, with the search and a way back, and never stands in for the home page. */
function NotFound({ path }: { path: string }) {
  return (
    <section className="grid gap-4 py-24">
      <h1 tabIndex={-1} className="text-h3 text-fg outline-none">
        Page not found
      </h1>
      <p className="text-body break-words text-fg-muted">
        There is nothing at /{path}.{" "}
        <a href={routeHref(pages[0]!.id)} className="underline underline-offset-4">
          Back to home
        </a>
        .
      </p>
      <div>
        <SearchButton place="hero" />
      </div>
    </section>
  );
}

function Shell({ page, route }: { page: PageEntry | undefined; route: string }) {
  const mainRef = useRef<HTMLElement>(null);
  useLinkOrigins();
  const { look } = useCustomize();
  const home = page?.id === pages[0]?.id;

  /* The page the gallery opened on keeps the document's focus; every page after it may take it (FocusOnArrival). */
  const [firstPage] = useState(page?.id);
  const [moved, setMoved] = useState(false);
  if (!moved && page?.id !== firstPage) setMoved(true);

  /* Each page names itself in the tab, so history and screen readers can tell them apart. */
  useEffect(() => {
    document.title = page?.id === pages[0]?.id ? "Matter UI Gallery" : `${page?.title ?? "Page not found"} · Matter UI Gallery`;
  }, [page]);

  const railed = Boolean(page && !page.wall);
  /* AI & MCP and Changelog are in every world's list, so ⌘K's Recent can offer them again. */
  useEffect(() => noteVisit(page?.id), [page]);

  return (
    <div className="site-page relative min-h-svh bg-canvas text-fg">
      <button
        type="button"
        onClick={() => mainRef.current?.focus()}
        className="sr-only z-50 bg-accent px-4 py-2 font-title text-accent-fg focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </button>

      <SiteHeader
        activeRoute={page?.id}
        pageTitle={home ? undefined : page?.title}
        currentId={page?.id}
        material={home ? look.material : (lastWorld() ?? undefined)}
        noWorlds={home}
      />

      <div className="mx-auto w-full max-w-wide px-gutter py-6">
        <div className={railed ? "mx-auto grid max-w-288 grid-cols-[minmax(0,1fr)] gap-10 min-[1240px]:grid-cols-[minmax(0,1fr)_196px]" : "grid min-w-0"}>
          <main id="main" ref={mainRef} tabIndex={-1} className="min-w-0 outline-none">
            {/* Holds the page's room while its chunk loads, so the footer does not jump. */}
            <PageErrorBoundary resetKey={page?.id ?? ""}>
              <Suspense fallback={<div aria-hidden="true" className="min-h-svh" />}>
                {page ? (
                  <>
                    <page.Component key={page.id} />
                    {moved && <FocusOnArrival key={`focus-${page.id}`} main={mainRef} />}
                    <Arrival key={`arrive-${page.id}`} route={page.id} main={mainRef} />
                  </>
                ) : (
                  <>
                    <NotFound path={route} />
                    <FocusOnArrival key={`focus-${route}`} main={mainRef} />
                  </>
                )}
              </Suspense>
            </PageErrorBoundary>
          </main>

          {railed && <PageToc mainRef={mainRef} routeKey={page?.id ?? ""} />}
        </div>
      </div>

      <footer className="border-t border-line in-[[data-material=flat],[data-material=matte]]:border-t-0">
        <div className="mx-auto flex max-w-wide flex-wrap items-center justify-between gap-4 px-gutter py-8 text-caption text-fg-subtle">
          <a href={MAKER.href} target="_blank" rel="noreferrer" className="group flex items-center gap-2 transition-colors duration-(--dur-instant) ease-matter hover:text-fg">
            <Avatar name={MAKER.name} src={MAKER.photo} size="sm" aria-hidden />
            <span>
              Made by <span className="text-fg">{MAKER.name}</span> <span className="font-normal">{MAKER.handle}</span>
            </span>
          </a>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-normal">Matter UI Gallery v{__GALLERY_VERSION__} · tokens from Matter UI v{__MATTER_UI_VERSION__}</span>
            <a href={REPO} target="_blank" rel="noreferrer" className="flex min-h-6 items-center gap-2 transition-colors duration-(--dur-instant) ease-matter hover:text-fg">
              <GitHubMark />
              litterthanlit/matter-ui
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  const route = useRoute();
  /* A world owns the routes under it: /device/button is Button's page, in Device. Any other address is a page's own or nothing's. */
  const page = pages.find((p) => p.id === route || (p.world && route.startsWith(`${p.id}/`)));
  const searchPageId = page?.world ? route.split("/").pop() : page?.id;
  return (
    /* One provider for the whole gallery, so the 300ms tooltip skip window carries across pages.
       It writes no CSS variables unless the page sets `tune`. */
    <MotionDialProvider tuning={page?.tune === true}>
      <CustomizeProvider>
        <TooltipProvider>
          <LiveAnnouncer />
          {route === "canvas" ? (
            <PageErrorBoundary resetKey={route}>
              <Suspense fallback={null}>
                <LanguageCanvas />
              </Suspense>
            </PageErrorBoundary>
          ) : (
            <SearchProvider pageId={searchPageId}>
              {page?.world ? (
                <PageErrorBoundary resetKey={route}>
                  <Suspense fallback={null}>
                    <page.Component />
                  </Suspense>
                </PageErrorBoundary>
              ) : (
                <Shell page={page} route={route} />
              )}
            </SearchProvider>
          )}
        </TooltipProvider>
      </CustomizeProvider>
    </MotionDialProvider>
  );
}
