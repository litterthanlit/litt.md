/**
 * Every part's name in a plain list, with a search above it. One list, in three places: under the wall on the home page
 * (`page`), beside every page of a world from 1024px (`rail`), and in the header's All parts sheet (`sheet`), so a name
 * is where you left it wherever you look. "/" reaches the search (search.tsx finds it by data-sidebar-filter).
 *
 * - At rest: the groups and their names, all open. A group's heading is an icon and ink words; its names sit inward,
 *   under those words, in grey, and the part on screen sits
 *   on a soft fill. The rail and the sheet keep their search still and open with that part in view.
 * - Typing: one flat list, best first (findParts), with the other name that found a row in grey at its right. Down moves
 *   from the field into the names, Up from the first returns, Enter opens, and Esc clears before it closes anything.
 * - The rail's box carries the ⌘K button, "Search everything", since the header leaves its own out there.
 */
import { useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useState, type KeyboardEvent, useRef } from "react";
import {
  BagIcon,
  ChartBarIcon,
  CheckCircleIcon,
  CommandIcon,
  CursorIcon,
  DatabaseIcon,
  EditIcon,
  FileIcon,
  GridIcon,
  LayersIcon,
  LightbulbIcon,
  MenuIcon,
  MonitorIcon,
  SearchIcon,
  SidebarIcon,
  SlidersIcon,
  SparkleIcon,
  XIcon,
} from "@/components/icons";
import { Kbd } from "@/components/kbd";
import { useDevice } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import type { ComponentGroup } from "./catalog";
import type { Material } from "./look";
import { findParts, partsElsewhere, partSections, type PartItem, type PartMatch, type PartSectionId } from "./part-index";
import { prefetchPage } from "./registry";
import { navigate, routeHref } from "./route";
import { useOpenSearch } from "./search";
import { SEARCH_KEYS } from "./search-keys";

/* A group's names in columns by the list's own width, read across. One column under 16rem, so large text on a phone
   never pushes the page sideways; the rail is narrower than that and always has one. */
const COLUMNS = "grid grid-cols-1 content-start gap-x-6 @min-[16rem]:grid-cols-2 @min-[38rem]:grid-cols-3 @min-[60rem]:grid-cols-4";

/* Each heading's icon, by the name it stands beside. */
export const HEADING_ICONS = {
  Actions: CursorIcon,
  Inputs: EditIcon,
  Selection: CheckCircleIcon,
  Overlays: LayersIcon,
  Navigation: MenuIcon,
  Layout: SidebarIcon,
  Data: DatabaseIcon,
  Charts: ChartBarIcon,
  Commerce: BagIcon,
  "AI & Agents": SparkleIcon,
  "Interactive Studies": LightbulbIcon,
  instruments: SlidersIcon,
  blocks: GridIcon,
  screens: MonitorIcon,
  docs: FileIcon,
} satisfies Record<ComponentGroup | "Interactive Studies" | Exclude<PartSectionId, "components">, typeof FileIcon>;

/* The icon stands under the search box's own, and the words under what you type. The names start on that same edge:
   28px in, and 8px of the row's own padding. */
const HEADING = "flex items-center gap-2 px-3 text-small font-title text-fg";
const INWARD = "pl-7 ";

function HeadingIcon({ of }: { of: string }) {
  const Glyph = HEADING_ICONS[of as keyof typeof HEADING_ICONS];
  return Glyph ? <Glyph size={16} className="shrink-0 text-fg-muted" /> : null;
}

const LINK =
  "matter-target relative flex min-h-7 items-center rounded-control px-2 text-small select-none pointer-coarse:min-h-control-md [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  "hover:underline underline-offset-4 forced-colors:aria-[current=page]:border ";

/* Plain has no grey to fill with, so its current part is underlined, as its header's section is. */
const CURRENT = "bg-surface-2 font-title text-fg in-[[data-material=flat]]:bg-fg/8 in-[[data-material=plain]]:underline";

const BOX_BUTTON =
  "matter-target relative grid h-6 min-w-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus pointer-coarse:h-control-md pointer-coarse:min-w-11";

/* Depth's quiet button (depth-actions.css): no face until it is hovered or focused. */
const QUIET = { "data-depth-part": "button", "data-variant": "ghost" };

/** Where the names open: the current one in sight, and a row or a heading starting clean at the top edge. Read from
    offsets, which a sheet's entrance does not bend. */
