/**
 * The gallery shell: glass header, page list and the page. Nothing is customized (plans/019): each world shows its
 * own look, and every other page the gallery's.
 */
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { MotionDialProvider, useFun } from "@/motion";
import { funPages, inWorld, pageRuns, pages, prefetchPage, type PageEntry } from "./registry";
import { routeHref, useRoute } from "./route";
import { Arrival, useLinkOrigins } from "./arrival";
import { TooltipProvider } from "@/components/tooltip";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Segmented } from "@/components/segmented";
import { CustomizeProvider, useCustomize, type ThemeChoice } from "./customize-state";
import { NavPreview } from "./nav-preview";
import { SearchButton, SearchProvider } from "./search";
import { ThemeToggle, WorldSwitcher } from "./world-switcher";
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
          A script for this view failed to download. Check your connection and reload the page.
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
  const { theme, setTheme } = useCustomize();
  return [theme, setTheme];
}

/** Segmented theme switch used by the Language Canvas toolbar. */
export function ThemeSwitch({ theme, onChange, full = false }: { theme: ThemeChoice; onChange: (t: ThemeChoice) => void; full?: boolean }) {
  return (
    <Segmented
      legend="Theme"
      size={full ? "md" : "sm"}
      block={full}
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

const BREADCRUMB_LINK =
  "matter-target relative inline-flex h-control-sm items-center rounded-control px-2 text-small font-title text-fg-muted hover:text-fg " +
  "aria-[current=page]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

const SLASH = (
  <span aria-hidden="true" className="text-small text-fg-subtle">
    /
  </span>
);

/**
 * A route change that took the focused element with it (a tile on the overview, say) hands focus to the new page's
 * title, so the keyboard and a screen reader start there, not at the top of the document. It mounts beside the page,
 * inside its Suspense boundary, so it runs once the page's chunk has landed: a route change can commit the fallback
 * first. A sidebar link keeps its focus.
 */
function FocusOnArrival({ main }: { main: RefObject<HTMLElement | null> }) {
  useEffect(() => {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    (main.current?.querySelector<HTMLElement>("h1[tabindex]") ?? main.current)?.focus({ preventScroll: true });
  }, [main]);
  return null;
}

function Shell({ page }: { page: PageEntry | undefined }) {
  const mainRef = useRef<HTMLElement>(null);
  useLinkOrigins();
  /* With fun mode on, the pages it changes come first: a Fun group after the site's own pages. They stay in their
     own groups too, so the nav never reshuffles under you. */
  const fun = useFun();
  const { look } = useCustomize();
  /* The lists show a page only in the worlds it belongs to (meta.worlds). The page you are on stays open when a flip
     of Material leaves it out; only the lists drop it. */
  const inFun = funPages.filter((p) => inWorld(p, look.material));
  const runs: { group?: string; pages: PageEntry[] }[] = pageRuns(pages.filter((p) => inWorld(p, look.material))).filter((r) => r.group !== "Worlds");
  if (fun && inFun.length) runs.splice(runs[0]?.group ? 0 : 1, 0, { group: "Fun", pages: inFun });

  /* The page the gallery opened on keeps the document's focus; every page after it may take it (FocusOnArrival). */
  const [firstPage] = useState(page?.id);
  const [moved, setMoved] = useState(false);
  if (!moved && page?.id !== firstPage) setMoved(true);

  /* Each page names itself in the tab, so history and screen readers can tell them apart. */
  useEffect(() => {
    document.title = !page || page.id === pages[0]?.id ? "Matter UI Gallery" : `${page.title} · Matter UI Gallery`;
  }, [page]);

  /* A name under the pointer or in focus is about to be opened: its chunk starts now. A miss just loads on open. */
  const warm = (p: PageEntry) => prefetchPage(p);

  const navLink = (p: PageEntry, compact = false) => (
    <a
      key={p.id}
      href={routeHref(p.id)}
      aria-current={p.id === page?.id ? "page" : undefined}
      data-preview={compact || !p.group ? undefined : p.id}
      onPointerEnter={() => warm(p)}
      onFocus={() => warm(p)}
      className={
        "flex items-center gap-2 rounded-control px-3 text-small select-none [-webkit-tap-highlight-color:transparent] " +
        "transition-[background-color,color] duration-(--dur-instant) ease-matter " +
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (compact ? "h-control-sm shrink-0 " : "-mx-3 h-8 ") +
        (p.id === page?.id
          ? "bg-block text-fg shadow-(--block-lift) in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:shadow-none forced-colors:border"
          : "text-fg-subtle hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg")
      }
    >
      {p.title}
    </a>
  );

  const isHome = !page || page.id === pages[0]?.id;

  return (
    <div className={"relative min-h-svh text-fg " + (page?.id === "systems" ? "bg-(--flat-paper)" : "bg-canvas")}>
      <button
        type="button"
        onClick={() => mainRef.current?.focus()}
        className="sr-only z-50 bg-accent px-4 py-2 font-title text-accent-fg focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </button>

      {/* Unified minimal top bar matching WorldSite: Matter UI / Quiet Flat ▾ (+ breadcrumb) on the left, Search + ThemeToggle on the right. */}
      <div className="mx-auto grid w-full max-w-wide gap-6 px-gutter py-6">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <nav aria-label="Gallery" className="-mx-2 flex flex-wrap items-center gap-1">
            <a href={routeHref(pages[0]?.id ?? "")} aria-label="Matter UI home" className={BREADCRUMB_LINK}>
              <span className="matter-wordmark">Matter UI</span>
            </a>
            {SLASH}
            <WorldSwitcher
              current="calm"
              here={isHome ? "home" : undefined}
              label="Quiet Flat"
              activeHere={isHome}
              align="start"
            />
            {!isHome && page && (
              <>
                {SLASH}
                <span aria-current="page" className="px-2 text-small font-title text-fg">
                  {page.title}
                </span>
              </>
            )}
          </nav>
          <div className="flex items-center gap-1">
            <SearchButton place="header" />
            <ThemeToggle />
          </div>
        </header>

        {/* A wall page (systems, overview) is its own way in, so it takes the sidebar's column too. */}
        <div className={"relative grid gap-x-12 " + (page?.wall ? "" : "lg:grid-cols-[176px_minmax(0,1fr)]")}>
          <nav aria-label="Components" className={page?.wall ? "hidden" : "hidden lg:block"}>
            <NavPreview className="h-full">
              <div className="sticky top-6 -mx-3 grid max-h-[calc(100svh-3rem)] content-start overflow-y-auto px-3 pb-12 [scrollbar-width:none]">
                {runs.map((run) =>
                  run.group ? (
                    <div key={run.group} role="group" aria-labelledby={`nav-${run.group}`} className="grid border-t border-line py-4 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
                      <p className="flex items-baseline justify-between pb-2 text-caption">
                        <span id={`nav-${run.group}`} className="text-fg-muted">{run.group}</span>
                        <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">{run.pages.length}</span>
                      </p>
                      {run.pages.map((p) => navLink(p))}
                    </div>
                  ) : (
                    <div key={run.pages[0]!.id} className="grid border-t border-line py-4 first:border-t-0 first:pt-0 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
                      {run.pages.map((p) => navLink(p))}
                    </div>
                  ),
                )}
              </div>
            </NavPreview>
          </nav>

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
                  <p>No pages yet.</p>
                )}
              </Suspense>
            </PageErrorBoundary>
          </main>
        </div>
      </div>

      <footer className="border-t border-line in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
        <div className="mx-auto flex max-w-wide flex-wrap items-center justify-between gap-4 px-gutter py-8 text-caption text-fg-subtle">
          <a href={MAKER.href} target="_blank" rel="noreferrer" className="group flex items-center gap-2 transition-colors duration-(--dur-instant) ease-matter hover:text-fg">
            <Avatar name={MAKER.name} src={MAKER.photo} size="sm" decorative />
            <span>
              Made by <span className="text-fg">{MAKER.name}</span> <span className="font-normal">{MAKER.handle}</span>
            </span>
          </a>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-normal">Matter UI Gallery v{__GALLERY_VERSION__} · tokens from Matter UI v{__MATTER_UI_VERSION__}</span>
            <a href={REPO} target="_blank" rel="noreferrer" className="flex items-center gap-2 transition-colors duration-(--dur-instant) ease-matter hover:text-fg">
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
  /* A world owns the routes under it: #device/button is Button's page, in Device. */
  const page = pages.find((p) => p.id === route || route.startsWith(`${p.id}/`)) ?? pages[0];
  return (
    /* One provider for the whole gallery, so the 300ms tooltip skip window carries across pages.
       It writes no CSS variables unless the page sets `tune`. */
    <MotionDialProvider tuning={page?.tune === true}>
      <CustomizeProvider>
        <TooltipProvider>
          {route === "canvas" ? (
            <PageErrorBoundary resetKey={route}>
              <Suspense fallback={null}>
                <LanguageCanvas />
              </Suspense>
            </PageErrorBoundary>
          ) : page?.world ? (
            /* A world is closed (plans/019): its pages draw no gallery header, sidebar or search, only the world, and
               the player's Menu finds what is in it. */
            <PageErrorBoundary resetKey={route}>
              <Suspense fallback={null}>
                <page.Component />
              </Suspense>
            </PageErrorBoundary>
          ) : (
            <SearchProvider pageId={page?.id}>
              <Shell page={page} />
            </SearchProvider>
          )}
        </TooltipProvider>
      </CustomizeProvider>
    </MotionDialProvider>
  );
}
