/**
 * Dashboard, the Matte body: what needs you, one number and what just happened, on the page's ground.
 *
 * - The card that needs you is there only while something is wrong. "See why" opens the reason where it stands and
 *   becomes "Try again"; while the build runs its row says Building, and once it is live the card goes, focus moves to
 *   "Latest" and the news is said once.
 * - One number: this week's deploys over its seven days. Point at a day, arrow to it or touch it and its count takes the
 *   big figure's place. The figure, the words under it and the bars are all counted from WEEK.
 * - Latest: rows on the ground, a hairline between them.
 *
 * Nothing animates. Replace the data at the top with yours.
 */
import type { DashboardProps } from "@/blocks/dashboard";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { Tag } from "@/components/tag";
import { ArrowDownIcon, ArrowUpIcon, type StatusTone } from "@/components/icons";

/** The last seven days' deploys, oldest first. The last one is today. */
const WEEK = [
  { day: "Friday", short: "Fri", deploys: 9 },
  { day: "Saturday", short: "Sat", deploys: 3 },
  { day: "Sunday", short: "Sun", deploys: 1 },
  { day: "Monday", short: "Mon", deploys: 6 },
  { day: "Tuesday", short: "Tue", deploys: 8 },
  { day: "Wednesday", short: "Wed", deploys: 7 },
  { day: "Thursday", short: "Thu", deploys: 4 },
];
const LAST_WEEK = 34;

/** The build that failed, and the line of its log that says why. */
const FAILED = { project: "Lumen docs", reason: "The image host didn't answer.", log: "install.png timed out after 10s" };

const LATEST = [
  { project: "Halo site", state: "Live", when: "2 minutes ago" },
  { project: "Northwind rebrand", state: "Building", when: "9 minutes ago" },
  { project: "Atlas portfolio", state: "In review", when: "yesterday" },
];

const DOT: Record<string, StatusTone> = { Live: "success", Building: "info", "In review": "info", Failed: "danger" };

/** The links in the nav. Point them at your own routes. */
const NAV = [
  { label: "Overview", href: "/", current: true },
  { label: "Projects", href: "/projects" },
  { label: "Clients", href: "/clients" },
  { label: "Settings", href: "/settings" },
];

/** How long the sample's second try takes. */
const BUILD_MS = 2400;

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
function against(now: number, then: number) {
  const by = Math.abs(now - then);
  if (!by) return "The same as last week.";
  return `${COUNT[by] ?? by} ${now > then ? "more" : "fewer"} than last week.`;
}
const deploys = (n: number) => (n === 1 ? "deploy" : "deploys");

