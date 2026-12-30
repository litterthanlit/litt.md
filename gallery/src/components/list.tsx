/**
 * List: one row per item, then project cards, filter chips and the empty state for the project views
 * (taste/anatomies.md, List).
 *
 * - List takes five props: `items`, `onOpen`, `label`, `empty` and `children`. Each row is its title in ink at the title weight, one
 *   grey line under it and one grey value at the end. There are no cards, no boxes and no lines between rows: the
 *   hover fill shows the row's edge, and it is the only thing drawn.
 * - The row itself opens the item: a button that calls onOpen, or a link when the item has an href. A row's own action
 *   is a second, quiet button at its end that shows on hover or focus, and always on a touch screen, where there is no
 *   hover. It is a separate control, never nested in the row's button.
 * - An empty list says so in one grey line, the `empty` text, and nothing else. A list that a name is enough to add to
 *   takes an AddRow (add-row.tsx) as its child instead: it is the last row, and the only one while the list is empty.
 * - Hover is the instant tier and only changes the fill. Rows never move and nothing arrives in a cascade.
 * - Touch has no hover, so on a coarse pointer a row (and an unselected filter chip) that is held down fills (PRESS_FILL,
 *   color only, instant tier), and a pressed card shows its hover steps. The box never moves, and the OS tap flash is
 *   off so the two do not double. A row is 56px tall, so every target is over 44px.
 * - ProjectGrid is responsive. Filtering re-flows the grid with Motion `layout` (position only, so text never
 *   stretches). Leaving cards fade and shrink to 0.98 with no travel; added cards enter on the same tier.
 * - Corners: rows are rounded-control, and cards are rounded-surface with the cover inset 4px (concentric), and so are
 *   the chips and tags.
 */
import { CheckIcon } from "@/components/icons";
import { TAG_TRAY } from "@/worlds/matte/tag";
import { LIST_HEAT } from "@/worlds/heat/list";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { byWorld, useExit, useMaterial, useTransition, useTravel } from "@/motion";
import { Button } from "@/components/button";
import { Empty } from "@/components/states";
import { Tag, type TagStatus } from "@/components/tag";
import { ProjectPickDeviceBody } from "@/worlds/device/list";
import { ProjectCover, type CoverName } from "./list-cover";

export type { CoverName } from "./list-cover";

export type ProjectStatus = "live" | "review" | "draft" | "idea";
export type ProjectFilter = "all" | "live" | "review" | "draft";

/**
 * What every component here reads. Only id, name, client, status and updated are required; leave out
 * the rest and their part of the row or card is left out too. Map your own data to this shape where you
 * render the list, and leave the installed file as it is.
 */
