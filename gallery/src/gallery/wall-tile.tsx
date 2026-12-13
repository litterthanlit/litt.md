/**
 * One component as a live tile, as the overview's wall and a world's gallery view (#<world>/components) draw it: the
 * real component at its real size on the well, its name in the corner linking to its page.
 *
 * - It mounts as it nears the screen and stays out of reach for two frames, so a demo that moves focus as it mounts
 *   cannot pull the page. It is held still (StillMotion) until the pointer, a press or focus reaches it, and wakes in
 *   place: nothing remounts and nothing replays.
 * - With `onOpen` (the overview's mosaic), an expand button beside the name opens it, seen only by the keyboard, and so
 *   does a click on the tile's empty ground (data-open-zone, never the component itself). Without it, neither.
 * - The name is a heading (h2 on the wall, h3 under a group's h2), so the headings inside a component sit under it.
 */
import { Suspense, useContext, useEffect, useRef, useState } from "react";
import { StillMotion } from "@/motion";
import { Button } from "@/components/button";
import { ExpandIcon } from "@/components/icons";
import { DEVICE_PLATE, lineIn, PreviewContext, WorldContext } from "./kit";
import { FavoriteButton } from "./discovery";
import { useViewerOpen } from "./flat-viewer";
import type { PageEntry } from "./registry";
import { SelfRunProvider } from "./self-run";

/** Pages whose tile is two rows tall beside two short ones: their component needs the height. */
export const TALL = new Set(["plan", "app-shell", "list", "action-bar", "timeline", "message", "rule-builder"]);

/** True once the element has come within a screen of the viewport, and stays true. */
export function useNear<T extends HTMLElement>(ref: React.RefObject<T | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near]);
  return near;
}

/** A page's tile, or its first demo when it has none, as its own page draws them without the title or the docs. */
function PageTile({ page }: { page: PageEntry }) {
  return (
    <PreviewContext.Provider value="tile">
      {/* Holds the tile's room while the page's chunk loads. */}
      <Suspense fallback={null}>
        <page.Component />
      </Suspense>
    </PreviewContext.Provider>
  );
}

/**
 * Holds a Flat study in its stage at its own size; a study taller than the room is drawn smaller to fit it whole (a
 * transform, so its layout and its hands stay the study's own), never cut off. Most studies fit and are not touched.
 */
function FitRoom({ zone, masonry, children }: { zone?: string; masonry: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    const room = el?.parentElement;
    if (!el || !room) return;
    // A looping study can add and remove rows. Keep its tallest frame at this
    // width so the next study stays put when the loop starts again.
    let width = 0;
    let peak = 0;
    let frame = 0;
    const fit = () => {
      const padY = parseFloat(getComputedStyle(room).paddingTop) + parseFloat(getComputedStyle(room).paddingBottom);
      const padX = parseFloat(getComputedStyle(room).paddingLeft) + parseFloat(getComputedStyle(room).paddingRight);
      const spaceY = room.clientHeight - padY;
      const spaceX = room.clientWidth - padX;
      const tall = el.scrollHeight;
      const wide = el.scrollWidth;
      if (masonry && (width !== room.clientWidth || tall > peak)) {
        if (width !== room.clientWidth) peak = 0;
        width = room.clientWidth;
        peak = Math.max(peak, tall);
        // Apply after the observer delivery so resizing the stage cannot re-enter it.
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          room.style.minHeight = `max(12rem, ${peak + padY}px)`;
        });
      }
      const sY = !masonry && tall > spaceY && tall > 0 ? spaceY / tall : 1;
      const sX = wide > spaceX && wide > 0 ? spaceX / wide : 1;
      const s = Math.min(sY, sX);
      setScale(s < 1 ? Math.max(0.36, s) : 1);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (!masonry) ro.observe(room);
    void document.fonts?.ready.then(fit);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      if (masonry) room.style.minHeight = "";
    };
  }, [masonry]);
  return (
    <div
      ref={box}
      inert={scale < 1 || undefined}
      data-open-zone={zone}
      className={"grid w-full min-w-0 place-items-center [&>*]:min-w-0" + (scale < 1 ? " pointer-events-none" : "")}
      style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
    >
      {children}
    </div>
  );
}

