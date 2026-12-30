/**
 * Run list: an agent's runs for an app's sidebar or an inbox (skills/matter-ui/taste/anatomies.md, Run list). The loud
 * thing is the run that needs you, first in the list, its title at the title weight. The other titles are in ink at regular weight and everything else is grey. A row opens
 * the run's conversation or its Run card; it replaces neither.
 *
 * - Header: the label in grey and a Segmented filter, All or Needs you. No count in the header and none in the filter. The
 *   filter is the list's own state: it is not controlled.
 * - Rows: the status mark (amber for a run that needs you), the title in ink (two lines on a finger where the percent and the button both show), and one grey line under it (the run's `detail`, two lines at most). The status word starts that
 *   line only for a run that needs you ("Needs you · Approve npm run deploy") or one that failed ("Failed · Font file
 *   missing"); a running, done or stopped run says it with its mark and a hidden word. Nothing reads a clock: there are no times.
 * - The runs that need you come first, then the rest, each in the caller's order. `lift` is the one place the rule lives.
 * - Progress: a running run with a `progress` has a thin line under its row. Its percent shows at the row's end on hover or
 *   focus, and every reader gets it in the row's description ("40 percent").
 * - Actions: Stop on a running row and Archive on a finished one (done, failed, stopped) are ghost icon buttons in a
 *   Tooltip, named with the row ("Stop Fix the Halo build"), at the row's end. They show on hover or focus, and always on a
 *   coarse pointer at 44px. A run that needs you has none: you answer it in the run. Without `onAction` there are none.
 * - A world may add to this (RunListLook, from the body): Matte writes how far a run is in its grey line in place of the thin
 *   line, shows a failed run's why without "Failed ·", and offers Try again on one marked `retryable`,
 *   at the row's end or under its words where the list is narrow. Right moves to it before Archive.
 * - Heat fills the row that needs you and, with `onAllow`, puts an Allow button on it: Right reaches it, and so does Tab.
 * - Device keeps the open run down like a chosen key, with an ink bar at its edge, and draws the progress line as a tape in a
 *   groove with a red head.
 * - Selected is lifted: the raised block (--block, --block-lift) behind the row, with aria-current. Hover is a faint fill.
 *   A row is a link (`href`) or a button.
 * - Keys: the rows take one Tab stop with a roving focus (the run last focused, else the selected, else the first). Up and Down
 *   move between runs, Home and End go to the ends, Right moves to the row's action and Left comes back, and Enter or Space
 *   opens the run. The Segmented keeps its own keys. When a pressed action had focus and its row leaves, focus moves to the
 *   row that takes its place. One polite status says "Fix the Halo build needs you", "Move the Northwind site failed" or
 *   "Import the Cosmos catalog is done" when a run changes into one of those, never on the first render and never for a run
 *   that only appears.
 * - Empty: one grey line, "No runs yet.", or "No runs need you." under the Needs you filter.
 * - Motion: colors fade on the instant tier and a mark swaps at once. Rows take their new places at once, but in Matte,
 *   where a run that comes to need you climbs to the top and the others make room.
 * - Touch: actions always show and grow to 44px; a pressed row takes the hover fill.
 * - Forced colors: the lifted row keeps a border and takes Highlight, and its words and mark HighlightText.
 */
import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type ElementType, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { ArchiveIcon, StatusIcon, StopIcon, WarningIcon, type StepStatus } from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { Tooltip } from "@/components/tooltip";
import { byWorld, useDevice, useMaterial } from "@/motion";
import { RUN_LIST_RACK_FILL } from "@/worlds/rack/run-list";
import { RUN_LIST_HEAT } from "@/worlds/heat/run-list";
import { RUN_LIST_MATTE } from "@/worlds/matte/run-list";

/** Where an agent's run stands. "needs-you" is a run waiting on the person: an approval, a question. */
export type RunStatus = "running" | "needs-you" | "done" | "failed" | "stopped";