export type Project = {
  /** Unique. It is the React key and what the selection tracks. */
  id: string;
  name: string;
  /** The line under the name: a client, an owner, a team. */
  client: string;
  /** Last deploy, in words: "Deployed 2 days ago", "No deploy yet". Shown after the client on wider screens. */
  deploy?: string;
  /** Shown as a status tag: live, review, draft or idea. */
  status: ProjectStatus;
  /** When it was last touched. An ISO date (YYYY-MM-DD) shows as "09 Oct"; anything else ("2024", "Q3") shows as written. */
  updated: string;
  /** One line, on the card. */
  description?: string;
  /** Short labels on the card. */
  tags?: string[];
  /** Which drawn cover the card shows. Without one (and no `image`), the card has no cover. */
  cover?: CoverName;
  /** A picture as the card's cover, in place of a drawn one: it fills the cover and is cropped to it, loaded lazily.
      `alt` says what it shows; pass `""` when the card's name already says it all. */
  image?: { src: string; srcSet?: string; alt: string };
  /** When set, the row is a link; otherwise it is a button. */
  href?: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ISO_DATE = /^\d{4}-(\d{2})-(\d{2})$/;
/** "2026-10-09" becomes "09 Oct": always six characters, so tabular dates align. Anything that is not an ISO date ("2024", "Q3") stays as written. */
export function formatDate(value: string) {
  const m = ISO_DATE.exec(value);
  const month = m ? MONTHS[Number(m[1]) - 1] : undefined;
  return m && month ? `${m[2]} ${month}` : value;
}

/**
 * Whether a project shows under a filter. "all" shows everything; any other filter matches the status.
 *
 * @param p The project to test.
 * @param filter The filter chip that is on.
 */
export function matchesFilter(p: Project, filter: ProjectFilter) {
  return filter === "all" || p.status === filter;
}

/* -------------------------------------------------------------------------- */
/* Tags                                                                       */
/* -------------------------------------------------------------------------- */

// The project statuses on Tag's own status set. Idea is neutral like Draft; their words tell them apart.
const STATUS: Record<ProjectStatus, { label: string; status: TagStatus }> = {
  live: { label: "Live", status: "success" },
  review: { label: "Review", status: "warning" },
  draft: { label: "Draft", status: "neutral" },
  idea: { label: "Idea", status: "neutral" },
};

/** A project's status as a Tag: the label in words, and the text in the status color, never the fill (components.md, Tag). */
export function StatusTag({
  status,
  className = "",
}: {
  /** Sets the label and the text color. Draft and Idea share a color; their words differ. */
  status: ProjectStatus;
  /** Extra classes for the tag. */
  className?: string;
}) {
  /* In Matte yellow means something needs you, and a review under way does not. */
  const matte = useMaterial() === "matte";
  const s = matte && status === "review" ? { ...STATUS.review, status: "info" as const } : STATUS[status];
  return (
    <Tag status={s.status} className={className}>
      {s.label}
    </Tag>
  );
}

/** A quiet pill for a label such as Framer or Site. */
export function ProjectTag({ children }: { children: ReactNode }) {
  return <Tag>{children}</Tag>;
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

/** What a finger holding a row shows: fg 6%, a step above the 4% hover fill because the finger covers the row. */
const PRESS_FILL = "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";

export type ListItem = {
  /** Unique. It is the React key. */
  id: string;
  /** The item's name, in ink. It truncates with an ellipsis instead of wrapping. */
  title: string;
  /** One grey line under the title: who, where, when. Leave it out and the row is one line. */
  line?: string;
  /** One grey value at the end, in tabular figures: a date, a count, a size. */
  value?: string;
  /** When set, the row is a link; otherwise it is a button that calls onOpen. */
  href?: string;
  /** The row's own action, such as Retry or Remove. It shows on hover or focus, and always on a touch screen. It is its own button, so the row still opens the item. */
  action?: { label: string; onClick: () => void };
};

export type ListProps = {
  /** The rows, in order. */
  items: ListItem[];
  /** Called with the item when its row (without an href) is pressed. */
  onOpen?: (item: ListItem) => void;
  /** The list's accessible name. Required, because a list with no name is announced without context. */
  label: string;
  /** What an empty list says, in one grey line. */
  empty?: string;
  /** Rows of your own after the items, each an <li>, such as an AddRow. With one, an empty list shows it and no `empty` line. */
  children?: ReactNode;
  /** Native: extra classes for the list, such as a max width. */
  className?: string;
};

/* The row fills on hover and on a held touch. The fill is the row's edge: nothing else is drawn around it. */
const rowFill =
  "hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] in-[[data-material=flat]]:hover:bg-surface-3 " +
  PRESS_FILL +
  /* Plain has no fills: the row's name takes a line, as its links do. */
  " in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:pointer-coarse:active:bg-transparent in-[[data-material=plain]]:hover:[&_[data-hook=list-name]]:underline in-[[data-material=plain]]:decoration-[color-mix(in_oklab,var(--fg)_30%,var(--canvas))] in-[[data-material=plain]]:decoration-1 in-[[data-material=plain]]:underline-offset-[0.3em]";

const rowOpen =
  "flex min-h-14 min-w-0 flex-[1_1_6.5rem] cursor-pointer matter-press matter-press-wide flex-wrap items-center gap-x-4 gap-y-0.5 rounded-control px-4 in-[[data-material=plain]]:px-0 py-2 text-left " +
  "[-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

function RowText({ item }: { item: ListItem }) {
  return (
    <>
      <span className="grid min-w-0 flex-[1_1_5rem] gap-0.5">
        <span data-hook="list-name" className="truncate text-body font-title text-fg">{item.title}</span>
        {item.line && <span className="truncate text-caption font-normal text-fg-subtle">{item.line}</span>}
      </span>
      {item.value && <span className="shrink-0 text-right text-caption font-normal tabular-nums whitespace-nowrap text-fg-subtle">{item.value}</span>}
    </>
  );
}

/** One row per item: the title in ink, one grey line under it and one grey value at the end. No cards and no lines between rows; the hover fill shows the row. */
export function List({ items, onOpen, label, empty = "Nothing here yet.", children, className = "" }: ListProps) {
  const list = useRef<HTMLUListElement>(null);
  const none = useRef<HTMLParagraphElement>(null);
  /* An action such as Archive takes its own row away, and the focus with it: it goes to the same button of the row that
     moved up, or to the line that says the list is empty. */
  const held = useRef<{ row: number; action: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!held.current || document.activeElement !== document.body) return;
    const row = list.current?.children[Math.min(held.current.row, items.length - 1)];
    const to = row?.querySelector<HTMLElement>(held.current.action ? "[data-row-action]" : "a, button") ?? row?.querySelector<HTMLElement>("a, button");
    (to ?? none.current)?.focus({ preventScroll: true });
  }, [items]);
  if (items.length === 0 && !children) {
    return (
      <p ref={none} tabIndex={-1} role="status" className={"rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-focus px-4 in-[[data-material=plain]]:px-0 py-3 text-small text-fg-subtle " + className}>
        {empty}
      </p>
    );
  }
  return (
    <ul ref={list} data-depth-part="list" data-list-rows="" aria-label={label} onBlur={() => (held.current = null)} className={"grid w-full " + className}>
      {items.map((item, i) => (
        <li key={item.id} onFocus={(e) => (held.current = { row: i, action: e.target.hasAttribute("data-row-action") })} className={"group/row flex flex-wrap items-center rounded-control transition-[background-color] duration-(--dur-instant) ease-matter " + rowFill}>
          {item.href ? (
            <a href={item.href} className={rowOpen}>
              <RowText item={item} />
            </a>
          ) : (
            <button type="button" onClick={() => onOpen?.(item)} className={rowOpen}>
              <RowText item={item} />
            </button>
          )}
          {item.action && (
            <button
              type="button"
              data-row-action=""
              onClick={item.action.onClick}
              aria-label={`${item.action.label} ${item.title}`}
              className={
                "matter-target relative mr-2 in-[[data-material=plain]]:-mr-3 shrink-0 cursor-pointer rounded-control px-3 text-small text-fg-muted opacity-0 matter-press " +
                "hover:text-fg group-hover/row:opacity-100 group-has-[:focus-visible]/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 " +
                "[-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
              }
            >
              {item.action.label}
            </button>
          )}
        </li>
      ))}
      {children}
    </ul>
  );
}

