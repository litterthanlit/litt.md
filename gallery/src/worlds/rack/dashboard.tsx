/**
 * Dashboard, the Rack body: a black side panel, one large title, four plain figures, and the deploys as a wall of tiles.
 *
 * - No cards. The title and the figures stand straight on the panel, with the air doing the separating.
 * - One tile is one deploy, stacked by day, a hue for each project. The same hue stands before the project's name in the
 *   list under it.
 * - In that list a build under way has come apart into four tiles that change places, a finished one is a solid tile, and
 *   a failed one is red. The word beside it says the same.
 *
 * Replace the data at the top with yours.
 */
import { useId, useState } from "react";
import type { DashboardProps } from "@/blocks/dashboard";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Heading } from "@/components/framed";
import { Legend } from "@/components/legend";
import { Pagination } from "@/components/pagination";
import { DATA_TILE, Tile, TileQuad, useTileBeat } from "@/motion/tiles";

const DAYS = ["3 Oct", "4 Oct", "5 Oct", "6 Oct", "7 Oct", "8 Oct", "9 Oct", "10 Oct", "11 Oct", "12 Oct", "13 Oct", "14 Oct", "15 Oct", "16 Oct"];

/** The deploys per day of each project. Each keeps one hue wherever it shows. */
const PROJECTS = [
  { name: "Halo site", values: [2, 3, 1, 4, 2, 1, 0, 3, 3, 2, 4, 3, 1, 1], hue: "blue" },
  { name: "Northwind", values: [1, 2, 2, 2, 2, 0, 0, 1, 2, 1, 2, 2, 1, 1], hue: "rose" },
  { name: "Atlas", values: [1, 1, 1, 2, 1, 0, 0, 1, 2, 1, 2, 1, 0, 1], hue: "teal" },
  { name: "Lumen docs", values: [1, 1, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0], hue: "amber" },
] as const;
/** Each day as its deploys from the ground up, by the place of their project. */
const WALL = DAYS.map((_, d) => PROJECTS.flatMap((p, k) => Array.from({ length: p.values[d]! }, () => k)));
const TALLEST = Math.max(...WALL.map((day) => day.length));

type State = "Ready" | "Building" | "Failed";
type Deploy = { project: (typeof PROJECTS)[number]["name"]; branch: string; state: State; time: string };
const LATEST: Deploy[] = [
  { project: "Halo site", branch: "main", state: "Ready", time: "2 min ago" },
  { project: "Northwind", branch: "redesign/nav", state: "Building", time: "9 min ago" },
  { project: "Atlas", branch: "main", state: "Ready", time: "1 hour ago" },
  { project: "Lumen docs", branch: "fix/search", state: "Failed", time: "3 hours ago" },
];
/** Older builds, so the pager has pages to go to. */
const DEPLOYS: Deploy[] = [
  ...LATEST,
  ...Array.from({ length: 16 }, (_, i): Deploy => {
    const { project, branch } = LATEST[(i + 2) % 4]!;
    return { project, branch, state: i === 6 ? "Failed" : "Ready", time: i < 1 ? "yesterday" : `${i + 1} days ago` };
  }),
];
const PAGE_SIZE = 4;

const FIGURES = [
  { figure: "12", says: "Active projects" },
  { figure: "38", says: "Deploys this week" },
  { figure: "41 s", says: "Median build" },
  { figure: "99.98%", says: "Uptime" },
];

/** The links in the sidebar. Point them at your own routes. */
const NAV = [
  { label: "Overview", href: "/", current: true },
  { label: "Projects", href: "/projects" },
  { label: "Clients", href: "/clients" },
  { label: "Settings", href: "/settings" },
];

/**
 * The deploys, one tile each. Point at a day, or walk them with the arrow keys, and the number and the sentence over the
 * wall are that day's; the other days go quiet. It is a slider of days to a screen reader, which says each day's count.
 */
