/**
 * The shared viewer opens from a wall tile. Depth studies keep their live
 * preview mounted while inspecting the same files that shadcn installs.
 * Registered components link to the fullscreen player and documentation, and open in a bench with views of the one
 * component: Preview (the tile, live), Customize (the controls the page declared in its own <TryIt>, drawn beside the
 * component, below it on a phone), Code (the JSX for the values set) and Install (the registry's command, as the page
 * shows it; Depth has its Copy install instead). A page with no <TryIt> has no Customize; one with no docs has neither
 * Code nor Install. What you set survives a switch of view and goes back to the page's own values when you step to
 * another component.
 * Esc and Close restore focus to the trigger after the dialog unmounts.
 */
import { lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon, ExpandIcon, XIcon } from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { DEVICE_PLATE, InspectContext, lineIn, PreviewContext, WorldContext, type Inspected } from "./kit";
import { flatLike, type Material } from "./look";
import { routeHref, takeAddress } from "./route";
import { SelfRunProvider } from "./self-run";
import { CopyButton } from "./docs/copy";
import { installCommand } from "./docs/copy-prompt";
import type { PageEntry, WallEntry } from "./registry";

const Inspect = lazy(() => import("./flat/inspect").then(m => ({ default: m.Inspect })));

type Opened = {
  /** Every component on the view, in its order. */
  pages: WallEntry[];
  /** The one it opens on. */
  at: number;
  /** Where its page lives: `/flat/<id>` or `/<world>/<id>`. */
  hrefOf: (page: WallEntry) => string;
  /** The tile it grows out of. */
  tile: HTMLElement;
  /** Where focus goes when it closes. */
  returnTo: HTMLElement | null;
};

/* What is open lives outside the wall's tree, so opening and stepping re-render only the viewer. */
let opened: Opened | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

/** Opens the viewer on one tile. One at a time: a second open while it shows is ignored. */
export function openViewer(next: Opened) {
  if (opened) return;
  opened = next;
  emit();
}

/** True while the focus viewer is open, so the wall's tiles behind it can hold still. */
export function useViewerOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => opened !== null,
    () => false,
  );
}

/** Where the open viewer renders: put one beside the wall. */
export function ViewerHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => opened,
    () => null,
  );
  if (!current) return null;
  return (
    <Viewer
      {...current}
      onClosed={() => {
        const back = current.returnTo;
        opened = null;
        emit();
        /* After the dialog has unmounted, so its focus trap has let go. */
        requestAnimationFrame(() => back?.focus({ preventScroll: true }));
      }}
    />
  );
}

/* Customize, Code and Install read the generated docs, so they load as Try it does: when a page asks for them. */
const loadViews = () => import("./viewer-views");
const Views = {
  Configured: lazy(() => loadViews().then((m) => ({ default: m.Configured }))),
  Customize: lazy(() => loadViews().then((m) => ({ default: m.Customize }))),
  Code: lazy(() => loadViews().then((m) => ({ default: m.Code }))),
  Install: lazy(() => loadViews().then((m) => ({ default: m.Install }))),
};

type View = "preview" | "customize" | "code" | "install";
const VIEW_LABEL: Record<View, string> = { preview: "Preview", customize: "Customize", code: "Code", install: "Install" };

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * One component's views. It holds the view and the edits, so both outlast a switch of view and neither outlasts a
 * step to another component (the viewer keys it by the page). The tile reports what the page declares as it mounts.
 */