function openingScroll(view: HTMLElement, on: HTMLElement, sheet: boolean): number {
  /* The sheet's body scrolls too when there is little height, and its foot then covers the end of the names. */
  let seen = view.clientHeight;
  for (let up = view.parentElement; up; up = up.parentElement) {
    if (up.scrollHeight > up.clientHeight && getComputedStyle(up).overflowY !== "visible") {
      seen = Math.min(seen, up.getBoundingClientRect().top + up.clientHeight - view.getBoundingClientRect().top);
      break;
    }
  }
  const row = on.offsetHeight;
  const at = on.offsetTop;
  if (!sheet && at >= view.scrollTop && at + row <= view.scrollTop + seen) return view.scrollTop;
  const most = view.scrollHeight - view.clientHeight;
  const want = Math.min(most, Math.max(0, at - (sheet ? view.clientHeight / 4 : view.clientHeight / 2)));
  const low = at - Math.max(0, sheet ? Math.min(view.clientHeight * 0.34 - row / 2, seen - row) : seen - row);
  /* A heading a screen reader alone gets is positioned out of the flow, so it is no place to start. */
  const starts = [...view.querySelectorAll<HTMLElement>("li, h2:not(.sr-only), h3:not(.sr-only), h4:not(.sr-only)")].filter(
    (el) => el.offsetTop <= at && el.offsetTop <= most,
  );
  const near = starts.filter((el) => el.offsetTop >= low);
  const nearest = (list: HTMLElement[]) => list.sort((a, b) => Math.abs(a.offsetTop - want) - Math.abs(b.offsetTop - want))[0];
  /* At the list's end it cannot scroll far enough to meet `low`: the last place to start below that will do. */
  const best = nearest(near.filter((el) => el.tagName !== "LI" && Math.abs(el.offsetTop - want) <= row * 2)) ?? nearest(near) ?? starts.at(-1);
  return best ? best.offsetTop : want;
}

