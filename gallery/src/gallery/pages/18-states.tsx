import { useEffect, useState } from "react";
import { Button, Spinner } from "@/components/button";
import { ArrowUpRightIcon } from "@/components/icons";
import { CopyIcon } from "@/components/icons";
import { List, ProjectGrid, projectItem, type Project } from "@/components/list";
import { Empty, ErrorState, Loading, Skeleton } from "@/components/states";
import { Tag } from "@/components/tag";
import { PROJECTS } from "../fixtures";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "states",
  title: "Empty and loading states",
  lede: "Empty, loading and failed, designed too.",
  order: 8.01, group: "Feedback",
  verbs: ["watch"],
  summary:
    "What a view says when it has nothing yet, is waiting or has failed. Empty offers one action, a skeleton keeps the content's exact size, and an error says how to retry. The states are static, so only the list's own entrance and the retry button move.",
  summaryByWorld: {
    device: "What a view says when it has nothing yet, is waiting or has failed. Empty offers one action, a skeleton keeps the content's exact size, and an error says how to retry. The states are still, but for the light over the dots while something loads.",
  },
  tiers: ["instant", "expressive"],
};

export const docs: PageDocs = {
  components: ["states"],
  exports: ["Empty", "Skeleton", "Loading", "ErrorState"],
  usage: `import { Button } from "@/components/button";
import { Empty, ErrorState, Loading, Skeleton } from "@/components/states";

// Empty: what will appear here, and the one action that makes it appear.
<Empty title="No projects yet." action={<Button variant="primary">Import from Framer</Button>}>
  Each site you import is listed here.
</Empty>

// Loading: blocks at the real content's size, grouped and named for screen readers.
<Loading label="Loading projects" className="grid gap-2">
  <Skeleton text="body" className="w-48" />
  <Skeleton text="small" className="w-32" />
  <Skeleton className="aspect-[8/5]" />
  <Skeleton className="h-6 w-16" />
</Loading>

// Error: what went wrong, how to fix it, and the retry.
<ErrorState title="The deploy to atelier-nord.com failed." action={<Button onClick={() => console.log("retry")}>Retry deploy</Button>}>
  The build ran out of memory. Make the images smaller, then retry.
</ErrorState>`,
  use: [
    "A list, a table or a panel has nothing in it yet. Use Empty, and give the one action that fills it.",
    "When a name is enough to make the thing, use Add row instead: the list starts with its own first row.",
    "Content takes a moment to arrive and you know its shape. Draw Skeleton blocks at the real sizes, so nothing jumps when it lands.",
    "Something failed and the person can do something about it. Use ErrorState with the fix or the retry.",
    "An empty or error state appears in answer to something, such as a filter or a retry. Pass role=\"status\" to Empty so it is announced.",
  ],
  skip: [
    "One button is waiting on its own action. Use the loading prop on Button, which keeps its width.",
    "You are telling someone what just happened and moving on. Use Toast.",
    "One field is wrong. Put the error under the field, as TextField does.",
    "You do not know the content's shape. A skeleton that guesses is wrong, so show a Spinner and a line of text instead.",
    "The wait is too short to notice. Show nothing, because a skeleton that flashes is worse than a blank moment.",
  ],
  keyboard: [[["Tab"], "Moves to the action, as it does for any button. The text, the icon and the skeleton blocks take no focus."]],
  a11y: [
    "Loading is a role=\"status\" whose only text is its label, so a screen reader says \"Loading projects\" once and not a row of empty boxes. Skeleton blocks are hidden from screen readers.",
    "Remove the Loading group when the content arrives. Focus is not moved, so keep it where it was.",
    "ErrorState is a role=\"alert\", so it is announced as soon as it appears. Pass role=\"status\" when the news is not urgent. The icon is hidden from screen readers, and the words say it failed, so color is never the message.",
    "Empty is not announced by itself. When it appears in answer to a filter or a search, pass role=\"status\", as ProjectsEmpty does.",
    "The text reaches 4.5:1 on the surface-2 panel in light and dark. The skeleton blocks carry no information, so their faint fill needs no contrast.",
    "Write the action's label as what it does: \"Retry deploy\", not \"Retry\" or \"OK\". It is a Button, so it is 44px tall by default.",
    "Nothing in these components moves, so there is nothing to reduce under reduced motion.",
  ],
  a11yByWorld: {
    device: [
      "Loading is a role=\"status\" whose only text is its label, so a screen reader says \"Loading projects\" once and not a row of empty boxes. Skeleton blocks are hidden from screen readers.",
      "Remove the Loading group when the content arrives. Focus is not moved, so keep it where it was.",
      "ErrorState is a role=\"alert\", so it is announced as soon as it appears. Pass role=\"status\" when the news is not urgent. The icon is hidden from screen readers, and the words say it failed, so color is never the message.",
      "Empty is not announced by itself. When it appears in answer to a filter or a search, pass role=\"status\", as ProjectsEmpty does.",
      "The text reaches 4.5:1 on the body in light and dark. The skeleton blocks carry no information, so their faint fill needs no contrast.",
      "Write the action's label as what it does: \"Retry deploy\", not \"Retry\" or \"OK\". It is a Button, so it is 44px tall by default.",
      "Nothing in these components moves, except the light over a loading skeleton, which reduced motion removes.",
    ],
    flat: [
      "Loading is a role=\"status\" whose only text is its label, so a screen reader says \"Loading projects\" once and not a row of empty boxes. Skeleton blocks are hidden from screen readers.",
      "Remove the Loading group when the content arrives. Focus is not moved, so keep it where it was.",
      "ErrorState is a role=\"alert\", so it is announced as soon as it appears. Pass role=\"status\" when the news is not urgent. The icon is hidden from screen readers, and the words say it failed, so color is never the message.",
      "Empty is not announced by itself. When it appears in answer to a filter or a search, pass role=\"status\", as ProjectsEmpty does.",
      "The text reaches 4.5:1 on the paper panel in light and dark. The skeleton blocks carry no information, so their faint fill needs no contrast.",
      "Write the action's label as what it does: \"Retry deploy\", not \"Retry\" or \"OK\". It is a Button, so it is 44px tall by default.",
      "Nothing in these components moves, so there is nothing to reduce under reduced motion.",
    ],
  },
};