function Bench({ page, world }: { page: PageEntry; world: string }) {
  const device = world === "device";
  const [found, setFound] = useState<Inspected | null>(null);
  const [view, setView] = useState<View>("preview");
  const [edits, setEdits] = useState<Record<string, unknown>>({});
  /* Once Customize has been open, or anything is set, the component stays the configured one in every view. */
  const [configured, setConfigured] = useState(false);
  const { docs, tryIt } = found ?? {};
  const views: View[] = found ? ["preview", ...(tryIt ? (["customize"] as const) : []), ...(docs ? (world === "flat" ? (["code"] as const) : (["code", "install"] as const)) : [])] : ["preview"];
  const shownConfigured = !!tryIt && (configured || view === "customize" || Object.keys(edits).length > 0);

  /* The views' code is a chunk of its own; ask for it as soon as a page says it will need it. */
  useEffect(() => {
    if (found && views.length > 1) void loadViews();
  }, [found, views.length]);

  const pick = (next: View) => {
    if (next === "customize") setConfigured(true);
    setView(next);
  };
  const aside = view === "preview" ? null : (
    <Suspense fallback={null}>
      {view === "customize" && tryIt && <Views.Customize tryIt={tryIt} edits={edits} setEdits={setEdits} />}
      {view === "code" && <Views.Code tryIt={tryIt} docs={docs} edits={edits} />}
      {view === "install" && docs && <Views.Install docs={docs} world={world} />}
    </Suspense>
  );

  return (
    <div className="grid min-w-0 grid-rows-[auto_minmax(min-content,1fr)] justify-items-center gap-4 px-4 pt-4 pb-6 sm:px-8">
      {views.length > 1 ? (
        <Segmented legend="View" size="sm" value={view} onValueChange={pick} options={views.map((v) => ({ value: v, label: VIEW_LABEL[v] }))} />
      ) : (
        /* Holds the control's place until the page has said which views it has. */
        <div aria-hidden="true" className="h-control-sm" />
      )}
      <div className={"grid w-full min-w-0 items-center gap-6 " + (aside ? "max-w-6xl lg:grid-cols-[minmax(0,1fr)_22rem]" : "max-w-4xl")}>
        <div
          data-flat-study={world === "flat" ? page.id : undefined}
          data-part={device ? "plate" : undefined}
          className={"grid min-w-0 place-items-center [&>*]:min-w-0 " + (device ? DEVICE_PLATE + " p-8" : "")}
        >
          <PreviewContext.Provider value="tile">
            <SelfRunProvider on={flatLike(world as Material) || world === "device"}>
              <InspectContext.Provider value={(next) => setFound((old) => old ?? next)}>
                <Suspense fallback={null}>{shownConfigured ? <Views.Configured tryIt={tryIt!} edits={edits} /> : <page.Component />}</Suspense>
              </InspectContext.Provider>
            </SelfRunProvider>
          </PreviewContext.Provider>
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </div>
  );
}