/** What a row's action does to its run. */
export type RunAction = "stop" | "archive" | "retry";

/** One of an agent's runs, as a row. */
export type AgentRun = {
  /** A stable id. It keys the row and is what `selectedId` names. Unique in the list; a later duplicate is left out. */
  id: string;
  /** What the run is for, in a few words, sentence case and no trailing dots: "Fix the Halo build". */
  title: string;
  /** Where it stands. The mark says it, and the word only for a run that needs you or failed. */
  status: RunStatus;
  /** The one grey line under the title: what it is on or why it stopped, "Writing the first scene", "Approve npm run deploy". */
  detail?: string;
  /** How far a running run has got, from 0 to 1: a thin line under its row, and its percent on hover or focus. Ignored in any other status. */
  progress?: number;
  /** Shows Try again on a failed run in Matte, which calls `onAction` with "retry". Answer it by running the run again. */
  retryable?: boolean;
  /** Makes the row a link to the run, such as its conversation. Without it the row is a button. */
  href?: string;
};

export type RunListProps = {
  /** The runs, in your order. The ones that need the person are lifted above the rest; each group keeps your order. */
  runs: AgentRun[];
  /** The id of the open run. Its row is the lifted one. You own this state. */
  selectedId?: string;
  /** Called with the run whose row was pressed, for a link too. Set `selectedId` from it, or from your route. */
  onSelect?: (run: AgentRun) => void;
  /** Shows Stop on running rows and Archive on finished ones (done, failed, stopped), and Matte's Try again on a `retryable` failed one. It is called with the run and which one was pressed. Without it there are no actions. */
  onAction?: (run: AgentRun, action: RunAction) => void;
  /** Heat shows an Allow button on each row that needs you, and calls this with its run. Other worlds do not. */
  onAllow?: (run: AgentRun) => void;
  /** The list's name, shown in grey in its header and read out for the list. */
  label?: string;
  /** Extra classes for the list, such as a width. It fills its container and does not scroll itself. */
  className?: string;
};

/** What a world may add to the list. Every field is off where a world has not set it. */
export type RunListLook = {
  /** The list's own element. */
  Root: (props: ComponentProps<"div">) => ReactNode;
  /** One row's place in the list. Matte's glides to a new one. */
  Item: ElementType<{ className: string; "data-body"?: string; "data-needs-you"?: ""; children: ReactNode }>;
  /** A failed run with a `detail` says only that, and a `retryable` one offers Try again. */
  failedSaysWhy?: boolean;
  /** How far a running run is stands in its grey line ("Running, 45%"), with no thin line under the row. */
  saysPercent?: boolean;
};

const PLAIN_LOOK: RunListLook = { Root: (props) => <div {...props} />, Item: "li" };

/* ----------------------------------------------------------------- the one table */

type Look = {
  /** The status word that starts the grey line, for the two statuses that say it. */
  word: string | null;
  /** What a screen reader hears for a status that shows no word. */
  hidden: string | null;
  mark: StepStatus;
  markTone: string;
  titleTone: string;
  /** Lifted above the rest. */
  needsYou: boolean;
  action: Exclude<RunAction, "retry"> | null;
  /** What the live region says when a run changes into this status. */
  voice: ((title: string) => string) | null;
};

/** Everything a status decides. A new status is one row here; nothing else branches on it. */
const STATUS: Record<RunStatus, Look> = {
  running: { word: null, hidden: "Running", mark: "running", markTone: "text-now-mark", titleTone: "text-fg", needsYou: false, action: "stop", voice: null },
  "needs-you": {
    word: "Needs you",
    hidden: null,
    mark: "pending",
    markTone: "text-warning-mark",
    titleTone: "text-fg font-title",
    needsYou: true,
    action: null,
    voice: (title) => `${title} needs you`,
  },
  done: { word: null, hidden: "Done", mark: "done", markTone: "text-done-mark", titleTone: "text-fg", needsYou: false, action: "archive", voice: (title) => `${title} is done` },
  failed: { word: "Failed", hidden: null, mark: "failed", markTone: "text-danger-mark", titleTone: "text-fg", needsYou: false, action: "archive", voice: (title) => `${title} failed` },
  stopped: { word: null, hidden: "Stopped", mark: "skipped", markTone: "text-fg-subtle", titleTone: "text-fg", needsYou: false, action: "archive", voice: null },
};

