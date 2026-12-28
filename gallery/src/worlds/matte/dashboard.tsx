/**
 * Dashboard, the Matte body: what needs you, one number and what just happened, on the page's ground.
 *
 * - The card that needs you is there only while something is wrong. "See why" opens the reason where it stands and
 *   becomes "Try again"; while the build runs its row says Building, and once it is live the card goes, focus moves to
 *   "Latest" and the news is said once.
 * - One number: this week's deploys, over one block for each of them, in its project's color. By day and By project stand
 *   the same blocks in other places, so they walk there and none comes or goes. Point at a day or a project, arrow to it or
 *   touch it: its count takes the figure's place and the other blocks step back. All of it is counted from PROJECTS.
 * - Latest: rows on the ground, with space between them and no lines.
 *
 * The blocks are the one thing that moves (`move`, motion/deal.ts); after a key, and with reduced motion, they are there at
 * once. Replace the data at the top with yours.
 */
import type { DashboardProps } from "@/blocks/dashboard";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "motion/react";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { Segmented } from "@/components/segmented";
import { Tag } from "@/components/tag";
import { ArrowDownIcon, ArrowUpIcon, type StatusTone } from "@/components/icons";
import { AT_ONCE, lastInput } from "@/motion";
import { QuietNumber } from "@/motion/change";
import { useMatteMotion } from "@/motion/deal";

/** The last seven days, oldest first. The last one is today. */
const DAYS = [["Friday", "Fri"], ["Saturday", "Sat"], ["Sunday", "Sun"], ["Monday", "Mon"], ["Tuesday", "Tue"], ["Wednesday", "Wed"], ["Thursday", "Thu"]] as const;
const TODAY = DAYS.length - 1;

type Project = { id: string; name: string; fill: string; days: number[] };

/** This week's deploys by project, most first: its color, and how many on each of the seven days. */
const PROJECTS: Project[] = [
  { id: "halo", name: "Halo site", fill: "bg-data-sky", days: [4, 1, 0, 2, 3, 2, 2] },
  { id: "northwind", name: "Northwind", fill: "bg-data-violet", days: [3, 0, 0, 2, 3, 2, 1] },
  { id: "atlas", name: "Atlas portfolio", fill: "bg-data-bubblegum", days: [1, 2, 1, 1, 1, 2, 0] },
  { id: "lumen", name: "Lumen docs", fill: "bg-data-amber", days: [1, 0, 0, 1, 1, 1, 1] },
];
const LAST_WEEK = 34;

