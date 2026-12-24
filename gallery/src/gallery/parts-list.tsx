/**
 * Every part's name in a plain list, with a search above it that filters as you type and opens the first match with
 * Enter. One list, in three places: under the wall on the home page, beside every page of a world from 1024px (`rail`),
 * and in the header's All parts sheet, so a name is where you left it wherever you look. "/" reaches the search (search.tsx finds it by data-sidebar-filter).
 */
import { useDeferredValue, useEffect, useId, useMemo, useState, type KeyboardEvent, useRef } from "react";
import { SearchIcon, XIcon } from "@/components/icons";
import { inWords, sentence } from "@/motion/words";
import type { Material } from "./look";
import { partSections, type PartItem } from "./part-index";
import { prefetchPage } from "./registry";
import { navigate, routeHref } from "./route";

/* The list sits in columns by its own width, so the sheet and the page share one set of rules. */
/* One column under 16rem, so large text on a phone never pushes the page sideways. */
const COLUMNS = "columns-1 gap-x-6 @min-[16rem]:columns-2 @min-[38rem]:columns-3 @min-[60rem]:columns-4";

const LINK =
  "matter-target relative flex min-h-8 items-center rounded-control px-2 text-small select-none pointer-coarse:min-h-control-md [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  "hover:underline underline-offset-4 forced-colors:aria-[current=page]:border ";

