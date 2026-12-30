/**
 * Dashboard, the Device body: the whole screen is one metal plate. Nothing on it is a card.
 *
 * - The title is the largest thing and the four figures come next, side by side with a thin rule between them, two by two
 *   when it is narrow and one to a line in the smallest box.
 * - The chart stands straight on the body: point at a day and its dots fill.
 * - Each deploy says how it went with the mark and the word a plan or a run uses.
 *
 * Replace the data at the top with yours.
 */
import type { DashboardProps } from "@/blocks/dashboard";
import { useId, useState } from "react";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { BarChart } from "@/components/chart";
import { Heading } from "@/components/framed";
import { Pagination } from "@/components/pagination";
import { Stat } from "@/components/stat";
import { Table } from "@/components/table";
import { Tag, type TagStatus } from "@/components/tag";

const DAYS = ["3 Oct", "4 Oct", "5 Oct", "6 Oct", "7 Oct", "8 Oct", "9 Oct", "10 Oct", "11 Oct", "12 Oct", "13 Oct", "14 Oct", "15 Oct", "16 Oct"];
const PER_DAY = [5, 7, 4, 9, 6, 1, 0, 6, 8, 5, 9, 7, 2, 3];

type State = "Ready" | "Building" | "Failed";
type Deploy = { project: string; branch: string; state: State; time: string };
const TONE: Record<State, TagStatus> = { Ready: "success", Building: "info", Failed: "danger" };

const LATEST: Deploy[] = [
  { project: "Halo site", branch: "main", state: "Ready", time: "2 min ago" },
  { project: "Northwind rebrand", branch: "redesign/nav", state: "Building", time: "9 min ago" },
  { project: "Atlas portfolio", branch: "main", state: "Ready", time: "1 hour ago" },
  { project: "Lumen docs", branch: "fix/search", state: "Failed", time: "3 hours ago" },
  { project: "Halden gallery", branch: "main", state: "Ready", time: "yesterday" },
  { project: "Case study template", branch: "content/q4", state: "Ready", time: "2 days ago" },
];
/** Older builds, so the pager has pages to go to. */
const DEPLOYS: Deploy[] = [
  ...LATEST,
  ...Array.from({ length: 18 }, (_, i): Deploy => {
    const { project, branch } = LATEST[(i + 2) % 6]!;
    return { project, branch, state: i === 7 ? "Failed" : "Ready", time: i < 4 ? `${i + 3} days ago` : `${i - 1} weeks ago` };
  }),
];
const PAGE_SIZE = 6;

/** The links in the sidebar. Point them at your own routes. */
const NAV = [
  { label: "Overview", href: "/", current: true },
  { label: "Projects", href: "/projects" },
  { label: "Clients", href: "/clients" },
  { label: "Settings", href: "/settings" },
];

/* One rule between neighbours, whichever way they sit. */
const figures =
  "grid grid-cols-1 gap-y-6 *:min-w-0 @min-[17rem]:grid-cols-2 @min-[17rem]:*:even:border-l @min-[17rem]:*:even:border-line @min-[17rem]:*:even:pl-4 @min-[26rem]:gap-y-8 @min-[26rem]:*:even:pl-6 " +
  "@min-[52rem]:grid-cols-4 @min-[52rem]:*:not-first:border-l @min-[52rem]:*:not-first:border-line @min-[52rem]:*:not-first:pl-6";

export function DashboardDeviceBody({ label = "Studio", viewportHeight }: DashboardProps) {
  const [page, setPage] = useState(1);
  const recent = useId();
  const rows = DEPLOYS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <AppShell
      viewportHeight={viewportHeight}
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
      <div data-body="device" className="@container grid grid-cols-1 gap-12">
        <Heading level={1} className="text-figure text-fg">Overview</Heading>
        <div className="@container">
          <div className={figures}>
            <Stat label="Active projects" value={12} change="Up 2 on last month" />
            <Stat label="Deploys this week" value={38} change="Up 12% on last week" />
            <Stat label="Median build" value={41} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }} change="Down 6 s on last week" />
            <Stat label="Uptime" value={99.98} format={{ style: "unit", unit: "percent", maximumFractionDigits: 2 }} change="Same as last month" />
          </div>
        </div>
        <BarChart label="Deploys per day, last 14 days" labels={DAYS} series={[{ name: "Deploys", values: PER_DAY }]} />
        <section aria-labelledby={recent} className="grid grid-cols-1 gap-4">
          <Heading level={2} id={recent} className="text-h1 text-fg">Recent deploys</Heading>
          <Table
            aria-label={`${label} recent deploys`}
            columns={[
              { id: "project", label: "Project", cell: (d) => d.project },
              { id: "branch", label: "Branch", cell: (d) => d.branch },
              { id: "state", label: "Status", cell: (d) => <Tag status={TONE[d.state]}>{d.state}</Tag> },
              { id: "time", label: "Time", numeric: true, cell: (d) => d.time },
            ]}
            rows={rows.map((d) => ({ ...d, id: `${page}-${d.project}-${d.time}` }))}
          />
          <Pagination label={`${label} deploys`} page={page} pageSize={PAGE_SIZE} total={DEPLOYS.length} onPageChange={setPage} />
        </section>
      </div>
    </AppShell>
  );
}
