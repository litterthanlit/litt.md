/**
 * ActivityTimeline: a chronological product timeline on one white Flat paper — for release changelogs,
 * deploy streams, PR merges, and workspace audit feeds.
 *
 * Rules (litt.md, Flat):
 * - Pure white paper (`bg-surface-1`) with 1px hairlines (`border-line`), 12px outer surface radius,
 *   8px concentric controls and icon tiles, zero shadows, zero dots, zero duotone tiles.
 * - Each entry anchors on a 1px vertical hairline rail behind a crisp white bordered icon tile;
 *   only the icon inside carries color (authentic brand marks or semantic status icons).
 * - Status is always said in words (`Shipped`, `Merged`, `Running`, `Review`, `Failed`) — never a dot.
 * - Entries with receipts or notes expand smoothly on Flat's responsive spring (`useTransition("responsive")`),
 *   and new entries glide in cleanly via `AnimatePresence` (landing immediately under reduced motion).
 */
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckIcon,
  ChevronRightIcon,
  CloudIcon,
  CopyIcon,
  FlagIcon,
  GitBranchIcon,
  MessageIcon,
  ShieldIcon,
  TerminalIcon,
  XCircleIcon,
} from "@/components/icons";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type ActivityEventKind = "deploy" | "pr" | "review" | "security" | "release";
export type ActivityEventStatus = "shipped" | "merged" | "running" | "warning" | "failed";

export type ActivityEvent = {
  id: string;
  /** Group heading such as "Today", "Yesterday", or "Release 0.7". */
  group: string;
  kind: ActivityEventKind;
  title: string;
  summary?: string;
  actor: string;
  /** Short timestamp displayed in tabular figures, e.g. "14:22" or "3m ago". */
  time: string;
  status?: ActivityEventStatus;
  /** Optional reference pill text such as "PR #193" or "v0.7.2". */
  refLabel?: string;
  /** Optional authentic app logo shown inside the crisp white icon tile. */
  brand?: ToolBrand;
  /** Optional diff or duration metrics shown in the expandable receipt. */
  metrics?: { added?: number; removed?: number; duration?: string };
  /** Expandable description or release note. */
  detail?: string;
  /** Optional command or deploy receipt line. */
  command?: string;
  /** Optional copyable commit or build SHA. */
  sha?: string;
};

export type ActivityTimelineProps = {
  /** Optional heading shown above the timeline rail. */
  title?: string;
  /** Optional one-line summary under the title. */
  subtitle?: string;
  /** Chronological entries, newest first. Entries sharing a `group` string are grouped together. */
  events: ActivityEvent[];
  /** Show interactive category filter tabs for the kinds present in `events`. */
  filterable?: boolean;
  /** Vertical row density. */
  density?: "comfortable" | "compact";
  /** Entry id expanded on first render. */
  defaultOpenId?: string;
  /** Optional callback fired when a SHA/ref is copied. */
  onCopyRef?: (value: string, event: ActivityEvent) => void;
  className?: string;
};

const KIND_LABEL: Record<ActivityEventKind, string> = {
  deploy: "Deploys",
  pr: "PRs",
  review: "Reviews",
  security: "Security",
  release: "Releases",
};

const STATUS_WORD: Record<ActivityEventStatus, string> = {
  shipped: "Shipped",
  merged: "Merged",
  running: "Running",
  warning: "Needs review",
  failed: "Failed",
};

const STATUS_TEXT_CLASS: Record<ActivityEventStatus, string> = {
  shipped: "text-success",
  merged: "text-success",
  running: "text-data-blue-text",
  warning: "text-data-amber-text",
  failed: "text-danger",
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
    return <XCircleIcon size={14} className="text-danger" />;
  }
  if (event.brand) {
    return <BrandInsideMark brand={event.brand} />;
  }
  switch (event.kind) {
    case "deploy":
      return <CloudIcon size={14} className="text-data-blue-text" />;
    case "pr":
      return <GitBranchIcon size={14} className="text-success" />;
    case "review":
      return <MessageIcon size={14} className="text-data-sky-text" />;
    case "security":
      return <ShieldIcon size={14} className="text-data-amber-text" />;
    case "release":
      return <FlagIcon size={14} className="text-fg" />;
  }
}