const ACTION: Record<Exclude<RunAction, "retry">, { word: string; icon: ReactNode }> = {
  stop: { word: "Stop", icon: <StopIcon /> },
  archive: { word: "Archive", icon: <ArchiveIcon /> },
};

type Filter = "all" | "needs-you";
const FILTERS = [
  { value: "all" as const, label: "All" },
  { value: "needs-you" as const, label: "Needs you" },
];

/* ----------------------------------------------------------------- what the runs say */

/** The rule "the runs that need you come first", written once: a stable partition of the caller's order. */
const lift = (runs: readonly AgentRun[]): AgentRun[] => [...runs.filter((r) => STATUS[r.status].needsYou), ...runs.filter((r) => !STATUS[r.status].needsYou)];

const percentOf = (run: AgentRun) => (run.status === "running" && run.progress !== undefined ? Math.floor(Math.min(1, Math.max(0, run.progress)) * 100 + 1e-9) : null);

/** A pause a screen reader hears and the eye does not: the row's parts read as a sentence. */
const Pause = () => <span className="sr-only">, </span>;

/* Flat and quiet: the lifted block says selected, the faint fill says hover. */
const ROW =
  "relative z-1 grid min-h-14 w-full cursor-pointer content-center items-start gap-x-3 rounded-control px-3 py-2 " +
  "text-left no-underline select-none [-webkit-tap-highlight-color:transparent] " +
  "matter-press pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "group-data-coarse/runs:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** The action's column. Every row keeps it while the list has actions, so nothing shifts when one shows. */
const ROOM = "pr-10 pointer-coarse:pr-13 group-data-coarse/runs:pr-13";

/* Press keeps the column for the title until the action is reached for. */
const ROOM_ON_REACH = "group-hover/run:pr-10 group-focus-within/run:pr-10 pointer-coarse:pr-13 group-data-coarse/runs:pr-13";

/* And the percent keeps no column until then. */
const PERCENT_ON_REACH = " hidden group-hover/run:block group-focus-within/run:block pointer-coarse:block group-data-coarse/runs:block";

/* The third column only where there is a percent: an empty one would still take its gap from the title. */
const COLS = " grid-cols-[1rem_minmax(0,1fr)]";
const COLS_PERCENT = " grid-cols-[1rem_minmax(0,1fr)_auto]";

/* Under a mouse the action and the percent show only on reach, so at rest the title runs on into their room. The title
   alone: the grey line keeps its width, so no row changes height under the pointer. */
const AT_REST = " group-hover/run:mr-0 group-focus-within/run:mr-0 pointer-coarse:mr-0 group-data-coarse/runs:mr-0";
const OVER_ACTION = " -mr-7" + AT_REST;
const OVER_PERCENT = " -mr-11" + AT_REST;
const OVER_BOTH = " -mr-18" + AT_REST;

/* On a finger the percent and the button both stand in the row, so the title takes a second line there. */
const WRAP_ON_TOUCH = " pointer-coarse:line-clamp-2 pointer-coarse:whitespace-normal group-data-coarse/runs:line-clamp-2 group-data-coarse/runs:whitespace-normal";

/* Too narrow for words between a mark and a button, as on a phone at twice the text size: the mark and the button share a
   line of their own, the words run under them in full and across the whole row, and the percent and Allow come last. The
   list is measured in rem, so larger text reaches this sooner. */