function DeployWall({ titleId }: { titleId: string }) {
  const [day, setDay] = useState<number | null>(null);
  const at = day ?? DAYS.length - 1;
  const total = WALL.reduce((n, d) => n + d.length, 0);
  const split = (d: number) => PROJECTS.filter((p) => p.values[d]).map((p) => `${p.name} ${p.values[d]}`).join(", ") || "Nobody deployed";
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid gap-1">
        <Heading level={2} id={titleId} className="sr-only">Deploys per day</Heading>
        <p className="flex items-baseline gap-3">
          <span className="text-figure tabular-nums text-fg">{day === null ? total : WALL[day]!.length}</span>
          {day !== null && <span className="text-body text-fg-muted">{DAYS[day]}</span>}
        </p>
        <p className="text-small text-fg-muted">{day === null ? "Deploys in the last 14 days, one tile each" : split(day)}</p>
      </div>
      <div>
        <div className="relative grid gap-x-0.5 has-focus-visible:outline-(length:--focus-width) has-focus-visible:outline-offset-4 has-focus-visible:outline-focus" style={{ gridTemplateColumns: `repeat(${DAYS.length}, minmax(0, 1fr))` }} onPointerLeave={() => setDay(null)}>
          {WALL.map((deploys, d) => (
            <span key={d} aria-hidden="true" className="flex flex-col-reverse" style={{ aspectRatio: `1 / ${TALLEST}` }} onPointerEnter={() => setDay(d)}>
              {deploys.map((k, i) => (
                <Tile key={i} hue={DATA_TILE[PROJECTS[k]!.hue][0]} className={"aspect-square w-full shrink-0 border-b-2 border-surface-1 forced-colors:border " + (day === null || day === d ? "" : "opacity-20")} />
              ))}
            </span>
          ))}
          <input
            type="range"
            min={0}
            max={DAYS.length - 1}
            value={at}
            aria-labelledby={titleId}
            aria-valuetext={`${DAYS[at]}, ${WALL[at]!.length} deploys. ${split(at)}`}
            className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
            onChange={(e) => setDay(Number(e.target.value))}
            onFocus={(e) => e.target.matches(":focus-visible") && setDay(at)}
            onBlur={() => setDay(null)}
          />
        </div>
        <p aria-hidden="true" className="mt-0.5 flex justify-between border-t-2 border-fg pt-2 text-small tabular-nums text-fg-muted">
          <span>{DAYS[0]}</span>
          <span>{DAYS[DAYS.length - 1]}</span>
        </p>
      </div>
    </div>
  );
}

export function DashboardRackBody({ label = "Studio", viewportHeight }: DashboardProps) {
  const chartId = useId(), listId = useId();
  const [page, setPage] = useState(1);
  const rows = DEPLOYS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const beat = useTileBeat(rows.some((d) => d.state === "Building"));
  return (
    <AppShell
      viewportHeight={viewportHeight}
      className="bg-surface-1"
      wordmark={<a href="/">matterui.dev</a>}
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
      <div data-body="rack" className="@container grid grid-cols-1 gap-12">
        <Heading level={1} className="text-figure-lg leading-none text-fg">Overview</Heading>

        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(7.5rem,34%)),1fr))] gap-x-6 gap-y-8 @min-[42rem]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(7.5rem,20%)),1fr))]">
          {FIGURES.map((f) => (
            <div key={f.says} className="flex min-w-0 flex-col-reverse">
              <dt className="text-small text-fg-muted">{f.says}</dt>
              <dd className="m-0 text-figure tabular-nums text-fg">{f.figure}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby={chartId} className="grid grid-cols-1 gap-5">
          <DeployWall titleId={chartId} />
          <Legend label="Projects" items={PROJECTS.map((p) => ({ name: p.name, hue: p.hue }))} />
        </section>

        <section aria-labelledby={listId} className="grid grid-cols-1 gap-3">
          <Heading level={2} id={listId} className="text-h3 text-fg">Recent deploys</Heading>
          <ul className="m-0 list-none p-0">
            {rows.map((d, i) => (
              <li key={`${page}-${i}`} className="grid min-h-16 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-4 border-t border-line text-small @min-[32rem]:grid-cols-[2.25rem_minmax(0,1fr)_5rem_6.5rem]">
                <TileQuad hue={d.state === "Failed" ? "red" : DATA_TILE[PROJECTS.find((p) => p.name === d.project)!.hue][0]} open={d.state === "Building"} beat={beat} className="size-9 forced-colors:border" />
                <span className="grid min-w-0">
                  <span className="truncate font-title text-fg">{d.project}</span>
                  <span className="truncate text-fg-muted">{d.branch}</span>
                </span>
                <span className="text-fg">{d.state}</span>
                <span className="hidden text-end text-fg-muted tabular-nums @min-[32rem]:block">{d.time}</span>
              </li>
            ))}
          </ul>
          <Pagination label={`${label} deploys`} page={page} pageSize={PAGE_SIZE} total={DEPLOYS.length} onPageChange={setPage} />
        </section>
      </div>
    </AppShell>
  );
}
