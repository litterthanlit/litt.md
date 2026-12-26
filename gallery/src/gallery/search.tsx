/**
 * Search: ⌘K (or Ctrl+K), or / when nothing is being typed into, or the Search button in the header, on the overview and
 * on the Showcase's discovery toolbar (discovery.tsx), opens Matter UI's own Command menu over every page of the gallery
 * (or, inside a world, every component in that world) and a few of the Customize choices.
 *
 * - One menu for the whole gallery, owned here and mounted by the shell. Its code (search-menu.tsx) is a chunk of its
 *   own, fetched once the page is idle, so the shell stays small and the field is there when the keys are pressed. What
 *   is typed before the field exists is held and handed to it.
 * - The shortcut listens in the capture phase and stops there, so a Command menu demo on the overview's wall, which
 *   binds ⌘K for itself, never opens a second menu. The Command menu's own page keeps ⌘K for its demo, which is what
 *   that page documents, and its Search button still opens the gallery's.
 * - Beside a world's pages the list's own box carries the button (parts-list.tsx), so the header leaves Search out
 *   from 1024px.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useDevice } from "@/motion";
import { Button } from "@/components/button";
import { SearchIcon } from "@/components/icons";
import { Kbd } from "@/components/kbd";
import type { Material } from "./look";
import { SEARCH_KEYS } from "./search-keys";

let loaded: typeof import("./search-menu").default | null = null;
const load = () => import("./search-menu").then((m) => (loaded = m.default));
const OpenSearch = createContext<() => void>(() => {});
/* A world's pages mount their own provider, scoped to the world, inside the shell's: only the innermost one answers the keys. */
const Nested = createContext(false);
let innerMounted = 0;

/** Whether a key press landed in a text-entry control where "/" should be typed as text. */
function isTextInput(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : null;
  if (!el) return false;
  return !!el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='textbox'], [role='combobox']");
}

/** Whether a key press landed where the keyboard is writing or choosing: a field, a select, an editable, or an open dialog or menu. */
function typing(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : null;
  if (!el) return false;
  return isTextInput(el) || !!el.closest("[role='dialog'], [role='menu'], [role='listbox']");
}

/** The gallery's search, for the page on screen. The Command menu's page keeps ⌘K for its own demo. */
export function SearchProvider({ pageId, world, children }: { pageId: string | undefined; world?: Material; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [Menu, setMenu] = useState(() => loaded);
  /* What has been typed since the menu was asked for, until its field can take it; null when nothing is waiting. */
  const held = useRef<string | null>(null);
  const change = (next: boolean) => {
    held.current = next ? "" : null;
    if (next) setUsed(true);
    setOpen(next);
  };
  const show = () => change(true);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (Menu) return;
    const get = () =>
      void load().then(
        (m) => setMenu(() => m),
        /* The menu could not be fetched: nothing is open and no key is held, and the next press tries again. */
        () => change(false),
      );
    if (openRef.current) return get();
    if (!window.requestIdleCallback) {
      const timer = window.setTimeout(get, 1500);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(get, { timeout: 4000 });
    return () => window.cancelIdleCallback(idle);
  }, [Menu, open]);

  useEffect(() => {
    if (!open || !Menu) return;
    let frame = 0;
    const hand = () => {
      const field = document.querySelector<HTMLInputElement>("[role='dialog'] [data-command-search] input");
      if (!field) {
        frame = requestAnimationFrame(hand);
        return;
      }
      const text = held.current;
      held.current = null;
      if (!text) return;
      /* Through the input's own setter, so React hears it as typing. */
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    };
    hand();
    return () => cancelAnimationFrame(frame);
  }, [open, Menu]);

  const nested = useContext(Nested);
  useEffect(() => {
    if (!nested) return;
    innerMounted++;
    return () => {
      innerMounted--;
    };
  }, [nested]);

  useEffect(() => {
    /* The Command menu's page keeps ⌘K for its demo; "/" still finds the list's box there. */
    const demo = pageId === "command-menu";
    const onKey = (e: KeyboardEvent) => {
      if (!nested && innerMounted > 0) return;
      if (held.current !== null && !e.metaKey && !e.ctrlKey && !e.altKey && !e.isComposing && (e.key.length === 1 || ["Escape", "Backspace", "Enter"].includes(e.key))) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") change(false);
        else if (e.key === "Backspace") held.current = held.current.slice(0, -1);
        else if (e.key.length === 1) held.current += e.key;
        return;
      }
      /* "/" focuses the names list's search when one is drawn (under the home wall, or in the All parts sheet),
         otherwise opens global search — never stealing "/" from a text field. */
      if (e.key === "/" && !e.isComposing && !e.metaKey && !e.ctrlKey && !e.altKey && !isTextInput(e.target)) {
        const filters = [...document.querySelectorAll<HTMLInputElement>("input[data-sidebar-filter]")].filter(
          (el) => el.getClientRects().length > 0 && !el.closest("[inert]"),
        );
        const targetEl = e.target instanceof Element ? e.target : null;
        const inDialog = targetEl?.closest("[role='dialog']");
        const filter = (inDialog ? filters.find((f) => inDialog.contains(f)) : filters[0]) ?? null;
        if (filter) {
          e.preventDefault();
          e.stopPropagation();
          filter.focus();
          filter.select();
          return;
        }
        if (!demo && !typing(e.target)) {
          e.preventDefault();
          e.stopPropagation();
          change(true);
          return;
        }
      }
      if (demo || e.isComposing || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      e.stopPropagation();
      change(!openRef.current);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pageId, nested]);

  return (
    <OpenSearch.Provider value={show}>
      <Nested.Provider value={true}>{children}</Nested.Provider>
      {used && Menu && <Menu open={open} onOpenChange={change} world={world} />}
    </OpenSearch.Provider>
  );
}

/** Opens search, for a control that draws its own button (the discovery toolbar's). */
export function useOpenSearch(): () => void {
  return useContext(OpenSearch);
}

/**
 * The button that opens search. In the header it is quiet (ghost, sm) and an icon on a phone; on the overview it is a
 * hero action beside Get started, so lg (R9), as a raised block. The shortcut hint shows where there is a keyboard to press.
 */
export function SearchButton({ place }: { place: "header" | "hero" }) {
  const open = useContext(OpenSearch);
  const { compact, coarse } = useDevice();
  if (place === "header" && compact) {
    return (
      <Button icon={<SearchIcon />} size="sm" variant="ghost" aria-label="Search" onClick={() => open()} />
    );
  }
  return (
    <Button
      size={place === "hero" ? "lg" : "sm"}
      variant={place === "hero" ? "secondary" : "ghost"}
      icon={<SearchIcon />}
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => open()}
    >
      {place === "hero" ? "Search components" : "Search"}
    
{coarse ? undefined : <Kbd>{SEARCH_KEYS}</Kbd>}
</Button>
  );
}
