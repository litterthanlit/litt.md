/**
 * Tree (taste/anatomies.md, Tree): things inside things, opened a level at a time: a project's files, a docs site's
 * pages, folders of assets. The WAI-ARIA tree pattern, from data: pass `items` and the tree draws and wires itself.
 *
 * - Loud: the selected row, on the world's soft selected fill at the title weight. Depth's is its pale blue tint, the
 *   other worlds' a neutral fill, and Plain, which has no fills, sets the word in the ink.
 * - Rows: 34px (44px on a touch screen), labels in ink, a grey chevron and a grey 14px icon. Depth is indent alone,
 *   18px a level, with no guide lines in any world.
 * - A row's detail waits until the row is hovered or has focus. It is always shown on touch and in forced colors, and
 *   always in the accessibility tree. It keeps its room, so nothing moves when it appears.
 * - Opening: the chevron turns on the responsive tier for a press and at once for a key. The children appear in place;
 *   no height animates. A closed branch does not render its children.
 * - Keys (one Tab stop, on the selected row or the first): up and down move through the open rows, right opens a branch
 *   or goes to its first child, left closes it or goes to the parent, Home and End go to the ends, Enter and Space
 *   select (and open or close a branch), * opens every branch beside the focused one, and typing a name jumps to it.
 * - Device: an open branch has a groove cut down its side, and the selected row in it shows an ink pointer there.
 * - Accessibility: role="tree" named by `label`, each row a treeitem with aria-level, aria-setsize, aria-posinset,
 *   aria-expanded on branches and aria-selected, and children in a group. Focus shows the 2px ring inside the row.
 */
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRightIcon, FileIcon, FolderIcon } from "@/components/icons";
import { byWorld, lastInput, useMaterial } from "@/motion";
import { TREE_HEAT } from "@/worlds/heat/tree";

export type TreeNode = {
  /** Unique in the tree. */
  id: string;
  /** The row's text. Typing its first letters jumps to it. */
  label: string;
  /**
   * A 14px icon in place of the folder or file, for telling kinds apart. `null` draws none: a tree of one kind of
   * thing, such as a docs site's pages, needs no icons.
   */
  icon?: ReactNode;
  /** A short note at the end of the row, shown when the row is reached for: a size, a count, a change ("Draft"). */
  detail?: ReactNode;
  /** The items inside it. An item with children, even an empty list, is a branch that opens. */
  children?: TreeNode[];
};

type Row = { node: TreeNode; level: number; parent: string | null; size: number; pos: number };

/** The rows that show, in order: every item whose ancestors are all open. */
function visibleRows(items: TreeNode[], open: Set<string>, level = 1, parent: string | null = null, out: Row[] = []): Row[] {
  items.forEach((node, i) => {
    out.push({ node, level, parent, size: items.length, pos: i + 1 });
    if (node.children && open.has(node.id)) visibleRows(node.children, open, level + 1, node.id, out);
  });
  return out;
}

const ROW =
  "group/row relative flex h-8.5 min-w-0 cursor-pointer items-center gap-1.5 rounded-control pr-2 text-small text-fg select-none [-webkit-tap-highlight-color:transparent] " +
  "matter-press matter-press-wide pointer-coarse:h-11 in-[[data-material=flat]]:rounded-well";

/* The focus ring sits on the focused item's own row only: items nest, so a group-focus-visible ring would also light
   every row inside an open branch. The row is the item's one direct div; its children are in a ul. */
const ITEM_FOCUS = "[&:focus-visible>div]:outline-(length:--focus-width) [&:focus-visible>div]:-outline-offset-(--focus-width) [&:focus-visible>div]:outline-focus";

/* Plain has no fills: the word under the hand takes an underline, as its links do. */
const IDLE =
  "hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:pointer-coarse:active:bg-transparent " +
  "in-[[data-material=plain]]:[@media(hover:hover)_and_(pointer:fine)]:[&:hover_[data-label]]:underline in-[[data-material=plain]]:underline-offset-4 in-[[data-material=plain]]:text-fg-muted";

/* Forced colors drops every fill above, so the selected row takes the system's own. */
const SELECTED =
  "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] font-title in-[[data-material=flat]]:bg-(--accent-blue-tint) in-[[data-material=plain]]:bg-transparent " +
  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:**:text-[HighlightText] forced-colors:[forced-color-adjust:none]";

/* Hidden by opacity, so it is still read out and still has its room. A finger cannot hover, so it sees every one.
   Its grey leans toward the ink, to hold 4.5:1 on the row's fills. */
