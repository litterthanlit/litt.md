/**
 * Command menu: ⌘K search over pages, projects and actions (anatomies.md, "Command menu").
 *
 * - Loud: what you typed, then the first match, a soft fill. One field and one list: no tabs and no footer of key
 *   hints. Groups get a grey label. A row's shortcut sits grey on its right. The letters you typed show at the title
 *   weight in each row.
 * - A row's `note` is one grey word at its right, such as the other name that found it. Give `groups` as a
 *   function of the query for your own search: its groups are shown as they come, best first; `hideHeading` makes
 *   them one list.
 * - Recent items (a group with `kind: "recent"`) show only before you type. When nothing matches, one grey line says
 *   so ("Nothing called teel") and a `kind: "fallback"` group offers the nearest thing with the query in it ("Search
 *   the docs for teel"); onSelect gets the query as its second argument.
 * - Overlay, focus trap and Esc come from @radix-ui/react-dialog. The panel is floating glass with the modal shadow,
 *   rounded-surface, max width 560, 15dvh from the top. Rows and their highlight are rounded-control inside a 4px list
 *   inset, so the corners stay concentric.
 * - The list is the combobox + listbox pattern: DOM focus stays in the input and aria-activedescendant names the lit
 *   option. Rows never take focus (mousedown is prevented), so the caret never leaves the field.
 * - The first enabled row is always lit. Arrows move and wrap, skipping disabled rows. Enter fires only on the lit
 *   row. Escape clears a non-empty query first and closes when it is empty. Every handler returns early while an IME
 *   is composing. Pointer leave keeps the highlight.
 * - Motion, responsive tier, only when a pointer opens it: the panel grows out of the button under Flat (transform-origin
 *   on the button, from GROW, @/motion/deal), rises under Press and switches on under Device; the overlay fades on
 *   opacity only; exits use useExit. Opened from the keyboard (the shortcut, Enter on the trigger), the panel and its
 *   overlay appear and leave at once: a menu opened hundreds of times a day by a shortcut must not make you wait. The
 *   menu tells which from the last input on the page (a key or a press), so you pass nothing for it. Typing changes
 *   the list instantly and the panel's height is never animated: the list has a max height and scrolls inside. The
 *   gliding highlight is glide.tsx.
 * - The panel body (CommandPanel) renders without the dialog too, for a static preview.
 * - Compact screens (useDevice().compact, foundations.md section 6): the panel moves to the top edge, --space-2 below
 *   the safe-area inset and --space-2 from each side, not 15dvh down. The wrapper takes the position and height of
 *   window.visualViewport, so the list is the visible screen less the keyboard and no row hides behind it. It is not
 *   draggable, because the list scrolls.
 * - Coarse pointers (useDevice().coarse): the row shortcuts are gone, and a Cancel button (--control-md tall) sits
 *   beside the field when onCancel is given; CommandMenu always gives it. The field keeps the focus, because typing
 *   is the point. Both signals come from useDevice, so <DeviceProvider mode="phone"> previews them.
 * - Device: under data-material="device" the search and the results set in the mono (font-field), the group labels
 *   are engraved (matter-legend), and its own footer holds keys and the count in plain words.
 * - Plain: the panel is the page inside its line (matter-glass). The search has one 1px --line-control rule under the
 *   words, drawn as a background so the text never moves. Rows are grey words; the row under the keys is --fg with
 *   four corner brackets round its label, and the glide's wash and ring are removed.
 */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { byWorld, lastInput, useDevice, useExit, useMaterial, useOverlayRoot, useTransition, useTravel, useVisibleScreen } from "@/motion";
import { MATTE_GROW, GROW, useMatteMotion, useGrowFrom, useOverlayMotion } from "@/motion/deal";
import { useSound } from "@/motion/sound";
import { Button } from "./button";
import { SearchIcon } from "./icons";
import { GLIDE_ROW, useGlide, type GlideSource } from "./glide";
import { MATTE_SHELL, MATTE_SCRIM, CommandPanelMatteBody } from "@/worlds/matte/command-menu";