const STACK = " @max-[13rem]/list:grid-cols-1! @max-[13rem]/list:gap-y-2 @max-[13rem]/list:px-4! @max-[13rem]/list:py-4";
const STACK_ACTION = " @max-[13rem]/list:pt-3 @max-[13rem]/list:*:first:min-h-control-sm @max-[13rem]/list:pointer-coarse:*:first:min-h-control-md";
const STACK_WORDS = " @max-[13rem]/list:gap-y-1.5";
const FULL_WORDS = " @max-[13rem]/list:line-clamp-none! @max-[13rem]/list:whitespace-normal! @max-[13rem]/list:[overflow-wrap:break-word]!";
const PERCENT_UNDER = " @max-[13rem]/list:justify-self-start";
const ALLOW_SLOT = "absolute top-1/2 right-3 z-2 -translate-y-1/2 @max-[13rem]/list:static @max-[13rem]/list:block @max-[13rem]/list:translate-none @max-[13rem]/list:px-4 @max-[13rem]/list:pb-4";

const ACTION_SLOT =
  "absolute top-1/2 right-1 z-2 -translate-y-1/2 opacity-0 transition-opacity duration-(--dur-instant) ease-matter " +
  "group-hover/run:opacity-100 group-focus-within/run:opacity-100 pointer-coarse:opacity-100 group-data-coarse/runs:opacity-100";

/* ----------------------------------------------------------------- RunList */

/**
 * An agent's runs as a list: a filter, then a row per run with its mark, title and one grey line. The runs that need you
 * come first, the open run is the lifted row, and Stop or Archive sits on the row when it is reached for.
 */