/** A project as a row: the name, the client and its status under it, and the day it was touched at the end. */
export function projectItem(p: Project): ListItem {
  return { id: p.id, title: p.name, line: `${p.client} · ${STATUS[p.status].label}`, value: formatDate(p.updated), href: p.href };
}

/* -------------------------------------------------------------------------- */
/* ProjectCard                                                                */
/* -------------------------------------------------------------------------- */

export type ProjectCardProps = {
  /** The project to show. */
  project: Project;
  /** Whether the card is selected. You own this state. */
  selected?: boolean;
  /** Called with the checkbox's new state. Leave it out and the card has no checkbox. */
  onSelectedChange?: (selected: boolean) => void;
  /** Called when the card is pressed anywhere except the checkbox. */
  onOpen?: (project: Project) => void;
  /** Extra classes for the card. */
  className?: string;
};

/** The box that selects a card, in the card's corner. */
export type ProjectPickProps = { name: string; checked: boolean; onCheckedChange: (checked: boolean) => void };

/* The browser's own box. */
function ProjectPickBox({ name, checked, onCheckedChange }: ProjectPickProps) {
  return (
    <label className="absolute top-1 right-1 z-10 grid size-8 cursor-pointer place-items-center pointer-coarse:size-11">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        aria-label={`Select ${name}`}
        className="peer size-4 cursor-pointer rounded-control accent-fg in-[[data-material=rack]]:appearance-none in-[[data-material=rack]]:bg-slot in-[[data-material=rack]]:checked:bg-fg forced-colors:appearance-auto focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      />
      <CheckIcon size={12} aria-hidden="true" className="pointer-events-none absolute hidden text-canvas forced-colors:!hidden in-[[data-material=rack]]:peer-checked:block" />
    </label>
  );
}