/** One row. The search matches its label. */
export type CommandItem = {
  /** Unique across every group, because it names the row for assistive tech. */
  id: string;
  /** The row text, and what the search matches. */
  label: string;
  /** 16px icon in a fixed cell before the label. */
  icon?: ReactNode;
  /** Mono hint on the right, for example ⌘N. It is a hint only: it does not bind the key. */
  shortcut?: string;
  /** A grey word on the right, such as the other name that found the row ("dropdown" beside Menu). Shown on touch too, and read with the label. */
  note?: string;
  /** Dims the row. It is never lit and Enter and clicks skip it. */
  disabled?: boolean;
};
/** A heading and its rows. A group with no match for the query is hidden. */
export type CommandGroup = {
  /** Unique among the groups. */
  id: string;
  /** The group label above its rows, in grey. */
  heading: string;
  items: CommandItem[];
  /** "recent": shown only before you type. "fallback": shown only when nothing else matches, each row followed by the query ("Search the docs for teel"); onSelect then gets the query. Leave it out for a group the search filters. */
  kind?: "recent" | "fallback";
  /** Keeps the heading for a screen reader only, for one flat list of results. */
  hideHeading?: boolean;
};

/** What to search: the groups, or your own search, a function from the trimmed query ("" before typing) to the groups to show. */
export type CommandGroups = CommandGroup[] | ((query: string) => CommandGroup[]);

/** A shown row: the item, its index in the shown list, and whether it is a fallback that carries the query. */
export type CommandRow = CommandItem & { index: number; fallback?: boolean };
export type CommandSection = { id: string; heading: string; rows: CommandRow[]; hideHeading?: boolean };

/**
 * Keeps the original order. Matches the label, ignoring case. Recent groups show only with an empty query; fallback
 * groups only when a query matches nothing else. `nothing` says a query found no match of its own. Groups given as a
 * function of the query are searched by their owner and shown as they come.
 */
function filter(groups: CommandGroups, query: string) {
  const q = query.trim().toLowerCase();
  const flat: CommandItem[] = [];
  const sections: CommandSection[] = [];
  const add = (g: CommandGroup, items: CommandItem[], fallback?: boolean) => {
    const rows = items.map((item) => ({ ...item, index: flat.push(item) - 1, fallback }));
    if (rows.length) sections.push({ id: g.id, heading: g.heading, rows, hideHeading: g.hideHeading });
  };
  const own = typeof groups === "function";
  const list = own ? groups(query.trim()) : groups;
  for (const g of list) {
    if (g.kind === "fallback" || (q && g.kind === "recent")) continue;
    add(g, q && !own ? g.items.filter((item) => item.label.toLowerCase().includes(q)) : g.items);
  }
  const nothing = q !== "" && flat.length === 0;
  if (nothing) for (const g of list) if (g.kind === "fallback") add(g, g.items, true);
  return { sections, flat, nothing };
}

/** The label with the letters you typed at the title weight, or a fallback's label followed by the query. */
export function RowLabel({ row, query }: { row: CommandRow; query: string }) {
  const q = query.trim();
  if (row.fallback) {
    return (
      <>
        {row.label} <span className="font-title text-fg">{q}</span>
      </>
    );
  }
  const at = q ? row.label.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return <>{row.label}</>;
  return (
    <>
      {row.label.slice(0, at)}
      <span data-match="" className="font-title text-fg forced-colors:text-[inherit]">
        {row.label.slice(at, at + q.length)}
      </span>
      {row.label.slice(at + q.length)}
    </>
  );
}

const firstEnabled = (items: CommandItem[]) => items.findIndex((i) => !i.disabled);

/* ----------------------------------------------------------------- panel */

export type CommandPanelProps = {
  /** What to search, in order. A group is { id, heading, items } and an item is { id, label, icon?, shortcut?, note?, disabled? }. Give a function of the query for your own search: its groups are shown as they come, best first, in place of matching the labels. */
  groups: CommandGroups;
  /** The text in the search field. You own it, so you can preset or clear it. */
  query: string;
  /** Called with the new text on each keystroke, and with "" when Esc clears the field. */
  onQueryChange: (query: string) => void;
  /** Called with the item when a row is chosen with Enter or a click, and with the query (a fallback row carries it). */
  onSelect: (item: CommandItem, query: string) => void;
  /** The hint in the empty field, which also names it for a screen reader. Defaults to "Search commands". */
  placeholder?: string;
  /** How the panel came up. A keyboard open shows the ring on the first row at once. */
  initialSource?: GlideSource;
  /** Focuses the search field when the panel mounts. CommandMenu does not need it, because the dialog focuses the field itself. */
  autoFocus?: boolean;
  /** Called by the Cancel button beside the field, which shows on touch screens only. CommandMenu closes with it. Leave it out and no button shows. */
  onCancel?: () => void;
  /** Optional status readout for Device's footer line (e.g. `{ text: "Exported", detail: "take_04.wav" }`). */
  status?: { text: string; detail?: string } | null;
};

