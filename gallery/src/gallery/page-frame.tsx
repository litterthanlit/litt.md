/**
 * Unified page frame pieces shared across world pages:
 * - Breadcrumb (World / Section / Page) rendered above the page h1.
 * - PageToc ("On this page") rendered on the right rail at >= 1240px only, built live from
 *   visible main h2 headings with scroll-tracked active highlighting.
 * - PrevNextNav at the foot of main: Previous and Next through the whole list, then below 1024px the ways out, All
 *   parts and the other worlds, one quiet row.
 */
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { Button } from "@/components/button";
import { type Material } from "./look";
import { neighbours } from "./part-index";
import { routeHref } from "./route";
import { openAllParts } from "./site-header";
import { WorldSwitcher } from "./world-switcher";

export type Crumb = {
  label: string;
  route?: string;
};

/** Breadcrumb trail above the page h1 (World / Section / Page). */
export function Breadcrumb({ crumbs }: { crumbs: Crumb[] }): ReactElement | null {
  if (!crumbs.length) return null;
  return (
    <nav aria-label="Page path" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-caption text-fg-subtle">
        {crumbs.map((c, idx) => {
          const last = idx === crumbs.length - 1;
          return (
            <li key={`${c.label}-${idx}`} className="inline-flex min-w-0 items-center gap-1.5">
              {idx > 0 && (
                <span aria-hidden="true" className="select-none text-fg-subtle">
                  /
                </span>
              )}
              {last || !c.route ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "truncate font-title text-fg" : "truncate text-fg-muted"}
                >
                  {c.label}
                </span>
              ) : (
                <a
                  href={routeHref(c.route)}
                  className="inline-flex min-h-6 min-w-6 items-center truncate rounded-control text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4"
                >
                  {c.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const PREV_NEXT_CARD =
  "matter-target relative flex min-h-16 min-w-0 items-center gap-3 rounded-surface bg-surface-1 px-4 py-3 " +
  "outline-1 -outline-offset-1 outline-line transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 " +
  "in-[[data-material=flat]]:outline-0 in-[[data-material=flat]]:hover:bg-(--flat-study-well) " +
  "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:outline-0 in-[[data-material=plain]]:border-y in-[[data-material=plain]]:border-line in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

/** The foot of a part: Previous and Next through the list, and below 1024px All parts and the other worlds (in a
    popover, so a world's page still links to no other world at rest, plans/019). */
export function PrevNextNav({
  material,
  currentId,
  activeRoute,
  pageTitle,
}: {
  material: Material;
  currentId?: string;
  activeRoute?: string;
  pageTitle?: string;
}): ReactElement | null {
  if (!currentId) return null;
  const { prev, next } = neighbours(material, currentId);

  return (
    <div className="mt-12 grid gap-6 border-t border-line pt-8 pb-8 in-[[data-material=flat],[data-material=matte]]:border-t-0">
      {(prev || next) && (
    <nav
      aria-label="Pagination"
      data-prev-next=""
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {prev ? (
        <a
          href={routeHref(prev.route)}
          data-depth-surface="paper"
          data-prev-page=""
          className={PREV_NEXT_CARD + " text-left"}
        >
          <ArrowLeftIcon aria-hidden="true" className="shrink-0 text-fg-subtle" />
          <span className="grid min-w-0 gap-0.5">
            <span className="text-caption font-normal text-fg-subtle">Previous</span>
            <span className="truncate text-small font-title text-fg">{prev.title}</span>
          </span>
        </a>
      ) : (
        <span aria-hidden="true" className="hidden sm:block" />
      )}
      {next && (
        <a
          href={routeHref(next.route)}
          data-depth-surface="paper"
          data-next-page=""
          className={PREV_NEXT_CARD + " justify-end text-right"}
        >
          <span className="grid min-w-0 gap-0.5">
            <span className="text-caption font-normal text-fg-subtle">Next</span>
            <span className="truncate text-small font-title text-fg">{next.title}</span>
          </span>
          <ArrowRightIcon aria-hidden="true" className="shrink-0 text-fg-subtle" />
        </a>
      )}
    </nav>
      )}
      {/* From 1024px the list and the header's world menu are both in view, so the foot does not offer them again. */}
      <div data-foot-ways="" className="flex flex-wrap items-center gap-x-4 gap-y-2 min-[1024px]:hidden">
        <Button size="sm" variant="ghost" aria-haspopup="dialog" onClick={(e) => openAllParts(e.currentTarget)}>
          All parts
        </Button>
        <WorldSwitcher current={material} activeRoute={activeRoute} pageTitle={pageTitle} label="Other worlds" asButton />
      </div>
    </div>
  );
}

const TOC_QUERY = "(min-width: 1240px)";

function useWideToc(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(TOC_QUERY);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(TOC_QUERY).matches,
    () => false,
  );
}

type TocHeading = {
  id: string;
  label: string;
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function headingLabel(h: HTMLHeadingElement): string {
  /* PropsSection renders a mobile-only <button class="sm:hidden"> and a desktop <span class="max-sm:hidden">.
     Reading textContent directly avoids the full-page layout reflow of innerText while keeping "Props" deduplicated. */
  const desktopSpan = h.querySelector<HTMLElement>(".max-sm\\:hidden");
  if (desktopSpan) return (desktopSpan.textContent ?? "").trim();
  return (h.textContent ?? "").trim();
}

function collectHeadings(main: HTMLElement): TocHeading[] {
  const seen = new Set<string>();
  const out: TocHeading[] = [];
  for (const h of main.querySelectorAll<HTMLHeadingElement>("h2")) {
    if (h.classList.contains("sr-only")) continue;
    if (h.closest("[hidden], [aria-hidden='true'], [inert], nav")) continue;
    const label = headingLabel(h);
    if (!label) continue;
    let id = h.id;
    if (!id) {
      const base = `sec-${slugify(label) || out.length + 1}`;
      id = base;
      let n = 2;
      while (document.getElementById(id) || seen.has(id)) {
        id = `${base}-${n++}`;
      }
      h.id = id;
    }
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, label });
  }
  return out;
}

/* The current row is told by ink and weight, never a bar down its side. The label keeps the heavier weight's width in
   both states, so nothing moves or wraps anew, and forced colors, which may flatten the weight, rule it off. */
const HOLD_WIDTH = "after:invisible after:block after:h-0 after:overflow-hidden after:font-title after:content-[attr(data-label)]";
const CURRENT_EDGE = "forced-colors:outline-1 forced-colors:outline-solid forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText]";

const TOC_LINK_BASE =
  "relative block rounded-control py-1 pl-3 pr-2 text-caption transition-colors duration-(--dur-instant) ease-matter " +
  "select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus ";
const TOC_LINK_IDLE = "text-fg-muted hover:text-fg";
const TOC_LINK_ACTIVE =
  "font-title text-fg " + CURRENT_EDGE;

/**
 * Right-hand "On this page" table of contents, mounted only at >= 1240px.
 * Reads visible h2 elements from `mainRef` and highlights the active section while scrolling.
 */
export function PageToc({
  mainRef,
  routeKey,
  footer,
}: {
  mainRef: RefObject<HTMLElement | null>;
  routeKey: string;
  /** Optional world-about actions (Copy prompt, Made by) shown below the TOC in the right rail. */
  footer?: ReactNode;
}): ReactElement | null {
  const wide = useWideToc();
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (!wide) {
      setHeadings([]);
      setActiveId("");
      return;
    }
    const main = mainRef.current;
    if (!main) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scan = () => {
      timer = null;
      const next = collectHeadings(main);
      setHeadings((prev) => {
        if (prev.length === next.length && prev.every((p, i) => p.id === next[i]?.id && p.label === next[i]?.label)) {
          return prev;
        }
        return next;
      });
    };

    const scheduleScan = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(scan, 120);
    };

    scan();
    const observer = new MutationObserver(scheduleScan);
    observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [wide, routeKey, mainRef]);

  useEffect(() => {
    if (!wide || !headings.length) {
      setActiveId("");
      return;
    }

    const computeActive = () => {
      const offset = 128;
      let current = headings[0]!.id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= offset) {
          current = h.id;
        } else {
          break;
        }
      }
      setActiveId(current);
    };

    computeActive();
    window.addEventListener("scroll", computeActive, { passive: true });
    window.addEventListener("resize", computeActive, { passive: true });
    return () => {
      window.removeEventListener("scroll", computeActive);
      window.removeEventListener("resize", computeActive);
    };
  }, [wide, headings]);

  if (!wide) return null;

  const here = location.pathname + location.search;

  const jumpTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const heading = document.getElementById(id);
    if (!heading) return;
    setActiveId(id);
    heading.focus({ preventScroll: true });
    requestAnimationFrame(() => heading.scrollIntoView({ block: "start" }));
  };

  return (
    <aside aria-label="Page rail" className="min-w-0">
      <div className="sticky top-14 [scrollbar-width:thin] grid max-h-[calc(100dvh-3.5rem)] content-start gap-8 overflow-y-auto overscroll-contain pt-6 pb-12">
        {headings.length > 0 && (
          <nav aria-label="On this page" className="grid gap-2">
            <p className="pl-3 text-caption font-title text-fg">On this page</p>
              <ul className="grid gap-0.5">
                {headings.map((h) => {
                  const active = h.id === activeId;
                  return (
                    <li key={h.id}>
                      <a
                        href={here}
                        aria-current={active ? "location" : undefined}
                        onClick={(e) => jumpTo(e, h.id)}
                        className={TOC_LINK_BASE + (active ? TOC_LINK_ACTIVE : TOC_LINK_IDLE)}
                      >
                        <span data-label={h.label} className={"block " + HOLD_WIDTH}>{h.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
          </nav>
        )}
        {footer}
      </div>
    </aside>
  );
}
