/**
 * ActivityTimeline: a playful, visual, straight-to-the-point Flat timeline on pure white paper — for
 * release streams, deploy pipelines, PR diffs, design token drops, and studio audit logs.
 *
 * Rules (litt.md, Flat):
 * - Pure white paper (`bg-surface-1`), crisp 1px hairlines (`border-line`), 12px outer surface,
 *   8px controls and pure-white bordered icon tiles (color inside only — zero duotone, zero dots).
 * - Subtracted layout: entries sit cleanly on the paper beside the 1px vertical rail (no double-nested
 *   row cards), pairing one bold headline with chunky, interactive pure-2D visuals:
 *   hoverable deploy pipeline bars, diff ratio strips, click-to-copy Pantone token swatches,
 *   bouncy progress bars, standing metric tiles, and 1-click Kudos cheers with a pure-2D geometric burst.
 * - Status is always said in words (`Shipped`, `Merged`, `Live`, `Review`, `Failed`).
 */
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
  SparkleIcon,
  TerminalIcon,
  XCircleIcon,
} from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { ToolLogo, type ToolBrand } from "@/components/tool-use";
import { useExit, useMotionDial, useTransition } from "@/motion";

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
  /** Optional short punchy caption — keep to one line. */
  summary?: string;
  actor: string;
  /** Short timestamp displayed in tabular figures, e.g. "15:04" or "Now". */
  time: string;
  status?: ActivityEventStatus;
  /** Optional reference label such as "PR #193" or "v0.7.4". */
  refLabel?: string;
  /** Optional authentic app logo shown inside the pure-white bordered icon tile. */
  brand?: ToolBrand;
  /** Optional pure-2D inline visual artifact. */
  visual?: ActivityVisual;
  /** Optional initial cheer/kudos count for playful 1-click celebration. */
  cheers?: number;
  /** Optional diff or duration metrics shown in the expandable receipt. */
  metrics?: { added?: number; removed?: number; duration?: string };
  /** Expandable note. */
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
  /** Chronological entries, newest first. */
  events: ActivityEvent[];
  /** Show interactive category filter tabs and a clickable proportional cadence strip. */
  filterable?: boolean;
  /** Vertical row density. */
  density?: "comfortable" | "compact";
  /** Entry id expanded on first render. */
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

const KIND_BAR_CLASS: Record<ActivityEventKind, string> = {
  deploy: "bg-data-blue",
  pr: "bg-data-teal",
  review: "bg-data-sky",
  security: "bg-data-amber",
  release: "bg-fg",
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

const STATUS_TEXT_CLASS: Record<ActivityEventStatus, string> = {
  shipped: "text-success",
  merged: "text-success",
  running: "text-data-blue-text",
  warning: "text-data-amber-text",
  failed: "text-danger",
};

/* Pure-2D Flat geometric confetti pieces (rectangles & squares only — zero circles/dots) */
const BURST_PIECES = [
  { x: -24, y: -22, r: -28, color: "bg-data-blue", shape: "h-1 w-2.5 rounded-none" },
  { x: -8, y: -30, r: 18, color: "bg-data-sky", shape: "size-1.5 rounded-none" },
  { x: 12, y: -28, r: -16, color: "bg-data-teal", shape: "h-1 w-2.5 rounded-none" },
  { x: 26, y: -18, r: 34, color: "bg-data-amber", shape: "size-1.5 rounded-none" },
  { x: -20, y: -8, r: 22, color: "bg-data-violet", shape: "size-1.5 rounded-none" },
  { x: 20, y: -6, r: -30, color: "bg-data-rose", shape: "h-1 w-2 rounded-none" },
];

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

/** Tactile 1-click cheer button with a pure-2D Flat geometric confetti pop. */
function CheerPill({ initial }: { initial: number }) {
  const { reduced } = useMotionDial();
  const expressive = useTransition("expressive");
  const [count, setCount] = useState(initial);
  const [cheered, setCheered] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const onToggle = () => {
    if (!cheered) {
      setCheered(true);
      setCount((c) => c + 1);
      setBurstKey((k) => k + 1);
    } else {
      setCheered(false);
      setCount((c) => Math.max(0, c - 1));
    }
  };

  return (
    <button
      type="button"
      aria-pressed={cheered}
      aria-label={cheered ? `Remove cheer (${count})` : `Cheer milestone (${count})`}
      onClick={onToggle}
      className={
        "litt-target relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[calc(var(--radius-surface)-8px)] border px-2 text-caption font-title tabular-nums transition-[border-color,background-color,color,transform] duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[var(--press-scale)] " +
        (cheered
          ? "border-[color-mix(in_oklab,var(--data-blue)_42%,var(--line))] bg-surface-1 text-data-blue-text"
          : "border-line bg-surface-1 text-fg-muted hover:border-line-strong hover:text-fg")
      }
    >
      <SparkleIcon size={11} className={cheered ? "text-data-blue-text" : "text-fg-subtle"} />
      <RollingNumber value={count} />

      {!reduced && burstKey > 0 && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
          {BURST_PIECES.map((piece, i) => (
            <motion.span
              key={`${burstKey}-${i}`}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.7, rotate: 0 }}
              animate={{ opacity: 0, x: piece.x, y: piece.y, scale: 1, rotate: piece.r }}
              transition={expressive}
              className={"absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 " + piece.color + " " + piece.shape}
            />
          ))}
        </span>
      )}
    </button>
  );
}

