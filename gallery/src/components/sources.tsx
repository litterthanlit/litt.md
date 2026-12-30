/**
 * Sources: where an answer came from (taste/anatomies.md, "Sources"). Sources holds a turn's sources and numbers them
 * once, Citation is the small grey number a markdown renderer puts in the running text, and SourceList is the same sources
 * as rows under the answer, or inside the search call that found them. One Source feeds all three.
 *
 * - Loud: the answer's own words. A citation is a number in grey at the caption size, in the line, with no chip and no
 *   fill at rest. It never grows the line box and takes no underline and no accent. It is a link to the source in a new tab
 *   (rel noreferrer), as citations are everywhere, and the HoverCard's trigger: after the pointer rests 500ms, or at once on
 *   keyboard focus, the card shows the site (small, fg-muted), the title (small, title weight, fg, two lines) as the link
 *   and the passage in quotes (small, fg-muted, four lines).
 * - The list: a label in grey, then an ol, bare in the turn, with no paper, no count and no times. Each row is one link to
 *   the source in a new tab, at least 44px, two lines: the title (small, fg, cut at the end) over the site (caption,
 *   fg-subtle). A 16px lead column holds the row's number in grey, the same number the citation shows. A row the turn does
 *   not cite (a search's other results) has an empty lead and says "Not cited" to a screen reader. The row's fill hangs 8px
 *   into the gutter so its text keeps the turn's edge.
 * - Icons: give a source its site's `icon` and the list's rows go to one line: number, icon, title, and the site at the end.
 *   Where the list is narrower than 26rem the site goes under the title.
 * - A Sources inside another Sources (a search call's results among the turn's) shares the parent's light and takes its
 *   numbers from the parent, so a result the turn cites wears its number and lights its citations.
 * - The moment: rest on a citation and its row lights (fg 6%), and so does every other citation of that source. Rest on a
 *   row and its citations light. Color only, on the instant tier; nothing moves. The light is a small store in Sources with
 *   two fields, `hovered` (the pointer) and `focused` (the keyboard), merged where it is read (hovered ?? focused), so two
 *   hands never fight over one field, and citations and rows subscribe by id through useSyncExternalStore, so pointing
 *   re-renders only the ones of the ids involved.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): resting on a row pops its citations in reading order
 *   (scale 1.2 to 1 on the pop spring, a wave apart), and each transform is cleared when it lands, so the rest frame is
 *   Calm's exactly. Reduced motion turns it off.
 * - The boundary: parseSources is the one place a Source is checked. A later duplicate id is dropped, an href is kept
 *   only for http and https (a model's javascript: url shows as text), the site is read from the host when it is
 *   missing, and the number is the place in `sources`. `citationId` reads the `#cite-<id>` link a model writes and
 *   `unlinkCitations` strips those links for Copy, so the scheme lives in one file. A citation whose id the Sources does not
 *   hold, or one outside a Sources, renders nothing and warns once in development: it can stream in before its source does.
 * - Keys and assistive tech: citations and rows are links in the tab order. A citation is named "Source 2: <title>" and
 *   described by its site and "opens in a new tab"; focus opens the card at once and Esc closes it. The list is an ol
 *   named by the label; a row reads its number, title, site and "Opens in a new tab". The card is a preview only:
 *   everything in it is on the row or on the page the link opens.
 * - Motion: only colors fade, on the instant tier. The card is the HoverCard's (responsive tier, the exit token out).
 * - Touch: the card never opens (HoverCard's rule); the number pairs the citation with its row. A citation's hit area is 44px
 *   tall and 24px wide on a coarse pointer (an after: box), because two sit 4px apart in a line: the named exception to R9's
 *   44 in width that prose links take. Rows are 44px, and a pressed row takes its hover fill.
 * - Disabled or read-only: nothing to disable. A source with no safe url is text: its citation is plain and its row has no link.
 * - Forced colors: a lit citation or row takes Highlight and HighlightText.
 */
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { animate } from "motion/react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/hover-card";
import { useFun } from "@/motion";

/* ----------------------------------------------------------------- data */

/** One page or file an agent found or read: the same shape for a citation's card, the list under an answer and a search call's results. */
export type Source = {
  /** A stable id the answer cites ("geist"). Unique inside one Sources; a later duplicate is dropped. */
  id: string;
  /** The page's title, as the agent read it. A file's title is its path. */
  title: string;
  /** Where it lives. Only http and https become links; any other url shows the title as text. */
  url: string;
  /** The site in words ("nextjs.org"). Without it, the url's host without "www.". */
  site?: string;
  /** The line the answer leans on, quoted in the citation's card. */
  passage?: string;
  /** The site's mark or a file icon, drawn about 18px before the title in the list. Give one and the list's rows are one line each, with the site at the end. */
  icon?: ReactNode;
};

