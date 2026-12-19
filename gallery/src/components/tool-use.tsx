/**
 * ToolUse, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): live and expandable agent tool invocations with
 * crisp monochrome app/service logos on one white paper.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, no outline and nothing cast).
 * - Built-in crisp 16px monochrome vector logos (GitHub, Linear, Figma, Slack, Postgres, Terminal, Browser, Notion)
 *   rendered in `currentColor` inside 32px pill badges: quiet grey bubble (`bg-block text-fg`) when done/queued, pure
 *   Flat ink (`bg-fg text-canvas`) when actively running, and a pale danger fill (`bg-danger-fill text-danger-mark`) on failure.
 *   Hosts can also pass any custom `logo` node.
 * - Rows with `detail` expand cleanly on Flat's responsive transition into a quiet grey bubble payload well.
 * - Zero status dots, zero spinning loaders, zero external favicon fetches.
 */
import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRightIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type ToolBrand = "github" | "linear" | "figma" | "slack" | "postgres" | "terminal" | "browser" | "notion";

export type ToolUseStatus = "running" | "done" | "failed" | "queued";

export type ToolUseItem = {
  /** Stable identifier for this tool call. */
  id: string;
  /** Built-in monochrome tool logo. Omit if passing a custom `logo` node. */
  brand?: ToolBrand;
  /** Optional custom 16px logo node; overrides `brand`. */
  logo?: ReactNode;
  /** Tool or service name, e.g. "GitHub", "Linear", "Figma". */
  tool: string;
  /** Short description of what the call is doing, e.g. "Open PR #184" or "Read frame tokens". */
  action: string;
  /** Current state: running highlights the logo badge in ink; failed warns in danger words. */
  status: ToolUseStatus;
  /** Optional formatted duration or result tag on the right, e.g. "0.4s" or "12 rows"; on a queued call, why it waits ("Stopped"). */
  meta?: string;
  /** Optional expandable output or payload snippet shown in a grey bubble when clicked. */
  detail?: string;
};

export type ToolUseProps = {
  /** Header title, e.g. "Using tools". */
  title?: string;
  /** Ordered list of tool calls. */
  items: ToolUseItem[];
  /** Controlled expanded item id, or null. Pair with `onOpenChange`. */
  openId?: string | null;
  /** Initial expanded item id when uncontrolled. Default null. */
  defaultOpenId?: string | null;
  /** Fires when the person expands or collapses a call's details. */
  onOpenChange?: (id: string | null) => void;
  className?: string;
};

/* ---------- Crisp 16x16 monochrome vector tool marks (currentColor, zero external assets) ---------- */

export function ToolLogo({ brand }: { brand: ToolBrand }) {
  switch (brand) {
    case "github":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="currentColor" aria-hidden="true">
          <path d="M8 1.25a6.75 6.75 0 0 0-2.13 13.15c.34.06.46-.15.46-.32v-1.15c-1.88.41-2.28-.91-2.28-.91-.31-.78-.75-.99-.75-.99-.62-.42.05-.41.05-.41.68.05 1.04.7 1.04.7.61 1.04 1.59.74 1.98.57.06-.44.24-.74.43-.91-1.5-.17-3.08-.75-3.08-3.34 0-.74.26-1.34.7-1.82-.07-.17-.3-.86.07-1.79 0 0 .57-.18 1.86.69a6.47 6.47 0 0 1 3.38 0c1.29-.87 1.86-.69 1.86-.69.37.93.14 1.62.07 1.79.44.48.7 1.08.7 1.82 0 2.6-1.58 3.17-3.09 3.33.24.21.46.62.46 1.25v1.85c0 .18.12.39.47.32A6.75 6.75 0 0 0 8 1.25Z" />
        </svg>
      );
    case "linear":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="currentColor" aria-hidden="true">
          <path d="M2.1 9.55a6.2 6.2 0 0 0 4.35 4.35L2.1 9.55Zm-.32-1.88 6.55 6.55c.5-.06.98-.17 1.44-.33L2.11 6.23c-.16.46-.27.94-.33 1.44Zm1.04-2.66 8.17 8.17c.39-.23.76-.5 1.1-.8L3.62 3.91c-.3.34-.57.71-.8 1.1Zm1.83-1.9 8.24 8.24A6.25 6.25 0 0 0 4.65 3.11Z" />
        </svg>
      );
    case "figma":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
          <path d="M6.25 2h1.75v3.5H6.25a1.75 1.75 0 1 1 0-3.5Z" />
          <path d="M8 2h1.75a1.75 1.75 0 1 1 0 3.5H8V2Z" />
          <path d="M6.25 5.5H8V9H6.25a1.75 1.75 0 1 1 0-3.5Z" />
          <circle cx="9.75" cy="7.25" r="1.75" />
          <path d="M6.25 9H8v1.75a1.75 1.75 0 1 1-1.75-1.75Z" />
        </svg>
      );
    case "slack":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
          <path d="M6 2.5v11M10 2.5v11M2.5 6h11M2.5 10h11" />
        </svg>
      );
    case "postgres":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="8" cy="4" rx="4.75" ry="2" />
          <path d="M3.25 4v8c0 1.1 2.13 2 4.75 2s4.75-.9 4.75-2V4" />
          <path d="M3.25 8c0 1.1 2.13 2 4.75 2s4.75-.9 4.75-2" />
        </svg>
      );
    case "terminal":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 4.5 3.75 3.5L3 11.5M8.25 11.5H13" />
        </svg>
      );
    case "browser":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <circle cx="8" cy="8" r="5.75" />
          <path d="M2.5 8h11M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25Z" />
        </svg>
      );
    case "notion":
      return (
        <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="2.25" width="11" height="11.5" rx="2" />
          <path d="M5.75 11V5.25L10.25 11V5.25" />
        </svg>
      );
  }
}