/** Punchy, interactive pure-2D visual artifact rendered inline right under the headline. */
function InlineEventVisual({
  visual,
  onCopyToken,
}: {
  visual: ActivityVisual;
  onCopyToken?: (token: string) => void;
}) {
  const { reduced } = useMotionDial();
  const expressive = useTransition("expressive");
  const [hoveredStage, setHoveredStage] = useState<string | null>(null);
  const [copiedSwatch, setCopiedSwatch] = useState<string | null>(null);

  if (visual.type === "pipeline") {
    const totalWeight = visual.stages.reduce((s, st) => s + Math.max(1, st.weight), 0) || 1;
    const active = visual.stages.find((st) => st.label === hoveredStage);
    return (
      <div className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {visual.stages.map((st) => {
              const isFocus = hoveredStage === st.label;
              return (
                <button
                  key={st.label}
                  type="button"
                  aria-pressed={isFocus}
                  onClick={() => setHoveredStage(isFocus ? null : st.label)}
                  className={
                    "litt-target relative inline-flex h-6 cursor-pointer items-baseline gap-1 rounded-[calc(var(--radius-surface)-12px)] border px-2 text-caption transition-[opacity,border-color,background-color] duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                    (isFocus
                      ? "border-fg bg-surface-1 opacity-100"
                      : hoveredStage
                        ? "border-line bg-surface-1 opacity-45 hover:opacity-100"
                        : "border-line bg-surface-1 opacity-100 hover:border-line-strong")
                  }
                >
                  <span className="font-title text-fg">{st.label}</span>
                  <span className="font-mono tabular-nums text-fg-subtle">{st.duration}</span>
                </button>
              );
            })}
          </div>
          {visual.target && (
            <span className="truncate font-mono text-caption text-data-blue-text">
              {active ? `${active.label} · ${active.duration}` : visual.target}
            </span>
          )}
        </div>

        <div aria-hidden="true" className="flex h-3 w-full min-w-0 gap-1.5 overflow-hidden">
          {visual.stages.map((st) => {
            const isFocus = hoveredStage === st.label;
            return (
              <span
                key={st.label}
                style={{ flexGrow: Math.max(1, st.weight) / totalWeight }}
                className={
                  "h-full min-w-[0.75rem] rounded-[calc(var(--radius-surface)-12px)] transition-opacity duration-(--dur-instant) ease-litt " +
                  STAGE_BAR_CLASS[st.tone] +
                  (hoveredStage && !isFocus ? " opacity-30" : " opacity-100")
                }
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (visual.type === "diff") {
    const total = Math.max(1, visual.added + visual.removed);
    const addRatio = Math.max(0.08, Math.min(0.92, visual.added / total));
    const remRatio = Math.max(0.08, 1 - addRatio);
    return (
      <div className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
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
          <span className="flex shrink-0 items-baseline gap-2 font-mono text-small tabular-nums">
            <span className="font-title text-success">+{visual.added}</span>
            <span className="font-title text-danger">−{visual.removed}</span>
          </span>
        </div>
        <div aria-hidden="true" className="flex h-2.5 w-full gap-1.5">
          <span style={{ flexGrow: addRatio }} className="h-full rounded-[calc(var(--radius-surface)-12px)] bg-success" />
          <span style={{ flexGrow: remRatio }} className="h-full rounded-[calc(var(--radius-surface)-12px)] bg-danger" />
        </div>
      </div>
    );
  }

  if (visual.type === "swatches") {
    return (
      <div className="grid min-w-0 grid-cols-2 gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-2.5 sm:grid-cols-5">
        {visual.items.map((sw) => {
          const isCopied = copiedSwatch === sw.label;
          return (
            <button
              key={sw.label}
              type="button"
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
              className="litt-target relative group grid min-w-0 cursor-pointer overflow-hidden rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 text-left transition-[transform,border-color] duration-(--dur-instant) ease-litt hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[var(--press-scale)]"
            >
              <span
                aria-hidden="true"
                className={"block h-11 w-full border-b border-line " + SWATCH_CLASS[sw.tone]}
              />
              <span className="flex items-center justify-between gap-1 px-2 py-1.5 font-mono text-caption text-fg-muted">
                <span className="truncate">{isCopied ? "Copied" : sw.label}</span>
                {isCopied && <CheckIcon size={10} className="shrink-0 text-success" />}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (visual.type === "progress") {
    const ratio = visual.total > 0 ? Math.min(1, Math.max(0, visual.done / visual.total)) : 0;
    return (
      <div className="grid min-w-0 gap-2.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-3">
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
            <span className="font-mono text-small font-title tabular-nums text-fg">
              {visual.done}/{visual.total}
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-[calc(var(--radius-surface)-12px)] bg-surface-1">
          <motion.span
            initial={reduced ? false : { scaleX: 0.25 }}
            animate={{ scaleX: ratio }}
            transition={expressive}
            className="block h-full w-full origin-left rounded-[calc(var(--radius-surface)-12px)] bg-data-blue"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 p-2.5 sm:grid-cols-3">
      {visual.items.map((m) => (
        <div
          key={m.label}
          className="grid min-w-0 gap-0.5 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-3 py-2.5"
        >
          <span
            className={
              "truncate text-h3 font-title tabular-nums " +
              (m.tone === "success" ? "text-success" : m.tone === "danger" ? "text-danger" : "text-fg")
            }
          >
            {m.value}
          </span>
          <span className="truncate text-caption text-fg-subtle">{m.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Flat's playful, visual, straight-to-the-point product timeline. */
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
  const expressive = useTransition("expressive");
  const exit = useExit("responsive");

  const [filter, setFilter] = useState<"all" | ActivityEventKind>("all");
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const presentKinds = useMemo(() => {
    const order: ActivityEventKind[] = ["deploy", "pr", "review", "security", "release"];
    return order.filter((k) => events.some((e) => e.kind === k));
  }, [events]);

  const kindCounts = useMemo(() => {
    const counts: Record<ActivityEventKind, number> = { deploy: 0, pr: 0, review: 0, security: 0, release: 0 };
    for (const ev of events) counts[ev.kind] += 1;
    return counts;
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
    <section
      aria-label={title ?? "Activity timeline"}
      className={
        "grid w-full min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 text-fg " +
        className
      }
    >
      {(title || (filterable && presentKinds.length > 1)) && (
        <div className="grid min-w-0 gap-3 border-b border-line px-5 py-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            {title && (
              <div className="grid min-w-0 gap-0.5">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="truncate text-body font-title text-fg">{title}</h2>
                  <span className="shrink-0 text-small font-title tabular-nums text-fg-subtle">
                    <RollingNumber value={filtered.length} />
                  </span>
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
                        "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (active
                          ? "border-fg bg-fg text-surface-1"
                          : "border-transparent bg-transparent text-fg-muted hover:bg-surface-2 hover:text-fg")
                      }
                    >
                      <span>{KIND_LABEL[kind]}</span>
                      <span className={"tabular-nums " + (active ? "opacity-75" : "text-fg-subtle")}>
                        {kindCounts[kind]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Proportional Visual Cadence Bar synced with filter tabs above */}
          {filterable && presentKinds.length > 1 && events.length > 0 && (
            <div aria-hidden="true" className="flex h-2 w-full min-w-0 gap-1.5 overflow-hidden">
              {presentKinds.map((kind) => {
                const count = kindCounts[kind];
                const dimmed = filter !== "all" && filter !== kind;
                return (
                  <span
                    key={kind}
                    style={{ flexGrow: count }}
                    className={
                      "h-full min-w-[0.75rem] rounded-pill transition-opacity duration-(--dur-instant) ease-litt " +
                      KIND_BAR_CLASS[kind] +
                      (dimmed ? " opacity-20" : " opacity-100")
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="grid min-h-36 place-items-center px-6 py-10 text-center">
          <div className="grid justify-items-center gap-2">
            <p className="text-small font-title text-fg">Nothing here yet</p>
            {filter !== "all" && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="litt-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Show all
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 divide-y divide-line">
          {groups.map(([groupName, groupEvents], groupIdx) => (
            <div key={groupName} className="grid min-w-0 px-5 py-4">
              <p className="pb-3.5 text-caption font-title text-fg-subtle">{groupName}</p>

              <ol aria-label={groupName} className="grid min-w-0">
                <AnimatePresence initial={false}>
                  {groupEvents.map((event, idx) => {
                    const isFirstOverall = groupIdx === 0 && idx === 0;
                    const isLast = idx === groupEvents.length - 1;
                    const expandable = Boolean(event.detail || event.command || event.sha || event.metrics);
                    const isOpen = openId === event.id;
                    const isCopied = copiedId === event.id;
                    const rowSpacing = compact ? "pb-3" : "pb-6";

                    return (
                      <motion.li
                        key={event.id}
                        initial={reduced ? false : { opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0, transition: isFirstOverall ? expressive : enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        className={
                          "relative grid min-w-0 gap-x-3.5 " +
                          (compact
                            ? "grid-cols-[1.75rem_minmax(0,1fr)]"
                            : "grid-cols-[1.75rem_minmax(0,1fr)] sm:grid-cols-[3rem_1.75rem_minmax(0,1fr)]")
                        }
                      >
                        {/* Desktop Time Gutter */}
                        {!compact && (
                          <span className="hidden pt-1 text-right font-mono text-caption tabular-nums text-fg-subtle sm:block">
                            {event.time}
                          </span>
                        )}

                        {/* Vertical 1px Rail + Pure-White Icon Tile (color inside only) */}
                        <div className="relative flex flex-col items-center">
                          <span
                            aria-hidden="true"
                            className={
                              "relative z-10 grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border bg-surface-1 transition-transform duration-(--dur-instant) ease-litt " +
                              (isFirstOverall && !compact
                                ? "border-[color-mix(in_oklab,var(--data-blue)_48%,var(--line))]"
                                : "border-line")
                            }
                          >
                            <EventInsideMark event={event} />
                          </span>
                          {!isLast && <span aria-hidden="true" className="my-1.5 w-px flex-1 bg-line" />}
                        </div>

                        {/* Straight-to-the-point Content (zero double-nested row box!) */}
                        <div className={"grid min-w-0 " + (isLast ? "pb-0" : rowSpacing)}>
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            {expandable ? (
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => setOpenId(isOpen ? null : event.id)}
                                className="litt-target group relative -mx-2 -my-1 flex min-h-8 min-w-0 flex-1 cursor-pointer items-start justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] px-2 py-1 text-left transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                              >
                                <div className="grid min-w-0 flex-1 gap-0.5">
                                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="text-small font-title text-fg">{event.title}</span>
                                    {event.refLabel && (
                                      <span className="shrink-0 font-mono text-caption text-fg-subtle">
                                        {event.refLabel}
                                      </span>
                                    )}
                                    {event.status && (
                                      <span className={"shrink-0 text-caption font-title " + STATUS_TEXT_CLASS[event.status]}>
                                        {STATUS_WORD[event.status]}
                                      </span>
                                    )}
                                  </div>
                                  {!compact && event.summary && (
                                    <span className="text-caption text-fg-muted">{event.summary}</span>
                                  )}
                                  <span className="flex flex-wrap items-baseline gap-x-2 text-caption text-fg-subtle">
                                    <span>{event.actor}</span>
                                    <span className="font-mono tabular-nums sm:hidden">{event.time}</span>
                                  </span>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 pt-0.5">
                                  {compact && (
                                    <span className="hidden font-mono text-caption tabular-nums text-fg-subtle sm:inline">
                                      {event.time}
                                    </span>
                                  )}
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
                              <div className="flex min-h-7 min-w-0 flex-1 items-start justify-between gap-2 pt-0.5">
                                <div className="grid min-w-0 flex-1 gap-0.5">
                                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="text-small font-title text-fg">{event.title}</span>
                                    {event.refLabel && (
                                      <span className="shrink-0 font-mono text-caption text-fg-subtle">
                                        {event.refLabel}
                                      </span>
                                    )}
                                    {event.status && (
                                      <span className={"shrink-0 text-caption font-title " + STATUS_TEXT_CLASS[event.status]}>
                                        {STATUS_WORD[event.status]}
                                      </span>
                                    )}
                                  </div>
                                  {!compact && event.summary && (
                                    <span className="text-caption text-fg-muted">{event.summary}</span>
                                  )}
                                  <span className="flex flex-wrap items-baseline gap-x-2 text-caption text-fg-subtle">
                                    <span>{event.actor}</span>
                                    <span className="font-mono tabular-nums sm:hidden">{event.time}</span>
                                  </span>
                                </div>
                                {compact && (
                                  <span className="hidden shrink-0 font-mono text-caption tabular-nums text-fg-subtle sm:inline">
                                    {event.time}
                                  </span>
                                )}
                              </div>
                            )}

                            {!compact && typeof event.cheers === "number" && (
                              <div className="shrink-0 pt-0.5">
                                <CheerPill initial={event.cheers} />
                              </div>
                            )}
                          </div>

                          {/* Punchy Inline Visual Artifact */}
                          {!compact && event.visual && (
                            <div className="mt-2.5 min-w-0">
                              <InlineEventVisual
                                visual={event.visual}
                                onCopyToken={(token) => onCopyRef?.(token, event)}
                              />
                            </div>
                          )}

                          {/* Compact Expandable Receipt */}
                          <AnimatePresence initial={false}>
                            {expandable && isOpen && (
                              <motion.div
                                key={`${event.id}-detail`}
                                initial={reduced ? false : { opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0, transition: enter }}
                                exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                                className="mt-2.5 grid min-w-0 gap-2 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 px-3.5 py-2.5"
                              >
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