/* ---------------------------------------------------------------- empty */

/** What an import brings into the empty list. */
const FIRST: Project = {
  id: "portfolio-rebuild",
  name: "Portfolio rebuild",
  client: "Ines Ortega",
  deploy: "No deploy yet",
  status: "draft",
  updated: "2026-10-11",
  description: "A quieter case-study layout.",
  tags: ["Framer", "Site"],
  cover: "blank",
};

function FirstProject() {
  const [started, setStarted] = useState(false);
  return (
    <section aria-label="Projects" className="grid grid-cols-[minmax(0,1fr)] content-start">
      {started ? (
        <List label="Projects" items={[projectItem(FIRST)]} />
      ) : (
        <Empty
          title="No projects yet."
          action={
            <Button variant="primary" className="h-auto min-h-control-md max-w-full whitespace-normal py-2" onClick={() => setStarted(true)}>
              Import from Framer
            </Button>
          }
        >
          Each site you import is listed here.
        </Empty>
      )}
    </section>
  );
}

function DeploysCard() {
  return (
    <section aria-label="Deploys" className="matter-raised grid content-start self-start rounded-surface">
      <h3 className="border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent px-6 py-4 text-small text-fg">Deploys</h3>
      <div className="p-6">
        <Empty bare title="No deploys yet." action={<Button className="h-auto min-h-control-md max-w-full whitespace-normal py-2">Open in Framer
<ArrowUpRightIcon />
</Button>}>
          Publish from Framer and each deploy is listed here.
        </Empty>
      </div>
    </section>
  );
}

function EmptyDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <FirstProject />
    </div>
  );
}

function CardEmptyDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <DeploysCard />
    </div>
  );
}

/* -------------------------------------------------------------- loading */

const LIST_BOX = "w-full max-w-3xl";
const SAMPLE = PROJECTS.slice(0, 5);

/** One row at List's size: 56px tall, 16px sides, the title and a grey line under it, a grey value at the end. */
function RowSkeleton() {
  return (
    <div className="flex h-14 items-center gap-4 px-4">
      <div className="grid min-w-0 flex-1 gap-1">
        <Skeleton text="body" className="w-3/5 max-w-60" />
        <Skeleton text="caption" className="w-2/5 max-w-40" />
      </div>
      <div className="hidden w-14 shrink-0 sm:block">
        <Skeleton text="caption" />
      </div>
    </div>
  );
}

function LoadingListDemo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="grid w-full min-w-0 max-w-3xl gap-6">
      <div>
        <Button size="sm" disabled={loaded} onClick={() => setLoaded(true)}>
          Load projects
        </Button>
      </div>
      {loaded ? (
        <List label="Projects" items={SAMPLE.map(projectItem)} />
      ) : (
        <Loading label="Loading projects" className={LIST_BOX}>
          {SAMPLE.map((p) => (
            <RowSkeleton key={p.id} />
          ))}
        </Loading>
      )}
    </div>
  );
}