export function WallTile({ page, href, onOpen, onFollow, heading: Heading = "h2", layout, saveable }: {
  page: PageEntry;
  /** Where the tile's name goes: the page, in its world. */
  href: string;
  /** Opens the tile's mosaic or focus viewer from the tile and the button that opened it. Absent, the tile has no expand button. */
  onOpen?: (tile: HTMLElement, button: HTMLElement | null) => void;
  /** Called with the tile as its name is followed, before the page changes. */
  onFollow?: (tile: HTMLElement) => void;
  heading?: "h2" | "h3";
  /** "wall" uses the larger stage and visible viewer controls on world home pages. */
  layout?: "default" | "wall";
  /** A heart on the caption row saves the part to this browser's collection (discovery.tsx). Wall layouts only. */
  saveable?: boolean;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const viewerOpen = useViewerOpen();
  const [settled, setSettled] = useState(false);
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!near) return;
    let next = 0;
    const first = requestAnimationFrame(() => (next = requestAnimationFrame(() => setSettled(true))));
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(next);
    };
  }, [near]);
  const wake = () => setAwake(true);
  const zone = onOpen ? "" : undefined;
  const world = useContext(WorldContext);
  const device = world === "device";
  const flat = world === "flat";
  const wallMode = layout === "wall" || flat;
  const line = flat && layout !== "wall" ? lineIn(page, "lede", world) : "";
  if (wallMode) {
    const masonry = flat && layout === "wall";
    const height = masonry ? "min-h-48 pt-6 pb-3 max-[359px]:px-2 sm:px-5 sm:pt-8" : layout === "wall" ? "h-90" : "h-70 max-[720px]:h-65";
    /* Flat's and Device's tiles run their demo by themselves (self-run.tsx), as the studies do; the other worlds' hold still. Under Device,
       the tile itself wears the aluminium plate (data-part="plate") to satisfy Device's material rules. */
    const content = near && (
      <FitRoom zone={zone} masonry={masonry}>
        {flat || device ? (
          <SelfRunProvider on={!viewerOpen}>
            <PageTile page={page} />
          </SelfRunProvider>
        ) : (
          <StillMotion active={!awake}>
            <PageTile page={page} />
          </StillMotion>
        )}
      </FitRoom>
    );

    if (device) {
      return (
        <div
          ref={ref}
          data-tile={page.id}
          data-arrive="stage"
          data-part="plate"
          onPointerEnter={(e) => e.pointerType !== "touch" && wake()}
          onPointerDown={(e) => !(e.target as Element).closest("[data-tile-foot]") && wake()}
          onFocus={(e) => !e.target.closest("[data-tile-foot]") && wake()}
          onClick={onOpen && ((e) => (e.target as HTMLElement).hasAttribute("data-open-zone") && ref.current && onOpen(ref.current, button.current))}
          data-open-zone={zone}
          className={"group/tile grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-start items-center " + DEVICE_PLATE}
        >
          <div
            inert={!settled}
            data-open-zone={zone}
            className={"@container col-span-2 flex min-w-0 items-center justify-center overflow-hidden p-4 " + height}
          >
            {content}
          </div>
          <Heading data-tile-foot className="flex min-w-0 items-baseline gap-2.5 px-4 pb-3 text-small font-normal">
            <a
              href={href}
              onClick={onFollow && (() => ref.current && onFollow(ref.current))}
              className={
                "matter-target relative shrink-0 rounded-control font-title whitespace-nowrap text-fg select-none [-webkit-tap-highlight-color:transparent] " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              }
            >
              {page.title}
            </a>
          </Heading>
<<<<<<< HEAD
          {onOpen && (
            <div data-tile-foot className="flex pr-2 pb-2">
              <Button
                ref={button}
                iconOnly
                variant="ghost"
                size="sm"
                aria-haspopup="dialog"
                aria-label={`Open ${page.title} large`}
                onClick={() => ref.current && onOpen(ref.current, button.current)}
                className="text-fg-muted hover:text-fg"
              >
                <ExpandIcon />
              </Button>
=======
          {(onOpen || saveable) && (
            <div data-tile-foot className="flex items-center pr-2 pb-2">
              {saveable && <FavoriteButton page={page} />}
              {onOpen && (
                <Button
                  ref={button}
                  iconOnly
                  variant="ghost"
                  size="sm"
                  aria-haspopup="dialog"
                  aria-label={`Open ${page.title} large`}
                  onClick={() => ref.current && onOpen(ref.current, button.current)}
                  className="text-fg-subtle opacity-0 focus-visible:opacity-100"
                >
                  <ExpandIcon />
                </Button>
              )}
>>>>>>> worktree-agent-a697be3dcd351ce90
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        data-tile={page.id}
        data-arrive="stage"
        onPointerEnter={flat ? undefined : (e) => e.pointerType !== "touch" && wake()}
        onPointerDown={flat ? undefined : (e) => !(e.target as Element).closest("[data-tile-foot]") && wake()}
        onFocus={flat ? undefined : (e) => !e.target.closest("[data-tile-foot]") && wake()}
        onClick={onOpen && ((e) => (e.target as HTMLElement).hasAttribute("data-open-zone") && ref.current && onOpen(ref.current, button.current))}
        data-open-zone={zone}
        className={
          "group/tile grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-start items-center " +
          (masonry ? "rounded-surface bg-well pb-2" : "gap-y-1")
        }
      >
        <div
          inert={!settled}
          data-part={flat ? "ground" : undefined}
          data-open-zone={zone}
          className={(flat ? "flat-stage " : "") + "@container col-span-2 flex min-w-0 items-center justify-center overflow-hidden rounded-surface bg-well p-4 " + height}
        >
          {content}
        </div>
        <Heading data-tile-foot className={masonry ? "flex min-w-0 pl-4 text-small font-normal sm:pl-5" : "flex min-w-0 items-baseline gap-2.5 px-1 text-body font-normal"}>
          <a
            href={href}
            onClick={onFollow && (() => ref.current && onFollow(ref.current))}
            className={
              "matter-target relative shrink-0 rounded-control whitespace-nowrap select-none [-webkit-tap-highlight-color:transparent] " +
              (masonry ? "text-fg-muted hover:text-fg " : "font-label text-fg ") +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            {page.title}
          </a>
          {line && <span className="min-w-0 truncate text-small text-fg-muted">{line}</span>}
        </Heading>
<<<<<<< HEAD
        {onOpen && (
          <div data-tile-foot className={masonry ? "flex pr-2 sm:pr-3" : "flex"}>
            <Button
              ref={button}
              iconOnly
              variant="ghost"
              size="sm"
              aria-haspopup="dialog"
              aria-label={`Open ${page.title} large`}
              onClick={() => ref.current && onOpen(ref.current, button.current)}
              className="text-fg-muted hover:text-fg"
            >
              <ExpandIcon />
            </Button>
=======
        {(onOpen || saveable) && (
          <div data-tile-foot className="flex items-center">
            {saveable && <FavoriteButton page={page} />}
            {onOpen && (
              <Button
                ref={button}
                iconOnly
                variant="ghost"
                size="sm"
                aria-haspopup="dialog"
                aria-label={`Open ${page.title} large`}
                onClick={() => ref.current && onOpen(ref.current, button.current)}
                className="text-fg-subtle opacity-0 focus-visible:opacity-100"
              >
                <ExpandIcon />
              </Button>
            )}
>>>>>>> worktree-agent-a697be3dcd351ce90
          </div>
        )}
      </div>
    );
  }
  return (
    <div
      ref={ref}
      data-tile={page.id}
      data-arrive="stage"
      /* A finger arrives with its press, so a touch, a press or focus wakes the tile only on the component, never on its
         name or open button: waking can change a component's height (a plan at its first step), which would move them
         under the tap before its click lands. */
      onPointerEnter={(e) => e.pointerType !== "touch" && wake()}
      onPointerDown={(e) => !(e.target as Element).closest("[data-tile-foot]") && wake()}
      onFocus={(e) => !e.target.closest("[data-tile-foot]") && wake()}
      onClick={onOpen && ((e) => (e.target as HTMLElement).hasAttribute("data-open-zone") && ref.current && onOpen(ref.current, button.current))}
      data-open-zone={zone}
      data-part={device ? "plate" : undefined}
      className={"group/tile grid min-w-0 grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(0,1fr)_auto] " + (device ? DEVICE_PLATE : "rounded-surface bg-well")}
    >
      <div inert={!settled} data-open-zone={zone} className={"col-span-2 grid min-h-80 min-w-0 place-items-center p-6 sm:p-10 md:min-h-96"}>
        {near && (
          <StillMotion active={!awake}>
            <div data-open-zone={zone} className="grid w-full min-w-0 place-items-center [&>*]:min-w-0">
              <PageTile page={page} />
            </div>
          </StillMotion>
        )}
      </div>
      <Heading data-tile-foot className={"flex min-w-0 px-4 pb-3 text-small font-normal"}>
        <a
          href={href}
          onClick={onFollow && (() => ref.current && onFollow(ref.current))}
          className={
            "-mx-2 flex h-control-sm shrink-0 items-center rounded-control px-2 whitespace-nowrap text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
            "transition-colors duration-(--dur-instant) ease-matter hover:text-fg group-hover/tile:text-fg pointer-coarse:h-control-md " +
            "focus-visible:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        >
          {page.title}
        </a>
        </Heading>
      {onOpen && (
        <div data-tile-foot className="flex items-start pr-2 pb-2">
          <Button
            ref={button}
            iconOnly
            variant="ghost"
            size="sm"
            aria-haspopup="dialog"
            aria-label={`Open every ${page.title} demo here`}
            onClick={() => ref.current && onOpen(ref.current, button.current)}
            /* Seen only by the keyboard: a pointer opens the mosaic from the tile's ground. */
            className="text-fg-subtle opacity-0 focus-visible:opacity-100"
          >
            <ExpandIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