/**
 * A raised card: no shadow, nothing moves. Hover (instant tier) strengthens the
 * hairline (line to line-strong) and steps the cover fill (surface-2 to
 * surface-3). Touch has no hover, so on a coarse pointer a press shows the same
 * two steps (instant tier, color only). Selected turns the ring to 1px --focus and
 * changes nothing else. The whole card opens through one stretched button; the
 * checkbox sits above it.
 */
export function ProjectCard({ project, selected = false, onSelectedChange, onOpen, className = "" }: ProjectCardProps) {
  /* Matte holds the status and the tags as white chips in one tray; a status alone needs none. */
  const tray = byWorld(useMaterial(), { press: "", matte: project.tags?.length ? `mx-1 mb-1 gap-1.5 ${TAG_TRAY} [&>[data-body=matte]]:bg-(--matte-chosen-a) [&>[data-body=matte]]:shadow-(--matte-key-shadow)` : "" });
  const Pick = byWorld(useMaterial(), { press: ProjectPickBox, device: ProjectPickDeviceBody });
  /* A box that nothing listens to could not be ticked, so there is none. */
  const select = onSelectedChange && <Pick name={project.name} checked={selected} onCheckedChange={onSelectedChange} />;
  return (
    <article
      data-depth-part="list"
      data-list-card=""
      data-selected={selected ? "" : undefined}
      className={"matter-raised group relative flex h-full flex-col rounded-surface p-1 " + className}
    >
      {/* The ring. It changes color only, on the instant tier. */}
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-0 rounded-surface in-[[data-material=plain]]:border-transparent border transition-[border-color] duration-(--dur-instant) ease-matter " +
          (selected ? "border-(--focus-tone)" : "border-line group-hover:border-line-strong pointer-coarse:group-active:border-line-strong in-[[data-material=flat],[data-material=matte]]:border-transparent in-[[data-material=flat],[data-material=matte]]:group-hover:border-transparent")
        }
      />

      {project.image || project.cover ? (
        <div data-list-cover="" className="relative aspect-[8/5] shrink-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] bg-surface-2 transition-[background-color] duration-(--dur-instant) ease-matter group-hover:bg-surface-3 pointer-coarse:group-active:bg-surface-3">
          {project.image ? (
            <img
              src={project.image.src}
              srcSet={project.image.srcSet}
              sizes="(min-width: 640px) 20rem, 100vw"
              alt={project.image.alt}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <ProjectCover name={project.cover!} />
          )}
          {select}
        </div>
      ) : (
        select
      )}

      {/* Without a cover the select box sits in the card's corner, so the title keeps clear of it. */}
      <div className={"grid gap-1 px-3 in-[[data-material=plain]]:px-0 pt-4 " + (project.image || project.cover || !onSelectedChange ? "" : "pr-12")}>
        <h3 className="truncate text-body font-title text-fg">{project.name}</h3>
        {project.description && <p className="truncate text-small text-fg-subtle">{project.description}</p>}
      </div>
      {/* The tray sits low in the card and needs its own air above. */}
      {tray && <div className="h-3 shrink-0" />}
      <div className={"mt-auto flex flex-wrap " + (tray || "gap-2 px-3 in-[[data-material=plain]]:gap-x-4 in-[[data-material=plain]]:px-0 pt-4 pb-3")}>
        <StatusTag status={project.status} />
        {project.tags?.map((t) => (
          <ProjectTag key={t}>{t}</ProjectTag>
        ))}
      </div>

      <button
        type="button"
        aria-label={`Open ${project.name}`}
        onClick={() => onOpen?.(project)}
        className="absolute inset-0 z-0 cursor-pointer rounded-surface [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      />
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Filter chips                                                               */
/* -------------------------------------------------------------------------- */

const FILTERS: { id: ProjectFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "live", label: "Live" },
  { id: "review", label: "Review" },
  { id: "draft", label: "Draft" },
];