export function RunList({ runs, selectedId, onSelect, onAction, onAllow, label = "Runs", className = "" }: RunListProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const { coarse } = useDevice();
  const material = useMaterial();
  const world = byWorld(material, { press: PLAIN_LOOK, matte: RUN_LIST_MATTE });
  const tiles = byWorld<string | null>(material, { press: null, rack: RUN_LIST_RACK_FILL });
  const heat = byWorld<{ body: string; selected: string; selectedNeeds: string; needsItem: string; needsRow: string; needsMark: string } | null>(material, { press: null, heat: RUN_LIST_HEAT });
  const [filter, setFilter] = useState<Filter>("all");

  const seen = new Set<string>();
  const unique = runs.filter((r) => !seen.has(r.id) && !!seen.add(r.id));
  const order = lift(filter === "all" ? unique : unique.filter((r) => STATUS[r.status].needsYou));
  const handlerFor = (action: Look["action"]) => (action && onAction ? action : null);

  /* One Tab stop: the run last focused, else the selected one, else the first. */
  const [active, setActive] = useState<string | null>(null);
  const tabStop = order.find((r) => r.id === active) ?? order.find((r) => r.id === selectedId) ?? order[0];
  const rows = useRef(new Map<string, HTMLElement>());
  const actions = useRef(new Map<string, HTMLElement>());
  const retries = useRef(new Map<string, HTMLElement>());
  const keep = (map: Map<string, HTMLElement>, key: string) => (el: HTMLElement | null) => {
    if (el) map.set(key, el);
    else map.delete(key);
  };

  const move = (e: KeyboardEvent<HTMLElement>, run: AgentRun) => {
    const at = order.findIndex((r) => r.id === run.id);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? order.length - 1 : null;
    if (to === null) return false;
    e.preventDefault();
    const next = order[Math.max(0, Math.min(order.length - 1, to))];
    if (next) rows.current.get(next.id)?.focus();
    return true;
  };
  const onRowKey = (e: KeyboardEvent<HTMLElement>, run: AgentRun) => {
    if (move(e, run)) return;
    if (e.key === "ArrowRight") {
      const action = retries.current.get(run.id) ?? actions.current.get(run.id);
      if (action) {
        e.preventDefault();
        action.focus();
      }
    } else if (e.key === " " && run.href) {
      /* A link opens on Enter by itself; Space opens it too, as it presses a button row. */
      e.preventDefault();
      e.currentTarget.click();
    }
  };
  const onActionKey = (e: KeyboardEvent<HTMLElement>, run: AgentRun) => {
    if (move(e, run)) return;
    const retry = retries.current.get(run.id);
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      (retry && e.currentTarget !== retry ? retry : rows.current.get(run.id))?.focus();
    } else if (e.key === "ArrowRight" && e.currentTarget === retry) {
      e.preventDefault();
      actions.current.get(run.id)?.focus();
    }
  };

  /* A pressed action that had focus can leave with its row. After the commit, focus goes to the row that takes its place,
     so a keyboard never falls back to the page. */
  const refocus = useRef<{ id: string; at: number; answered?: boolean } | null>(null);
  useLayoutEffect(() => {
    const was = refocus.current;
    if (!was) return;
    refocus.current = null;
    /* A button that stayed keeps its focus. Allow gives way to another control, so its focus always goes to the row. */
    if (!was.answered && document.activeElement && document.activeElement !== document.body) return;
    const next = order.find((r) => r.id === was.id) ?? order[Math.min(was.at, order.length - 1)];
    if (next) rows.current.get(next.id)?.focus({ preventScroll: true });
  });
  const hadFocus = (e: MouseEvent<HTMLElement>) => e.currentTarget === document.activeElement;

  /* The runs that arrived in needs you, failed or done since the last commit: the voice says them. Nothing on the first
     render, and nothing for a run that only appears. */
  const [said, setSaid] = useState("");
  const statuses = useRef<Map<string, RunStatus> | null>(null);
  const arrived: string[] = [];
  for (const r of unique) {
    const was = statuses.current?.get(r.id);
    const voice = STATUS[r.status].voice;
    if (was !== undefined && was !== r.status && voice) arrived.push(voice(r.title));
  }
  useLayoutEffect(() => {
    statuses.current = new Map(unique.map((r) => [r.id, r.status]));
    if (arrived.length) setSaid(arrived.join(". "));
  });

  let body: ReactNode;
  if (order.length === 0) {
    body = (
      <p role={unique.length ? "status" : undefined} className="px-3 py-2 text-small text-fg-subtle">
        {unique.length ? "No runs need you." : "No runs yet."}
      </p>
    );
  } else {
    body = (
      <ul role="list" aria-labelledby={labelId} className="@container/list relative isolate m-0 grid list-none p-0">
        {order.map((run) => {
          const look = STATUS[run.status];
          const selected = run.id === selectedId;
          const action = handlerFor(look.action);
          const percent = percentOf(run);
          const why = world.failedSaysWhy && run.status === "failed" && !!run.detail;
          const retry = !!(world.failedSaysWhy && run.status === "failed" && run.retryable && onAction);
          const inLine = !!world.saysPercent && percent !== null;
          const needs = !!heat && look.needsYou;
          const allow = needs && !!onAllow;
          const describedBy = percent === null ? undefined : `${id}-${run.id}-percent`;
          const lit = selected ? " forced-colors:[forced-color-adjust:none] forced-colors:text-[HighlightText] forced-colors:**:text-[HighlightText]" : "";
          /* Press gives the room through the row's padding instead (ROOM_ON_REACH). */
          const over = allow || retry || material === "press" ? "" : onAction ? (percent === null || inLine ? OVER_ACTION : OVER_BOTH) : percent === null || inLine ? "" : OVER_PERCENT;
          const shared = {
            ref: keep(rows.current, run.id),
            "data-run-row": "",
            tabIndex: run.id === tabStop?.id ? 0 : -1,
            "aria-current": selected ? ("true" as const) : undefined,
            "aria-describedby": describedBy,
            onClick: () => onSelect?.(run),
            onFocus: () => setActive(run.id),
            onKeyDown: (e: KeyboardEvent<HTMLElement>) => onRowKey(e, run),
            className: ROW + (percent === null || inLine ? COLS : COLS_PERCENT) + (allow ? " pr-24" : retry ? " basis-full @[22rem]:basis-0 @[22rem]:grow" : onAction ? " " + (material === "press" ? ROOM_ON_REACH : ROOM) : "") + (selected ? "" : " hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]") + (needs ? " " + heat.needsRow : "") + (heat ? " rounded-none" : "") + STACK + (action ? STACK_ACTION : ""),
          };
          const content = (
            <>
              <span aria-hidden="true" className={"flex h-5 items-center transition-colors duration-(--dur-instant) ease-matter " + look.markTone + lit + (needs ? " " + heat.needsMark : "")}>
                {look.needsYou ? <WarningIcon /> : <StatusIcon status={look.mark} />}
              </span>
              <span className={"grid min-w-0" + STACK_WORDS}>
                <span className={"relative truncate text-small" + (action && percent !== null && !inLine ? WRAP_ON_TOUCH : "") + FULL_WORDS + " transition-colors duration-(--dur-instant) ease-matter " + look.titleTone + lit + over}>
                  {run.title}
                  {look.hidden && <span className="sr-only">, {look.hidden.toLowerCase()}</span>}
                </span>
                {(look.word || run.detail || inLine) && (
                  <span className={"relative line-clamp-2 min-w-0 text-caption font-normal text-fg-subtle [overflow-wrap:anywhere]" + FULL_WORDS + lit}>
                    <Pause />
                    {look.word && <span className={look.needsYou ? "text-fg" : why ? "sr-only" : ""}>{look.word}</span>}
                    {look.word && run.detail && !why && <span aria-hidden="true"> · </span>}
                    {look.word && run.detail && <Pause />}
                    {run.detail}
                    {inLine && <span aria-hidden="true">{run.detail ? ", " : "Running, "}{percent}%</span>}
                  </span>
                )}
              </span>
              {percent !== null && !inLine && (
                <span aria-hidden="true" className={"self-center text-right text-caption pointer-fine:w-8 font-normal tabular-nums text-fg-subtle opacity-0 transition-opacity duration-(--dur-instant) ease-matter group-hover/run:opacity-100 group-focus-within/run:opacity-100 pointer-coarse:opacity-100 group-data-coarse/runs:opacity-100" + (material === "press" ? PERCENT_ON_REACH : "") + PERCENT_UNDER + lit}>
                  {percent}%
                </span>
              )}
            </>
          );
          return (
            /* Try again sits at the row's end, or under its words where the list is narrow. */
            <world.Item key={run.id} data-body={heat?.body} data-needs-you={look.needsYou ? "" : undefined} className={"group/run relative" + (needs ? " " + heat.needsItem : "") + (retry ? " @container flex flex-wrap items-center " + ROOM : "")}>
              {selected && (
                <span
                  aria-hidden="true"
                  className={
                    "absolute inset-0 " +
                    (heat
                      ? needs ? heat.selectedNeeds : heat.selected
                      : material === "device"
                        ? /* The open run is the key that stays down, with its ink bar. */
                          "rounded-control bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] shadow-(--block-press) before:absolute before:top-1/2 before:left-1 before:h-4 before:w-0.75 before:-translate-y-1/2 before:rounded-pill before:bg-fg forced-colors:border forced-colors:bg-[Highlight]"
                        : "rounded-[calc(var(--radius-surface)-4px)] bg-block shadow-(--block-lift) forced-colors:border forced-colors:bg-[Highlight]")
                  }
                />
              )}
              {run.href ? (
                <a href={run.href} {...shared}>
                  {content}
                </a>
              ) : (
                <button type="button" {...shared}>
                  {content}
                </button>
              )}
              {retry && (
                <Button
                  ref={keep(retries.current, run.id)}
                  variant="secondary"
                  size={coarse ? "md" : "sm"}
                  type="button"
                  tabIndex={-1}
                  className="relative z-2 ms-10 mb-2 shrink-0 @[22rem]:ms-2 @[22rem]:mb-0"
                  aria-label={`Try ${run.title} again`}
                  onKeyDown={(e) => onActionKey(e, run)}
                  onClick={(e) => {
                    if (hadFocus(e)) refocus.current = { id: run.id, at: order.indexOf(run) };
                    onAction?.(run, "retry");
                  }}
                >
                  Try again
                </Button>
              )}
              {percent !== null && (
                <>
                  <span id={describedBy} className="sr-only">
                    {percent} percent
                  </span>
                  {!inLine && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-1 z-2 @max-[13rem]/list:inset-x-4 h-0.5 overflow-hidden rounded-pill in-[[data-material=heat]]:rounded-none in-[[data-material=rack]]:h-1.5 in-[[data-material=rack]]:rounded-none in-[[data-material=rack]]:bg-slot in-[[data-material=device]]:h-1 in-[[data-material=device]]:bg-tray in-[[data-material=device]]:shadow-(--slot-shade) bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] forced-colors:border">
                      <span data-hook="run-fill" className={"block h-full origin-left transition-transform duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText] " + (tiles ?? "bg-fg-muted")} style={{ transform: tiles ? `translateX(${percent - 100}%)` : `scaleX(${percent / 100})` }} />
                      {/* Device's tape has a red head, where the work is now. */}
                      {material === "device" && (
                        <span className="absolute inset-0 transition-transform duration-(--dur-instant) ease-matter forced-colors:hidden" style={{ transform: `translateX(${percent - 100}%)` }}>
                          <span className="absolute inset-y-0 right-0 w-1 rounded-pill bg-signal" />
                        </span>
                      )}
                    </span>
                  )}
                </>
              )}
              {allow && (
                <span className={ALLOW_SLOT}>
                  <Button
                    ref={keep(actions.current, run.id)}
                    size="sm"
                    className="pointer-coarse:h-control-md group-data-coarse/runs:h-control-md"
                    aria-label={`Allow ${run.title}`}
                    onKeyDown={(e) => onActionKey(e, run)}
                    onClick={(e) => {
                      if (hadFocus(e)) refocus.current = { id: run.id, at: order.indexOf(run), answered: true };
                      onAllow(run);
                    }}
                  >
                    Allow
                  </Button>
                </span>
              )}
              {action && (
                <span className={ACTION_SLOT + " @max-[13rem]/list:top-3 @max-[13rem]/list:right-2 @max-[13rem]/list:translate-none" + (retry ? " @max-[22rem]:top-7" : "")}>
                  <Tooltip content={ACTION[action].word}>
                    <Button
                      icon={ACTION[action].icon}
                      ref={keep(actions.current, run.id)}
                      variant="ghost"
                      size={coarse ? "md" : "sm"}
                      tabIndex={-1}
                      aria-label={`${ACTION[action].word} ${run.title}`}
                      onKeyDown={(e) => onActionKey(e, run)}
                      onClick={(e) => {
                        if (hadFocus(e)) refocus.current = { id: run.id, at: order.indexOf(run) };
                        onAction?.(run, action);
                      }}
                    />
                  </Tooltip>
                </span>
              )}
            </world.Item>
          );
        })}
      </ul>
    );
  }

  return (
    <world.Root data-coarse={coarse ? "" : undefined} className={"group/runs grid min-w-0 grid-cols-1 content-start gap-2 " + className}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p id={labelId} className="min-w-0 grow basis-6 truncate pl-3 text-small text-fg-subtle">
          {label}
        </p>
        <Segmented label="Filter runs" options={FILTERS} value={filter} onValueChange={setFilter} />
      </div>
      {body}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </div>
    </world.Root>
  );
}