/** Flat's chronological product timeline: pure white paper, 1px rail, non-duotone icon tiles, and expandable receipts. */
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
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const [filter, setFilter] = useState<"all" | ActivityEventKind>("all");
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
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
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedId(ev.id);
    onCopyRef?.(value, ev);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === ev.id ? null : cur));
    }, 1500);
  };

  return (
    <section
      aria-label={title ?? "Activity timeline"}
      className={
        "grid w-full min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg " +
        className
      }
    >
      {(title || (filterable && presentKinds.length > 1)) && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          {title && (
            <div className="grid min-w-0 gap-0.5">
              <div className="flex items-baseline gap-2">
                <h2 className="truncate text-body font-title text-fg">{title}</h2>
                <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{filtered.length}</span>
              </div>
              {subtitle && <p className="truncate text-caption text-fg-muted">{subtitle}</p>}
            </div>
          )}

          {filterable && presentKinds.length > 1 && (
            <div role="tablist" aria-label="Filter timeline by kind" className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                role="tab"
                aria-selected={filter === "all"}
                onClick={() => setFilter("all")}
                className={
                  "litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (filter === "all"
                    ? "border-fg bg-fg text-surface-1"
                    : "border-transparent bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                }
              >
                All
              </button>
              {presentKinds.map((kind) => {
                const active = filter === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(kind)}
                    className={
                      "litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                      (active
                        ? "border-fg bg-fg text-surface-1"
                        : "border-transparent bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                    }
                  >
                    {KIND_LABEL[kind]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="grid min-h-40 place-items-center px-6 py-10 text-center">
          <div className="grid justify-items-center gap-2">
            <p className="text-small font-title text-fg">No events in this filter</p>
            <p className="text-caption text-fg-muted">Try switching back to All to inspect the full stream.</p>
            {filter !== "all" && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="litt-target relative mt-1 inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Show all events
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 divide-y divide-line">
          {groups.map(([groupName, groupEvents]) => (
            <div key={groupName} className="grid min-w-0 px-5 py-4">
              <p className="pb-3 text-caption font-title text-fg-subtle">{groupName}</p>
              <ol aria-label={groupName} className="grid min-w-0">
                <AnimatePresence initial={false}>
                  {groupEvents.map((event, idx) => {
                    const isLast = idx === groupEvents.length - 1;
                    const expandable = Boolean(event.detail || event.command || event.sha || event.metrics);
                    const isOpen = openId === event.id;
                    const isCopied = copiedId === event.id;
                    const rowSpacing = compact ? "pb-3" : "pb-5";

                    return (
                      <motion.li
                        key={event.id}
                        initial={reduced ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        className="relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5"
                      >
                        {/* Left hairline rail + pure-white icon tile (color inside only) */}
                        <div className="relative flex flex-col items-center">
                          <span
                            aria-hidden="true"
                            className="relative z-10 grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1"
                          >
                            <EventInsideMark event={event} />
                          </span>
                          {!isLast && <span aria-hidden="true" className="my-1 w-px flex-1 bg-line" />}
                        </div>

                        {/* Right event content + optional expandable receipt */}
                        <div className={"grid min-w-0 " + (isLast ? "pb-0" : rowSpacing)}>
                          {expandable ? (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setOpenId(isOpen ? null : event.id)}
                              className="litt-target group relative -mx-2 -my-1 flex min-h-9 w-[calc(100%+1rem)] min-w-0 cursor-pointer items-start justify-between gap-2.5 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1 text-left transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                              <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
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
                                    <span className={"font-title sm:hidden " + STATUS_TEXT_CLASS[event.status]}>
                                      {STATUS_WORD[event.status]}
                                    </span>
                                  )}
                                  <span className="tabular-nums sm:hidden">{event.time}</span>
                                </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-2.5 pt-1">
                                {event.status && (
                                  <span className={"hidden text-caption font-title sm:inline " + STATUS_TEXT_CLASS[event.status]}>
                                    {STATUS_WORD[event.status]}
                                  </span>
                                )}
                                <span className="hidden text-caption tabular-nums text-fg-subtle sm:inline">{event.time}</span>
                                <ChevronRightIcon
                                  size={13}
                                  className={
                                    "shrink-0 transition-transform duration-(--dur-instant) ease-litt " +
                                    (isOpen ? "rotate-90 text-fg" : "text-fg-subtle group-hover:text-fg")
                                  }
                                />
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
                                    <span className={"font-title sm:hidden " + STATUS_TEXT_CLASS[event.status]}>
                                      {STATUS_WORD[event.status]}
                                    </span>
                                  )}
                                  <span className="tabular-nums sm:hidden">{event.time}</span>
                                </span>
                              </div>
                              <div className="hidden shrink-0 items-center gap-2.5 pt-0.5 sm:flex">
                                {event.status && (
                                  <span className={"text-caption font-title " + STATUS_TEXT_CLASS[event.status]}>
                                    {STATUS_WORD[event.status]}
                                  </span>
                                )}
                                <span className="text-caption tabular-nums text-fg-subtle">{event.time}</span>
                              </div>
                            </div>
                          )}

                          <AnimatePresence initial={false}>
                            {expandable && isOpen && (
                              <motion.div
                                key={`${event.id}-detail`}
                                initial={reduced ? false : { opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0, transition: enter }}
                                exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                                className="mt-2.5 grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3"
                              >
                                {event.detail && (
                                  <p className="text-caption leading-relaxed text-fg-muted">{event.detail}</p>
                                )}

                                {event.command && (
                                  <div className="flex min-w-0 items-center gap-2 overflow-x-auto rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-caption text-fg">
                                    <TerminalIcon size={12} className="shrink-0 text-fg-subtle" />
                                    <span className="whitespace-nowrap">{event.command}</span>
                                  </div>
                                )}

                                {(event.metrics || event.sha) && (
                                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 pt-0.5">
                                    <div className="flex flex-wrap items-center gap-3 font-mono text-caption tabular-nums">
                                      {typeof event.metrics?.added === "number" && (
                                        <span className="font-title text-success">+{event.metrics.added}</span>
                                      )}
                                      {typeof event.metrics?.removed === "number" && (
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
                                        className="litt-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 font-mono text-caption text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                      >
                                        {isCopied ? (
                                          <CheckIcon size={11} className="text-success" />
                                        ) : (
                                          <CopyIcon size={11} className="text-fg-subtle" />
                                        )}
                                        <span>{isCopied ? "Copied" : event.sha}</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
