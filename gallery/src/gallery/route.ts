/** Clean path routing: /depth, /device/button, /overview (or /systems/depth when mounted under matterui.dev/systems/). Legacy #... URLs redirect cleanly. */
import { startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEPTH_STUDY_IDS } from "./catalog";
import { internalRoute, lookSearch, publicRoute } from "./look";
import { inWorld, pages } from "./registry";

const WORLDS = ["press", "flat", "device", "plain", "rack", "heat", "matte"];
export const RESERVED_PAGE_IDS = ["components", "about", "take", "study"] as const;
export type ReservedPageId = (typeof RESERVED_PAGE_IDS)[number];
const STATIC_PREFIXES = ["/assets/", "/r/", "/docs/", "/plates/"];
const STATIC_EXT = /\.(?:json|md|txt|jpg|jpeg|png|webp|svg|ico|js|mjs|css|woff2?)$/i;
export const NAV_EVENT = "matter:navigate";

/** Returns "/systems" when mounted under matterui.dev/systems or /systems/..., otherwise "". */
export function basePrefix(pathname = location.pathname, hostname = location.hostname): string {
  if (pathname.startsWith("/systems/") || (pathname === "/systems" && /(^|\.)matterui\.dev$/i.test(hostname))) {
    return "/systems";
  }
  return "";
}

/** The home page id: Systems (pages[0]). */
function homePage(): string {
  return pages[0]?.id ?? "systems";
}

