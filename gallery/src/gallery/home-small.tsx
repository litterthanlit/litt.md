/**
 * The components wall's small versions: for a part whose own demo is too tall or too wide for a box, the real component
 * with less in it. One thing in each. None spends the accent. It loads with the first of them, apart from the home page.
 */
import { useState, type ReactNode } from "react";
import { Accordion } from "@/components/accordion";
import { AppShell, SidebarLink, SidebarNav } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Checkpoints } from "@/components/checkpoints";
import { CohortGrid } from "@/components/cohort-grid";
import { Details, DetailsItem } from "@/components/details";
import { FileChanges } from "@/components/file-changes";
import { Form } from "@/components/form";
import { Header } from "@/components/header";
import { TextField } from "@/components/input";
import { Kbd } from "@/components/kbd";
import { Legend } from "@/components/legend";
import { List } from "@/components/list";
import { Message, MessageText } from "@/components/message";
import { ParallelAgents } from "@/components/parallel-agents";
import { Price } from "@/components/price";
import { ProductCard } from "@/components/product-card";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/resizable";
import { RuleBuilder } from "@/components/rule-builder";
import { Sparkline } from "@/components/sparkline";
import { Table } from "@/components/table";
import { TimeScrubber } from "@/components/time-scrubber";
import { TESTER } from "./crew-task";
import { eur, PLATES, PRODUCTS, PrintCover } from "./shop";

const PRINT = PRODUCTS[0]!;

/** A framed window on a part that draws to its own edges, no wider than the class says. */
function Narrow({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className="grid w-full justify-items-center">
      <div className={"w-full overflow-hidden rounded-surface border border-line " + className}>{children}</div>
    </div>
  );
}