const DEVICE_CAP_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key bg-block text-caption font-title text-fg shadow-(--key-lift) select-none " +
  "matter-press " +
  "active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

/** Input, list and footer. The caller supplies the surface around it; CommandMenu wraps it in a dialog. */
export function CommandPanel({ groups, query, onQueryChange, onSelect: onSelectItem, placeholder = "Search commands", initialSource = "keyboard", autoFocus, onCancel, status }: CommandPanelProps) {
  const material = useMaterial();
  const isDevice = material === "device";
  const { play } = useSound();
  const uid = useId();
  const listId = `${uid}-list`;
  const { sections, flat, nothing } = useMemo(() => filter(groups, query), [groups, query]);
  const onSelect = (item: CommandItem) => onSelectItem(item, query.trim());

  /* The highlighted row. Null means "the first enabled row", which is where every
     new query starts (adjusted during render, so there is no stale frame). */
  const [pick, setPick] = useState<number | null>(null);
  const [lastQuery, setLastQuery] = useState(query);
  if (lastQuery !== query) {
    setLastQuery(query);
    setPick(null);
  }
  const [source, setSource] = useState<GlideSource>(initialSource);
  const picked = pick !== null && flat[pick] && !flat[pick].disabled ? pick : -1;
  const current = picked >= 0 ? picked : firstEnabled(flat);
  const active = current >= 0 ? flat[current] : undefined;

  const glide = useGlide({
    scroll: true,
    keepOnLeave: true,
    onPointerRow: (index, _row, type) => {
      setPick(index);
      setSource(type === "touch" ? "touch" : "pointer");
    },
  });

  /* The glide follows the state. A list change snaps; a move glides. */
  const { setActive } = glide;
  const prevFlat = useRef(flat);
  useLayoutEffect(() => {
    const changed = prevFlat.current !== flat;
    prevFlat.current = flat;
    setActive(current >= 0 ? current : null, source, { jump: changed });
  }, [current, source, flat, setActive]);

  const move = (dir: 1 | -1) => {
    const enabled = flat.flatMap((it, i) => (it.disabled ? [] : [i]));
    if (!enabled.length) return;
    const at = enabled.indexOf(current);
    const next = at < 0 ? enabled[dir === 1 ? 0 : enabled.length - 1] : enabled[(at + dir + enabled.length) % enabled.length];
    setPick(next);
    setSource("keyboard");
    if (isDevice) play("notch", { pitch: 0.94 + (next / Math.max(1, flat.length - 1)) * 0.14 });
  };

  const runActive = () => {
    if (active && !active.disabled) {
      if (isDevice) play("key-down");
      onSelect(active);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runActive();
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      if (isDevice) play("key-up");
      onQueryChange("");
    }
  };

  const optionId = (item: CommandItem) => `${uid}-opt-${item.id}`;
  const countLabel = `${flat.length} ${flat.length === 1 ? "item" : "items"}`;

  const PanelBody = byWorld(material, { press: CommandPanelDefaultBody, matte: CommandPanelMatteBody });
  return (
    <PanelBody
      uid={uid}
      listId={listId}
      query={query}
      onQueryChange={onQueryChange}
      onCancel={onCancel}
      status={status}
      sections={sections}
      flat={flat}
      nothing={nothing}
      placeholder={placeholder}
      current={current}
      active={active}
      glide={glide}
      optionId={optionId}
      countLabel={countLabel}
      play={play}
      move={move}
      runActive={runActive}
      onKeyDown={onKeyDown}
      onPick={() => setSource("keyboard")}
      autoFocus={autoFocus}
      onSelect={onSelect}
    />
  );
}