/** Clean path href for any gallery route (no #). Home resolves to "/" (or "/systems/" when mounted under /systems). */
export function routeHref(route: string): string {
  const clean = route.replace(/^#/, "").replace(/^\/+/, "").replace(/\/+$/, "");
  const prefix = basePrefix();
  if (!clean || clean === homePage()) return prefix ? `${prefix}/` : "/";
  return `${prefix}/${publicRoute(clean)}`;
}

/** Whether a string looks like a known gallery route (world, page, study, playground, canvas, or shortcut). */
function isKnownRoute(raw: string): boolean {
  const clean = internalRoute(raw);
  const [first = "", rest = ""] = clean.split(/\/(.*)/s);
  return (
    WORLDS.includes(first) ||
    first === "playground" ||
    first === "canvas" ||
    first === "components" ||
    first === "special" ||
    first === "docs" ||
    (first === STUDY && DEPTH_STUDY_IDS.has(rest)) ||
    studyOfRoute(clean) !== null ||
    pages.some((p) => p.id === first)
  );
}

/** Strips basePrefix, leading/trailing slashes and index.html from a pathname. */
function pathToRaw(pathname: string): string {
  const prefix = basePrefix(pathname);
  const stripped = prefix && pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname;
  let clean = stripped.replace(/^\/+/, "").replace(/\/+$/, "");
  if (clean === "index.html") clean = "";
  try {
    clean = decodeURIComponent(clean);
  } catch {
    clean = "";
  }
  return clean;
}

/** "#card" names a place on the page, not a page. "#flat/button" is an old route. */
const isBareHash = (href: string) => href.startsWith("#") && !href.includes("/");

/* A demo's own link, such as "#card", opens that part in the world you are in, so the code you copy stays plain. */
function demoRoute(href: string): string | null {
  const id = href.slice(1);
  const [world, page] = readRoute().split("/");
  const part = `${world}/${id}`;
  return !document.getElementById(id) && page && WORLDS.includes(world!) && isKnownRoute(part) ? part : null;
}

/* A new tab or window is the browser's to open, and it goes by the href, where "#card" means the site's root. So the
   link holds the part's own address for as long as the browser takes to read it. */
function lendRoute(e: MouseEvent) {
  const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  const href = link?.getAttribute("href");
  if (!link || !href || !isBareHash(href)) return;
  const part = demoRoute(href);
  if (!part) return;
  link.setAttribute("href", routeHref(part) + lookSearch(location.search));
  window.setTimeout(() => link.setAttribute("href", href));
}

/** Parses an internal <a href> into its canonical route id, or null for external/static/in-page links. */
export function routeFromHref(href: string | null | undefined): string | null {
  if (!href || isBareHash(href)) return null;
  if (href.startsWith("#")) {
    const raw = href.slice(1).replace(/^\/+/, "");
    return raw && isKnownRoute(raw) ? canonical(raw) : null;
  }
  if (/^(?:mailto:|tel:|javascript:)/i.test(href)) return null;
  let url: URL;
  try {
    url = new URL(href, location.origin);
  } catch {
    return null;
  }
  if (url.origin !== location.origin) return null;
  const p = url.pathname;
  const prefix = basePrefix(p);
  const rel = prefix && p.startsWith(prefix) ? p.slice(prefix.length) || "/" : p;
  if (STATIC_PREFIXES.some((s) => rel.startsWith(s)) || STATIC_EXT.test(rel)) return null;
  const raw = pathToRaw(p);
  return canonical(raw || homePage());
}

/** The current route from the clean pathname (automatically upgrading legacy #... URLs and /<world>#anchor links). */
export function readRoute(): string {
  const pathRaw = pathToRaw(location.pathname);
  let hashRaw = "";
  let hashAnchor = "";
  if (location.hash.length > 1) {
    try {
      const decoded = decodeURIComponent(location.hash.slice(1));
      /* Legacy double-hash URLs such as /index.html#flat#only-here split into route + in-page anchor. */
      const secondHash = decoded.indexOf("#");
      if (secondHash > 0) {
        hashRaw = decoded.slice(0, secondHash).replace(/^\/+/, "").replace(/\/+$/, "");
        hashAnchor = decoded.slice(secondHash + 1).replace(/^\/+/, "").replace(/\/+$/, "");
      } else {
        hashRaw = decoded.replace(/^\/+/, "").replace(/\/+$/, "");
      }
    } catch {
      hashRaw = "";
      hashAnchor = "";
    }
  }

  /* Legacy #... URLs (e.g. #flat/button, #device, #button, #flat#only-here) upgrade cleanly in place to path URLs. */
  /* A bare word after # that names no page is a place on the home page, not an old address. */
  if (hashRaw && (isKnownRoute(hashRaw) || ((!pathRaw || pathRaw === homePage()) && hashRaw.includes("/")))) {
    let now = canonical(hashRaw);
    if (hashAnchor && WORLDS.includes(now)) {
      now = `${now}/about`;
    }
    const fragment = hashAnchor ? `#${encodeURIComponent(hashAnchor)}` : "";
    const target = routeHref(now) + location.search + fragment;
    if (location.pathname + location.search + location.hash !== target) {
      history.replaceState(history.state, "", target);
    }
    return now;
  }

  const route = pathRaw || homePage();
  let now = canonical(route);

  /* Old world-page anchors (e.g. /flat#only-here, /depth#foundations, /systems/device#only-here) land on /<world>/about#<anchor>. */
  const keepAnchor = Boolean(hashRaw && !isKnownRoute(hashRaw));
  if (keepAnchor && WORLDS.includes(now)) {
    now = `${now}/about`;
  }

  const wantPath = routeHref(now);
  const fragment = keepAnchor ? `#${encodeURIComponent(hashRaw)}` : "";
  if (now !== route || wantPath !== location.pathname) {
    const target = wantPath + location.search + fragment;
    if (location.pathname + location.search + location.hash !== target) {
      history.replaceState(history.state, "", target);
    }
  }
  return now;
}

/** Backwards-compatible alias for readRoute. */
export const readHash = readRoute;

/**
 * The player's take in its address (plans/audits/shared-fixes.md, S2): /<world> is the player on Index, and
 * /<world>/take/<id> the player on that take, written with replaceState as the hand steps (so Back never fills with
 * steps) and read on load, so Back from a part's page returns to the take it was opened from.
 */
export const TAKE = "take";
/** The take a player address names: "flat/take/button" is "button"; "flat" and any other address name none. */
export function takeOfRoute(route: string): string | null {
  const clean = route.replace(/^#/, "").replace(/^\/+/, "").replace(/^systems(?:\/|$)/, "");
  const [, seg, id, ...rest] = clean.split("/");
  return seg === TAKE && id && !rest.length ? id : null;
}
/** Whether an address is this world's home/player route, on Index or on a take. */
export const isPlayerRoute = (route: string, world: string) => {
  const r = route.replace(/^#/, "").replace(/^\/+/, "").replace(/^systems(?:\/|$)/, "");
  return r === world || (r.startsWith(`${world}/${TAKE}/`) && takeOfRoute(r) !== null);
};
/** The player's clean address on a take, or on Index (null). */
export const takeAddress = (world: string, id: string | null) => routeHref(id ? `${world}/${TAKE}/${id}` : world);

/** Standalone Depth study documentation routes: /depth/study/<id> (internal route flat/study/<id>). */
export const STUDY = "study";
/** The Depth study a route names: "flat/study/permission" or "depth/study/permission" is "permission"; anything else is null. */
export function studyOfRoute(route: string): string | null {
  const clean = internalRoute(route.replace(/^#/, "").replace(/^\/+/, "").replace(/^systems(?:\/|$)/, ""));
  const [world, seg, id, ...rest] = clean.split("/");
  return world === "flat" && seg === STUDY && id && !rest.length ? id : null;
}

/** The gallery's own name, last in every title. */
export const GALLERY_NAME = "Matter UI Gallery";
/** A world address's tab title: the part or page, then the world, then the gallery ("Button · Press · Matter UI Gallery"),
    so a tab, a bookmark, the history list and a screen reader's page announcement tell them apart (WCAG 2.4.2). */
export const worldTitle = (what: string, world: string) => `${what} · ${world} · ${GALLERY_NAME}`;

/** The site pages every world has its own view of (/<world>/blocks, /<world>/screens). */
export const WORLD_INDEXES: readonly string[] = ["blocks", "screens"];

/**
 * Where an older address lives now (plans/019): each world is closed, so a component's page is in a world. /button
 * opens /depth/button (the gallery's own world), or the first world the part is in when Depth does not hold it (/slider
 * opens /press/slider); /playground/device opens Device, /playground opens Depth.
 */
export function canonical(route: string): string {
  route = internalRoute(route);
  const [first, rest] = route.split(/\/(.*)/s);
  if (first === "overview") return "flat/components";
  if (first === "components" && !rest) return "matte/components";
  /* The two indexes are in a world too, so they show it: /blocks and /screens open Matte's, the gallery's own. */
  if (WORLD_INDEXES.includes(route)) return `matte/${route}`;
  if (first === "special" && !rest) return "instruments";
  if (first === "docs" && !rest) return "ai";
  if (first === "playground") return rest && WORLDS.includes(rest) ? rest : "flat";
  if (first === STUDY && rest && DEPTH_STUDY_IDS.has(rest)) return `flat/${STUDY}/${rest}`;
  const page = pages.find((p) => p.id === first);
  if (page && page.group && page.group !== "Worlds" && !page.world) return `${inWorld(page, "flat") ? "flat" : page.worlds![0]}/${route}`;
  return route;
}

/* A page's query string (the Table page keeps its filters there) belongs to that page's history entry. A link to
   another page carries the query along, so a new entry drops it, all but a look from a link (look.ts), which belongs to
   the visit; an entry seen before is marked, and keeps its own, so Back brings the filters back with the page. */
const SEEN = "matterSeen";
const stateOf = (): Record<string, unknown> => {
  const state: unknown = history.state;
  return state && typeof state === "object" ? (state as Record<string, unknown>) : {};
};
/** A new entry's mark. It is also the entry's name, so what is known of it can be looked up on Back and Forward. */
const mark = () => ({ [SEEN]: `${Date.now()}-${Math.random()}` });
function claimEntry(dropQuery: boolean) {
  if (!(SEEN in stateOf())) {
    const url = (dropQuery ? location.pathname + lookSearch(location.search) : location.pathname + location.search) + location.hash;
    history.replaceState({ ...stateOf(), ...mark() }, "", url);
  }
  entry ??= stateOf()[SEEN];
}

/* Where each page was left, so Back and Forward return there: the scroll, and the link that led away. A link writes it
   on the entry it leaves, which a reload keeps; Back and Forward can only note it here, since the address has moved on
   by the time they are heard. */
type Place = { matterScroll?: number; matterFrom?: string | null };
const places = new Map<unknown, Place>();
/** The entry on screen, and, when Back or Forward brought it, where it was left. */
let entry: unknown;
let returnTo: Place | null = null;
/** Ends the return under way: another page, or a hand on this one, comes first. */
let returning: AbortController | null = null;

function leave(from: string | null) {
  const place: Place = { matterScroll: window.scrollY, matterFrom: from };
  places.set(entry, place);
  history.replaceState({ ...stateOf(), ...place }, "");
}

/** Back or Forward has moved to another entry. Every hook hears it; only the first one finds the entry changed. */
function crossEntry() {
  const now = stateOf()[SEEN];
  if (now === entry) return;
  returning?.abort();
  places.set(entry, { ...places.get(entry), matterScroll: window.scrollY });
  entry = now;
  returnTo = places.get(now) ?? stateOf();
}

/** Puts the reader back once the page is drawn and tall enough; anything that scrolls a new page to its top has run by then. */
function goBackTo({ matterScroll = 0, matterFrom }: Place) {
  returning?.abort();
  const stop = (returning = new AbortController());
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, () => stop.abort(), { capture: true, passive: true, signal: stop.signal });
  }
  const attempt = (tries: number) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (stop.signal.aborted) return;
        if (tries > 0 && document.documentElement.scrollHeight - innerHeight < matterScroll) return attempt(tries - 1);
        stop.abort();
        if (matterScroll) window.scrollTo({ top: matterScroll });
        const link = matterFrom ? document.querySelector<HTMLElement>(`main a[href="${CSS.escape(matterFrom)}"]`) : null;
        link?.focus({ preventScroll: true });
      }),
    );
  attempt(60);
}

