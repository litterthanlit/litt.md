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
 *
 * A study that runs by itself grows and shrinks as it plays (a merge adds rows, a diff opens a hunk). The room fits the
 * largest size the study has reached, not its size this frame, and holds that height with the study at its top, so the
 * study never zooms or slides as it plays: it settles once, on its first loop, and then only its own parts move. A new
 * room (a resize) starts the count again.
 */
function FitRoom({ zone, small = false, children }: { zone?: string; small?: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [hold, setHold] = useState(0);
  useEffect(() => {
    const el = box.current;
    const room = el?.parentElement;
    if (!el || !room) return;
    let most = { tall: 0, wide: 0, room: "" };
    const fit = () => {
      const padY = parseFloat(getComputedStyle(room).paddingTop) + parseFloat(getComputedStyle(room).paddingBottom);
      const padX = parseFloat(getComputedStyle(room).paddingLeft) + parseFloat(getComputedStyle(room).paddingRight);
      const spaceY = room.clientHeight - padY;
      const spaceX = room.clientWidth - padX;
      const size = `${room.clientWidth}x${room.clientHeight}`;
      if (most.room !== size) most = { tall: 0, wide: 0, room: size };
      most = { ...most, tall: Math.max(most.tall, el.scrollHeight), wide: Math.max(most.wide, el.scrollWidth) };
      const { tall, wide } = most;
      const sY = tall > spaceY && tall > 0 ? spaceY / tall : 1;
      const sX = wide > spaceX && wide > 0 ? spaceX / wide : 1;
      const s = Math.min(sY, sX);
      setScale(s < 1 ? Math.max(0.36, s) : 1);
      setHold(tall);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    ro.observe(room);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={box}
      inert={scale < 1 || undefined}
      data-open-zone={zone}
      className={"grid w-full min-w-0 content-start justify-items-center [&>*]:min-w-0" +
        /* Small, the study is drawn at 80% (zoom, so the box it sits in shrinks with it). */
        (small ? " [&>*]:[zoom:0.8]" : "") + (scale < 1 ? " pointer-events-none" : "")}
      style={{ minHeight: hold || undefined, transform: scale < 1 ? `scale(${scale})` : undefined }}
    >
      {children}
    </div>
  );
}

export function WallTile({ page, href, onOpen, onFollow, heading: Heading = "h2", layout, bare = false, hug = false }: {
  page: PageEntry;
  /** Where the tile's name goes: the page, in its world. */
  href: string;
  /** Opens the tile's mosaic or focus viewer from the tile and the button that opened it. Absent, the tile has no expand button. */
  onOpen?: (tile: HTMLElement, button: HTMLElement | null) => void;
  /** Called with the tile as its name is followed, before the page changes. */
  onFollow?: (tile: HTMLElement) => void;
  heading?: "h2" | "h3";
  /** "wall" uses the compact 3-column stage + title & lede layout (default under Flat, and used on every world's home wall). */
  layout?: "default" | "wall";
  /** The wall tile as the component alone in its box, after bencho.dev: no name or line under it (the name and lede
   * live on the component's own page). The name stays a
   * heading and a link for a screen reader and the keyboard, and shows as a small label only while the link has focus. */
  bare?: boolean;
  /** Bare, the box is as tall as its part (a masonry wall) instead of a fixed height, with the part drawn at 80% and
   * more room around it. */
  hug?: boolean;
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
  const line = wallMode ? lineIn(page, "lede", world) : "";
  if (wallMode) {
    /* Flat's efficient wall tile, adapted to each world's own material: a 280px stage (260px on a phone) with the
       component centred and scaled to fit, and under it the name and one-line lede in that world's words. Flat's and
       Device's tiles run their demo by themselves (self-run.tsx), as the studies do; the other worlds' hold still. Under Device,
       the tile itself wears the aluminium plate (data-part="plate") to satisfy Device's material rules. */
    const content = near && (
      <FitRoom zone={zone} small={hug}>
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
          className={"group/tile grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-start items-center " + (bare ? "relative " : "") + DEVICE_PLATE}
        >
          <div
            inert={!settled}
            data-open-zone={zone}
            className={
              "@container col-span-2 flex min-w-0 items-center justify-center overflow-hidden p-4 " +
              (bare ? "h-90 max-[720px]:h-75" : "h-70 max-[720px]:h-65")
            }
          >
            {content}
          </div>
          <Heading
            data-tile-foot
            /* Bare, the label stands past the plate's curve (its radius), so it never rubs the corner. */
            className={bare ? "absolute bottom-5 left-5 flex text-small font-normal" : "flex min-w-0 items-baseline gap-2.5 px-4 pb-3 text-small font-normal"}
          >
            <a
              href={href}
              onClick={onFollow && (() => ref.current && onFollow(ref.current))}
              className={
                (bare
                  ? "sr-only rounded-control px-2 py-1 font-title text-fg focus-visible:not-sr-only focus-visible:bg-surface-1 "
                  : "matter-target relative shrink-0 rounded-control font-title whitespace-nowrap text-fg select-none [-webkit-tap-highlight-color:transparent] ") +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              }
            >
              {page.title}
            </a>
            {line && !bare && <span className="min-w-0 truncate text-caption text-fg-muted">{line}</span>}
          </Heading>
          {onOpen && (
            <div data-tile-foot className={bare ? "absolute top-2 right-2 flex" : "flex pr-2 pb-2"}>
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
          "group/tile grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center" +
          (bare ? " relative content-start" : " content-start gap-y-2.5")
        }
      >
        <div
          inert={!settled}
          data-part={flat ? "ground" : undefined}
          data-open-zone={zone}
          className={
            (flat ? "flat-stage " : "") +
            "@container col-span-2 flex min-w-0 items-center justify-center overflow-hidden rounded-surface p-4 " +
            /* Bare, the box is Flat's grey ground in every world, on the home's white (black) page. */
            (bare ? "bg-(--flat-ground) " : "bg-well ") +
            (hug ? "px-6 py-10 sm:px-10 sm:py-12" : bare ? "h-90 max-[720px]:h-75" : "h-70 max-[720px]:h-65")
          }
        >
          {content}
        </div>
        <Heading
          data-tile-foot
          className={bare ? "absolute bottom-3 left-3 flex text-small font-normal" : "flex min-w-0 items-baseline gap-2.5 px-1 text-body font-normal"}
        >
          <a
            href={href}
            onClick={onFollow && (() => ref.current && onFollow(ref.current))}
            className={
              (bare
                ? "sr-only rounded-control px-2 py-1 font-label text-fg focus-visible:not-sr-only focus-visible:bg-surface-1 "
                : "matter-target relative shrink-0 rounded-control font-label whitespace-nowrap text-fg select-none [-webkit-tap-highlight-color:transparent] ") +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            {page.title}
          </a>
          {line && !bare && <span className="min-w-0 truncate text-small text-fg-muted">{line}</span>}
        </Heading>
        {onOpen && (
          <div data-tile-foot className={bare ? "absolute top-2 right-2 flex" : "flex"}>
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