/** What a body draws the panel from: the search, the list of rows and the hints. The contract keeps the state, the keys and the highlight. */
export type CommandPanelBodyProps = {
  uid: string;
  listId: string;
  query: string;
  onQueryChange: (query: string) => void;
  onCancel?: () => void;
  status?: { text: string; detail?: string } | null;
  /** The matching rows in groups, each with its index in `flat`. */
  sections: CommandSection[];
  /** The matching rows in order. */
  flat: CommandItem[];
  /** The query matched nothing of its own: say so in one line, above any fallback rows. */
  nothing: boolean;
  /** The field's hint and name. */
  placeholder: string;
  /** The index of the highlighted row (-1 when none). */
  current: number;
  active: CommandItem | undefined;
  /** The one gliding highlight: put glide.ref and glide.props on the list, glide.highlight first in it, and GLIDE_ROW on every row. */
  glide: ReturnType<typeof useGlide>;
  optionId: (item: CommandItem) => string;
  countLabel: string;
  /** Device's voice. */
  play: ReturnType<typeof useSound>["play"];
  /** Moves the highlight (wraps, skips disabled rows). */
  move: (dir: 1 | -1) => void;
  /** Runs the highlighted row. */
  runActive: () => void;
  /** Arrows, Enter and Esc in the field. */
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  /** Typing takes the highlight from the pointer back to the keyboard. */
  onPick: () => void;
  /** Focus the search field on mount (CommandPanel's prop). */
  autoFocus?: boolean;
  onSelect: (item: CommandItem) => void;
};

