/**
 * ActivityTimeline: a calm, simple Flat timeline with crisp motion and character on pure white paper.
 *
 * Rules (Matter UI, Flat):
 * - Clean, quiet preview at rest: pure white paper (`bg-surface-1`), 1px hairlines (`border-line`),
 *   a 1px vertical rail behind 28px pure-white bordered icon tiles (color inside only — zero duotone,
 *   zero dots), one headline + ref, one meta line, and word-based status + tabular time on the right.
 * - Motion & character: a gliding ink filter pill (`layoutId` on Flat's expressive spring), `RollingNumber`
 *   count, tactile icon-tile micro-spring when active/expanded, smooth height+opacity drawer unfold
 *   revealing rich visual proof (deploy bar, diff ratio, token swatches, metrics, command & copyable SHA)
 *   only when you open a row, and expressive spring drop-in when new events arrive.
 */
import { useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  CheckIcon,
  ChevronRightIcon,
  CloudIcon,
  CopyIcon,
  FileIcon,
  FlagIcon,
  GitBranchIcon,
  MessageIcon,
  ShieldIcon,
  StatusDot,
  TerminalIcon,
  XCircleIcon,
  type StatusTone,
} from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { useExit, useMotionDial, useStagger, useTransition } from "@/motion";

export type ActivityEventKind = "deploy" | "pr" | "review" | "security" | "release";
export type ActivityEventStatus = "shipped" | "merged" | "running" | "warning" | "failed";
export type ActivitySwatchTone = "tray" | "slot" | "surface" | "ink" | "blue" | "sky" | "teal" | "amber" | "violet";

export type ActivityVisual =
  | {
      type: "pipeline";
      target?: string;
      stages: { label: string; duration: string; weight: number; tone: "blue" | "teal" | "sky" | "ink" | "danger" }[];
    }
  | {
      type: "diff";
      added: number;
      removed: number;
      files: string[];
    }
  | {
      type: "swatches";
      items: { label: string; tone: ActivitySwatchTone }[];
    }
  | {
      type: "progress";
      label: string;
      done: number;
      total: number;
      members?: string[];
    }
  | {
      type: "metrics";
      items: { label: string; value: string; tone?: "default" | "success" | "danger" }[];
    };

export type ActivityEvent = {
  id: string;
  /** Group heading such as "Today" or "Yesterday". */
  group: string;
  kind: ActivityEventKind;
  title: string;
  /** Optional short line shown inside the expanded drawer or quiet preview. */
  summary?: string;
  actor: string;
  /** Short timestamp in tabular figures, e.g. "15:04" or "Now". */
  time: string;
  status?: ActivityEventStatus;
  /** Optional short mono reference such as "PR #193" or "v0.7.4". */
  refLabel?: string;
  /** Optional authentic app logo shown inside the pure-white bordered icon tile. */
  brand?: ToolBrand;
  /** Optional pure-2D visual revealed cleanly when you open the row's details. */
  visual?: ActivityVisual;
  /** Optional diff or duration metrics shown in the expanded drawer. */
  metrics?: { added?: number; removed?: number; duration?: string };
  /** Expandable prose note. */
  detail?: string;
  /** Optional command or receipt line. */
  command?: string;
  /** Optional copyable commit or build SHA. */
  sha?: string;
};

export type ActivityTimelineProps = {
  /** Optional heading shown above the timeline rail. */
  title?: string;
  /** Optional one-line summary under the title. */
  subtitle?: string;
  /** Chronological entries, newest first. */
  events: ActivityEvent[];
  /** Show interactive gliding filter tabs for the kinds present in `events`. */
  filterable?: boolean;
  /** Vertical row density. */
  density?: "comfortable" | "compact";
  /** Optional entry id expanded on first render (defaults to all collapsed for a clean preview). */
  defaultOpenId?: string;
  /** Optional callback fired when a SHA or swatch token is copied. */
  onCopyRef?: (value: string, event: ActivityEvent) => void;
  className?: string;
};

const KIND_LABEL: Record<ActivityEventKind, string> = {
  deploy: "Deploys",
  pr: "PRs",
  review: "Reviews",
  security: "Security",
  release: "Design",
};

const STAGE_BAR_CLASS: Record<"blue" | "teal" | "sky" | "ink" | "danger", string> = {
  blue: "bg-data-blue",
  teal: "bg-data-teal",
  sky: "bg-data-sky",
  ink: "bg-fg",
  danger: "bg-danger",
};