function Viewer({ pages, at: first, hrefOf, tile, onClosed }: Opened & { onClosed: () => void }) {
  const world = useContext(WorldContext) ?? "flat";
  const [at, setAt] = useState(first);
  const page = pages[at]!;
  const sheet = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const depth = world === "flat";
  const study = "study" in page;
  const [code, showCode] = useState(false);
  const command = installCommand(page.id, study ? "depth" : world);
  function step(by: number) {
    setAt(i => (i + by + pages.length) % pages.length);
    showCode(false);
    sheet.current?.scrollTo(0, 0);
  }

  /* The sheet grows out of the tile, using a small, non-bouncing move in Flat. */
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const flat = world === "flat";
    const duration = parseFloat(token(flat ? "--dur-responsive" : "--dur-expressive"));
    if (!duration) return;
    const from = tile.getBoundingClientRect();
    const to = el.getBoundingClientRect();
    const origin = `${from.left + from.width / 2 - to.left}px ${from.top + from.height / 2 - to.top}px`;
    const animation = el.animate([{ transform: flat ? "scale(0.98)" : "scale(0.9)", opacity: 0, transformOrigin: origin }, { transform: "none", opacity: 1, transformOrigin: origin }], {
      duration,
      easing: token(flat ? "--ease-responsive" : "--ease-expressive") || "linear",
    });
    return () => animation.cancel();
  }, [tile, world]);

  const line = "study" in page ? page.lede : lineIn(page, "lede", world);
  const device = world === "device";
  return (
    <RadixDialog.Root open modal onOpenChange={(open) => !open && onClosed()}>
      <RadixDialog.Portal>
        <RadixDialog.Content
          ref={sheet}
          aria-describedby={undefined}
          data-flat-viewer=""
          data-depth={depth || undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            title.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(min-content,1fr)_auto] grid-cols-[minmax(0,1fr)] overflow-y-auto overscroll-contain bg-canvas text-fg outline-none"
        >
          <div className="grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 px-4 pt-[max(var(--space-4),env(safe-area-inset-top,0px))]">
            <RadixDialog.Close asChild>
              <Button iconOnly size="sm" variant="secondary" aria-label="Close" className="justify-self-start">
                <XIcon />
              </Button>
            </RadixDialog.Close>
            <RadixDialog.Title aria-live="polite" ref={title} tabIndex={-1} className="min-w-0 truncate text-center text-body font-title outline-none">
              {page.title}
            </RadixDialog.Title>
            <div className="flex justify-self-end gap-2">
              <Button iconOnly size="sm" variant="secondary" aria-label="Previous component" onClick={() => step(-1)}>
                <ChevronLeftIcon />
              </Button>
              <Button iconOnly size="sm" variant="secondary" aria-label="Next component" onClick={() => step(1)}>
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
          {!study ? (
            /* Keyed by the component: stepping puts the views and what you set back to the page's own. */
            <Bench key={page.id} page={page as PageEntry} world={world} />
          ) : (
            <>
            {code && (
              <div className="grid min-w-0 place-items-center px-4 py-6">
                <Suspense fallback={<p role="status">Loading code…</p>}>
                  <Inspect key={page.id} id={page.id} command={command} />
                </Suspense>
              </div>
            )}
            <div hidden={code} className="grid min-h-0 place-items-center px-4 py-6 sm:px-8">
              <div
                key={page.id}
                data-flat-study={world === "flat" ? page.id : undefined}
                data-part={device ? "plate" : undefined}
                className={"grid w-full max-w-4xl min-w-0 place-items-center [&>*]:min-w-0 " + (device ? DEVICE_PLATE + " p-8" : "")}
              >
                <PreviewContext.Provider value="tile">
                  <SelfRunProvider on={flatLike(world as Material) || world === "device"}>
                    <Suspense fallback={null}>
                      <page.Component />
                    </Suspense>
                  </SelfRunProvider>
                </PreviewContext.Provider>
              </div>
            </div>
            </>
          )}
          <div className="mx-auto grid max-w-xl justify-items-center gap-2 px-4 pb-[max(var(--space-8),env(safe-area-inset-bottom,0px))] text-center">
            {!code && line && <p className="text-small text-fg-muted">{line}</p>}
            {depth && study && (
              <div className="depth-actions">
                <div className="depth-options" role="group" aria-label="Viewer mode">
                  <button aria-pressed={!code} onClick={() => showCode(false)}>Preview</button>
                  <button aria-pressed={code} onClick={() => showCode(true)}>Code</button>
                </div>
                <CopyButton key={page.id} text={command}>Copy install</CopyButton>
                <a
                  href={routeHref(`flat/study/${page.id}`)}
                  onClick={() => {
                    opened = null;
                    emit();
                  }}
                  className={
                    "matter-target relative flex h-control-sm items-center gap-2 rounded-control px-3 text-small font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
                    "transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  }
                >
                  Open docs
                  <ArrowRightIcon />
                </a>
              </div>
            )}
            {!study && <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={takeAddress(world, page.id)}
                onClick={() => {
                  opened = null;
                  emit();
                }}
                className={
                  "matter-target relative flex h-control-sm items-center gap-2 rounded-control px-3 text-small font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
                  "transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                }
              >
                <ExpandIcon />
                {depth ? "Fullscreen" : "Showcase"}
              </a>
              <a
                href={hrefOf(page)}
                onClick={() => {
                  opened = null;
                  emit();
                }}
                className={
                  "matter-target relative flex h-control-sm items-center gap-2 rounded-control px-3 text-small font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
                  "transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                }
              >
                {depth ? "Docs & code" : "Open page"}
                <ArrowRightIcon />
              </a>
              {depth && <CopyButton key={page.id} text={command}>Copy install</CopyButton>}
            </div>}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