/** One card at ProjectCard's size: a cover at 8 to 5, a name and a line of text, and two tags. */
function CardSkeleton() {
  return (
    <div data-depth-surface="paper" className="matter-raised flex h-full flex-col rounded-surface p-1">
      <Skeleton radius="cover" className="aspect-[8/5] shrink-0" />
      <div className="grid gap-1 px-3 pt-4">
        <Skeleton text="body" className="w-3/5" />
        <Skeleton text="small" className="w-4/5" />
      </div>
      <div className="mt-auto flex flex-wrap gap-2 px-3 pt-4 pb-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-14" />
      </div>
    </div>
  );
}

const GRID_SAMPLE = PROJECTS.slice(0, 6);

function LoadingCardsDemo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="grid w-full min-w-0 gap-6">
      <div>
        <Button size="sm" disabled={loaded} onClick={() => setLoaded(true)}>
          Load projects
        </Button>
      </div>
      {loaded ? (
        <ProjectGrid projects={GRID_SAMPLE} filter="all" />
      ) : (
        <Loading label="Loading projects" className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
          {GRID_SAMPLE.map((p) => (
            <CardSkeleton key={p.id} />
          ))}
        </Loading>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- error */

/** The retry button leaves with the error, so the status that takes its place takes its focus. */
const keepFocus = (el: HTMLDivElement | null) => {
  if (el && document.activeElement === document.body) el.focus({ preventScroll: true });
};

function DeployFailed() {
  const [phase, setPhase] = useState<"failed" | "retrying" | "live">("failed");
  useEffect(() => {
    if (phase !== "retrying") return;
    const t = setTimeout(() => setPhase("live"), 1600);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "failed") {
    return (
      <ErrorState
        title="The deploy to atelier-nord.com failed."
        action={<Button onClick={() => setPhase("retrying")}>Retry deploy</Button>}
      >
        The build ran out of memory while it optimized images. Make the images in /assets smaller, then retry.
      </ErrorState>
    );
  }
  // The retry hands over to a status line in the same panel. A Button's loading look would vanish on this surface-2 fill.
  return (
    <div
      ref={keepFocus}
      tabIndex={-1}
      role="status"
      data-depth-surface="paper"
      className="focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus flex flex-wrap items-center gap-3 rounded-surface bg-surface-2 p-8 shadow-[inset_0_0_0_1px_var(--line)] matter-paper in-[[data-material=matte]]:bg-surface-1 in-[[data-material=matte]]:shadow-none in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:shadow-none"
    >
      {phase === "retrying" ? (
        <>
          <span className="text-fg-subtle">
            <Spinner />
          </span>
          <p className="text-body text-fg-muted">Retrying the deploy to atelier-nord.com</p>
        </>
      ) : (
        <>
          <Tag status="success">Live</Tag>
          <p className="text-body text-fg-muted">atelier-nord.com deployed just now.</p>
        </>
      )}
    </div>
  );
}

function SyncFailed() {
  const [trying, setTrying] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!trying) return;
    const t = setTimeout(() => {
      setTrying(false);
      setTries((n) => n + 1);
    }, 1200);
    return () => clearTimeout(t);
  }, [trying]);

  return (
    <section aria-label="Framer sync" data-depth-surface="paper" className="matter-raised grid rounded-surface">
      <div data-depth-divider="" className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line in-[[data-material=matte]]:border-transparent px-6 py-4">
        <h3 className="text-small text-fg">Framer sync</h3>
        <p className="text-caption text-fg-subtle">Last synced 12 min ago</p>
      </div>
      <div className="p-6">
        <ErrorState
          bare
          title={tries ? "Framer still did not answer." : "Framer did not answer."}
          action={
            <Button size="sm" pending={trying} onClick={() => setTrying(true)}>
              Try again
            </Button>
          }
        >
          Your changes are saved here, and they sync once Framer is back. You can keep working, or try again now.
        </ErrorState>
      </div>
    </section>
  );
}

function ErrorDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl grid-cols-[minmax(0,1fr)] gap-8">
      <DeployFailed />
      <SyncFailed />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the library's mixes and exports, empty, loading and failed ---------- */

