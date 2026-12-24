/**
 * Every part's name in a plain list, with a search above it. One list, in three places: under the wall on the home page
 * (`page`), beside every page of a world from 1024px (`rail`), and in the header's All parts sheet (`sheet`), so a name
 * is where you left it wherever you look. "/" reaches the search (search.tsx finds it by data-sidebar-filter).
 *
 * - At rest: the groups and their names, all open. A group's heading is ink, the names grey, and the part on screen sits
 *   on a soft fill. The rail and the sheet keep their search still and open with that part in view.
 * - Typing: one flat list, best first (findParts), with the other name that found a row in grey at its right. Down moves
 *   from the field into the names, Up from the first returns, Enter opens, and Esc clears before it closes anything.
 * - The rail's box carries the ⌘K button, "Search everything", since the header leaves its own out there.
 */
import { useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useState, type KeyboardEvent, useRef } from "react";
import { CommandIcon, SearchIcon, XIcon } from "@/components/icons";
import { Kbd } from "@/components/kbd";
import { useDevice } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import type { Material } from "./look";
import { findParts, partSections, type PartItem, type PartMatch } from "./part-index";
import { prefetchPage } from "./registry";
import { navigate, routeHref } from "./route";
import { useOpenSearch } from "./search";

/* A group's names in columns by the list's own width, read across. One column under 16rem, so large text on a phone
   never pushes the page sideways; the rail is narrower than that and always has one. */
const COLUMNS = "grid grid-cols-1 content-start gap-x-6 @min-[16rem]:grid-cols-2 @min-[38rem]:grid-cols-3 @min-[60rem]:grid-cols-4";

const LINK =
  "matter-target relative flex min-h-7 items-center rounded-control px-2 text-small select-none pointer-coarse:min-h-control-md [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  "hover:underline underline-offset-4 forced-colors:aria-[current=page]:border ";

/* Plain has no grey to fill with, so its current part is underlined, as its header's section is. */
const CURRENT = "bg-surface-2 font-title text-fg in-[[data-material=flat]]:bg-fg/8 in-[[data-material=plain]]:underline";

const BOX_BUTTON =
  "matter-target relative grid h-6 min-w-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus pointer-coarse:h-control-md pointer-coarse:min-w-11";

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
  /* Two parts can share a title across kinds (Depth's Context meter and its study), and a flat list has no heading to
     tell them apart. */
  const twice = new Set(matches.filter((m) => matches.some((o) => o !== m && o.title === m.title)).map((m) => m.title));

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

  const onFieldKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || !e.currentTarget.value.trim()) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      links()[0]?.focus();
    } else if (e.key === "Enter") {
      const hit = findParts(material, e.currentTarget.value)[0];
      if (!hit) return;
      e.preventDefault();
      onPick?.();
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
    const word = item.word ?? (twice.has(item.title) && item.route.includes("/study/") ? "study" : undefined);
    return (
      <li key={`${item.section}-${item.id}`} className="min-w-0">
        <a
          href={routeHref(item.route)}
          aria-current={item.id === currentId ? "page" : undefined}
          onPointerEnter={item.page ? () => prefetchPage(item.page!) : undefined}
          onFocus={item.page ? () => prefetchPage(item.page!) : undefined}
          onClick={onPick}
          className={LINK + (word ? "flex-wrap justify-between gap-x-3 " : "") + (item.id === currentId ? CURRENT : "text-fg-muted hover:text-fg")}
        >
          <span className="min-w-0 break-words">{item.title}</span>
          {word && <span className="ml-auto min-w-0 font-normal break-words text-fg-subtle">{word}</span>}
        </a>
      </li>
    );
  };

  /* The rail and the sheet open on the part you are on: the rail moves only if it is out of sight, the sheet puts it in
     its upper third. They scroll themselves, never the page. Matches are read from the top. */
  useLayoutEffect(() => {
    const view = box.current;
    if (!view || !scrolls) return;
    if (needle) {
      view.scrollTop = 0;
      return;
    }
    const on = view.querySelector<HTMLElement>('[aria-current="page"]');
    if (!on) return;
    const at = on.getBoundingClientRect().top - view.getBoundingClientRect().top;
    if (layout === "sheet") view.scrollTop += at - view.clientHeight / 4;
    else if (at < 0 || at > view.clientHeight - 48) view.scrollTop += at - view.clientHeight / 2;
  }, [layout, scrolls, currentId, needle]);

  return (
    <div className={"@container w-full min-w-0 " + (scrolls ? "flex min-h-0 flex-1 flex-col gap-1" : "grid content-start gap-4")}>
      <div className={"grid gap-2 " + (scrolls ? "shrink-0 " : "") + (rail ? "pt-6" : "")}>
        <div className={"flex h-control-md w-full max-w-100 min-w-0 items-center gap-2 rounded-control pl-3 " + (rail ? "bg-surface-2 pr-2 " : "bg-surface-1 pr-3 outline-1 -outline-offset-1 outline-line-control ") + "has-[input:focus]:outline-(length:--focus-width) has-[input:focus]:-outline-offset-(--focus-width) has-[input:focus]:outline-solid has-[input:focus]:outline-focus"}>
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
              className={BOX_BUTTON}
            >
              {rail && !coarse ? <Kbd>esc</Kbd> : <XIcon size={12} aria-hidden="true" />}
            </button>
          ) : (
            rail && (
              <button type="button" aria-label="Search everything" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" onClick={openSearch} className={BOX_BUTTON}>
                {/* A keycap where there is a keyboard to press. */}
                {coarse ? <CommandIcon size={16} aria-hidden="true" /> : <Kbd>⌘K</Kbd>}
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
              (rail ? "min-h-0 pt-2 [scrollbar-width:none]" : "min-h-48 pt-1")
            : "grid content-start gap-4"
        }
      >
        {needle ? (
          matches.length ? (
            <ul aria-label="Matches" className="grid w-full max-w-100 content-start">
              {matches.map(link)}
            </ul>
          ) : (
            <p className="px-2 text-small text-fg-muted">No matches for {needle}.</p>
          )
        ) : (
          sections.map((section) => {
            const titleId = `${id}-${section.id}`;
            /* The ten groups of Components carry their own headings, so the section's is for a screen reader. */
            const grouped = section.groups.some((g) => g.category);
            return (
              <section key={section.id} aria-labelledby={titleId} className="grid shrink-0 content-start gap-4">
                <Heading id={titleId} className={grouped ? "sr-only" : "-mb-3 px-2 text-small font-title text-fg"}>
                  {section.label}
                </Heading>
                {section.groups.map((g) => (
                  <div key={g.category ?? section.id} className="grid min-w-0 content-start gap-1">
                    {g.category && <Sub className="px-2 text-small font-title text-fg">{g.category}</Sub>}
                    <ul aria-label={g.category ?? section.label} className={COLUMNS}>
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