/** A Source after the boundary: the link is safe or absent, the host is a word, and the number is its place. */
type ParsedSource = {
  id: string;
  /** 1-based place in `sources`: the number a mark shows and a row wears. */
  n: number;
  title: string;
  /** The url when it is http or https, else null: the title then shows as text. */
  href: string | null;
  site: string | null;
  passage: string | null;
  icon: ReactNode;
};

/** The url when a browser would open it as a page. A model's `javascript:` or a bare path is not a link. */
function safeHref(url: string): string | null {
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** "nextjs.org" from "https://www.nextjs.org/docs". */
const hostOf = (href: string | null) => (href ? new URL(href).hostname.replace(/^www\./, "") : null);

/** The one place a Source is checked: duplicates dropped, hrefs kept only for http and https, the site from the host, numbered by position. */
function parseSources(raw: readonly Source[]): ParsedSource[] {
  const seen = new Set<string>();
  const out: ParsedSource[] = [];
  for (const s of raw) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    const href = safeHref(s.url);
    out.push({
      id: s.id,
      n: out.length + 1,
      title: s.title,
      href,
      site: s.site ?? hostOf(href),
      passage: s.passage ?? null,
      icon: s.icon,
    });
  }
  return out;
}

/** The link a model writes to cite a source: `[2](#cite-geist)`. Read by citationId, removed by unlinkCitations. */
const CITE = "#cite-";

/**
 * The source id a markdown link names: "#cite-geist" gives "geist", and any other href gives null. Call it where your
 * markdown renderer meets a link, and render a Citation for the ids it returns.
 * @param href The link's href, as the renderer hands it to you.
 */
export function citationId(href: string | undefined): string | null {
  if (!href || !href.startsWith(CITE)) return null;
  const id = href.slice(CITE.length);
  return id ? id : null;
}

/**
 * Turns "[2](#cite-geist)" into "[2]" throughout a markdown string, for Copy and exports, so no fragment link leaves the
 * page. The number stays and the list under the answer explains it.
 * @param markdown The answer as the model wrote it.
 */
export function unlinkCitations(markdown: string): string {
  return markdown.replace(/\[([^\]]*)\]\(#cite-[^)\s]+\)/g, "[$1]");
}

/* ----------------------------------------------------------------- the light */

type Actor = "mark" | "row";
/** What one hand points at: the source, and from which side. */
type Light = { id: string; from: Actor } | null;
/** The pointer and the keyboard each own a field. They are merged only where the light is read. */
type Pointing = { hovered: Light; focused: Light };
type Hand = keyof Pointing;

type LightStore = {
  get: () => Pointing;
  subscribe: (listener: () => void) => () => void;
  /** A hand is now on a mark or a row of `id`. */
  point: (hand: Hand, id: string, from: Actor) => void;
  /** A hand left `id`. It clears the field only when that hand still holds this light, so a later pointing is never undone. */
  release: (hand: Hand, id: string, from: Actor) => void;
  /** A mark registers its element; the removal is returned. */
  register: (id: string, el: HTMLElement) => () => void;
  /** The marks of `id` in reading order, for fun mode's wave. */
  marksOf: (id: string) => HTMLElement[];
};

const litBy = (p: Pointing): Light => p.hovered ?? p.focused;

function createLightStore(): LightStore {
  let state: Pointing = { hovered: null, focused: null };
  const listeners = new Set<() => void>();
  const marks = new Map<string, Set<HTMLElement>>();
  const set = (hand: Hand, light: Light) => {
    state = { ...state, [hand]: light };
    listeners.forEach((l) => l());
  };
  const holds = (hand: Hand, id: string, from: Actor) => state[hand]?.id === id && state[hand]?.from === from;
  return {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    point: (hand, id, from) => {
      if (!holds(hand, id, from)) set(hand, { id, from });
    },
    release: (hand, id, from) => {
      if (holds(hand, id, from)) set(hand, null);
    },
    register: (id, el) => {
      const set = marks.get(id) ?? new Set();
      set.add(el);
      marks.set(id, set);
      return () => {
        set.delete(el);
      };
    },
    marksOf: (id) =>
      [...(marks.get(id) ?? [])].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)),
  };
}

/** True while a hand points at `id`, from either side. It re-renders only when this id's answer flips. */
function useLit(store: LightStore, id: string): boolean {
  return useSyncExternalStore(
    store.subscribe,
    () => litBy(store.get())?.id === id,
    () => false,
  );
}