/* Device: the filters are keys in one well. The chosen one stays down with an ink bar under its word; its ::before is the touch target. */
const DEVICE_KEY =
  "in-[[data-material=device]]:rounded-[calc(var(--radius-control)-2px)] in-[[data-material=device]]:transition-[translate,background-color] in-[[data-material=device]]:forced-colors:border ";
const DEVICE_KEY_UP =
  DEVICE_KEY +
  "in-[[data-material=device]]:bg-block in-[[data-material=device]]:shadow-(--key-lift) in-[[data-material=device]]:hover:bg-(--block-hover) in-[[data-material=device]]:active:translate-y-(--press-sink) in-[[data-material=device]]:active:shadow-(--block-press)";
const DEVICE_KEY_DOWN =
  DEVICE_KEY +
  "in-[[data-material=device]]:translate-y-(--press-depth) in-[[data-material=device]]:bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)]! in-[[data-material=device]]:shadow-(--block-press) " +
  "in-[[data-material=device]]:after:absolute in-[[data-material=device]]:after:bottom-1 in-[[data-material=device]]:after:left-1/2 in-[[data-material=device]]:after:h-0.5 in-[[data-material=device]]:after:w-3.5 in-[[data-material=device]]:after:-translate-x-1/2 in-[[data-material=device]]:after:rounded-pill in-[[data-material=device]]:after:bg-fg in-[[data-material=device]]:forced-colors:after:bg-[Highlight]";