const MIXES: Project[] = [
  { id: "mix-take-04", name: "Mix · take_04", client: "Scene 12", deploy: "Exported 2 days ago", status: "review", updated: "2026-10-10", description: "02M 14S 06F at 48 kHz · 24 bit.", tags: ["Mix", "Stereo"], cover: "blank" },
  { id: "mix-take-07", name: "Mix · take_07", client: "Scene 11", deploy: "No export yet", status: "draft", updated: "2026-10-09", description: "Clips at 01M 12S; a limiter to try.", tags: ["Mix"], cover: "blank" },
  { id: "stems-12", name: "Stems · Scene 12", client: "Scene 12", deploy: "Exported yesterday", status: "review", updated: "2026-10-08", description: "Four stems for the director.", tags: ["Stems"], cover: "blank" },
  { id: "room-tone-12", name: "Room tone · Scene 12", client: "Scene 12", deploy: "Exported 3 days ago", status: "review", updated: "2026-10-07", description: "One minute, boom and room pair.", tags: ["Room tone"], cover: "blank" },
  { id: "wild-lines", name: "Wild lines · Ana", client: "Pickups", deploy: "No export yet", status: "draft", updated: "2026-10-06", description: "Six lines on lav 1.", tags: ["Lav"], cover: "blank" },
  { id: "mix-take-02", name: "Mix · take_02", client: "Scene 9", deploy: "Exported last week", status: "review", updated: "2026-10-02", description: "The circled take.", tags: ["Mix"], cover: "blank" },
];

/** What an import brings into the empty list. */
const FIRST_MIX: Project = {
  id: "mix-take-01",
  name: "Mix · take_01",
  client: "Scene 12",
  deploy: "No export yet",
  status: "draft",
  updated: "2026-10-11",
  description: "Boom and both lavs, levelled.",
  tags: ["Mix"],
  cover: "blank",
};

function FirstMix() {
  const [started, setStarted] = useState(false);
  return (
    <section aria-label="Mixes" className="grid grid-cols-[minmax(0,1fr)] content-start">
      {started ? (
        <List label="Mixes" items={[projectItem(FIRST_MIX)]} />
      ) : (
        <Empty
          title="No mixes yet."
          action={
            <Button variant="primary" onClick={() => setStarted(true)}>
              Import a mix
            </Button>
          }
        >
          Each mix you import is listed here.
        </Empty>
      )}
    </section>
  );
}

function ExportsCard() {
  return (
    <section aria-label="Exports" className="matter-raised grid content-start self-start rounded-surface">
      <h3 className="border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent px-6 py-4 text-small text-fg">Exports</h3>
      <div className="p-6">
        <Empty bare title="No exports yet." action={<Button>Open the library
<ArrowUpRightIcon />
</Button>}>
          Export a take from the recorder and each file is listed here.
        </Empty>
      </div>
    </section>
  );
}

function MixesEmptyDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <FirstMix />
    </div>
  );
}

function CardExportsDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <ExportsCard />
    </div>
  );
}

function MixesListDemo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="grid w-full min-w-0 max-w-3xl gap-6">
      <div>
        <Button size="sm" disabled={loaded} onClick={() => setLoaded(true)}>
          Load mixes
        </Button>
      </div>
      {loaded ? (
        <List label="Mixes" items={MIXES.slice(0, 5).map(projectItem)} className="transition-opacity duration-(--dur-instant) ease-matter starting:opacity-0" />
      ) : (
        <Loading label="Loading mixes" className={LIST_BOX}>
          {MIXES.slice(0, 5).map((m) => (
            <RowSkeleton key={m.id} />
          ))}
        </Loading>
      )}
    </div>
  );
}

function MixesCardsDemo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="grid w-full min-w-0 gap-6">
      <div>
        <Button size="sm" disabled={loaded} onClick={() => setLoaded(true)}>
          Load mixes
        </Button>
      </div>
      {loaded ? (
        <div className="transition-opacity duration-(--dur-instant) ease-matter starting:opacity-0">
          <ProjectGrid projects={MIXES} filter="all" />
        </div>
      ) : (
        <Loading label="Loading mixes" className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
          {MIXES.map((m) => (
            <CardSkeleton key={m.id} />
          ))}
        </Loading>
      )}
    </div>
  );
}