export function PartsList({
  material,
  currentId,
  onPick,
  heading = "h3",
  layout = "page",
}: {
  material: Material;
  /** The part on screen, marked with aria-current. */
  currentId?: string;
  /** Called as a name is followed, for a sheet that has to close. */
  onPick?: () => void;
  /** The level of a section's title; groups sit one under it. */
  heading?: "h2" | "h3" | "h4";
  /** Where the list stands: in the page's flow, as the narrow column beside a page, or in the header's sheet. */
  layout?: "page" | "rail" | "sheet";
}) {
  const Heading = heading;
  const Sub = heading === "h2" ? "h3" : heading === "h3" ? "h4" : "h5";
  const rail = layout === "rail";
  const scrolls = layout !== "page";
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const needle = useDeferredValue(query).trim();
  const id = useId();
  const { coarse } = useDevice();
  const openSearch = useOpenSearch();
  const sections = useMemo(() => partSections(material), [material]);
  const matches = useMemo(() => findParts(material, needle), [material, needle]);
  useEffect(() => {
    if (!window.requestIdleCallback) return;
    const idle = window.requestIdleCallback(() => partsElsewhere(material));
    return () => window.cancelIdleCallback(idle);
  }, [material]);
  /* Said once typing pauses, not on every key. */
  useEffect(() => {
    if (!needle) return setAnnouncement("");
    const said = matches.length ? `${sentence(inWords(matches.length))} ${matches.length === 1 ? "match" : "matches"}` : "No matches";
    const timer = setTimeout(() => setAnnouncement(`${said} for ${needle}`), 250);
    return () => clearTimeout(timer);
  }, [needle, matches.length]);

  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null); // the names, which in the rail and the sheet scroll under the search
  const links = () => [...(box.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [])];

  /* Esc in a filled search, or on a name it found, clears it first. The sheet the list is in hears keys on the document
     before the field does, so this one is taken from the window. */
  const filled = query !== "";
  useEffect(() => {
    if (!filled) return;
    const clear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !(e.target === input.current || box.current?.contains(e.target as Node))) return;
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
      input.current?.focus();
    };
    window.addEventListener("keydown", clear, true);
    return () => window.removeEventListener("keydown", clear, true);
  }, [filled]);

  /* A result that is followed has done its job: the whole list comes back, open on where you went. */
  const pick = () => {
    setQuery("");
    onPick?.();
  };

  const onFieldKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || !e.currentTarget.value.trim()) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      links()[0]?.focus();
    } else if (e.key === "Enter") {
      const hit = findParts(material, e.currentTarget.value)[0];
      if (!hit) return;
      e.preventDefault();
      pick();
      navigate(hit.route);
    }
  };

  const onNamesKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!needle || (e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const all = links();
    const at = all.indexOf(e.target as HTMLAnchorElement);
    if (at < 0) return;
    e.preventDefault();
    if (e.key === "ArrowUp" && at === 0) input.current?.focus();
    else all[at + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
  };

  const link = (item: PartItem & Partial<PartMatch>) => {
    const { word } = item;
    return (
      <li key={`${item.section}-${item.id}`} className="min-w-0">
        <a
          href={routeHref(item.route)}
          aria-current={item.id === currentId ? "page" : undefined}
          onPointerEnter={item.page ? () => prefetchPage(item.page!) : undefined}
          onFocus={item.page ? () => prefetchPage(item.page!) : undefined}
          onClick={pick}
          className={LINK + (word ? "flex-wrap justify-between gap-x-3 " : "") + (item.id === currentId ? CURRENT : "text-fg-muted hover:text-fg")}
        >
          <span className="min-w-0 break-words">{item.title}</span>
          {word && <span className="ml-auto min-w-0 font-normal break-words text-fg-subtle">{word}</span>}
        </a>
      </li>
    );
  };

  /* The rail and the sheet open on the part you are on: the rail moves only if it is out of sight, the sheet puts it in
     its upper third. Either way the first thing under the search is whole. They scroll themselves, never the page.
     Matches are read from the top. */
  useLayoutEffect(() => {
    const view = box.current;
    if (!view || !scrolls) return;
    if (needle) {
      view.scrollTop = 0;
      return;
    }
    const on = view.querySelector<HTMLElement>('[aria-current="page"]');
    if (on) view.scrollTop = openingScroll(view, on, layout === "sheet");
  }, [layout, scrolls, currentId, needle]);

  return (
    <div className={"@container w-full min-w-0 " + (scrolls ? "flex min-h-0 flex-1 flex-col gap-3" : "grid content-start gap-4")}>
      <div className={"grid gap-2 " + (scrolls ? "shrink-0 " : "") + (rail ? "pt-6" : "")}>
        <div className={"flex h-control-md w-full max-w-100 min-w-0 items-center gap-2 rounded-control pl-3 " + (rail ? "bg-surface-2 pr-2 " : "matter-edge bg-surface-1 pr-3 outline-1 -outline-offset-1 outline-line-control ") + "has-[input:focus]:outline-(length:--focus-width) has-[input:focus]:-outline-offset-(--focus-width) has-[input:focus]:outline-solid has-[input:focus]:outline-focus"}>
          <SearchIcon size={16} aria-hidden="true" className="shrink-0 text-fg-subtle" />
          <input
            ref={input}
            type="search"
            size={1}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onFieldKey}
            placeholder="Search parts"
            aria-label="Search parts"
            aria-keyshortcuts="/"
            aria-describedby={`${id}-hint`}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            /* Depth's field styles (depth-fields.css, a registry file) and test-depth.mjs find the box by this name. */
            data-sidebar-filter=""
            className="w-full min-w-0 flex-1 bg-transparent text-small text-fg outline-none placeholder:text-fg-subtle [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              aria-label={rail && !coarse ? "Clear search (esc)" : "Clear search"}
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
              {...QUIET}
              className={BOX_BUTTON}
            >
              {rail && !coarse ? <Kbd>esc</Kbd> : <XIcon size={12} aria-hidden="true" />}
            </button>
          ) : (
            rail && (
              <button type="button" {...QUIET} aria-label="Search everything" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" onClick={openSearch} className={BOX_BUTTON}>
                {/* A keycap where there is a keyboard to press. */}
                {coarse ? <CommandIcon size={16} aria-hidden="true" /> : <Kbd>{SEARCH_KEYS}</Kbd>}
              </button>
            )
          )}
        </div>
        <p id={`${id}-hint`} className="sr-only">
          Down arrow moves into the matches. Enter opens the first.
        </p>
        <div role="status" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
      </div>

      {/* Positioned, so the names' hidden words scroll with them rather than stretching the page. */}
      <div
        ref={box}
        onKeyDown={onNamesKey}
        data-part-names=""
        className={
          scrolls
            ? "relative -mx-2 flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-2 pb-12 " +
              (rail ? "min-h-0 pt-1 [scrollbar-width:none]" : "min-h-48 pt-1")
            : "grid content-start gap-4"
        }
      >
        {needle ? (
          matches.length ? (
            <ul aria-label="Matches" className={INWARD + "grid w-full max-w-100 content-start"}>
              {matches.map(link)}
            </ul>
          ) : (
            <p className="pr-2 pl-9 text-small text-fg-muted">No matches for {needle}.</p>
          )
        ) : (
          sections.map((section) => {
            const titleId = `${id}-${section.id}`;
            /* The ten groups of Components carry their own headings, so the section's is for a screen reader. */
            const grouped = section.groups.some((g) => g.category);
            return (
              <section key={section.id} aria-labelledby={titleId} className="grid shrink-0 content-start gap-4">
                <Heading id={titleId} className={grouped ? "sr-only" : "-mb-3 " + HEADING}>
                  {!grouped && <HeadingIcon of={section.id} />}
                  {section.label}
                </Heading>
                {section.groups.map((g) => (
                  <div key={g.category ?? section.id} className="grid min-w-0 content-start gap-1">
                    {g.category && (
                      <Sub className={HEADING}>
                        <HeadingIcon of={g.category} />
                        {g.category}
                      </Sub>
                    )}
                    <ul aria-label={g.category ?? section.label} className={INWARD + COLUMNS}>
                      {g.items.map(link)}
                    </ul>
                  </div>
                ))}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