const SWATCH_CLASS: Record<ActivitySwatchTone, string> = {
  tray: "bg-surface-2",
  slot: "bg-surface-3",
  surface: "bg-surface-1",
  ink: "bg-fg",
  blue: "bg-data-blue",
  sky: "bg-data-sky",
  teal: "bg-data-teal",
  amber: "bg-data-amber",
  violet: "bg-data-violet",
};

const STATUS_WORD: Record<ActivityEventStatus, string> = {
  shipped: "Shipped",
  merged: "Merged",
  running: "Live",
  warning: "Review",
  failed: "Failed",
};

const STATUS_TONE: Record<ActivityEventStatus, StatusTone> = {
  shipped: "success",
  merged: "success",
  running: "info",
  warning: "warning",
  failed: "danger",
};

function BrandInsideMark({ brand }: { brand: ToolBrand }) {
  if (brand === "figma") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5.75 1.5h2.25v4.33H5.75a2.17 2.17 0 0 1 0-4.33Z" className="fill-data-rose" />
        <path d="M8 1.5h2.25a2.17 2.17 0 0 1 0 4.33H8V1.5Z" className="fill-data-amber" />
        <path d="M5.75 5.83H8v4.34H5.75a2.17 2.17 0 0 1 0-4.34Z" className="fill-data-violet" />
        <circle cx="10.17" cy="8" r="2.17" className="fill-data-sky" />
        <path d="M5.75 10.17H8v2.16a2.17 2.17 0 1 1-2.25-2.16Z" className="fill-data-teal" />
      </svg>
    );
  }
  if (brand === "slack") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="4.5" y="2" width="2.1" height="4.8" rx="1.05" className="fill-data-sky" />
        <rect x="2" y="4.7" width="2.1" height="2.1" rx="1.05" className="fill-data-sky" />
        <rect x="9.2" y="4.5" width="4.8" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.2" y="2" width="2.1" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.4" y="9.2" width="2.1" height="4.8" rx="1.05" className="fill-data-amber" />
        <rect x="11.9" y="9.2" width="2.1" height="2.1" rx="1.05" className="fill-data-amber" />
        <rect x="2" y="9.4" width="4.8" height="2.1" rx="1.05" className="fill-data-rose" />
        <rect x="4.7" y="11.9" width="2.1" height="2.1" rx="1.05" className="fill-data-rose" />
      </svg>
    );
  }
  if (brand === "linear") {
    return (
      <span className="inline-flex text-[color-mix(in_oklab,var(--data-blue)_60%,var(--data-violet))]">
        <ToolLogo brand="linear" />
      </span>
    );
  }
  if (brand === "postgres") {
    return (
      <span className="inline-flex text-data-blue-text">
        <ToolLogo brand="postgres" />
      </span>
    );
  }
  if (brand === "browser") {
    return (
      <span className="inline-flex text-data-sky-text">
        <ToolLogo brand="browser" />
      </span>
    );
  }
  return (
    <span className="inline-flex text-fg">
      <ToolLogo brand={brand} />
    </span>
  );
}

function EventInsideMark({ event }: { event: ActivityEvent }) {
  if (event.status === "failed") {
    return <XCircleIcon size={14} className="text-danger-mark" />;
  }
  if (event.brand) {
    return <BrandInsideMark brand={event.brand} />;
  }
  switch (event.kind) {
    case "deploy":
      return <CloudIcon size={14} className="text-data-blue-text" />;
    case "pr":
      return <GitBranchIcon size={14} className="text-success-mark" />;
    case "review":
      return <MessageIcon size={14} className="text-data-sky-text" />;
    case "security":
      return <ShieldIcon size={14} className="text-data-amber-text" />;
    case "release":
      return <FlagIcon size={14} className="text-fg" />;
  }
}