/* ----------------------------------------------------------------- the provider */

type SourcesContextValue = {
  list: readonly ParsedSource[];
  byId: ReadonlyMap<string, ParsedSource>;
  store: LightStore;
  /** The enclosing turn's sources, when this Sources sits inside another: its rows take their numbers from there. */
  cited: ReadonlyMap<string, ParsedSource> | null;
};

const SourcesContext = createContext<SourcesContextValue | null>(null);

export type SourcesProps = {
  /** The turn's sources, in the order they are numbered. Keep the order while the answer streams, so a number never changes under a reader. */
  sources: Source[];
  /** The parts of the turn that show sources: the search call with its results, the MessageText with its Citations, the SourceList. */
  children: ReactNode;
};

/**
 * Holds one turn's sources, their numbers and what the reader points at. It draws nothing: put it inside the Message,
 * around the turn's parts, so the citations in the text and the list under it share one numbering. Inside it, a second
 * Sources holds one search's results and takes its numbers from the turn's.
 */
export function Sources({ sources, children }: SourcesProps) {
  const parent = useContext(SourcesContext);
  const [own] = useState(createLightStore);
  const store = parent?.store ?? own;
  const parentById = parent?.byId ?? null;
  const value = useMemo<SourcesContextValue>(() => {
    const list = parseSources(sources);
    return { list, byId: new Map(list.map((s) => [s.id, s])), store, cited: parentById };
  }, [sources, store, parentById]);
  return <SourcesContext value={value}>{children}</SourcesContext>;
}

/* ----------------------------------------------------------------- shared looks */

/* The citation is a grey number in the line: no chip and no fill at rest. Lit, it steps to ink on a faint fill. */
const MARK =
  "inline-block min-w-4 rounded-control px-0.5 text-center align-baseline text-caption font-normal leading-none tabular-nums " +
  "transition-colors duration-(--dur-instant) ease-matter";
const MARK_LIT = "bg-[color-mix(in_oklab,var(--fg)_10%,transparent)] text-fg forced-colors:bg-[Highlight]! forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";
const MARK_REST = "text-fg-subtle";
/* Device: the number is a small key. Lit, it goes down, as the row that shares its number does. */
const MARK_KEY =
  " in-[[data-material=device]]:min-w-5 in-[[data-material=device]]:rounded-[calc(var(--radius-control)-4px)] in-[[data-material=device]]:px-1 in-[[data-material=device]]:py-0.5 in-[[data-material=device]]:font-title in-[[data-material=device]]:transition-[translate,color,background-color] in-[[data-material=device]]:duration-(--dur-instant) in-[[data-material=device]]:ease-matter in-[[data-material=device]]:forced-colors:border ";
const MARK_KEY_UP = "in-[[data-material=device]]:bg-block in-[[data-material=device]]:shadow-(--key-lift)";
const MARK_KEY_DOWN = "in-[[data-material=device]]:translate-y-(--press-depth) in-[[data-material=device]]:bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] in-[[data-material=device]]:shadow-(--block-press)";
const mark = (lit: boolean) => MARK + MARK_KEY + (lit ? MARK_LIT + " " + MARK_KEY_DOWN : MARK_REST + " " + MARK_KEY_UP);
/* MessageText styles every `a` inside it at (0,1,1); the data-citation variant compiles to (0,2,0) and wins. */
const MARK_LINK = "data-citation:no-underline";
const markInk = (lit: boolean) => (lit ? "data-citation:text-fg" : "data-citation:text-fg-subtle");
/* The link itself is a 24px square around the number, so it meets the target size whatever the line height; its
   vertical margins give the room back to the line. On a finger it reaches 44px tall; citations sit side by side in
   a line, so it cannot be wider. The visible number is the span inside. */
const MARK_HIT =
  "relative inline-flex size-6 -my-1.5 -me-1 items-center justify-center rounded-control align-baseline after:absolute after:inset-x-0 after:inset-y-0 pointer-coarse:after:-inset-y-2.5";
const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** How many waves apart the marks of one source pop in fun mode. One wave is tuned for neighbouring bars; marks sit a clause apart. */
const MARK_WAVES = 6;

/** Whether this is a development build. The bundler replaces `process.env.NODE_ENV`; where it does not, stay quiet. */
declare const process: { env: { NODE_ENV?: string } };
const inDevelopment = () => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
};