let navigated = false;
/** Whether this visit has moved from the page it opened on: a page that arrives then takes focus, a first load never. */
export const hasNavigated = () => navigated;

/** Programmatic SPA navigation to a clean path route (no #). */
export function navigate(route: string, opts?: { replace?: boolean; preserveQuery?: boolean; from?: string | null }) {
  const clean = route.replace(/^#/, "").replace(/^\/+/, "").replace(/\/+$/, "");
  const now = canonical(clean || homePage());
  const search = opts?.preserveQuery ? location.search : lookSearch(location.search);
  const url = routeHref(now) + search;
  const currentUrl = location.pathname + location.search + location.hash;
  navigated = true;
  returnTo = null;
  returning?.abort();
  if (url !== currentUrl) {
    if (opts?.replace) {
      history.replaceState(stateOf(), "", url);
    } else {
      leave(opts?.from ?? null);
      history.pushState(mark(), "", url);
      entry = stateOf()[SEEN];
    }
  }
  window.dispatchEvent(new CustomEvent(NAV_EVENT));
}

/** The current route. Navigating scrolls back to the top, as a new page would. */
export function useRoute(): string {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    claimEntry(false);
    /* A transition keeps the old page up while the new page's chunk loads. */
    const sync = (dropQuery: boolean) => {
      navigated = true;
      const next = readRoute();
      claimEntry(dropQuery);
      startTransition(() => setRoute(next));
    };
    const onNav = () => sync(false);
    const onPopOrHash = (e: Event) => {
      if (e.type === "popstate") crossEntry();
      sync(true);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return lendRoute(e);
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download")) return;
      const href = link.getAttribute("href");
      /* <base href> would send a bare hash to the site root, where it reads as an old #part address. */
      if (href && isBareHash(href)) {
        e.preventDefault();
        const id = href.slice(1);
        const place = document.getElementById(id);
        if (place) return place.scrollIntoView();
        const part = demoRoute(href);
        if (part) navigate(part);
        return;
      }
      const target = routeFromHref(href);
      if (!target) return;
      e.preventDefault();
      navigate(target, { from: href });
    };
    window.addEventListener(NAV_EVENT, onNav);
    window.addEventListener("popstate", onPopOrHash);
    window.addEventListener("hashchange", onPopOrHash);
    document.addEventListener("click", onClick);
    /* The middle button never clicks. */
    document.addEventListener("auxclick", onClick);
    return () => {
      window.removeEventListener(NAV_EVENT, onNav);
      window.removeEventListener("popstate", onPopOrHash);
      window.removeEventListener("hashchange", onPopOrHash);
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
    };
  }, []);

  /* Scroll when the new page is on screen, not when the URL changes, so the old page never jumps. */
  const shown = useRef(route);
  useLayoutEffect(() => {
    if (shown.current === route) return;
    shown.current = route;
    window.scrollTo({ top: 0 });
    /* Several of these hooks are mounted at once and each scrolls up as it shows the page, so each starts the return again. */
    if (returnTo) goBackTo(returnTo);
  }, [route]);
  return route;
}