/** Pure-2D visual revealed cleanly inside the expanded detail drawer. */
function DetailVisual({
  visual,
  onCopyToken,
}: {
  visual: ActivityVisual;
  onCopyToken?: (token: string) => void;
}) {
  const { reduced } = useMotionDial();
  const expressive = useTransition("expressive");
  const stagger = useStagger();
  const [copiedSwatch, setCopiedSwatch] = useState<string | null>(null);

  if (visual.type === "pipeline") {
    const totalWeight = visual.stages.reduce((s, st) => s + Math.max(1, st.weight), 0) || 1;
    return (
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {visual.stages.map((st) => (
              <span key={st.label} className="inline-flex items-baseline gap-1 text-caption">
                <span className="font-title text-fg">{st.label}</span>
                <span className="font-mono tabular-nums text-fg-subtle">{st.duration}</span>
              </span>
            ))}
          </div>
          {visual.target && (
            <span className="truncate font-mono text-caption text-data-blue-text">{visual.target}</span>
          )}
        </div>
        <div aria-hidden="true" className="flex h-2 w-full min-w-0 gap-1 overflow-hidden">
          {visual.stages.map((st, idx) => (
            <motion.span
              key={st.label}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1, transition: { ...expressive, delay: idx * stagger } }}
              style={{ flexGrow: Math.max(1, st.weight) / totalWeight }}
              className={"h-full min-w-[0.5rem] origin-left rounded-[calc(var(--radius-surface)-12px)] " + STAGE_BAR_CLASS[st.tone]}
            />
          ))}
        </div>
      </div>
    );
  }

  if (visual.type === "diff") {
    const total = Math.max(1, visual.added + visual.removed);
    const addRatio = Math.max(0.08, Math.min(0.92, visual.added / total));
    const remRatio = Math.max(0.08, 1 - addRatio);
    return (
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {visual.files.map((file) => (
              <span
                key={file}
                className="inline-flex max-w-full items-center gap-1 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 py-0.5 font-mono text-caption text-fg"
              >
                <FileIcon size={11} className="shrink-0 text-fg-subtle" />
                <span className="truncate">{file}</span>
              </span>
            ))}
          </div>
          <span className="flex shrink-0 items-baseline gap-1.5 font-mono text-caption tabular-nums">
            {/* status-ok: diff count */}
            <span className="font-title text-success">+{visual.added}</span>
            {/* status-ok: diff count */}
            <span className="text-danger">−{visual.removed}</span>
          </span>
        </div>
        <div aria-hidden="true" className="flex h-1.5 w-full gap-1">
          <motion.span
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: 1, transition: expressive }}
            style={{ flexGrow: addRatio }}
            className="h-full origin-left rounded-pill bg-success"
          />
          <motion.span
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: 1, transition: { ...expressive, delay: stagger } }}
            style={{ flexGrow: remRatio }}
            className="h-full origin-left rounded-pill bg-danger"
          />
        </div>
      </div>
    );
  }

  if (visual.type === "swatches") {
    return (
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-5">
        {visual.items.map((sw, idx) => {
          const isCopied = copiedSwatch === sw.label;
          return (
            <motion.button
              key={sw.label}
              type="button"
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: { ...expressive, delay: idx * stagger } }}
              onClick={() => {
                const token = `--${sw.label}`;
                if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                  void navigator.clipboard.writeText(token).catch(() => {});
                }
                setCopiedSwatch(sw.label);
                onCopyToken?.(token);
                window.setTimeout(() => {
                  setCopiedSwatch((cur) => (cur === sw.label ? null : cur));
                }, 1300);
              }}
              className="matter-target relative grid min-w-0 cursor-pointer overflow-hidden rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 text-left transition-[transform,border-color] duration-(--dur-instant) ease-matter hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[var(--press-scale)]"
            >
              <span
                aria-hidden="true"
                className={"block h-8 w-full border-b border-line " + SWATCH_CLASS[sw.tone]}
              />
              <span className="flex items-center justify-between gap-1 px-2 py-1 font-mono text-caption text-fg-muted">
                <span className="truncate">{isCopied ? "Copied" : sw.label}</span>
                {isCopied && <CheckIcon size={10} className="shrink-0 text-success-mark" />}
              </span>
            </motion.button>
          );
        })}
      </div>
    );
  }

  if (visual.type === "progress") {
    const ratio = visual.total > 0 ? Math.min(1, Math.max(0, visual.done / visual.total)) : 0;
    return (
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <span className="text-caption font-title text-fg">{visual.label}</span>
          <div className="flex items-center gap-2">
            {visual.members && visual.members.length > 0 && (
              <span aria-hidden="true" className="flex items-center gap-1">
                {visual.members.map((m) => (
                  <span
                    key={m}
                    className="grid size-6 place-items-center rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 font-mono text-caption font-title text-fg"
                  >
                    {m}
                  </span>
                ))}
              </span>
            )}
            <span className="font-mono text-caption font-title tabular-nums text-fg-muted">
              {visual.done}/{visual.total}
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-pill bg-surface-1">
          <motion.span
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: ratio, transition: expressive }}
            className="block h-full w-full origin-left rounded-pill bg-data-blue"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3">
      {visual.items.map((m, idx) => (
        <motion.div
          key={m.label}
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0, transition: { ...expressive, delay: idx * stagger } }}
          className="grid min-w-0 gap-0.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-3 py-2"
        >
          <span
            className={
              "truncate text-body font-title tabular-nums " +
              (m.tone ? "inline-flex items-center gap-1.5 text-fg" : "text-fg")
            }
          >
            {m.tone === "success" && <StatusDot tone="success" />}
            {m.tone === "danger" && <StatusDot tone="danger" />}
            {m.value}
          </span>
          <span className="truncate text-caption text-fg-subtle">{m.label}</span>
        </motion.div>
      ))}
    </div>
  );
}