/** The build that failed, and the line of its log that says why. */
const FAILED = { id: "lumen", project: "Lumen docs", reason: "The image host didn't answer.", log: "install.png timed out after 10s" };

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

  /* The second try, once live, is one more deploy of its project. */
  const projects = fix === "live" ? PROJECTS.map((p) => (p.id === FAILED.id ? { ...p, days: p.days.map((n, day) => (day === TODAY ? n + 1 : n)) } : p)) : PROJECTS;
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

        <Deploys label={label} projects={projects} />

        <div className="min-w-0 px-2 pt-2 @min-[28rem]:px-6 @min-[28rem]:pt-4 @min-[36rem]:px-8">
          <Heading level={2} className="pb-2 text-small font-normal text-fg-muted">
            <span ref={latest} tabIndex={-1} className="rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">
              Latest
            </span>
          </Heading>
          <ul aria-label={`${label} latest`}>
            {rows.map((r) => (
              <li key={r.project} className="flex flex-wrap items-center justify-between gap-x-4 @max-[28rem]:flex-col @max-[28rem]:items-start py-2.5">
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

type By = "day" | "project";
type Block = { id: string; fill: string; project: number; day: number; up: number; along: number };

/** One block for each deploy: which project and day it is, and its place in each of the two stacks. */
function blocksOf(projects: Project[]): Block[] {
  const inDay = DAYS.map(() => 0);
  return projects.flatMap((p, project) => {
    let along = 0;
    return p.days.flatMap((n, day) => Array.from({ length: n }, (_, k) => ({ id: `${p.id}-${day}-${k}`, fill: p.fill, project, day, up: inDay[day]!++, along: along++ })));
  });
}
const most = (counts: number[]) => Math.max(1, ...counts);

/** A block's height, the gap to the next and its widest, in px. A row's name stands NAME above its blocks. */
const BLOCK = 16;
const GAP = 3;
const WIDEST = 40;
const NAME = 6;
const CORNER = 4;
const BETWEEN = 16;

/** The week's card: the big figure, what it counts, and its blocks by day or by project. */
function Deploys({ label, projects }: { label: string; projects: Project[] }) {
  const { move, menuIn, after } = useMatteMotion();
  const [by, setBy] = useState<By>("day");
  /* The day or project being looked at, or null for the whole week. */
  const [on, setOn] = useState<number | null>(null);
  const [stop, setStop] = useState(TODAY);
  /* The room the blocks have, and how tall a line of small text is, so the drawing follows the reader's text size. */
  const [room, setRoom] = useState({ width: 0, line: 18 });
  const [still, setStill] = useState(true);
  const group = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useLayoutEffect(() => {
    const box = group.current!;
    const measure = () => {
      setStill(true); // a card that is resized does not walk
      setRoom({ width: box.clientWidth, line: line.current!.offsetHeight });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    watch.observe(line.current!);
    return () => watch.disconnect();
  }, []);

  /* A finger leaves its day up until it touches somewhere else. */
  useEffect(() => {
    if (on === null) return;
    const away = (e: PointerEvent) => {
      if (!group.current?.contains(e.target as Node)) setOn(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [on]);

  const blocks = blocksOf(projects);
  const perDay = DAYS.map((_, day) => blocks.filter((b) => b.day === day).length);
  const perProject = projects.map((_, project) => blocks.filter((b) => b.project === project).length);
  const counts = by === "day" ? perDay : perProject;
  const total = blocks.length;
  const count = on === null ? total : counts[on]!;
  const when = (day: number) => (day === TODAY ? "today" : `on ${DAYS[day]![0]}`);
  const words = `${deploys(count)} ${on === null ? "this week" : by === "day" ? when(on) : `of ${projects[on]!.name}`}`;

  /* Both ways take the taller one's height, so nothing under the card moves when they change. */
  const column = room.width / DAYS.length;
  const width = Math.min(WIDEST, room.width / most(perProject) - GAP);
  const row = room.line + NAME + BLOCK + BETWEEN;
  const tall = Math.max(most(perDay) * (BLOCK + GAP) + 12 + room.line, projects.length * row - BETWEEN);
  const place = (b: Block) =>
    by === "day"
      ? { x: b.day * column + (column - width) / 2, y: tall - room.line - 12 - BLOCK - b.up * (BLOCK + GAP) }
      : { x: b.along * (width + GAP), y: b.project * row + room.line + NAME };
  /* Seven names side by side need about two and a half lines' width each. With less they are one letter. */
  const short = column < room.line * 2.1;

  const change = (next: By) => {
    setOn(null);
    setStop(next === "day" ? TODAY : 0);
    setStill(lastInput() === "keyboard");
    setBy(next);
  };
  /* The one wearing the keyboard's ring keeps its count when a pointer passes over the others. */
  const ringed = () => {
    const at = buttons.current.findIndex((b) => b?.matches(":focus-visible"));
    return at < 0 ? null : at;
  };
  /* A finger scrubs: the pointer stays with the button first touched, so ask what is under it. */
  const scrub = (e: ReactPointerEvent) => {
    if (e.pointerType !== "touch" || !e.buttons) return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-at]");
    if (under && group.current?.contains(under)) setOn(Number(under.dataset.at));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && on !== null) {
      e.stopPropagation();
      return setOn(null);
    }
    const at = buttons.current.findIndex((b) => b && b === document.activeElement);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: counts.length - 1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    buttons.current[Math.max(0, Math.min(counts.length - 1, to))]?.focus();
  };

  return (
    <div className="matter-paper @container rounded-surface">
      <div className="grid grid-cols-1 gap-8 p-6 @min-[36rem]:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-5">
          <p className="grid min-w-0 gap-1">
            <span className="text-figure-lg text-[length:var(--matte-figure-lg-size)]! leading-[1.1]! tabular-nums text-fg">
              <QuietNumber value={String(count)} />
            </span>
            <span className="text-body text-fg [overflow-wrap:anywhere]">{words}</span>
            {/* More deploys is the good way here. */}
            <span className={"flex items-center gap-1.5 text-small text-fg-muted " + (on === null ? "" : "invisible")}>
              {total > LAST_WEEK ? <ArrowUpIcon size={14} aria-hidden="true" className="shrink-0 text-success-mark" /> : total < LAST_WEEK ? <ArrowDownIcon size={14} aria-hidden="true" className="shrink-0 text-danger-mark" /> : null}
              {against(total, LAST_WEEK)}
            </span>
          </p>
          <Segmented
            label="Group the deploys"
            value={by}
            onValueChange={change}
            options={[
              { value: "day", label: "By day" },
              { value: "project", label: "By project" },
            ]}
          />
        </div>

        <div className="relative">
          <span ref={line} aria-hidden="true" className="invisible absolute text-small">Fri</span>
          <div
            ref={group}
            role="group"
            aria-label={`${label} deploys by ${by}`}
            onKeyDown={onKeyDown}
            /* Pressing another one moves focus there: that one is already up. */
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOn(null);
            }}
            onPointerMove={scrub}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") setOn(ringed());
            }}
            className={"grid touch-pan-y select-none " + (by === "day" ? "grid-cols-7" : "grid-cols-1")}
            style={{ height: tall, rowGap: by === "day" ? 0 : BETWEEN }}
          >
            {counts.map((n, i) => (
              <button
                key={by + i}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                data-at={i}
                tabIndex={i === Math.min(stop, counts.length - 1) ? 0 : -1}
                aria-label={`${n} ${deploys(n)} ${by === "day" ? when(i) : `of ${projects[i]!.name}`}`}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch") setOn(i);
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === "touch") setOn((was) => (was === i ? null : i));
                }}
                onFocus={(e) => {
                  setStop(i);
                  if (e.currentTarget.matches(":focus-visible")) setOn(i);
                }}
                className={
                  "flex min-w-0 rounded-control text-small [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
                  (by === "day" ? "items-end justify-center" : "items-start justify-between gap-3") +
                  (on === i || (by === "day" && i === TODAY) ? " text-fg" : " text-fg-muted")
                }
              >
                <span aria-hidden="true" className="whitespace-nowrap">{by === "project" ? projects[i]!.name : ((name) => (short ? name[0] : name))(i === TODAY ? "Today" : DAYS[i]![1])}</span>
                {by === "project" && (
                  <span aria-hidden="true" className="tabular-nums">
                    <QuietNumber value={String(n)} />
                  </span>
                )}
              </button>
            ))}
          </div>
          {room.width > 0 && (
            /* Clipped, or the browser still counts where the blocks stood before the card got narrower, and the page scrolls. */
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
              {blocks.map((b, n) => {
                const off = on !== null && (by === "day" ? b.day : b.project) !== on;
                const walk = still ? AT_ONCE : after(move, n * STAGGER);
                const go = { ...walk, opacity: menuIn };
                return (
                  <motion.span
                    key={b.id}
                    initial={{ ...place(b), opacity: 0 }}
                    animate={{ ...place(b), opacity: off ? 0.25 : 1 }}
                    transition={go}
                    style={{ width, height: BLOCK, borderRadius: CORNER }}
                    className={"absolute top-0 left-0 forced-colors:border " + b.fill}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* By project each row says its own name. The list keeps its room, so the card keeps its height. */}
        <ul className={"-mt-2 flex flex-wrap gap-x-5 gap-y-1 text-small text-fg-muted " + (by === "project" ? "invisible" : "")}>
          {projects.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <span aria-hidden="true" className={"size-2.5 forced-colors:border " + p.fill} style={{ borderRadius: CORNER - 1 }} />
              {p.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** In ms: the pause between two blocks setting out. */
const STAGGER = 4;