const BADGE: Record<ToolUseStatus, string> = {
  running: "bg-fg text-canvas",
  done: "bg-block text-fg",
  failed: "bg-danger-fill text-danger-mark",
  queued: "bg-block text-fg-subtle",
};

/** Flat's tool-use list: one white paper, monochrome tool logos in pill badges, and expandable call payloads. */
export function ToolUse({
  title = "Using tools",
  items,
  openId: controlledOpen,
  defaultOpenId = null,
  onOpenChange,
  className = "",
}: ToolUseProps) {
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const titleId = useId();
  const [ownOpen, setOwnOpen] = useState<string | null>(defaultOpenId);
  const activeOpen = controlledOpen !== undefined ? controlledOpen : ownOpen;

  const runningCount = items.filter((i) => i.status === "running").length;
  const doneCount = items.filter((i) => i.status === "done").length;
  const failedCount = items.filter((i) => i.status === "failed").length;
  let headerWord = "No calls";
  if (runningCount > 0) headerWord = "Running";
  else if (failedCount > 0) headerWord = `${failedCount} failed`;
  else if (doneCount < items.length) headerWord = "Queued";
  else if (items.length > 0) headerWord = "Done";

  const toggle = (id: string) => {
    const next = activeOpen === id ? null : id;
    if (controlledOpen === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-depth-part="tool-use"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5"
      >
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p id={titleId} className="min-w-0 truncate text-body font-title text-fg">
            {title}
          </p>
          <span
            className={
              "shrink-0 text-small tabular-nums " +
              (failedCount > 0 && runningCount === 0 ? "font-title text-fg" : runningCount > 0 ? "font-title text-fg" : "font-normal text-fg-muted")
            }
          >
            {headerWord}
          </span>
        </div>

        <div data-summary="" className="grid min-w-0 gap-0.5">
          <span className="text-caption font-normal text-fg-muted">Calls done</span>
          <span className="text-figure tabular-nums text-fg">
            {doneCount}
            <span className="text-small font-normal text-fg-muted"> of {items.length}</span>
          </span>
        </div>

        <ul className="grid min-w-0 grid-cols-1">
          {items.map((item) => {
            const hasDetail = Boolean(item.detail);
            const isOpen = hasDetail && activeOpen === item.id;
            const statusText =
              item.status === "running"
                ? "Running"
                : item.status === "failed"
                  ? "Failed"
                  : item.status === "queued"
                    ? (item.meta ?? "Queued")
                    : (item.meta ?? "Done");

            const rowInner = (
              <>
                <span
                  aria-hidden="true"
                  data-depth-bead=""
                  className={
                    "grid size-8 shrink-0 place-items-center rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
                    BADGE[item.status]
                  }
                >
                  {item.logo ?? (item.brand ? <ToolLogo brand={item.brand} /> : null)}
                </span>

                <span data-tool-label="" className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left">
                  <span className="shrink-0 text-small font-title text-fg">{item.tool}</span>
                  <span className="min-w-0 truncate text-small font-normal text-fg-muted">{item.action}</span>
                </span>

                <span
                  className={
                    "shrink-0 text-small tabular-nums " +
                    (item.status === "failed"
                      ? "font-title text-fg"
                      : item.status === "running"
                        ? "font-title text-fg"
                        : "font-normal text-fg-muted")
                  }
                >
                  {statusText}
                </span>

                {hasDetail && (
                  <span
                    aria-hidden="true"
                    className={
                      "grid size-4 shrink-0 place-items-center transition-transform duration-(--dur-instant) ease-matter " +
                      (isOpen ? "rotate-90 text-fg" : "text-fg-subtle")
                    }
                  >
                    <ChevronRightIcon size={13} />
                  </span>
                )}
              </>
            );

            return (
              <li data-tool-state={item.status} key={item.id} className="grid min-w-0 grid-cols-1">
                {hasDetail ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggle(item.id)}
                    className="matter-target relative -mx-2 flex min-h-11 min-w-0 w-[calc(100%+1rem)] cursor-pointer items-center gap-2.5 rounded-pill px-2 py-1.5 transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-block motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] @sm:gap-3"
                  >
                    {rowInner}
                  </button>
                ) : (
                  <div className="-mx-2 flex min-h-11 min-w-0 w-[calc(100%+1rem)] items-center gap-2.5 rounded-pill px-2 py-1.5 @sm:gap-3">
                    {rowInner}
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {isOpen && item.detail && (
                    <motion.div
                      key="detail"
                      initial={reduced ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0, transition: enter }}
                      exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                      className="mt-1 mb-1.5 ml-8 min-w-0 overflow-x-auto rounded-[calc(var(--radius-surface)-4px)] bg-block px-3 py-2.5 font-mono text-small font-normal text-fg @sm:ml-9 @sm:px-3.5"
                    >
                      <pre className="m-0 whitespace-pre-wrap break-words font-mono text-small font-normal text-fg">{item.detail}</pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