const warned = new Set<string>();
/** Once per id and reason, in development: a mark can stream in before its source, and a host should hear about it once. */
function warnOnce(key: string, message: string) {
  if (warned.has(key) || !inDevelopment()) return;
  warned.add(key);
  console.warn(message);
}

/* ----------------------------------------------------------------- Citation */

export type CitationProps = {
  /** The id of the source it cites, in the nearest Sources. An id the Sources does not hold draws nothing. */
  source: string;
  /** Extra classes for the citation. */
  className?: string;
};

/**
 * The numbered mark in running text: put it where your markdown renderer meets a link whose href citationId reads. A
 * link to the source in a new tab, and a preview card after the pointer rests or at once on keyboard focus. Resting on it
 * lights its row and its sibling marks.
 */
export function Citation({ source, className = "" }: CitationProps) {
  const ctx = useContext(SourcesContext);
  const parsed = ctx?.byId.get(source);
  if (!ctx) {
    warnOnce("outside:" + source, `matter: <Citation source="${source}"> sits outside a Sources and draws nothing.`);
    return null;
  }
  if (!parsed) {
    warnOnce("unknown:" + source, `matter: <Citation source="${source}"> names no source in its Sources and draws nothing.`);
    return null;
  }
  return <Mark source={parsed} store={ctx.store} className={className} />;
}

function Mark({ source, store, className }: { source: ParsedSource; store: LightStore; className: string }) {
  const { id, n, title, href, site } = source;
  const lit = useLit(store, id);
  const fun = useFun();
  const el = useRef<HTMLElement | null>(null);
  /* One ref for the link and the plain number. */
  const setEl = (node: HTMLElement | null) => {
    el.current = node;
  };
  const describedBy = useId();

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    return store.register(id, node);
  }, [store, id]);

  /* Fun mode: lit from a row, the marks of that source pop in reading order. The transform is cleared on landing, and
     when the light goes before that, so the rest frame is always Calm's. */
  useEffect(() => {
    const node = el.current;
    if (!lit || !fun || !node || litBy(store.get())?.from !== "row") return;
    const k = Math.max(0, store.marksOf(id).indexOf(node));
    const run = animate(node, { scale: [1.2, 1] }, { ...fun.pop, delay: k * fun.wave * MARK_WAVES });
    const clear = () => {
      node.style.transform = "";
    };
    run.then(clear);
    return () => {
      run.stop();
      clear();
    };
  }, [lit, fun, store, id]);

  const look = mark(lit) + " " + className;
  const name = `Source ${n}: ${title}`;

  if (!href) {
    return (
      <span ref={setEl} data-citation="" data-lit={lit ? "" : undefined} className={"ms-0.5 " + look}>
        <span aria-hidden="true">{n}</span>
        <span className="sr-only">{name}</span>
      </span>
    );
  }

  return (
    <HoverCard>
      {/* The link is a box of its own, and a line may break after one even before a comma; this wrapper stops that. */}
      <span className="whitespace-nowrap">
        <HoverCardTrigger>
          <a
            ref={setEl}
            href={href}
            target="_blank"
            rel="noreferrer"
            data-citation=""
            data-lit={lit ? "" : undefined}
            aria-label={name}
            aria-describedby={describedBy}
            onPointerEnter={() => store.point("hovered", id, "mark")}
            onPointerLeave={() => store.release("hovered", id, "mark")}
            onFocus={() => store.point("focused", id, "mark")}
            onBlur={() => store.release("focused", id, "mark")}
            className={MARK_LINK + " in-[[data-material=device]]:me-0 " + markInk(lit) + " " + MARK_HIT + " " + FOCUS}
          >
            <span aria-hidden="true" className={look}>{n}</span>
            <span id={describedBy} className="sr-only">
              {site ? `${site}, opens in a new tab` : "Opens in a new tab"}
            </span>
          </a>
        </HoverCardTrigger>
      </span>
      <HoverCardContent size="md">
        <SourcePreview source={source} />
      </HoverCardContent>
    </HoverCard>
  );
}

/** The card: the site, the title as the link, the passage in quotes. */
function SourcePreview({ source }: { source: ParsedSource }) {
  const titleLook = "line-clamp-2 text-small font-title text-fg ";
  return (
    <div className="grid gap-1">
      {source.site && <p className="min-w-0 truncate text-small text-fg-muted">{source.site}</p>}
      {source.href ? (
        <a href={source.href} target="_blank" rel="noreferrer" className={titleLook + "rounded-control hover:underline " + FOCUS}>
          {source.title}
        </a>
      ) : (
        <p className={titleLook}>{source.title}</p>
      )}
      {source.passage && <p className="line-clamp-4 text-small text-fg-muted">{`“${source.passage}”`}</p>}
    </div>
  );
}