function ExportFailed() {
  const [phase, setPhase] = useState<"failed" | "retrying" | "written">("failed");
  useEffect(() => {
    if (phase !== "retrying") return;
    const t = setTimeout(() => setPhase("written"), 1600);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "failed") {
    return (
      <ErrorState title="The export of Mix · take_04 failed." action={<Button onClick={() => setPhase("retrying")}>Retry export</Button>}>
        Card B is full: the mix needs 2.1 GB and 0.4 GB is free. Free some space on Card B, then retry.
      </ErrorState>
    );
  }
  // The retry hands over to a status line in the same panel. A Button's loading look would vanish on this surface-2 fill.
  return (
    <div ref={keepFocus} tabIndex={-1} role="status" className="focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus flex flex-wrap items-center gap-3 rounded-surface bg-surface-2 p-8 shadow-[inset_0_0_0_1px_var(--line)] matter-paper in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:shadow-none">
      {phase === "retrying" ? (
        <>
          <span className="text-fg-subtle">
            <Spinner />
          </span>
          <p className="text-body text-fg-muted">Retrying the export of Mix · take_04</p>
        </>
      ) : (
        <>
          <Tag status="success">Exported</Tag>
          <p className="text-body text-fg-muted">take_04_mix.wav written to Card B just now.</p>
        </>
      )}
    </div>
  );
}

function StudioSyncFailed() {
  const [trying, setTrying] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!trying) return;
    const t = setTimeout(() => {
      setTrying(false);
      setTries((n) => n + 1);
    }, 1200);
    return () => clearTimeout(t);
  }, [trying]);

  return (
    <section aria-label="Studio sync" className="matter-raised grid rounded-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent px-6 py-4">
        <h3 className="text-small text-fg">Studio sync</h3>
        <p className="text-caption text-fg-subtle">Last synced 12 min ago</p>
      </div>
      <div className="p-6">
        <ErrorState
          bare
          title={tries ? "The studio still did not answer." : "The studio did not answer."}
          action={
            <Button size="sm" pending={trying} onClick={() => setTrying(true)}>
              Try again
            </Button>
          }
        >
          Your takes are safe on the card, and they sync once the studio is back. You can keep recording, or try again now.
        </ErrorState>
      </div>
    </section>
  );
}

function ExportErrorDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-2xl grid-cols-[minmax(0,1fr)] gap-8">
      <ExportFailed />
      <StudioSyncFailed />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a new site with no posts and no readers yet ---------- */

const FIRST_POST: Project = {
  id: "first-post",
  name: "Hello, and what this is",
  client: "No series yet",
  deploy: "Not published",
  status: "draft",
  updated: "2026-11-18",
  description: "A first post: who you are and what comes next.",
  tags: ["Notes"],
  cover: "blank",
};

function FirstPost() {
  const [started, setStarted] = useState(false);
  return (
    <section aria-label="Posts" className="grid grid-cols-[minmax(0,1fr)] content-start">
      {started ? (
        <List label="Posts" items={[projectItem(FIRST_POST)]} />
      ) : (
        <Empty
          title="No posts yet."
          action={
            <Button variant="primary" onClick={() => setStarted(true)}>
              Import posts
            </Button>
          }
        >
          Each post you import is listed here.
        </Empty>
      )}
    </section>
  );
}

function ReadersCard() {
  return (
    <section aria-label="Readers" data-depth-surface="paper" className="matter-raised grid content-start self-start rounded-surface">
      <h3 data-depth-divider="" className="border-b border-line in-[[data-material=matte]]:border-transparent px-6 py-4 text-small text-fg">Readers</h3>
      <div className="p-6">
        <Empty bare title="No readers yet." action={<Button icon={<CopyIcon />} className="h-auto! min-h-control-md py-2 whitespace-normal!">Copy the sign-up link</Button>}>
          Share the link and each new subscriber is listed here.
        </Empty>
      </div>
    </section>
  );
}

function NewSiteEmptyDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <FirstPost />
    </div>
  );
}

function CardReadersDemo() {
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)]">
      <ReadersCard />
    </div>
  );
}