/** The search and the rows of every world but Matte (and Device's footer). */
function CommandPanelDefaultBody({
  uid, listId, query, onQueryChange, onCancel, status, sections, flat, nothing, placeholder, current, active, glide, optionId, countLabel, play, move, runActive, onKeyDown, onPick, autoFocus, onSelect,
}: CommandPanelBodyProps) {
  const { coarse } = useDevice();
  const material = useMaterial();
  const isDevice = material === "device";
  return (
    <>
      <div data-depth-part="command-menu" className={isDevice ? "px-2 pt-2 pb-1.5" : ""}>
        <div
          data-command-search=""
          className={
            isDevice
              ? "flex h-11 shrink-0 items-center gap-2.5 rounded-control bg-field px-3 shadow-(--field-shade) focus-within:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade)]"
              : "flex h-13 shrink-0 items-center gap-3 border-b border-[var(--glass-border)] " +
                (coarse && onCancel ? "pl-4 pr-1" : "px-4") +
                " in-[[data-material=flat],[data-material=matte]]:m-1 in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)] in-[[data-material=flat],[data-material=matte]]:border-transparent in-[[data-material=flat],[data-material=matte]]:bg-surface-3" +
                " in-[[data-material=plain]]:border-transparent in-[[data-material=plain]]:bg-[linear-gradient(var(--line-control),var(--line-control))] in-[[data-material=plain]]:bg-[length:100%_1px] in-[[data-material=plain]]:bg-bottom in-[[data-material=plain]]:bg-no-repeat"
          }
        >
          <SearchIcon className="shrink-0 text-fg-subtle" />
          <input
            role="combobox"
            aria-label={placeholder}
            aria-expanded={flat.length > 0}
            aria-controls={flat.length > 0 ? listId : undefined}
            aria-activedescendant={active ? optionId(active) : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus={autoFocus}
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              onQueryChange(e.target.value);
              onPick();
            }}
            onKeyDown={onKeyDown}
            className={
              "h-full min-w-0 flex-1 truncate bg-transparent text-body text-fg outline-none placeholder:text-fg-subtle pointer-coarse:text-(length:--control-text-lg) " +
              (isDevice ? "" : "font-field")
            }
          />
          {coarse && onCancel && (
            isDevice ? (
              <button
                type="button"
                onClick={onCancel}
                className="matter-target relative inline-flex h-control-sm shrink-0 cursor-pointer items-center rounded-control px-2 text-small font-title text-fg-muted hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md"
              >
                Cancel
              </button>
            ) : (
              <Button variant="ghost" size="md" onClick={onCancel}>
                Cancel
              </Button>
            )
          )}
        </div>
      </div>

      <p role="status" data-command-empty="" className={nothing ? "min-w-0 break-words px-4.5 pt-3 pb-1 text-small text-fg-muted" : "sr-only"}>
        {nothing ? `Nothing called ${query.trim()}` : ""}
      </p>

      {flat.length > 0 && (
        <div
          id={listId}
          role="listbox"
          data-depth-part="command-menu"
          aria-label="Results"
          data-filtered={query.trim() ? "" : undefined}
          ref={glide.ref}
          {...glide.props}
          onMouseDown={(e) => e.preventDefault()}
          className={
            "relative max-h-[var(--cmd-list-max,min(55dvh,22rem))] min-h-0 overflow-y-auto overscroll-contain p-1.5 " +
            (isDevice
              ? "[&>[data-ring]]:rounded-surface [&>[data-ring]]:in-[[data-material=device]]:rounded-key [&>[data-ring]]:bg-select [&>[data-ring]]:shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] forced-colors:[&>[data-ring]]:bg-[Highlight]"
              : "in-[[data-material=flat],[data-material=matte]]:[&>[data-ring]]:rounded-[calc(var(--radius-surface)-4px)] " +
                "in-[[data-material=plain]]:[&>[data-ring]]:bg-transparent in-[[data-material=plain]]:[&>[data-ring]]:shadow-none in-[[data-material=plain]]:forced-colors:[&>[data-ring]]:bg-[Highlight]")
          }
        >
          {glide.highlight}
          {sections.map((s) => (
            <div key={s.id} role="group" aria-labelledby={`${uid}-g-${s.id}`}>
              <div
                id={`${uid}-g-${s.id}`}
                className={
                  /* A fallback's row says what it is ("Search the docs for teel"), so its label is for screen readers only. */
                  s.hideHeading || s.rows[0]?.fallback
                    ? "sr-only"
                    : "flex h-control-sm items-center justify-between gap-2 px-3 text-caption text-fg-subtle " + (isDevice ? "font-title" : "matter-legend")
                }
              >
                <span className="truncate">{s.heading}</span>
                {isDevice && <span className="shrink-0 tabular-nums text-legend-quiet">{s.rows.length}</span>}
              </div>
              {s.rows.map((r) => (
                <div
                  key={r.id}
                  id={optionId(r)}
                  role="option"
                  aria-selected={r.index === current}
                  aria-disabled={r.disabled || undefined}
                  data-active={r.index === current || undefined}
                  {...GLIDE_ROW}
                  onClick={() => {
                    if (r.disabled) return;
                    if (isDevice) play("key-down");
                    onSelect(r);
                  }}
                  className={
                    "group/opt relative flex h-control-md scroll-mt-8 scroll-mb-1 cursor-pointer items-center gap-3 px-3 text-small matter-press matter-press-wide aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled forced-colors:data-[active]:[forced-color-adjust:none] forced-colors:data-[active]:text-[HighlightText] forced-colors:data-[active]:**:text-[HighlightText] " +
                    (isDevice
                      ? "rounded-surface in-[[data-material=device]]:rounded-key text-fg data-[active]:text-select-ink"
                      : "rounded-control font-field in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)] text-fg-muted data-[active]:text-fg")
                  }
                >
                  {r.icon !== undefined && (
                    <span className={"grid size-4 shrink-0 place-items-center " + (isDevice ? "text-fg-subtle group-data-[active]/opt:text-select-ink" : "")}>
                      {r.icon}
                    </span>
                  )}
                  <span className="min-w-0 truncate in-[[data-material=plain]]:overflow-visible">
                    <span className="relative block max-w-full">
                      <span
                        aria-hidden="true"
                        className={
                          "hidden in-[[data-material=plain]]:group-data-[active]/opt:block " +
                          "pointer-events-none absolute -inset-x-2 -inset-y-1.5 bg-no-repeat [background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] [background-size:4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px] [background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]"
                        }
                      />
                      <span className="block truncate in-[[data-material=plain]]:overflow-visible in-[[data-material=plain]]:leading-none in-[[data-material=plain]]:[text-box:trim-both_cap_alphabetic]">
                        <RowLabel row={r} query={query} />
                      </span>
                    </span>
                  </span>
                  {r.note && (
                    <span className={"ml-auto shrink-0 pl-4 text-small font-normal " + (isDevice ? "text-fg-subtle group-data-[active]/opt:text-select-ink" : "text-fg-subtle group-data-[active]/opt:text-fg")}>
                      {r.note}
                    </span>
                  )}
                  {r.shortcut && !coarse && (
                    isDevice ? (
                      <kbd className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-control bg-block px-1.5 font-sans text-caption font-title leading-none tabular-nums text-fg-muted shadow-(--plate-lift) group-data-[active]/opt:bg-block group-data-[active]/opt:text-fg forced-colors:border">
                        {r.shortcut}
                      </kbd>
                    ) : (
                      <span className="ml-auto shrink-0 pl-4 text-caption font-normal tabular-nums text-fg-subtle group-data-[active]/opt:text-fg">
                        {r.shortcut}
                      </span>
                    )
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Device's keys and count. On a touch screen they are keyboard keys, so they go. */}
      {!coarse && isDevice && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line px-2.5 py-2"
        >
          <div className="flex items-center gap-1.5">
            <button type="button" tabIndex={-1} aria-label="Previous result" data-part="key" onClick={() => move(-1)} className={DEVICE_CAP_KEY + " w-7"}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
              </svg>
            </button>
            <button type="button" tabIndex={-1} aria-label="Next result" data-part="key" onClick={() => move(1)} className={DEVICE_CAP_KEY + " w-7"}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
              </svg>
            </button>
            <button type="button" tabIndex={-1} aria-label="Run selected command" data-part="key" onClick={runActive} className={DEVICE_CAP_KEY + " w-7"}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                <path d="M12.5 3.5v5a1.5 1.5 0 0 1-1.5 1.5H3.5M6.5 7l-3 3 3 3" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={query ? "Esc, clear search" : "Esc, close command menu"}
              data-part="key"
              onClick={() => {
                play("key-up");
                if (query) onQueryChange("");
                else onCancel?.();
              }}
              className={DEVICE_CAP_KEY + " px-2"}
            >
              <span data-part="lettering" className="text-caption leading-none">
                esc
              </span>
            </button>
          </div>

          <span className="ml-auto flex h-7 min-w-0 max-w-full items-center gap-2 text-caption tabular-nums text-fg">
            <span data-part="chip" className="grid size-5 shrink-0 place-items-center rounded-control in-[[data-material=device]]:rounded-[calc(var(--radius-key)-4px)] bg-chip text-chip-ink">
              {status ? (
                <span data-part="light" className="size-2 rounded-pill bg-signal" />
              ) : (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-none stroke-current [stroke-linecap:round] [stroke-width:1.8]">
                  <circle cx="7" cy="7" r="4" />
                  <path d="m10 10 3 3" />
                </svg>
              )}
            </span>
            <span className="min-w-0 truncate">
              <span className="font-title">{status ? status.text : countLabel}</span>
              {status?.detail && <span className="text-fg-muted"> {status.detail}</span>}
            </span>
          </span>
        </div>
      )}

    </>
  );
}

/** Flat: the glass becomes a solid surface-1 card with the modal shadow and no hairline. */
const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px] ";

/* ---------------------------------------------------------------- dialog */

export type CommandMenuProps = {
  /** Whether the menu is showing. You own it, so a trigger button and useCommandShortcut can both set it. */
  open: boolean;
  /** Called with false when the menu asks to close: Esc on an empty field, a click on the backdrop, or a chosen row. It never asks to open, so your trigger and useCommandShortcut set that. */
  onOpenChange: (open: boolean) => void;
  /** What to search, in order. A group is { id, heading, items } and an item is { id, label, icon?, shortcut?, note?, disabled? }. Give a function of the query for your own search: its groups are shown as they come, best first, in place of matching the labels. */
  groups: CommandGroups;
  /** Called with the chosen item, and the query for a fallback row ("Search the docs for teel"); then the menu closes itself. */
  onSelect: (item: CommandItem, query: string) => void;
  /** The hint in the empty search field, which also names it for a screen reader. Defaults to "Search commands". */
  placeholder?: string;
};

/** The dialog form. Overlay, focus trap and Esc come from Radix Dialog, and the query starts empty on every open. */
export function CommandMenu({ open, onOpenChange, groups, onSelect, placeholder }: CommandMenuProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && <Body key="body" groups={groups} onSelect={onSelect} placeholder={placeholder} onClose={() => onOpenChange(false)} />}
      </AnimatePresence>
    </Dialog.Root>
  );
}

/* Mounted once per open, so the query starts empty and survives the exit animation. */
function Body({
  groups,
  onSelect,
  placeholder,
  onClose,
}: {
  groups: CommandGroups;
  onSelect: (item: CommandItem, query: string) => void;
  placeholder?: string;
  onClose: () => void;
}) {
  const material = useMaterial();
  const matte = material === "matte";
  const scrimClass = byWorld(material, { press: "fixed inset-0 z-50 bg-[color-mix(in_oklab,var(--canvas)_55%,transparent)]", matte: MATTE_SCRIM });
  const shellClass = byWorld(material, { press: "", matte: MATTE_SHELL });
  const calm = useMatteMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = matte ? calm.menuIn : springIn;
  const exit = matte ? calm.menuOut : springOut;
  const travel = useTravel();
  const { compact } = useDevice();
  const visible = useVisibleScreen(compact);
  const [query, setQuery] = useState("");
  /* There is no Dialog.Trigger (the page owns the button and the shortcut), so give focus back ourselves. */
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  /* Opened by a press (the search button) under Flat, it grows out of it; under Press it rises. */
  const grow = useGrowFrom<HTMLDivElement>(true, !compact, matte ? MATTE_GROW : undefined);
  /* Under Device the panel switches on and off where it stands (@/motion/deal, the motion languages). */
  const om = useOverlayMotion();
  const overlayRoot = useOverlayRoot();
  /* Read once per open: the shortcut that closes a menu a click opened must not make its exit instant. With no exit
     target, AnimatePresence removes the body as soon as it closes. */
  const [openedBy] = useState(lastInput);
  const instant = openedBy === "keyboard";

  return (
    <Dialog.Portal container={overlayRoot} forceMount>
      <Dialog.Overlay asChild>
        <motion.div
          data-depth-scrim="command-menu"
          className={scrimClass}
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: 1, transition: enter }}
          exit={instant ? undefined : { opacity: 0, transition: exit }}
        />
      </Dialog.Overlay>
      {/* Desktop: 15dvh down, --space-4 from each side. Compact: the top edge of the visible screen, --space-2 below
          the safe-area inset and from each side. The wrapper IS the visible screen (visualViewport), so the panel's
          max-h-full is the visible screen less the keyboard and the gaps. */}
      <div
        className={
          compact
            ? "pointer-events-none fixed inset-x-0 top-0 z-50 flex h-dvh items-start justify-center px-(--space-2) pt-[calc(env(safe-area-inset-top)+var(--space-2))] pb-(--space-2)"
            : "pointer-events-none fixed inset-x-0 top-[15dvh] z-50 flex justify-center px-4"
        }
        style={compact && visible ? { top: visible.top, height: visible.height } : undefined}
      >
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener?.focus?.({ preventScroll: true });
          }}
          onEscapeKeyDown={(e) => {
            /* Composing an IME word: Esc cancels the composition, not the menu. */
            if (e.isComposing) return e.preventDefault();
            /* A non-empty query clears first; the menu closes on the next Esc. */
            if (query) {
              e.preventDefault();
              setQuery("");
            }
          }}
        >
          <motion.div
            ref={grow.ref}
            data-depth-part="command-menu"
            data-depth-float="command-menu"
            className={
              matte
                ? shellClass + (compact ? " flex max-h-full flex-col [--cmd-list-max:none]" : "")
                : material === "device"
                ? "pointer-events-auto flex w-full max-w-140 origin-top flex-col overflow-hidden rounded-surface text-fg [background:var(--plate-face)] shadow-[var(--plate-edge),var(--shadow-modal)] outline-none forced-colors:border " +
                  (compact ? "max-h-full [--cmd-list-max:none]" : "")
                : "matter-glass pointer-events-auto w-full max-w-140 origin-top rounded-surface outline-none [--glass-shadow:var(--shadow-modal)] " +
                  FLAT_PANEL +
                  (compact ? " flex max-h-full flex-col [--cmd-list-max:none]" : "")
            }
            initial={instant ? false : om.switches ? { opacity: 0 } : grow.grows ? { opacity: 0, scale: matte ? MATTE_GROW : GROW } : { opacity: 0, y: matte ? 0 : -travel / 2, scale: matte ? MATTE_GROW : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: om.switches ? om.switchIn : enter }}
            exit={instant ? undefined : om.switches ? { opacity: 0, transition: om.switchOut } : { opacity: 0, scale: matte ? MATTE_GROW : grow.grows ? GROW : 0.98, transition: exit }}
          >
            <Dialog.Title className="sr-only">Command menu</Dialog.Title>
            <CommandPanel
              groups={groups}
              query={query}
              onQueryChange={setQuery}
              placeholder={placeholder}
              initialSource={openedBy}
              onCancel={onClose}
              onSelect={(item, q) => {
                onSelect(item, q);
                onClose();
              }}
            />
          </motion.div>
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  );
}

/**
 * ⌘K or Ctrl+K. Call it from the page that owns the menu: the listener lives only while that page is mounted.
 *
 * @param toggle - Runs when the shortcut is pressed. Flip your open state here. It always sees the latest render, so it needs no memo.
 */
export function useCommandShortcut(toggle: () => void) {
  const latest = useRef(toggle);
  latest.current = toggle;
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.isComposing) return;
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        latest.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