const DETAIL =
  "shrink-0 text-caption font-normal text-[color-mix(in_oklab,var(--fg-muted),var(--fg)_25%)] tabular-nums opacity-0 group-hover/row:opacity-100 " +
  "[[role=treeitem]:focus>div>&]:opacity-100 pointer-coarse:opacity-100 [@media(hover:none)]:opacity-100 forced-colors:opacity-100";

/* Device: each open branch has a groove cut down its side, under its own arrow, and the selected row inside it shows an
   ink pointer in that groove. Both sit at --rail, over the row's fill. */
const GROOVE =
  "in-[[data-material=device]]:relative in-[[data-material=device]]:before:pointer-events-none in-[[data-material=device]]:before:absolute in-[[data-material=device]]:before:inset-y-1 in-[[data-material=device]]:before:start-(--rail) in-[[data-material=device]]:before:z-1 " +
  "in-[[data-material=device]]:before:w-1.25 in-[[data-material=device]]:before:rounded-pill in-[[data-material=device]]:before:bg-slot in-[[data-material=device]]:before:shadow-(--slot-shade) in-[[data-material=device]]:forced-colors:before:border";
const POINTER =
  "in-[[data-material=device]]:in-[[role=group]]:after:absolute in-[[data-material=device]]:in-[[role=group]]:after:inset-y-2 in-[[data-material=device]]:in-[[role=group]]:after:start-[calc(var(--rail)+1px)] in-[[data-material=device]]:in-[[role=group]]:after:z-2 " +
  "in-[[data-material=device]]:in-[[role=group]]:after:w-0.75 in-[[data-material=device]]:in-[[role=group]]:after:rounded-pill in-[[data-material=device]]:in-[[role=group]]:after:bg-fg forced-colors:after:bg-[HighlightText]";

const INDENT = 18; // px per level
const START = 8; // px before the first level's chevron

export type TreeProps = {
  /** What the tree holds, for screen readers: "Files", "Pages". */
  label: string;
  /** The items at the top level. */
  items: TreeNode[];
  /** The selected item. Pair it with onSelect. Leave it out and the tree keeps its own. */
  selected?: string | null;
  /** The item selected to start with, when you do not control it. */
  defaultSelected?: string | null;
  /** Called when a row is chosen by a click, Enter or Space, with the item. */
  onSelect?: (id: string, node: TreeNode) => void;
  /** The branches open to start with. To open a different set later, give the tree a new `key`. */
  defaultExpanded?: string[];
  /** Extra classes for the tree, such as a width. */
  className?: string;
};

