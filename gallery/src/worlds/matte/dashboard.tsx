/**
 * Dashboard, the Matte body: what needs you, one number and what just happened, on the page's ground.
 *
 * - The card that needs you is there only while something is wrong. "See why" opens the reason where it stands and
 *   becomes "Try again"; while the build runs its row says Building, and once it is live the card goes, focus moves to
 *   "Latest" and the news is said once.
 * - One number: this week's deploys, over a cover for each project they went to. Press a cover and it goes to the first
 *   place while its latest three come out from behind it; the others step back, and the figure is that project's own. Press
 *   it again, All projects or Escape and everything goes back where it was. The figure is counted from PROJECTS.
 * - Latest: rows on the ground, with space between them and no lines.
 *
 * The covers are the one thing that moves (`move`, motion/deal.ts); after a key, and with reduced motion, they are there at
 * once. Replace the data at the top with yours, and pass your pictures by project id: without them each has a drawn cover.
 */
import type { DashboardProps } from "@/blocks/dashboard";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { ProjectCover, type CoverName } from "@/components/list-cover";
import { Tag } from "@/components/tag";
import { ArrowDownIcon, ArrowUpIcon, type StatusTone } from "@/components/icons";
import { AT_ONCE, lastInput } from "@/motion";
import { QuietNumber } from "@/motion/change";
import { useMatteMotion } from "@/motion/deal";

type Shot = { name: string; when: string };
type Shipped = { id: string; name: string; deploys: number; latest: [Shot, Shot, Shot]; covers: [CoverName, CoverName, CoverName, CoverName] };