export default function StatesPage() {
  const [emptyKey, resetEmpty] = useReplay();
  const [listKey, resetList] = useReplay();
  const [cardsKey, resetCards] = useReplay();
  const [errorKey, resetError] = useReplay();
  return (
    <Page
      meta={meta}
      docs={docs}
      tile={<div className="grid w-full max-w-xs"><DeploysCard /></div>}
      tileByWorld={{ device: <div className="grid w-full max-w-xs"><ExportsCard /></div>, flat: <div className="grid w-full max-w-xs"><ReadersCard /></div> }}
    >
      <Stage
        title="Empty"
        code="EmptyDemo"
        onReplay={resetEmpty}
        replayLabel="Reset"
        byWorld={{
          flat: {
            demo: <NewSiteEmptyDemo key={emptyKey} />,
            title: "A new site",
            code: "NewSiteEmptyDemo",
            caption:
              "Empty says what will appear in one sentence and gives one action to make it appear. It is left-aligned, with no illustration. Import posts fills the list, and the row appears at once, because this state does not move.",
          },
          device: {
            demo: <MixesEmptyDemo key={emptyKey} />,
            code: "MixesEmptyDemo",
            caption:
              "Empty says what will appear in one sentence and gives one action to make it appear. It is left-aligned, with no illustration. Import a mix fills the list, and the row appears at once, because this state does not move.",
          },
          matte: {
            demo: <EmptyDemo key={emptyKey} />,
            caption:
              "Three quiet blocks hold the place of what will be there, one sentence says what that is, and one action makes it appear. Import from Framer fills the list, and the row appears at once, because this state does not move.",
          },
        }}
        caption="Empty says what will appear in one sentence and gives one action to make it appear. It is left-aligned, with no illustration. Import from Framer fills the list, and the row appears at once, because this state does not move."
      >
        <EmptyDemo key={emptyKey} />
      </Stage>

      <Stage
        title="Empty, in a card"
        code="CardEmptyDemo"
        byWorld={{
          flat: { demo: <CardReadersDemo />, code: "CardReadersDemo" },
          device: { demo: <CardExportsDemo />, code: "CardExportsDemo" },
        }}
        caption="A card already has its box, so the empty view sits bare in it, under the card's name."
      >
        <CardEmptyDemo />
      </Stage>

      <Stage
        title="Loading a list"
        tier="expressive"
        size="lg"
        align="start"
        code="LoadingListDemo"
        onReplay={resetList}
        replayLabel="Reset"
        byWorld={{
          flat: {
            demo: <LoadingListDemo key={listKey} />,
            caption:
              "The skeleton rows have the real rows' height, padding and columns, so the list lands without anything moving. The blocks are static grey blocks. The spec allows one short opacity pulse, but no tier token gives a pulse its duration, so they stay still and never shimmer. Press Load projects and the rows arrive in the page's one expressive cascade.",
          },
          device: {
            demo: <MixesListDemo key={listKey} />,
            code: "MixesListDemo",
            caption:
              "Small dots stand where the words will be, at the real rows' height, padding and columns, and one light passes over them all. Press Load mixes and the words take their place without anything moving.",
          },
        }}
        caption="The skeleton rows have the real rows' height, padding and columns, so the list lands without anything moving. The blocks are static. The spec allows one short opacity pulse, but no tier token gives a pulse its duration, so they stay still and never shimmer. Press Load projects and the rows arrive in the page's one expressive cascade."
      >
        <LoadingListDemo key={listKey} />
      </Stage>

      <Stage
        title="Loading cards"
        size="lg"
        align="start"
        code="LoadingCardsDemo"
        onReplay={resetCards}
        replayLabel="Reset"
        byWorld={{ device: { demo: <MixesCardsDemo key={cardsKey} />, code: "MixesCardsDemo", caption: "Cards load the same way: a field of dots at the cover's 8 to 5, dots for two lines of text and two tags, in the same grid. Load them and watch the height: it stays the same." } }}
        caption="Cards load the same way: a cover block at the real 8 to 5 ratio, two lines of text and two tags, in the same grid. The grid has no entrance of its own, so the cards appear in place. Load them and watch the height: it stays the same."
      >
        <LoadingCardsDemo key={cardsKey} />
      </Stage>

      <Stage
        title="Errors"
        tier="instant"
        size="lg"
        align="start"
        code="ErrorDemo"
        onReplay={resetError}
        replayLabel="Reset"
        byWorld={{
          device: {
            demo: <ExportErrorDemo key={errorKey} />,
            code: "ExportErrorDemo",
            caption:
              "An error says what went wrong in plain words, then how to fix it, and its action is the retry. The red is on the icon only, as Device keeps it for a fault, and the words carry the meaning. Retry export hands over to a status line with a spinner, then the second try goes through. The sync error sits bare in a card, and its retry shows the button's own spinner, then fails again, so it says so.",
          },
        }}
        caption="An error says what went wrong in plain words, then how to fix it, and its action is the retry. The danger color is on the icon only, and the words carry the meaning. Retry deploy hands over to a status line with a spinner, then the second try goes through. The sync error sits bare in a card, and its retry shows the button's own spinner, then fails again, so it says so."
      >
        <ErrorDemo key={errorKey} />
      </Stage>
    </Page>
  );
}