export function DashboardMatteBody({ label = "Studio", viewportHeight, className = "" }: DashboardProps) {
  /* "wrong" and "why" are the card shut and open; "building" is the second try; "live" is all well. */
  const [fix, setFix] = useState<"wrong" | "why" | "building" | "live">("wrong");
  const [said, setSaid] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLSpanElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (fix !== "building") return;
    const timer = window.setTimeout(() => {
      /* The card takes its button with it, so focus moves only if it was still in there. */
      moveFocus.current = !!card.current?.contains(document.activeElement);
      setFix("live");
      setSaid(`${FAILED.project} is live.`);
    }, BUILD_MS);
    return () => window.clearTimeout(timer);
  }, [fix]);
  useEffect(() => {
    if (fix === "live" && moveFocus.current) latest.current?.focus();
  }, [fix]);

  /* The second try, once live, is one more deploy today. */
  const week = fix === "live" ? WEEK.map((d, i) => (i === WEEK.length - 1 ? { ...d, deploys: d.deploys + 1 } : d)) : WEEK;
  const rows = fix === "building" || fix === "live" ? [{ project: FAILED.project, state: fix === "live" ? "Live" : "Building", when: "just now" }, ...LATEST] : LATEST;

  const press = () => {
    if (fix === "wrong") {
      setFix("why");
      setSaid(`Build log: ${FAILED.log}`);
    } else {
      setFix("building");
      setSaid("");
    }
  };

  return (
    <AppShell
      ground
      className={"bg-canvas text-fg " + className}
      viewportHeight={viewportHeight}
      wordmark={<a href="/">Halo Studio</a>}
      nav={
        <SidebarNav label={`${label} navigation`}>
          {NAV.map((l) => (
            <SidebarLink key={l.href} href={l.href} current={l.current}>
              {l.label}
            </SidebarLink>
          ))}
        </SidebarNav>
      }
    >
      <div data-body="matte" className="@container grid w-full max-w-[62rem] min-w-0 grid-cols-1 content-start gap-4 sm:gap-6">
        <Heading level={1} className="sr-only">
          Overview
        </Heading>
        <p role="status" className="sr-only">
          {said}
        </p>

        {fix !== "live" && (
          <div ref={card} className="matter-paper rounded-surface">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-6 @min-[36rem]:px-8">
              <div className="grid min-w-0 flex-[1_1_12rem] gap-1">
                <Heading level={2} className="text-body font-title text-fg [overflow-wrap:anywhere]">
                  {FAILED.project} didn't go live
                </Heading>
                <p className="text-small text-fg-muted">{FAILED.reason}</p>
              </div>
              {/* One button, so focus stays put as its job changes. A double press or a held key only opens. */}
              <Button
                variant="primary"
                pending={fix === "building"}
                onClick={(e) => {
                  if (e.detail <= 1) press();
                }}
                onKeyDown={(e) => {
                  if (e.repeat && e.key === "Enter") e.preventDefault();
                }}
              >
                {fix === "wrong" ? "See why" : "Try again"}
              </Button>
              {fix !== "wrong" && (
                <p dir="ltr" className="w-full rounded-well bg-surface-2 px-4 py-3 text-start font-mono text-caption font-normal text-fg [overflow-wrap:anywhere] forced-colors:border">
                  {FAILED.log}
                </p>
              )}
            </div>
          </div>
        )}

        <Week label={label} week={week} />

        <div className="min-w-0 px-2 pt-2 @min-[28rem]:px-6 @min-[28rem]:pt-4 @min-[36rem]:px-8">
          <Heading level={2} className="pb-2 text-small font-normal text-fg-muted">
            <span ref={latest} tabIndex={-1} className="rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">
              Latest
            </span>
          </Heading>
          <ul aria-label={`${label} latest`}>
            {rows.map((r) => (
              <li key={r.project} className="flex flex-wrap items-center justify-between gap-x-4 @max-[28rem]:flex-col @max-[28rem]:items-start border-t border-line py-4 first:border-t-0">
                <span className="min-w-0 text-body text-fg [overflow-wrap:anywhere]">{r.project}</span>
                <span className="flex flex-wrap items-center gap-x-5 gap-y-1 text-small text-fg-muted">
                  {r.when}
                  <Tag status={DOT[r.state] ?? "neutral"} className="min-w-20">{r.state}</Tag>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AppShell>
  );
}

/** The week's card: the big figure, what it counts, and a button for each day. */
function Week({ label, week }: { label: string; week: typeof WEEK }) {
  const today = week.length - 1;
  const total = week.reduce((sum, d) => sum + d.deploys, 0);
  const most = Math.max(1, ...week.map((d) => d.deploys));
  /* The day being looked at, or null for the whole week. */
  const [day, setDay] = useState<number | null>(null);
  const [stop, setStop] = useState(today);
  const group = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const when = (i: number) => (i === today ? "today" : `on ${week[i]!.day}`);
  const count = day === null ? total : week[day]!.deploys;
  const words = `${deploys(count)} ${day === null ? "this week" : when(day)}`;

  /* The day wearing the keyboard's ring keeps its count when a pointer passes over the others. */
  const ringed = () => {
    const i = buttons.current.findIndex((b) => b?.matches(":focus-visible"));
    return i < 0 ? null : i;
  };

  /* A finger leaves its day up until it touches somewhere else. */
  useEffect(() => {
    if (day === null) return;
    const away = (e: PointerEvent) => {
      if (!group.current?.contains(e.target as Node)) setDay(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [day]);

  /* A finger scrubs across the days: the pointer stays with the button first touched, so ask what is under it. */
  const scrub = (e: ReactPointerEvent) => {
    if (e.pointerType !== "touch" || !e.buttons) return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-day]");
    if (under && group.current?.contains(under)) setDay(Number(under.dataset.day));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") return setDay(null);
    const at = buttons.current.findIndex((b) => b === document.activeElement);
    const forward = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    const to = e.key === forward || e.key === "ArrowDown" ? at + 1 : e.key === back || e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? today : null;
    if (at < 0 || to === null) return;
    e.preventDefault();
    buttons.current[Math.max(0, Math.min(today, to))]?.focus();
  };

  return (
    <div className="matter-paper rounded-surface">
      <div className="grid grid-cols-1 gap-8 p-6 @min-[36rem]:p-8 @min-[48rem]:grid-cols-[17rem_minmax(0,1fr)] @min-[48rem]:gap-12">
        <p className="flex min-w-0 flex-col justify-between gap-3">
          <span className="text-figure-lg text-[length:min(5rem,40cqi)]! leading-none! tracking-[-0.04em]! tabular-nums text-fg @min-[48rem]:text-[length:6.5rem]!">{count}</span>
          <span className="grid gap-1">
            {/* The longest wording is laid out unseen, so the days hold still while the words change. */}
            <span className="grid text-h3 text-fg *:[grid-area:1/1]">
              <span>{words}</span>
              <span aria-hidden="true" className="invisible">deploys on Wednesday</span>
            </span>
            {/* More deploys is the good way here. */}
            <span className={"flex items-center gap-1.5 text-body text-fg-muted " + (day === null ? "" : "invisible")}>
              {total > LAST_WEEK ? <ArrowUpIcon size={14} aria-hidden="true" className="shrink-0 text-success-mark" /> : total < LAST_WEEK ? <ArrowDownIcon size={14} aria-hidden="true" className="shrink-0 text-danger-mark" /> : null}
              {against(total, LAST_WEEK)}
            </span>
          </span>
        </p>

        <div className="@container min-w-0">
          <div
            ref={group}
            role="group"
            aria-label={`${label} deploys by day`}
            onKeyDown={onKeyDown}
            /* Pressing another day moves focus there: that day is already up. */
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setDay(null);
            }}
            onPointerMove={scrub}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") setDay(ringed());
            }}
            className="-mx-1.5 flex h-[9.5rem] @max-[18rem]:-mx-0.5 touch-pan-y select-none @max-[14rem]:h-auto @max-[14rem]:flex-col @min-[28rem]:h-[17.5rem]"
          >
            {week.map((d, i) => (
              <button
                key={d.day}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                data-day={i}
                tabIndex={i === stop ? 0 : -1}
                aria-label={`${d.deploys} ${deploys(d.deploys)} ${when(i)}`}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch") setDay(i);
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === "touch") setDay((was) => (was === i ? null : i));
                }}
                onFocus={(e) => {
                  setStop(i);
                  if (e.currentTarget.matches(":focus-visible")) setDay(i);
                }}
                className="group flex min-w-0 flex-1 flex-col items-center gap-3 rounded-control px-1.5 @max-[18rem]:px-0.5 [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus @max-[14rem]:flex-row @max-[14rem]:py-1 @max-[14rem]:pointer-coarse:min-h-control-md"
              >
                <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center @max-[14rem]:order-2 @max-[14rem]:justify-start">
                  <span
                    style={{ "--share": `${(d.deploys / most) * 100}%` } as CSSProperties}
                    className={
                      "block h-(--share) w-full max-w-14 rounded-control @max-[14rem]:h-3 @max-[14rem]:w-(--share) @max-[14rem]:max-w-none forced-colors:border forced-colors:border-[CanvasText] " +
                      (i === today
                        ? "bg-fg forced-colors:bg-[CanvasText]"
                        : day === i
                          ? "bg-[color-mix(in_oklab,var(--fg)_32%,transparent)] forced-colors:bg-[Highlight]"
                          : "bg-[color-mix(in_oklab,var(--fg)_13%,transparent)] forced-colors:bg-[Canvas]")
                    }
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={"whitespace-nowrap text-small @max-[14rem]:order-1 @max-[14rem]:w-[3.5em] @max-[14rem]:shrink-0 @max-[14rem]:text-start " + (i === today || day === i ? "text-fg" : "text-fg-muted")}
                >
                  {i === today ? "Today" : d.short}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
