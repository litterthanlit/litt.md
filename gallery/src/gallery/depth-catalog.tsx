import { useMemo, useState } from "react";
import { ExpandIcon } from "@/components/icons";
import { Toaster } from "@/components/toast";
import { isCoreComponent } from "./catalog";
import { depthDescriptions } from "./depth-descriptions";
import type { PageEntry } from "./registry";
import { DepthControls } from "./depth-controls";
import { openViewer, ViewerHost } from "./flat-viewer";
import { lineIn, PAGE_GROUPS } from "./kit";
import { shelvesOf } from "./play-object/takes";
import { routeHref } from "./route";
import { WallTile } from "./wall-tile";
import "./depth-catalog.css";

type Filters = { query: string; group: string; view: "grid" | "list" };
const hrefOf = (page: { id: string }) => routeHref("flat/" + page.id);
const description = (page: PageEntry) => depthDescriptions[page.id] ?? lineIn(page, "lede", "flat");
// Give each of the first rows a mix of visual, audio and agent interactions.
// The three taller previews share the third row on wide screens.
const opening = ["card-picker", "audio-player", "heatmap", "agent-shapes", "composer", "date-picker", "checkpoint-rewind", "parallel-agents"];

function catalogPages() {
  const parts = shelvesOf("flat").flatMap(s => s.pages).filter(isCoreComponent);
  const rank = new Map(opening.map((id, index) => [id, index]));
  return parts.sort((a, b) => (rank.get(a.id) ?? opening.length) - (rank.get(b.id) ?? opening.length));
}

const normalize = (value: string) => value.toLowerCase().replace(/[-_]/g, " ");

function readFilters(groups: string[]): Filters {
  const params = new URLSearchParams(location.search);
  const category = params.get("category")?.toLowerCase();
  return {
    query: params.get("q") ?? "",
    group: groups.find(g => g.toLowerCase() === category) ?? "All",
    view: params.get("view") === "list" ? "list" : "grid",
  };
}

export function DepthCatalog() {
  // Shelves include each part once. The curated first shelf mixes groups, so
  // filter against each page's original group instead of the shelf label.
  const entries = useMemo(
    () => catalogPages().map(page => ({
      page,
      words: normalize([page.title, page.id, page.group, description(page), ...(page.verbs ?? [])].join(" ")),
      title: normalize(page.title),
    })),
    [],
  );
  const groups = useMemo(
    () => ["All", ...PAGE_GROUPS.filter(group => entries.some(({ page }) => page.group === group))],
    [entries],
  );
  const [filters, setFilters] = useState(() => readFilters(groups));
  const { query, group, view } = filters;
  function change(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    const url = new URL(location.href);
    const values = { q: next.query, category: next.group === "All" ? "" : next.group.toLowerCase(), view: next.view === "list" ? "list" : "" };
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    // Back from a component restores the collection, without a history entry per key.
    history.replaceState(history.state, "", url);
  }

  const terms = useMemo(() => normalize(query).trim().split(/\s+/).filter(Boolean), [query]);
  const results = useMemo(() => {
    const matched = entries.filter(({ page, words }) => {
      if (group !== "All" && page.group !== group) return false;
      return terms.every(term => words.includes(term));
    });
    if (view === "list" || group !== "All" || terms.length) {
      const joined = terms.join(" ");
      const priority = (title: string) =>
        !terms.length ? 0 : title === joined ? 0 : terms.every(term => title.includes(term)) ? 1 : 2;
      matched.sort((a, b) => priority(a.title) - priority(b.title) || a.page.title.localeCompare(b.page.title, "en"));
    }
    return matched.map(({ page }) => page);
  }, [entries, group, terms, view]);
  const count = results.length;
  return (
    <article className="depth-catalog" aria-labelledby="catalog-title">
      <header>
        <div className="catalog-heading">
          <span className="flat-mark" aria-hidden="true"><i /><i /><i /></span>
          <h1 id="catalog-title" tabIndex={-1}>Components</h1>
          <span role="status" aria-atomic="true">{count}<span className="sr-only"> {count === 1 ? "component" : "components"}</span></span>
        </div>
        <DepthControls {...filters} groups={groups} setGroup={group => change({ group })}
          setView={view => change({ view })} setQuery={query => change({ query })} />
      </header>
      <h2 className="sr-only">{group === "All" ? "All categories" : group}</h2>
      <Toaster>
        {count === 0 ? (
          <div className="catalog-empty">
            <h2>{terms.length ? `No components match "${query.trim()}"` : "No components found"}</h2>
            <p>Try a different name or category.</p>
            <button type="button" onClick={() => {
              change({ query: "", group: "All" });
              document.querySelector<HTMLInputElement>(".depth-catalog input")?.focus();
            }}>Clear filters</button>
          </div>
        ) : (
          <ul className={view === "grid" ? "catalog-grid" : "catalog-list"} data-browse={group === "All" && !terms.length || undefined}>
            {results.map((page, at) => {
              const show = (tile: HTMLElement, button: HTMLElement | null) =>
                openViewer({ pages: results, at, hrefOf, tile, returnTo: button ?? tile });
              return (
                <li key={page.id}>
                  {view === "grid" ? (
                    <WallTile page={page} heading="h3" layout="catalog" href={hrefOf(page)} onOpen={show} />
                  ) : (
                    <>
                      <h3><a href={hrefOf(page)}>{page.title}</a></h3>
                      <span>{page.group}</span>
                      <p>{description(page)}</p>
                      <button type="button" aria-label={`Open ${page.title} large`} aria-haspopup="dialog"
                        onClick={e => show(e.currentTarget.closest("li")!, e.currentTarget)}>
                        <ExpandIcon />
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <ViewerHost />
      </Toaster>
    </article>
  );
}