/* ----------------------------------------------------------------- SourceList */

export type SourceListProps = {
  /** The list's name: its grey heading and its name for assistive tech. */
  label?: string;
  /** Extra classes for the list, such as a top margin. */
  className?: string;
};

/**
 * The sources as rows: the turn's under the answer, or one search's results (a Sources of their own) inside its ToolCall's
 * details. Each row is a link that opens the source in a new tab, and resting on it lights the citations that cite it.
 */
export function SourceList({ label = "Sources", className = "" }: SourceListProps) {
  const ctx = useContext(SourcesContext);
  const labelId = useId();
  if (!ctx) {
    warnOnce("list-outside", "matter: <SourceList> sits outside a Sources and draws nothing.");
    return null;
  }
  const rows = ctx.list;
  if (!rows.length) return null;
  const marked = rows.some((row) => row.icon);

  return (
    <div className={"grid min-w-0 font-sans whitespace-normal " + (marked ? "@container " : "") + className}>
      <p id={labelId} className="flex min-h-8 items-center text-small text-fg-subtle">
        {label}
      </p>
      <ol role="list" aria-labelledby={labelId} className="m-0 grid list-none p-0">
        {rows.map((row) => (
          <SourceRow key={row.id} row={row} marked={marked} n={ctx.cited ? (ctx.cited.get(row.id)?.n ?? null) : row.n} store={ctx.store} />
        ))}
      </ol>
    </div>
  );
}

/* The fill hangs 8px into the gutter on the start side (as MessageActions do), so the lead sits on the turn's edge where a
   Tool call row shows its mark, and the row never runs past its container's end. */
const ROW =
  "-ms-2 grid min-h-11 rounded-control px-2 py-1 text-start " +
  "transition-colors duration-(--dur-instant) ease-matter";
const PLAIN = " grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2";
/* With icons: number, icon, then the words, which are one line where there is room and two where there is not. */
const MARKED = " grid-cols-[1rem_1.125rem_minmax(0,1fr)] items-center gap-x-3";
const ROW_LINK =
  "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus [-webkit-tap-highlight-color:transparent]";
const ROW_LIT = "bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] forced-colors:bg-[Highlight]! forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";

/** One row: the lead (the row's number in grey, empty for a result the turn does not cite), the title over the site. */
function SourceRow({ row, n, marked, store }: { row: ParsedSource; n: number | null; marked: boolean; store: LightStore }) {
  const lit = useLit(store, row.id);
  const body = (
    <>
      <span className="flex h-5 items-center text-caption font-normal tabular-nums text-fg-subtle forced-colors:text-[inherit]" aria-hidden="true">
        {n}
      </span>
      {marked && (
        <span aria-hidden="true" className="flex size-4.5 items-center justify-center text-fg forced-colors:text-[inherit]">
          {row.icon}
        </span>
      )}
      <span className={marked ? "grid min-w-0 @min-[26rem]:grid-cols-[minmax(0,1fr)_auto] @min-[26rem]:items-baseline @min-[26rem]:gap-x-3" : "grid min-w-0"}>
        <span className="truncate text-small text-fg">
          {n === null ? <span className="sr-only">Not cited: </span> : <span className="sr-only">Source {n}: </span>}
          {row.title}
        </span>
        {row.site && <span className={"truncate text-caption font-normal text-fg-subtle" + (marked ? " @min-[26rem]:max-w-[12rem]" : "")}>{row.site}</span>}
      </span>
    </>
  );
  const look = ROW + (marked ? MARKED : PLAIN) + (lit ? " " + ROW_LIT + " in-[[data-material=device]]:rounded-control in-[[data-material=device]]:bg-tray in-[[data-material=device]]:shadow-(--tray-shade)" : "");
  return (
    <li className="min-w-0">
      {row.href ? (
        <a
          href={row.href}
          target="_blank"
          rel="noreferrer"
          data-lit={lit ? "" : undefined}
          onPointerEnter={() => store.point("hovered", row.id, "row")}
          onPointerLeave={() => store.release("hovered", row.id, "row")}
          onFocus={() => store.point("focused", row.id, "row")}
          onBlur={() => store.release("focused", row.id, "row")}
          className={look + " " + ROW_LINK}
        >
          {body}
          <span className="sr-only">Opens in a new tab.</span>
        </a>
      ) : (
        <div data-lit={lit ? "" : undefined} className={look}>
          {body}
        </div>
      )}
    </li>
  );
}