const SMALL: Record<string, () => ReactNode> = {
  accordion: () => (
    <Accordion
      className="w-full"
      items={[
        { id: "start", title: "How does it start?", content: "With a short call." },
        { id: "copy", title: "Who writes the copy?", content: "We do, with you." },
        { id: "edit", title: "Can we edit it?", content: "Yes, every page." },
      ]}
    />
  ),
  "app-shell": () => (
    <Narrow className="max-w-60">
      <AppShell
        mainLandmark={false}
        viewportHeight="12rem"
        menuLabel="Open the studio's pages"
        wordmark={<span>Halo</span>}
        nav={
          <SidebarNav label="Studio">
            <SidebarLink href="#app-shell" current onClick={(e) => e.preventDefault()}>Overview</SidebarLink>
            <SidebarLink href="#app-shell" onClick={(e) => e.preventDefault()}>Projects</SidebarLink>
            <SidebarLink href="#app-shell" onClick={(e) => e.preventDefault()}>Settings</SidebarLink>
          </SidebarNav>
        }
      >
        {null}
      </AppShell>
    </Narrow>
  ),
  checkpoints: () => (
    <Checkpoints
      className="w-full"
      label="Fix checkout retry"
      checkpoints={[
        { id: "c1", kind: "edit", target: "checkout/pay.tsx", added: 12, removed: 3 },
        { id: "c2", kind: "run", target: "pnpm test", added: 0, removed: 0 },
      ]}
    />
  ),
  "cohort-grid": () => (
    <CohortGrid
      className="w-full"
      label="Weekly return"
      periods={["Week 0", "Week 1"]}
      average={false}
      cohorts={[
        { label: "7 Sep", size: 455, values: [100, 55] },
        { label: "14 Sep", size: 501, values: [100, 63] },
        { label: "21 Sep", size: 476, values: [100, 60] },
      ]}
    />
  ),
  details: () => (
    <Details title="Deployment" className="w-full">
      <DetailsItem label="Domain">halo.studio</DetailsItem>
      <DetailsItem label="Region">fra1</DetailsItem>
    </Details>
  ),
  "file-changes": () => (
    <FileChanges
      className="w-full"
      summary={false}
      changes={[
        { id: "fonts", path: "src/fonts.css", kind: "modified", added: 2, removed: 2 },
        { id: "test", path: "src/fonts.test.ts", kind: "added", added: 12, removed: 0 },
      ]}
    />
  ),
  form: () => (
    <Form aria-label="Newsletter" onSubmit={() => "Subscribed."} className="w-full">
      <TextField name="email" type="email" label="Email" defaultValue="ines@halo.studio" autoComplete="off" />
      <Button type="submit">Subscribe</Button>
    </Form>
  ),
  header: () => (
    <div className="w-full overflow-hidden rounded-surface border border-line">
      <Header
        navLabel="Studio pages"
        menuLabel="Studio menu"
        wordmark={<span>Halo</span>}
        links={[
          { label: "Work", href: "#header" },
          { label: "Studio", href: "#header" },
        ]}
        onNavigate={() => {}}
        renderLink={(l, props) => <a href={l.href} {...props} onClick={(e) => e.preventDefault()} />}
        actions={<Button size="sm">Contact</Button>}
      />
    </div>
  ),
  kbd: () => (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <span className="flex gap-1">
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </span>
      <Kbd>esc</Kbd>
      <Kbd>↵</Kbd>
    </div>
  ),
  legend: () => <Legend label="Activity" items={[{ name: "Builds" }, { name: "Deploys" }, { name: "Previews" }]} />,
  list: () => (
    <List
      label="Recent projects"
      className="max-w-72"
      items={[
        { id: "halo", title: "Halo site", line: "Halo · Live", value: "10 Oct" },
        { id: "nord", title: "Atelier Nord", line: "Nord · Review", value: "09 Oct" },
        { id: "grotta", title: "Grotta Type", line: "Grotta · Draft", value: "02 Oct" },
      ]}
    />
  ),
  message: () => (
    <div className="grid w-full gap-4">
      <Message from="user">
        <MessageText>Why did the build fail?</MessageText>
      </Message>
      <Message>
        <MessageText>One image is too large.</MessageText>
      </Message>
    </div>
  ),
  "parallel-agents": () => (
    <ParallelAgents
      className="w-full"
      agents={[
        { ...TESTER, state: "working", line: "Running tests" },
      ]}
    />
  ),
  price: () => <Price price={eur(108)} compareAt={eur(145)} saving className="text-h3" />,
  "product-card": () => (
    <div className="grid w-full justify-items-center">
      <ProductCard
        as="div"
        className="w-full max-w-36"
        ratio="1/1"
        product={PRINT}
        href="#product-card"
        cover={<PrintCover plate={PLATES[PRINT.id]!} frame="Natural oak" />}
      />
    </div>
  ),
  resizable: () => (
    <div className="h-40 w-full overflow-hidden rounded-surface border border-line">
      <ResizablePanelGroup className="h-full">
        <ResizablePanel defaultSize={40} minSize={25}>
          <p className="p-3 text-small text-fg-muted">Files</p>
        </ResizablePanel>
        <ResizableHandle label="Resize files" />
        <ResizablePanel>
          <p className="p-3 text-small text-fg">Preview</p>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
  "rule-builder": () => (
    <RuleBuilder
      label="Who sees the offer"
      fields={[{ id: "plan", label: "Plan", type: "choice", options: [{ value: "team", label: "Team" }, { value: "solo", label: "Solo" }] }]}
      defaultValue={{ kind: "group", id: "root", join: "and", children: [{ kind: "condition", id: "plan", field: "plan", operator: "is", value: "team", locked: true }] }}
    />
  ),
  sparkline: () => (
    <Sparkline className="w-full max-w-56" label="Deploys, last 14 days" height={72} values={[4, 6, 3, 7, 5, 6, 8, 5, 9, 7, 6, 10, 8, 11]} />
  ),
  table: () => (
    <Table
      aria-label="Sites"
      className="w-full"
      columns={[
        { id: "site", label: "Site" },
        { id: "state", label: "Status" },
      ]}
      rows={[
        { id: "halo", site: "Halo", state: "Ready" },
        { id: "nord", site: "Atelier Nord", state: "Building" },
        { id: "grotta", site: "Grotta Type", state: "Ready" },
      ]}
    />
  ),
  "time-scrubber": () => <Scrubber />,
};

function Scrubber() {
  const [at, setAt] = useState(31);
  return (
    <TimeScrubber
      className="w-full"
      label="Replay"
      max={48}
      value={at}
      onValueChange={setAt}
      formatValue={(s) => `+${s}s`}
      marks={[{ at: 31, label: "Build failed", tone: "danger" }]}
    />
  );
}

export default function Small({ id }: { id: string }) {
  return SMALL[id]!();
}