export function PartsList({
  material,
  currentId,
  onPick,
  heading = "h3",
  rail = false,
}: {
  material: Material;
  /** The part on screen, marked with aria-current. */
  currentId?: string;
  /** Called as a name is followed, for a sheet that has to close. */
  onPick?: () => void;
  /** The level of a section's title; categories sit one under it. */
  heading?: "h2" | "h3" | "h4";
  /** The list beside a page: one narrow column, that opens with the current part in view. */
  rail?: boolean;
}) {
  const Heading = heading;
  const Sub = heading === "h2" ? "h3" : heading === "h3" ? "h4" : "h5";
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const needle = useDeferredValue(query).trim().toLowerCase();
  const id = useId();
  const sections = useMemo(() => partSections(material), [material]);
  const shown = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          groups: s.groups
            .map((g) => ({ ...g, items: g.items.filter((i) => i.title.toLowerCase().includes(needle)) }))
            .filter((g) => g.items.length),
        }))
        .filter((s) => s.groups.length),
    [sections, needle],
  );
  const matches = shown.flatMap((s) => s.groups.flatMap((g) => g.items));

  /* Said once typing pauses, not on every key. */
  useEffect(() => {
    if (!needle) return setAnnouncement("");
    const said = matches.length ? `${sentence(inWords(matches.length))} ${matches.length === 1 ? "match" : "matches"}` : "No matches";
    const timer = setTimeout(() => setAnnouncement(`${said} for ${query.trim()}`), 250);
    return () => clearTimeout(timer);
  }, [needle, matches.length, query]);

  /* Esc in a filled search clears it first. The sheet the list is in hears keys on the document before the field does,
     so this one is taken from the window. */
  const input = useRef<HTMLInputElement>(null);
  const filled = query !== "";
  useEffect(() => {
    if (!filled) return;
    const clear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.target !== input.current) return;
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
    };
    window.addEventListener("keydown", clear, true);
    return () => window.removeEventListener("keydown", clear, true);
  }, [filled]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing || !needle) return;
    const first = e.currentTarget.value.trim().toLowerCase();
    const hit = sections.flatMap((s) => s.groups.flatMap((g) => g.items)).find((i) => i.title.toLowerCase().includes(first));
    if (!hit) return;
    e.preventDefault();
    onPick?.();
    navigate(hit.route);
  };

  const link = (item: PartItem) => (
    <li key={`${item.section}-${item.id}`} className="break-inside-avoid">
      <a
        href={routeHref(item.route)}
        aria-current={item.id === currentId ? "page" : undefined}
        onPointerEnter={item.page ? () => prefetchPage(item.page!) : undefined}
        onFocus={item.page ? () => prefetchPage(item.page!) : undefined}
        onClick={onPick}
        className={LINK + (item.id === currentId ? "bg-surface-2 font-title text-fg" + (rail ? "" : " underline") : "text-fg-muted hover:text-fg")}
      >
        <span className="min-w-0">{item.title}</span>
      </a>
    </li>
  );

  /* Once per page: the rail scrolls itself, never the page, to the part you are on. */
  const box = useRef<HTMLDivElement>(null); // the rail's names, which scroll under its search
  useEffect(() => {
    const on = rail ? box.current?.querySelector<HTMLElement>('[aria-current="page"]') : null;
    const view = box.current;
    if (!on || !view) return;
    const at = on.getBoundingClientRect().top - view.getBoundingClientRect().top;
    if (at < 0 || at > view.clientHeight - 48) view.scrollTop += at - view.clientHeight / 2;
  }, [rail, currentId]);

  return (
    <div className={"@container w-full min-w-0 " + (rail ? "flex min-h-0 flex-col gap-2" : "grid content-start gap-8")}>
      <div className={"grid gap-2 " + (rail ? "shrink-0 pt-6" : "")}>
        <div className={"flex h-control-md w-full max-w-100 min-w-0 items-center gap-2 rounded-control px-3 " + (rail ? "bg-surface-2 " : "bg-surface-1 outline-1 -outline-offset-1 outline-line-control ") + "focus-within:outline-(length:--focus-width) focus-within:-outline-offset-(--focus-width) focus-within:outline-focus"}>
          <SearchIcon size={16} aria-hidden="true" className="shrink-0 text-fg-subtle" />
          <input
            ref={input}
            type="search"
            size={1}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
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
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={(e) => {
                setQuery("");
                e.currentTarget.parentElement?.querySelector("input")?.focus();
              }}
              className="matter-target relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-1 focus-visible:outline-focus"
            >
              <XIcon size={12} aria-hidden="true" />
            </button>
          )}
        </div>
        <p id={`${id}-hint`} className="sr-only">
          Enter opens the first match.
        </p>
        <div role="status" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
      </div>

      {/* Beside a page the search stays put and the names scroll under it. Positioned, so the names' hidden words
          scroll with it rather than stretching the page. */}
      <div ref={box} className={rail ? "relative -mx-2 grid min-h-0 content-start gap-5 overflow-y-auto overscroll-contain px-2 pt-2 pb-12 [scrollbar-width:none]" : "contents"}>
      {!shown.length && <p className="text-small text-fg-muted">No matches for {query.trim()}.</p>}
      {shown.map((section) => {
        const titleId = `${id}-${section.id}`;
        const count = section.groups.reduce((n, g) => n + g.items.length, 0);
        return (
          <section key={section.id} aria-labelledby={titleId} className={rail ? "grid gap-2" : "grid gap-5 border-t border-line pt-4"}>
            <Heading className={"flex items-baseline gap-2 px-2 font-title text-fg " + (rail ? "text-small" : "text-body")}>
              <span id={titleId}>{section.label}</span>
              <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">{count}</span>
              <span className="sr-only">, {inWords(count)}</span>
            </Heading>
            <div className={COLUMNS}>
              {section.groups.map((g) => (
                /* A group with a title stays in one column. A section without them (Docs) flows across the columns instead. */
                <div key={g.category ?? section.id} className={(rail ? "mb-4" : "mb-8") + (g.category ? " grid break-inside-avoid-column gap-0.5" : "")}>
                  {g.category && <Sub className={"px-2 pb-1 text-small " + (rail ? "text-fg-subtle" : "font-title text-fg")}>{g.category}</Sub>}
                  <ul aria-label={g.category ?? section.label}>{g.items.map(link)}</ul>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      </div>
    </div>
  );
}
