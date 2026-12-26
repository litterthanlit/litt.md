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
import { Composer, ModelPicker } from "@/components/composer";
import { ClaudeLogo } from "@/components/model-logos";
import { Details, DetailsItem } from "@/components/details";
import { FileChanges } from "@/components/file-changes";
import { Form } from "@/components/form";
import { Funnel } from "@/components/funnel";
import { Header } from "@/components/header";
import { TextField } from "@/components/input";
import { Kbd } from "@/components/kbd";
import { Legend } from "@/components/legend";
import { List } from "@/components/list";
import { LogView } from "@/components/log-view";
import { Message, MessageText } from "@/components/message";
import { ParallelAgents } from "@/components/parallel-agents";
import { Price } from "@/components/price";
import { ProductCard } from "@/components/product-card";
import { RangeChart, type RangeChartBar } from "@/components/range-chart";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/resizable";
import { RuleBuilder } from "@/components/rule-builder";
import { ScrollArea } from "@/components/scroll-area";
import { Sparkline } from "@/components/sparkline";
import { Table } from "@/components/table";
import { Thinking } from "@/components/thinking";
import { TimeScrubber } from "@/components/time-scrubber";
import { Tree } from "@/components/tree";
import { useMaterial } from "@/motion";
import { useDemoHref } from "./kit";
import { navigate, routeFromHref } from "./route";
import { APPLE } from "./search-keys";
import { TESTER } from "./crew-task";
import { BLUE_HOUR } from "./plates";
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

/* Twelve weeks of visitors, with a launch in the fifth. */
const WEEKS: RangeChartBar[] = [820, 870, 910, 890, 2400, 1900, 1500, 1320, 1240, 1280, 1350, 1410].map((value, i) => ({ label: `Week ${i + 1}`, value }));