/** Things inside things, opened a level at a time, with the keys of a file tree. Pass the items as data. */
export function Tree({ label, items, selected: selectedProp, defaultSelected = null, onSelect, defaultExpanded = [], className = "" }: TreeProps) {
  const [openList, setOpenList] = useState<string[]>(defaultExpanded);
  const open = useMemo(() => new Set(openList), [openList]);
  /* The hand behind the last open or close: a key's turn is drawn at once, a press's moves. */
  const heat = byWorld<{ body: string; selected: string; marks: ReactNode } | null>(useMaterial(), { press: null, heat: TREE_HEAT });
  const [hand, setHand] = useState<"keyboard" | "pointer">("pointer");
  const [innerSelected, setInnerSelected] = useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : innerSelected;

  const rows = useMemo(() => visibleRows(items, open), [items, open]);
  const [focusId, setFocusId] = useState<string | null>(null);
  /* The one Tab stop: the focused row if it still shows, else the selected one, else the first. */
  const stop = rows.find((r) => r.node.id === focusId)?.node.id ?? rows.find((r) => r.node.id === selected)?.node.id ?? rows[0]?.node.id;
  const tree = useRef<HTMLUListElement>(null);

  const setOpen = (next: string[]) => {
    setHand(lastInput());
    setOpenList(next);
  };
  const toggle = (id: string, to = !open.has(id)) => {
    if (to === open.has(id)) return;
    setOpen(to ? [...openList, id] : openList.filter((x) => x !== id));
  };
  const choose = (node: TreeNode) => {
    if (selectedProp === undefined) setInnerSelected(node.id);
    onSelect?.(node.id, node);
  };
  const focus = (id: string | undefined) => {
    if (!id) return;
    setFocusId(id);
    tree.current?.querySelector<HTMLElement>(`[data-tree-id="${CSS.escape(id)}"]`)?.focus();
  };

  /* Typing a name's first letters jumps to the next row that starts with them. */
  const typed = useRef({ text: "", at: 0 });

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-tree-id]");
    if (!target || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = rows.findIndex((r) => r.node.id === target.dataset.treeId);
    const row = rows[i];
    if (!row) return;
    const branch = row.node.children !== undefined;
    const isOpen = open.has(row.node.id);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const inKey = rtl ? "ArrowLeft" : "ArrowRight";
    const outKey = rtl ? "ArrowRight" : "ArrowLeft";

    if (e.key === "ArrowDown") focus(rows[i + 1]?.node.id);
    else if (e.key === "ArrowUp") focus(rows[i - 1]?.node.id);
    else if (e.key === "Home") focus(rows[0]?.node.id);
    else if (e.key === "End") focus(rows[rows.length - 1]?.node.id);
    else if (e.key === inKey) {
      if (branch && !isOpen) toggle(row.node.id, true);
      else if (branch && row.node.children!.length) focus(rows[i + 1]?.node.id);
    } else if (e.key === outKey) {
      if (branch && isOpen) toggle(row.node.id, false);
      else focus(row.parent ?? undefined);
    } else if (e.key === "Enter" || e.key === " ") {
      choose(row.node);
      if (branch) toggle(row.node.id);
    } else if (e.key === "*") {
      const siblings = rows.filter((r) => r.parent === row.parent && r.node.children !== undefined).map((r) => r.node.id);
      setOpen([...new Set([...openList, ...siblings])]);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = performance.now();
      typed.current = { text: (now - typed.current.at < 500 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const q = typed.current.text;
      const order = [...rows.slice(i + (q.length === 1 ? 1 : 0)), ...rows.slice(0, i + (q.length === 1 ? 1 : 0))];
      focus(order.find((r) => r.node.label.toLowerCase().startsWith(q))?.node.id);
    } else return;
    e.preventDefault();
  };

  const render = (nodes: TreeNode[], level: number): ReactNode =>
    nodes.map((node, i) => {
      const branch = node.children !== undefined;
      const isOpen = branch && open.has(node.id);
      const isSelected = node.id === selected;
      return (
        <li
          key={node.id}
          role="treeitem"
          data-tree-id={node.id}
          aria-level={level}
          aria-setsize={nodes.length}
          aria-posinset={i + 1}
          aria-expanded={branch ? isOpen : undefined}
          aria-selected={isSelected}
          tabIndex={node.id === stop ? 0 : -1}
          onFocus={(e) => {
            if (e.target === e.currentTarget) setFocusId(node.id);
          }}
          className={"outline-none " + ITEM_FOCUS}
        >
          <div
            data-body={isSelected ? heat?.body : undefined}
            className={ROW + " " + (isSelected ? (heat?.selected ?? SELECTED) + " " + POINTER : IDLE)}
            /* --rail is the groove of the branch this row is in: under the parent's arrow. */
            style={{ paddingInlineStart: START + (level - 1) * INDENT, "--rail": `${START + (level - 2) * INDENT + 5}px` } as CSSProperties}
            onClick={() => {
              focus(node.id);
              choose(node);
              if (branch) toggle(node.id);
            }}
          >
            {isSelected && heat?.marks}
            <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center text-fg-subtle [&>svg]:size-3.5">
              {branch && (
                <ChevronRightIcon
                  className={
                    "rtl:-scale-x-100 " +
                    (hand === "keyboard" ? "" : "transition-[rotate] duration-(--dur-responsive) ease-responsive ") +
                    (isOpen ? "rotate-90 rtl:-rotate-90" : "")
                  }
                />
              )}
            </span>
            {node.icon !== null && (
              <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center text-fg-muted [&>svg]:size-3.5">
                {node.icon ?? (branch ? <FolderIcon /> : <FileIcon />)}
              </span>
            )}
            {/* The hidden line under the word is set at weight, so choosing a row never changes how wide it wants to be. */}
            <span
              data-label={node.label}
              className="relative me-auto min-w-0 after:invisible after:block after:h-0 after:overflow-hidden after:font-title after:content-[attr(data-label)]"
            >
              <span className="block truncate">{node.label}</span>
            </span>
            {node.detail !== undefined && <span className={DETAIL}>{node.detail}</span>}
          </div>
          {isOpen && node.children!.length > 0 && (
            <ul role="group" className={"m-0 list-none p-0 " + GROOVE} style={{ "--rail": `${START + (level - 1) * INDENT + 5}px` } as CSSProperties}>
              {render(node.children!, level + 1)}
            </ul>
          )}
        </li>
      );
    });

  return (
    <ul ref={tree} role="tree" aria-label={label} onKeyDown={onKeyDown} className={"m-0 min-w-0 list-none p-0 " + className}>
      {render(items, 1)}
    </ul>
  );
}