/** Filter chips at the control radius, like the tags beside them. Selected is fg on surface-3; the rest are fg-subtle. Color and fill only. */
export function ProjectFilters({
  value,
  onChange,
  className = "",
}: {
  /** The chip that is on: all, live, review or draft. You own this state. */
  value: ProjectFilter;
  /** Called with the chip that was pressed. */
  onChange: (filter: ProjectFilter) => void;
  /** Extra classes for the row of chips. */
  className?: string;
}) {
  const chosen = byWorld(useMaterial(), { press: "", matte: "in-[[data-material=matte]]:bg-(--matte-chosen-a) in-[[data-material=matte]]:shadow-(--matte-key-shadow)" });
  const heat = byWorld<{ body: string; chosen: string; marks: ReactNode } | null>(useMaterial(), { press: null, heat: LIST_HEAT });
  return (
    <div
      data-body={heat?.body}
      data-depth-part="list"
      data-list-filters=""
      role="group"
      aria-label="Filter projects"
      className={"flex flex-wrap gap-2 in-[[data-material=plain]]:gap-x-6 in-[[data-material=device]]:w-fit in-[[data-material=device]]:max-w-full in-[[data-material=device]]:gap-1 in-[[data-material=device]]:rounded-control in-[[data-material=device]]:bg-tray in-[[data-material=device]]:p-0.5 in-[[data-material=device]]:pb-1 in-[[data-material=device]]:shadow-(--tray-shade) in-[[data-material=device]]:forced-colors:border " + className}
    >
      {FILTERS.map((f) => {
        const on = value === f.id;
        return (
          <button
            key={f.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(f.id)}
            className={
              "matter-target relative inline-flex h-control-sm cursor-pointer items-center rounded-control px-control-pad-sm text-small font-title in-[[data-material=plain]]:px-0 " +
              "matter-press [-webkit-tap-highlight-color:transparent] " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
              (on ? DEVICE_KEY_DOWN : DEVICE_KEY_UP) + " " +
              (on
                ? heat
                  ? heat.chosen
                  : "bg-surface-3 in-[[data-material=plain]]:bg-transparent text-fg " + chosen
                : "text-fg-subtle hover:text-fg hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " + PRESS_FILL + " pointer-coarse:active:text-fg in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:pointer-coarse:active:bg-transparent")
            }
          >
            {on && heat?.marks}
            <span className="matter-trim">{f.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty state                                                                */
/* -------------------------------------------------------------------------- */

const EMPTY: Record<ProjectFilter, { line: string; hint: string }> = {
  all: { line: "No projects yet.", hint: "A new project starts as a draft and shows up here." },
  live: { line: "Nothing is live yet.", hint: "A project appears here once it is deployed." },
  review: { line: "Nothing is in review.", hint: "Send a draft for review and it lands here." },
  draft: { line: "No drafts right now.", hint: "New projects start as drafts." },
};

/** The Empty state for a filter: one line in fg-muted, a hint in fg-subtle, and the way out. Left-aligned, no illustration. */
export function ProjectsEmpty({
  filter,
  onClearFilter,
}: {
  /** Picks the wording: each filter has its own line and hint. */
  filter: ProjectFilter;
  /** Called by the Clear filter button, which shows for every filter except all. Leave it out to hide the button. */
  onClearFilter?: () => void;
}) {
  const copy = EMPTY[filter];
  return (
    <Empty
      role="status"
      title={copy.line}
      action={
        filter !== "all" && onClearFilter ? (
          // The ghost button's label is inset by its padding; pull it back so it lines up with the text above.
          <Button variant="ghost" size="sm" onClick={onClearFilter} className="-ml-control-pad-sm">
            Clear filter
          </Button>
        ) : undefined
      }
    >
      {copy.hint}
    </Empty>
  );
}

/* -------------------------------------------------------------------------- */
/* ProjectGrid: layout motion on the responsive tier                          */
/* -------------------------------------------------------------------------- */

export type ProjectGridProps = {
  /** Every project. The grid applies the filter itself, so it can animate the difference. */
  projects: Project[];
  /** Which projects show: all, or the ones with that status. Pair it with ProjectFilters. */
  filter: ProjectFilter;
  /** The ids of the selected cards. You own this state. */
  selectedIds?: string[];
  /** Called with a card's id and its checkbox's new state. */
  onSelectedChange?: (id: string, selected: boolean) => void;
  /** Called by the Clear filter button in the empty state. */
  onClearFilter?: () => void;
  /** Called when a card is pressed anywhere except the checkbox. */
  onOpen?: (project: Project) => void;
};

/** A grid of ProjectCards. Changing the filter re-flows it: cards that stay slide, cards that leave fade, and an empty result shows ProjectsEmpty. */
export function ProjectGrid({ projects, filter, selectedIds = [], onSelectedChange, onClearFilter, onOpen }: ProjectGridProps) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const visible = projects.filter((p) => matchesFilter(p, filter));
  const empty = visible.length === 0;
  // The empty state waits for the leaving cards to finish fading, so the two never overlap.
  const { duration: settle = 0 } = exit as { duration?: number };

  return (
    <div className="grid w-full">
      <div className="relative col-start-1 row-start-1 grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] content-start gap-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((p) => (
            <motion.div
              key={p.id}
              layout="position"
              className="h-full"
              initial={{ opacity: 0, y: travel / 2, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98, transition: exit }}
              transition={enter}
            >
              <ProjectCard
                project={p}
                selected={selectedIds.includes(p.id)}
                onSelectedChange={onSelectedChange && ((on) => onSelectedChange(p.id, on))}
                onOpen={onOpen}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {empty && (
          <motion.div
            key="empty"
            className="col-start-1 row-start-1"
            initial={{ opacity: 0, y: travel / 2 }}
            animate={{ opacity: 1, y: 0, transition: { ...enter, delay: settle } }}
            exit={{ opacity: 0, transition: exit }}
          >
            <ProjectsEmpty filter={filter} onClearFilter={onClearFilter} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
