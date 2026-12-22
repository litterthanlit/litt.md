/**
 * Breadcrumb: where a page sits. Studio / Projects / Marlow Labs / Settings (taste/anatomies.md, Breadcrumb).
 *
 * - Loud: where you are, the last crumb, in ink (--fg). It is text with aria-current="page", not a link, and it
 *   truncates with an ellipsis instead of wrapping.
 * - The crumbs before it are links in grey (--fg-muted) that turn ink on hover, on the instant tier, color only, with no
 *   underline and no fill. Between crumbs a grey "/" (--fg-subtle), hidden from screen readers. No chevrons (a chevron
 *   reads as "opens"), no dots, no accent. A nav landmark named by `label` holds an ordered list on one line.
 * - Past four crumbs the middle folds into a quiet "…" button named in words ("Show three more levels"). Pressing it
 *   unfolds them in place, as the links they are, and focus moves to the first of them; the line may wrap then. The
 *   first crumb and the last two stay. On compact screens (useDevice().compact) only the last two show and the rest fold.
 * - Targets: each link and the "…" button is its own box at least 24px wide and 32px tall, and 44px each way on a coarse
 *   pointer, so the row grows to 44px there.
 * - Every crumb, folded or not, is a plain <a href>, so a router that handles same-origin links keeps working. Motion: none.
 * - One body for every world: the world gives it its ink, greys and type through the tokens.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useDevice } from "@/motion";
import { Button } from "./button";
import { MoreIcon } from "./icons";

/** One level of the trail. */
export type BreadcrumbItem = {
  /** The level's name, as short as the page title allows. */
  label: string;
  /** Where the level goes. Also the key, so give each level its own. The last level is the current page and is not drawn as a link. */
  href: string;
};

export type BreadcrumbProps = {
  /** The levels, outermost first, each `{ label, href }`. The last one is the current page. */
  items: BreadcrumbItem[];
  /** The nav landmark's name. Give each breadcrumb on a page its own. */
  label?: string;
  /** Extra classes for the nav, such as a max width. */
  className?: string;
};

/** Crumbs that show before the middle folds: the first and the last two. */
const SHOWN = 4;

const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** A count in words, as far as twelve; past that, the digits. */
const inWords = (n: number) => WORDS[n] ?? String(n);

const link =
  "inline-flex h-control-sm min-w-6 shrink-0 items-center justify-center rounded-control whitespace-nowrap text-fg-muted " +
  "pointer-coarse:h-control-md pointer-coarse:min-w-11 " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "hover:text-fg pointer-coarse:active:text-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** The "/" between two levels. Decoration: a screen reader hears the list instead. */
function Slash() {
  return (
    <span aria-hidden="true" className="shrink-0 px-2 text-fg-subtle select-none">
      /
    </span>
  );
}

/** Which levels show, and which fold into the "…" menu. */
function fold(items: BreadcrumbItem[], compact: boolean) {
  const keep = compact ? 2 : SHOWN;
  if (items.length <= keep) return { head: [], folded: [], tail: items };
  /* On a phone the current page and its parent are what people need. Elsewhere the root stays too. */
  const head = compact ? [] : items.slice(0, 1);
  const tail = items.slice(items.length - 2);
  return { head, folded: items.slice(head.length, items.length - tail.length), tail };
}

/** Where a page sits, from the outermost level to the current page. Past four levels the middle folds behind "…". */
export function Breadcrumb({ items, label = "Breadcrumb", className = "" }: BreadcrumbProps) {
  const { compact } = useDevice();
  const list = useRef<HTMLOListElement>(null);
  /* The trail the "…" was pressed on, by its hrefs. A different trail folds again. */
  const trail = items.map((item) => item.href).join("\n");
  const [unfoldedFor, setUnfoldedFor] = useState<string | null>(null);
  const unfolded = unfoldedFor === trail;
  const [focusAt, setFocusAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (focusAt === null) return;
    list.current?.querySelectorAll("a")[focusAt]?.focus();
    setFocusAt(null);
  }, [focusAt]);
  if (items.length === 0) return null;
  const { head, folded, tail } = unfolded ? { head: [], folded: [], tail: items } : fold(items, compact);
  const current = items[items.length - 1];
  const level = (item: BreadcrumbItem) =>
    item === current ? (
      <span aria-current="page" className="min-w-0 truncate text-fg">
        {item.label}
      </span>
    ) : (
      <a href={item.href} className={link}>
        {item.label}
      </a>
    );
  const more = `Show ${inWords(folded.length)} more ${folded.length === 1 ? "level" : "levels"}`;

  const rows: { key: string; node: ReactNode }[] = head.map((item) => ({ key: item.href, node: level(item) }));
  if (folded.length > 0)
    rows.push({
      key: "folded",
      node: (
        <Button
          icon={<MoreIcon />}
          variant="ghost"
          size="sm"
          aria-label={more}
          className="pointer-coarse:size-control-md"
          onClick={() => {
            setUnfoldedFor(trail);
            setFocusAt(head.length);
          }}
        />
      ),
    });
  for (const item of tail) rows.push({ key: item.href, node: level(item) });

  return (
    <nav aria-label={label} className={"min-w-0 " + className}>
      <ol
        ref={list}
        className={"flex min-h-control-sm min-w-0 items-center text-small pointer-coarse:min-h-control-md " + (unfolded ? "flex-wrap" : "")}
      >
        {rows.map((row, i) => (
          /* The current page's item may shrink, so it is the one that truncates. */
          <li key={row.key} className={"flex items-center " + (i === rows.length - 1 ? "min-w-0" : "shrink-0")}>
            {i > 0 && <Slash />}
            {row.node}
          </li>
        ))}
      </ol>
    </nav>
  );
}