/** This week's deploys by project, most first: how many, and the latest three. */
const PROJECTS: Shipped[] = [
  { id: "halo", name: "Halo site", deploys: 14, latest: [{ name: "Night mode", when: "Today" }, { name: "Journal", when: "Tuesday" }, { name: "New home page", when: "Friday" }], covers: ["landing", "dashboard", "type", "motion"] },
  { id: "northwind", name: "Northwind", deploys: 11, latest: [{ name: "Field notes", when: "Today" }, { name: "Brand guide", when: "Wednesday" }, { name: "Seed catalog", when: "Tuesday" }], covers: ["identity", "template", "landing", "system"] },
  { id: "atlas", name: "Atlas portfolio", deploys: 8, latest: [{ name: "Dusk series", when: "Wednesday" }, { name: "Drawings", when: "Tuesday" }, { name: "About Ines", when: "Sunday" }], covers: ["template", "motion", "identity", "type"] },
  { id: "lumen", name: "Lumen docs", deploys: 5, latest: [{ name: "Dark pages", when: "Today" }, { name: "Search", when: "Wednesday" }, { name: "Install guide", when: "Monday" }], covers: ["type", "system", "refresh", "landing"] },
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

export function DashboardMatteBody({ label = "Studio", viewportHeight, pictures, className = "" }: DashboardProps) {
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
  const projects = fix === "live" ? PROJECTS.map((p) => (p.id === FAILED.id ? { ...p, deploys: p.deploys + 1 } : p)) : PROJECTS;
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

        <Deploys label={label} projects={projects} pictures={pictures} />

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

/** Where everything is while a project is open: its place in the list, and how far each place is from the first, in px. */
type Open = { at: number; places: { x: number; y: number }[] };

/** The week's card: the big figure, what it counts, and a cover for each project with its latest three behind it. */
function Deploys({ label, projects, pictures }: { label: string; projects: Shipped[]; pictures: DashboardProps["pictures"] }) {
  const { move, menuIn, menuOut, after } = useMatteMotion();
  const [open, setOpen] = useState<Open | null>(null);
  /* The one that was open last stays over the others until it is back. */
  const [last, setLast] = useState<number | null>(null);
  const [byKey, setByKey] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const covers = useRef<(HTMLButtonElement | null)[]>([]);

  const total = projects.reduce((sum, p) => sum + p.deploys, 0);
  const on = open === null ? null : projects[open.at]!;
  const places = () => [...list.current!.children].map((el) => ({ x: (el as HTMLElement).offsetLeft, y: (el as HTMLElement).offsetTop }));
  const toggle = (at: number | null) => {
    const key = lastInput() === "keyboard";
    setByKey(key);
    if (at === null) return setOpen(null);
    setLast(at);
    setOpen({ at, places: places() });
  };
  const close = () => {
    if (open) covers.current[open.at]?.focus({ preventScroll: true });
    toggle(null);
  };

  /* The places move when the card is resized, so an open project measures them again, and is there at once. */
  useEffect(() => {
    if (!open || !list.current) return;
    let width = list.current.clientWidth;
    const watch = new ResizeObserver(() => {
      if (!list.current || list.current.clientWidth === width) return;
      width = list.current.clientWidth;
      setByKey(true);
      setOpen((was) => was && { ...was, places: places() });
    });
    watch.observe(list.current);
    return () => watch.disconnect();
  }, [open]);

  const go = byKey ? AT_ONCE : move;
  const leave = byKey ? AT_ONCE : menuOut;
  const comeBack = byKey ? AT_ONCE : after(menuIn, LANDING);
  const afterMove = byKey ? AT_ONCE : after(AT_ONCE, MOVED);
  const words = byKey ? AT_ONCE : after(menuIn, LANDING);

  return (
    <div
      role="group"
      aria-label={`${label} deploys this week`}
      className="matter-paper @container rounded-surface"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        close();
      }}
    >
      <div className="grid grid-cols-1 gap-8 p-6 @min-[36rem]:p-8">
        <div className="relative">
          <p className="grid min-w-0 gap-1">
            <span className="text-figure-lg text-[length:var(--matte-figure-lg-size)]! leading-[1.1]! tabular-nums text-fg">
              <QuietNumber value={String(on ? on.deploys : total)} />
            </span>
            <span className="text-body text-fg [overflow-wrap:anywhere]">{on ? `${deploys(on.deploys)} of ${on.name}` : `${deploys(total)} this week`}</span>
            {/* More deploys is the good way here. */}
            <span className="flex items-center gap-1.5 text-small text-fg-muted">
              {on ? null : total > LAST_WEEK ? <ArrowUpIcon size={14} aria-hidden="true" className="shrink-0 text-success-mark" /> : total < LAST_WEEK ? <ArrowDownIcon size={14} aria-hidden="true" className="shrink-0 text-danger-mark" /> : null}
              {on ? "The latest three" : against(total, LAST_WEEK)}
            </span>
          </p>
          {/* Beside the figure, so the words under it have the whole line. */}
          <button
            type="button"
            onClick={close}
            className={"matter-press matter-target absolute end-0 -top-2 min-h-11 cursor-pointer rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " + (on ? "" : "invisible")}
          >
            All projects
          </button>
        </div>

        <ul ref={list} className="relative grid grid-cols-2 gap-x-3 gap-y-5 @min-[36rem]:grid-cols-4 @min-[36rem]:gap-x-4">
          {projects.map((p, i) => {
            const mine = open?.at === i;
            const away = !!open && !mine;
            const to = (place: number) => (mine ? { x: open.places[place]!.x - open.places[i]!.x, y: open.places[place]!.y - open.places[i]!.y } : { x: 0, y: 0 });
            const coverMove = { ...go, opacity: away ? leave : comeBack };
            const shotFade = { opacity: away || open ? AT_ONCE : afterMove };
            const caption = mine ? words : leave;
            return (
              <li key={p.id} inert={away} className={"group/cover relative min-w-0 " + (mine ? "z-2" : last === i ? "z-1" : "")}>
                <motion.div initial={false} animate={{ ...to(0), opacity: away ? 0 : 1 }} transition={coverMove} className="relative z-4">
                  <button
                    ref={(el) => {
                      covers.current[i] = el;
                    }}
                    type="button"
                    aria-expanded={mine}
                    aria-label={`${p.name}, ${p.deploys} ${deploys(p.deploys)}`}
                    onClick={() => toggle(mine ? null : i)}
                    className="block w-full cursor-pointer rounded-control text-start [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                  >
                    <Picture src={pictures?.[p.id]?.[0]} cover={p.covers[0]} />
                    <span className="mt-2.5 block truncate text-body text-fg">{p.name}</span>
                    <span className="block text-small text-fg-muted tabular-nums">
                      <QuietNumber value={String(p.deploys)} /> {deploys(p.deploys)}
                    </span>
                  </button>
                </motion.div>
                <ul aria-label={`Latest of ${p.name}`} aria-hidden={mine ? undefined : true}>
                  {p.latest.map((shot, n) => {
                    const shotMove = { ...(mine && !byKey ? after(go, n * STAGGER) : go), ...shotFade };
                    return (
                      <motion.li
                        key={shot.name}
                        initial={false}
                        animate={{ ...to(n + 1), scale: mine ? 1 : 0.94, opacity: away ? 0 : 1 }}
                        transition={shotMove}
                        style={{ zIndex: 3 - n }}
                        className="pointer-events-none absolute inset-x-0 top-0 origin-[50%_30%]"
                      >
                        {/* Pointed at, a cover lets the first of them show, so you know they are there. */}
                        <span className={"block transition-[translate] duration-(--matte-dur-panel) ease-matter motion-reduce:transition-none " + (n === 0 && !open ? "[@media(hover:hover)]:group-hover/cover:translate-x-3" : "")}>
                          <Picture src={pictures?.[p.id]?.[n + 1]} cover={p.covers[n + 1]!} />
                        </span>
                        <motion.span initial={false} animate={{ opacity: mine ? 1 : 0 }} transition={caption} className="mt-2.5 block">
                          <span className="block truncate text-body text-fg">{shot.name}</span>
                          <span className="block text-small text-fg-muted">{shot.when}</span>
                        </motion.span>
                      </motion.li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** In ms: the pause between two pictures setting out, when they are nearly there, and when they are. */
const STAGGER = 24;
const LANDING = 420;
const MOVED = 700;

/** A deploy's picture: yours, or a drawn cover. The words beside it say what it is, so it has no alt text. */
function Picture({ src, cover }: { src: string | undefined; cover: CoverName }) {
  return (
    <span className="relative block aspect-4/3 overflow-hidden rounded-well bg-surface-2 forced-colors:border">
      {src ? <img src={src} alt="" decoding="async" className="absolute inset-0 size-full object-cover" /> : <ProjectCover name={cover} />}
    </span>
  );
}