/** Flat's calm, expressive product timeline: clean quiet rows at rest, smooth spring-animated details underneath. */
export function ActivityTimeline({
  title,
  subtitle,
  events,
  filterable = false,
  density = "comfortable",
  defaultOpenId,
  onCopyRef,
  className = "",
}: ActivityTimelineProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const expressive = useTransition("expressive");
  const exit = useExit("responsive");

  const [filter, setFilter] = useState<"all" | ActivityEventKind>("all");
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
  /* A filter shows fewer events, but the card keeps the height it had, so what sits below does not jump. */
  const card = useRef<HTMLElement>(null);
  const [held, setHeld] = useState(0);
  const pick = (next: "all" | ActivityEventKind) => {
    setHeld((h) => Math.max(h, card.current?.offsetHeight ?? 0));
    setFilter(next);
  };
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const presentKinds = useMemo(() => {
    const order: ActivityEventKind[] = ["deploy", "pr", "review", "security", "release"];
    return order.filter((k) => events.some((e) => e.kind === k));
  }, [events]);

  const filtered = useMemo(
    () => (filter === "all" ? events : events.filter((e) => e.kind === filter)),
    [events, filter],
  );

  const groups = useMemo(() => {
    const map = new Map<string, ActivityEvent[]>();
    for (const ev of filtered) {
      const list = map.get(ev.group) ?? [];
      list.push(ev);
      map.set(ev.group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const compact = density === "compact";

  const handleCopy = (ev: ActivityEvent, value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      void navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedId(ev.id);
    onCopyRef?.(value, ev);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === ev.id ? null : cur));
    }, 1500);
  };

  return (
    <LayoutGroup id={uid}>
      <section
        ref={card}
        style={{ minHeight: held || undefined }}
        data-depth-part="activity-timeline"
        aria-label={title ?? "Activity timeline"}
        className={
          "grid w-full min-w-0 content-start overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg " +
          className
        }
      >
        {(title || (filterable && presentKinds.length > 1)) && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            {title && (
              <div className="grid min-w-0 gap-0.5">
                <div className="flex items-baseline gap-2">
                  <h2 className="truncate text-body font-title text-fg">{title}</h2>
                  <span className="shrink-0 text-caption font-title tabular-nums text-fg-subtle">
                    <RollingNumber value={filtered.length} />
                  </span>
                </div>
                {subtitle && <p className="truncate text-caption text-fg-muted">{subtitle}</p>}
              </div>
            )}

            {filterable && presentKinds.length > 1 && (
              <div role="tablist" aria-label="Filter timeline by kind" className="flex flex-wrap items-center gap-1">
                {(["all", ...presentKinds] as const).map((tab) => {
                  const active = filter === tab;
                  const label = tab === "all" ? "All" : KIND_LABEL[tab];
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => pick(tab)}
                      className={
                        "matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (active ? "text-surface-1" : "text-fg-muted hover:text-fg")
                      }
                    >
                      {active && (
                        <motion.span
                          layoutId={reduced ? undefined : `${uid}-filter-pill`}
                          transition={expressive}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[calc(var(--radius-surface)-8px)] bg-fg"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

      {groups.length === 0 ? (
        <div className="grid min-h-36 place-items-center px-6 py-10 text-center">
          <div className="grid justify-items-center gap-2">
            <p className="text-small font-title text-fg">No events in this filter</p>
            {filter !== "all" && (
              <button
                type="button"
                onClick={() => pick("all")}
                className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Show all
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 divide-y divide-line">
          {groups.map(([groupName, groupEvents], groupIdx) => (
            <motion.div
              key={groupName}
              layout={reduced ? false : "position"}
              transition={expressive}
              className="grid min-w-0 px-5 py-4"
            >
              <p className="pb-3 text-caption font-title text-fg-subtle">{groupName}</p>
              <ol aria-label={groupName} className="grid min-w-0">
                <AnimatePresence initial={false}>
                  {groupEvents.map((event, idx) => {
                    const isFirstOverall = groupIdx === 0 && idx === 0;
                    const isLast = idx === groupEvents.length - 1;
                    const expandable = Boolean(
                      event.visual || event.detail || event.command || event.sha || event.metrics,
                    );
                    const isOpen = openId === event.id;
                    const isCopied = copiedId === event.id;
                    const rowSpacing = compact ? "pb-3" : "pb-4";

                    return (
                      <motion.li
                        key={event.id}
                        layout={reduced ? false : "position"}
                        initial={reduced ? false : { opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0, transition: isFirstOverall ? expressive : enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -6, transition: exit }}
                        className="relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5"
                      >
                        {/* Left hairline rail + pure-white bordered icon tile (color inside only) */}
                        <div className="relative flex flex-col items-center">
                          <motion.span
                            aria-hidden="true"
                            initial={reduced ? false : { scale: 0.82 }}
                            animate={{ scale: isOpen ? 1.06 : 1 }}
                            transition={expressive}
                            className={
                              "relative z-10 grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border bg-surface-1 transition-colors duration-(--dur-instant) ease-matter " +
                              (isOpen
                                ? "border-[color-mix(in_oklab,var(--data-blue)_48%,var(--line))]"
                                : "border-line")
                            }
                          >
                            <EventInsideMark event={event} />
                          </motion.span>
                          {!isLast && <span aria-hidden="true" className="my-1 w-px flex-1 bg-line" />}
                        </div>

                        {/* Clean preview row + smoothly unfolding details underneath */}
                        <div className={"grid min-w-0 " + (isLast ? "pb-0" : rowSpacing)}>
                          {expandable ? (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setOpenId(isOpen ? null : event.id)}
                              className="matter-target group relative -mx-2 -my-1 flex min-h-9 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-start justify-between gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1 text-left transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                              <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
                                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span data-event-title="" className="text-small font-title text-fg">{event.title}</span>
                                  {event.refLabel && (
                                    <span className="shrink-0 font-mono text-caption text-fg-subtle">{event.refLabel}</span>
                                  )}
                                </div>
                                {!compact && event.summary && (
                                  <span className="text-caption text-fg-muted">{event.summary}</span>
                                )}
                                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-caption text-fg-subtle">
                                  <span>{event.actor}</span>
                                  {event.status && (
                                    <span className="inline-flex items-center gap-1.5 text-fg font-title sm:hidden">
                                      <StatusDot tone={STATUS_TONE[event.status]} />
                                      {STATUS_WORD[event.status]}
                                    </span>
                                  )}
                                  <span className="font-mono tabular-nums sm:hidden">{event.time}</span>
                                </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-2.5 pt-1">
                                {event.status && (
                                  <span className="hidden items-center gap-1.5 text-fg text-caption font-title sm:inline-flex">
                                    <StatusDot tone={STATUS_TONE[event.status]} />
                                    {STATUS_WORD[event.status]}
                                  </span>
                                )}
                                <span className="hidden font-mono text-caption tabular-nums text-fg-subtle sm:inline">
                                  {event.time}
                                </span>
                                <motion.span
                                  aria-hidden="true"
                                  animate={{ rotate: isOpen ? 90 : 0 }}
                                  transition={expressive}
                                  className={"inline-flex shrink-0 " + (isOpen ? "text-fg" : "text-fg-subtle group-hover:text-fg")}
                                >
                                  <ChevronRightIcon size={13} />
                                </motion.span>
                              </div>
                            </button>
                          ) : (
                            <div className="flex min-h-7 min-w-0 items-start justify-between gap-2.5 pt-0.5">
                              <div className="grid min-w-0 flex-1 gap-0.5">
                                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="text-small font-title text-fg">{event.title}</span>
                                  {event.refLabel && (
                                    <span className="shrink-0 font-mono text-caption text-fg-subtle">{event.refLabel}</span>
                                  )}
                                </div>
                                {!compact && event.summary && (
                                  <span className="text-caption text-fg-muted">{event.summary}</span>
                                )}
                                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-caption text-fg-subtle">
                                  <span>{event.actor}</span>
                                  {event.status && (
                                    <span className="inline-flex items-center gap-1.5 text-fg font-title sm:hidden">
                                      <StatusDot tone={STATUS_TONE[event.status]} />
                                      {STATUS_WORD[event.status]}
                                    </span>
                                  )}
                                  <span className="font-mono tabular-nums sm:hidden">{event.time}</span>
                                </span>
                              </div>
                              <div className="hidden shrink-0 items-center gap-2.5 pt-0.5 sm:flex">
                                {event.status && (
                                  <span className="inline-flex items-center gap-1.5 text-fg text-caption font-title">
                                    <StatusDot tone={STATUS_TONE[event.status]} />
                                    {STATUS_WORD[event.status]}
                                  </span>
                                )}
                                <span className="font-mono text-caption tabular-nums text-fg-subtle">{event.time}</span>
                              </div>
                            </div>
                          )}

                          {/* Smooth unfolding details drawer underneath */}
                          {expandable && isOpen && reduced ? (
                            <div className="mt-2.5 grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
                              {event.visual && (
                                <DetailVisual
                                  visual={event.visual}
                                  onCopyToken={(token) => onCopyRef?.(token, event)}
                                />
                              )}

                              {event.detail && (
                                <p className="text-caption leading-relaxed text-fg-muted">{event.detail}</p>
                              )}

                              {event.command && (
                                <div className="flex min-w-0 items-start gap-2 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-caption text-fg">
                                  <TerminalIcon size={12} className="mt-0.5 shrink-0 text-fg-subtle" />
                                  <span className="min-w-0 break-all">{event.command}</span>
                                </div>
                              )}

                              {(event.metrics || event.sha) && (
                                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-3 font-mono text-caption tabular-nums">
                                    {typeof event.metrics?.added === "number" && (
                                      /* status-ok: diff count */
                                      <span className="font-title text-success">+{event.metrics.added}</span>
                                    )}
                                    {typeof event.metrics?.removed === "number" && (
                                      /* status-ok: diff count */
                                      <span className="text-danger">−{event.metrics.removed}</span>
                                    )}
                                    {event.metrics?.duration && (
                                      <span className="text-fg-subtle">{event.metrics.duration}</span>
                                    )}
                                  </div>

                                  {event.sha && (
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(event, event.sha!)}
                                      className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 font-mono text-caption text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                    >
                                      {isCopied ? (
                                        <CheckIcon size={11} className="text-success-mark" />
                                      ) : (
                                        <CopyIcon size={11} className="text-fg-subtle" />
                                      )}
                                      <span>{isCopied ? "Copied" : event.sha}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <AnimatePresence initial={false}>
                              {expandable && isOpen && (
                                <motion.div
                                  key={`${event.id}-detail`}
                                  initial={{ opacity: 0, y: -6, scale: 0.99 }}
                                  animate={{ opacity: 1, y: 0, scale: 1, transition: expressive }}
                                  exit={{ opacity: 0, y: -4, scale: 0.99, transition: exit }}
                                  style={{ transformOrigin: "top center" }}
                                >
                                  <div className="mt-2.5 grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
                                    {event.visual && (
                                      <DetailVisual
                                        visual={event.visual}
                                        onCopyToken={(token) => onCopyRef?.(token, event)}
                                      />
                                    )}

                                    {event.detail && (
                                      <p className="text-caption leading-relaxed text-fg-muted">{event.detail}</p>
                                    )}

                                    {event.command && (
                                      <div className="flex min-w-0 items-start gap-2 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-caption text-fg">
                                        <TerminalIcon size={12} className="mt-0.5 shrink-0 text-fg-subtle" />
                                        <span className="min-w-0 break-all">{event.command}</span>
                                      </div>
                                    )}

                                    {(event.metrics || event.sha) && (
                                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-3 font-mono text-caption tabular-nums">
                                          {typeof event.metrics?.added === "number" && (
                                            /* status-ok: diff count */
                                            <span className="font-title text-success">+{event.metrics.added}</span>
                                          )}
                                          {typeof event.metrics?.removed === "number" && (
                                            /* status-ok: diff count */
                                            <span className="text-danger">−{event.metrics.removed}</span>
                                          )}
                                          {event.metrics?.duration && (
                                            <span className="text-fg-subtle">{event.metrics.duration}</span>
                                          )}
                                        </div>

                                        {event.sha && (
                                          <button
                                            type="button"
                                            onClick={() => handleCopy(event, event.sha!)}
                                            className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 font-mono text-caption text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                          >
                                            {isCopied ? (
                                              <CheckIcon size={11} className="text-success-mark" />
                                            ) : (
                                              <CopyIcon size={11} className="text-fg-subtle" />
                                            )}
                                            <span>{isCopied ? "Copied" : event.sha}</span>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>
            </motion.div>
          ))}
        </div>
      )}
      </section>
    </LayoutGroup>
  );
}