const SMALL: Record<string, (here: string) => ReactNode> = {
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
  "app-shell": (here) => (
    <Narrow className="max-w-60">
      <AppShell
        mainLandmark={false}
        viewportHeight="12rem"
        menuLabel="Open the studio's pages"
        wordmark={<span>Halo</span>}
        nav={
          <SidebarNav label="Studio">
            <SidebarLink href={here} current>Overview</SidebarLink>
            <SidebarLink href={here}>Projects</SidebarLink>
            <SidebarLink href={here}>Settings</SidebarLink>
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
  "cohort-grid": () => <Cohorts />,
  /* An empty draft, so Send rests: a wall spends its one accent elsewhere. */
  composer: () => (
    <Composer
      className="w-full"
      placeholder="Ask anything"
      onFiles={() => {}}
      voice={{ listening: false, onStart: () => {}, onDone: () => {}, onCancel: () => {} }}
      tools={<ModelPicker models={[{ name: "Claude Opus 5.6", short: "Opus 5.6", logo: <ClaudeLogo /> }]} value="Claude Opus 5.6" onValueChange={() => {}} />}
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
  header: (here) => (
    <div className="w-full overflow-hidden rounded-surface border border-line">
      <Header
        navLabel="Studio pages"
        menuLabel="Studio menu"
        wordmark={<span>Halo</span>}
        links={[
          { label: "Work", href: here },
          { label: "Studio", href: here },
        ]}
        onNavigate={(l) => navigate(routeFromHref(l.href)!)}
        actions={<Button size="sm">Contact</Button>}
      />
    </div>
  ),
  funnel: () => (
    <Funnel
      className="w-full"
      label="Store, this month"
      steps={[
        { label: "Visited", value: 18240 },
        { label: "Signed up", value: 6930 },
        { label: "Paid", value: 748 },
      ]}
    />
  ),
  "range-chart": () => <RangeChart className="w-full" label="Visitors" unit="visitors" bars={WEEKS} defaultValue={[4, 7]} height={36} />,
  kbd: () => (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <span className="flex gap-1">
        <Kbd>{APPLE ? "⌘" : "Ctrl"}</Kbd>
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
      {/* Words given straight to the turn are its bubble; a MessageText would sit above one. */}
      <Message from="user">Why did the build fail?</Message>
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
  "product-card": (here) => (
    <div className="grid w-full justify-items-center">
      <ProductCard
        as="div"
        className="w-full max-w-36"
        ratio="1/1"
        product={PRINT}
        href={here}
        cover={<PrintCover plate={PLATES[PRINT.id]!} frame="Natural oak" />}
      />
    </div>
  ),
  resizable: () => (
    <div className="matter-paper h-40 w-full overflow-hidden rounded-surface border border-line bg-surface-1">
      <ResizablePanelGroup className="h-full">
        <ResizablePanel defaultSize={40} minSize={25}>
          <ul className="grid gap-2 p-3 text-small text-fg-muted">
            <li className="text-fg">Blue hour</li>
            <li>Red sun</li>
            <li>Sprig</li>
          </ul>
        </ResizablePanel>
        <ResizableHandle label="Resize the picture list" />
        <ResizablePanel>
          <img src={BLUE_HOUR.src} srcSet={BLUE_HOUR.srcSet} sizes="12rem" alt={BLUE_HOUR.alt} loading="lazy" decoding="async" className="size-full object-cover" />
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
  "log-view": () => (
    <LogView
      className="w-full"
      label="Build log"
      lineNumbers={false}
      height="auto"
      lines={[
        { time: "12:04", text: "Installing packages" },
        { time: "12:05", level: "warn", text: "og.png is large" },
        { time: "12:06", level: "success", text: "Built in 31s" },
      ]}
    />
  ),
  "scroll-area": () => (
    <div className="matter-raised w-full max-w-56 overflow-hidden rounded-surface">
      <ScrollArea label="Deploy steps" className="h-31">
        <ol className="grid gap-2 p-4 text-small text-fg">
          {["Cloned halo-site", "Installed packages", "Built 24 pages", "Uploaded 61 files", "Assigned halo.studio", "Live"].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </ScrollArea>
    </div>
  ),
  shopify: (here) => (
    <div className="grid w-full justify-items-center">
      <ProductCard
        as="div"
        className="w-full max-w-36"
        ratio="1/1"
        product={PRODUCTS[1]!}
        href={here}
        cover={<PrintCover plate={PLATES[PRODUCTS[1]!.id]!} frame="Natural oak" />}
      />
    </div>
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
  thinking: () => <Thought />,
  "time-scrubber": () => <Scrubber />,
  tree: () => (
    <Tree
      label="Project files"
      className="w-full max-w-56"
      defaultExpanded={["src"]}
      defaultSelected="tree"
      items={[
        {
          id: "src",
          label: "src",
          children: [
            { id: "main", label: "main.tsx" },
            { id: "tree", label: "tree.tsx" },
          ],
        },
        { id: "pack", label: "package.json" },
      ]}
    />
  ),
};

/* The grid in the hue its page's lead draws: none where the world has a ramp or an ink of its own. */
function Cohorts() {
  const world = useMaterial();
  return (
    <CohortGrid
      className="w-full"
      label="Weekly return"
      hue={world === "flat" || world === "device" ? undefined : "teal"}
      periods={["Week 0", "Week 1"]}
      average={false}
      cohorts={[
        { label: "7 Sep", size: 455, values: [100, 55] },
        { label: "14 Sep", size: 501, values: [100, 63] },
        { label: "21 Sep", size: 476, values: [100, 60] },
      ]}
    />
  );
}

/* Open, so the reasoning shows, and still the reader's to fold. */
function Thought() {
  const [open, setOpen] = useState(true);
  return (
    <Thinking className="w-full" open={open} onOpenChange={setOpen}>
      <p>The build stops at the image step. One picture is too large to resize.</p>
    </Thinking>
  );
}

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
  return SMALL[id]!(useDemoHref(id));
}
