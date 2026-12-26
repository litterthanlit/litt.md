/**
 * Screens index (/<world>/screens): the whole pages you start from (sections.ts), one large one to a row, each a
 * finished screen in the world you are in, scaled and inert: a white window in a grey frame, with its desktop and phone
 * sizes and its install under it. A screen that world does not have is left out, and only one near the view is drawn.
 */
import { Suspense, useContext, useEffect, useRef, useState } from "react";
import { Framed } from "@/components/framed";
import { Segmented } from "@/components/segmented";
import { Toaster } from "@/components/toast";
import { DeviceProvider, MaterialProvider, StillMotion } from "@/motion";
import { catalogSectionGroups } from "../catalog";
import { useDark } from "../customize-state";
import { CopyButton } from "../docs/copy";
import { installCommand } from "../docs/copy-prompt";
import { lineIn, PreviewContext, WorldContext, type PageMeta } from "../kit";
import { lookAttributes, type Material } from "../look";
import { inWorld, prefetchPage, type PageEntry } from "../registry";
import { routeHref } from "../route";
import { SCREEN_RULE } from "../sections";

export const meta: PageMeta = {
  id: "screens",
  title: "Screens",
  lede: "A screen is a whole page you start from.",
  order: 0.82,
  wall: true,
  summary:
    "A screen is a whole page you start from: an agent, a dashboard, projects, a team, settings, sign-in, a store and a case study, built from Matter UI components.",
  tiers: ["instant"],
};

type Size = "desktop" | "phone";

/* The screen's own size before it is scaled into the frame. */
const SIZES: Record<Size, { width: number; height: number }> = { desktop: { width: 1200, height: 626 }, phone: { width: 390, height: 720 } };

/** Whether the element is within half a screen of the viewport now. */
function useInView(ref: React.RefObject<HTMLElement | null>): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setOn(entries.at(-1)!.isIntersecting), { rootMargin: "50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/** The screen scaled whole into a window of one shape, with no overflow and nothing a hand or Tab can reach. */
function ScreenPreview({ page, world, size }: { page: PageEntry; world: Material; size: Size }) {
  const dark = useDark();
  const frameRef = useRef<HTMLDivElement>(null);
  const near = useInView(frameRef);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ width: el.clientWidth, height: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { width, height } = SIZES[size];
  const scale = Math.min(1, box.width / width, box.height / height) || 0.45;
  const resetRadii = world === "press" || world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";
  const screen = (
    <Framed>
      <Suspense fallback={<div className="h-full w-full bg-well" />}>
        <page.Component />
      </Suspense>
    </Framed>
  );
  return (
    <div
      aria-hidden="true"
      inert
      data-screen-preview={size}
      className="rounded-surface border border-line-strong bg-surface-2 p-2 sm:p-6"
    >
      <div ref={frameRef} className="relative aspect-[1200/626] w-full max-sm:aspect-auto max-sm:h-120">
        {near && (
          <div
            {...lookAttributes({ accent: "world", material: world }, dark)}
            /* The window is the screen's one frame: a frame inside it fills it and draws no edge of its own. */
            className={
              "pointer-events-none absolute top-0 left-1/2 origin-top overflow-hidden rounded-surface bg-canvas font-sans text-fg [&_[data-screen-frame]]:h-full! [&_[data-screen-frame]]:rounded-none [&_[data-screen-frame]]:shadow-none [&_[data-screen-frame]]:outline-0 data-[material=matte]:[--canvas:var(--surface-1)]!" +
              resetRadii
            }
            style={{ width: size === "desktop" ? box.width / scale || width : width, height, transform: `translateX(-50%) scale(${scale})` }}
          >
            <MaterialProvider material={world}>
              <WorldContext.Provider value={world}>
                <PreviewContext.Provider value="tile">
                  <StillMotion active>{size === "phone" ? <DeviceProvider mode="phone">{screen}</DeviceProvider> : screen}</StillMotion>
                </PreviewContext.Provider>
              </WorldContext.Provider>
            </MaterialProvider>
          </div>
        )}
      </div>
    </div>
  );
}

function ScreenRow({ page, world }: { page: PageEntry; world: Material }) {
  /* A phone's own window opens on the phone size, which it can read. */
  const [size, setSize] = useState<Size>(() => (matchMedia("(max-width: 639px)").matches ? "phone" : "desktop"));
  return (
    /* The name's link covers the row, so pressing the picture opens the screen. The sizes and the install lie over it. */
    <li onPointerEnter={() => prefetchPage(page)} onFocus={() => prefetchPage(page)} className="relative grid min-w-0 content-start gap-3">
      <ScreenPreview page={page} world={world} size={size} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="grid min-w-0 gap-0.5">
          <h2 className="text-body font-title text-fg">
            <a
              href={routeHref(`${world}/${page.id}`)}
              className="inline-flex min-h-6 items-center rounded-control text-fg after:absolute after:inset-0 underline-offset-4 hover:underline focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              {page.title}
            </a>
          </h2>
          <p className="text-small text-fg-muted">{lineIn(page, "lede", world)}</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-2">
          <Segmented
            label={`${page.title} preview size`}
            value={size}
            onValueChange={setSize}
            options={[
              { value: "desktop", label: "Desktop" },
              { value: "phone", label: "Phone" },
            ]}
          />
          <CopyButton text={installCommand(page.block ?? page.id, world)} label={`Copy install for ${page.title}`}>
            Copy install
          </CopyButton>
        </div>
      </div>
    </li>
  );
}

export default function ScreensPage() {
  const here = useContext(WorldContext) ?? "matte";
  const screens = catalogSectionGroups("screens")
    .flatMap((g) => g.items)
    .filter((page) => inWorld(page, here));

  return (
    <article aria-labelledby="page-screens" className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-24">
      <header className="grid gap-3">
        <h1 id="page-screens" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
          Screens
        </h1>
        <p className="max-w-(--measure) text-reading text-fg-muted">{SCREEN_RULE}</p>
      </header>

      <Toaster>
        <ul className="grid list-none grid-cols-[minmax(0,1fr)] gap-12">
          {screens.map((page) => (
            <ScreenRow key={page.id} page={page} world={here} />
          ))}
        </ul>
      </Toaster>
    </article>
  );
}
