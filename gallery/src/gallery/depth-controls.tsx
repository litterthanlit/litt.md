import { useRef } from "react";
import { ChevronDownIcon, GridIcon, ListIcon, SearchIcon, XIcon } from "@/components/icons";
import "./depth-controls.css";

type View = "grid" | "list";
type DepthControlsProps = {
  query: string;
  setQuery: (query: string) => void;
  group: string;
  setGroup: (group: string) => void;
  groups: string[];
  view: View;
  setView: (view: View) => void;
};

export function DepthControls({ query, setQuery, group, setGroup, groups, view, setView }: DepthControlsProps) {
  const search = useRef<HTMLInputElement>(null);

  return (
    <div className="depth-controls">
      <div className="depth-search">
        <SearchIcon size={18} />
        <input
          ref={search}
          type="search"
          aria-label="Search components"
          placeholder="Search components"
          autoComplete="off"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              search.current?.focus();
            }}
          >
            <XIcon />
          </button>
        )}
      </div>
      <div className="depth-category">
        <select aria-label="Category" value={group} onChange={event => setGroup(event.target.value)}>
          {groups.map(name => <option key={name} value={name}>{name === "All" ? "All categories" : name}</option>)}
        </select>
        <ChevronDownIcon />
      </div>
      <div className="depth-view" role="group" aria-label="Component view">
        <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}>
          <GridIcon size={18} />
        </button>
        <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}>
          <ListIcon size={18} />
        </button>
      </div>
    </div>
  );
}
