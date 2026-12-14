/**
 * Showcase Mode (/<world>/take/<id>): a quiet, full-viewport studio stage for presenting and recording any component
 * in its own world at true 1:1 scale.
 *
 * - Calm outer void, dense component center: whisper-quiet 3-slot top bar (< World · Title with prev/next · Replay,
 *   Page, Hide UI), generous negative space around the component, and a compact bottom studio dock.
 * - Four stage frames synced to `?frame=`:
 *   - `free`: open studio ground at 1:1 product scale.
 *   - `square`: crisp 1:1 square frame (`data-showcase-capture`) ready for X/social recordings.
 *   - `phone`: 390px mobile container forcing `<DeviceProvider mode="phone">` and an `<OverlayRoot>`.
 *   - `resize`: live pointer-captured fluid container (`280px`–`960px`, centered 1:1 edge drag + keyboard slider)
 *     so you can demonstrate responsive container reflow continuously.
 * - On-stage World switcher (inside a Popover, only for worlds the component belongs to), Theme toggle, Device
 *   Finish & Mute keys, Copy link, Replay (`R`), prev/next (`[` / `]`), and Hide UI (`H` / `?chrome=0`) for zero-chrome
 *   screen recording or headless Playwright MP4 capture.
 */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { DeviceProvider, OverlayRoot, useFun } from "@/motion";
import { Button } from "@/components/button";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  LinkIcon,
  RetryIcon,
} from "@/components/icons";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/popover";
import { Toaster } from "@/components/toast";
import { FinishKey } from "./finish";
import { useCopy } from "./docs/copy";
import { DEVICE_PLATE, lineIn, PreviewContext, type Verb } from "./kit";
import { flatLike, MATERIALS, materialOf, type Material } from "./look";
import { MuteKey } from "./mute";
import { inWorld, type PageEntry } from "./registry";
import { shelvesOf } from "./play-object/takes";
import { navigate, routeHref, takeAddress } from "./route";
import { SelfRunProvider } from "./self-run";
import { ThemeToggle } from "./world-switcher";

export type ShowcaseFrame = "free" | "square" | "phone" | "resize";

const FRAMES: { id: ShowcaseFrame; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "square", label: "1:1" },
  { id: "phone", label: "Phone" },
  { id: "resize", label: "Resize" },
];

const RESIZE_MIN = 280;
const RESIZE_MAX = 960;
const RESIZE_DEFAULT = 480;
const RESIZE_PRESETS = [320, 480, 720] as const;

const VERB_HINT: Record<Verb, string> = {
  drag: "Drag to interact",
  type: "Click to type",
  hover: "Hover to inspect",
  press: "Click to try",
  select: "Pick an option",
  open: "Click to open",
  watch: "Live preview — click to take over",
};

function readFrame(): ShowcaseFrame {
  const f = new URLSearchParams(location.search).get("frame");
  return f === "square" || f === "phone" || f === "resize" ? f : "free";
}

function readChromeHidden(): boolean {
  const sp = new URLSearchParams(location.search);
  return sp.get("chrome") === "0" || sp.get("record") === "1";
}

function readRecordMode(): boolean {
  const sp = new URLSearchParams(location.search);
  return sp.get("chrome") === "0" || sp.get("record") === "1";
}

function readResizeWidth(): number {
  const raw = Number(new URLSearchParams(location.search).get("w"));
  if (!Number.isFinite(raw) || raw <= 0) return RESIZE_DEFAULT;
  return Math.max(RESIZE_MIN, Math.min(RESIZE_MAX, Math.round(raw)));
}

function syncSearch(patch: Record<string, string | null>) {
  const sp = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) sp.delete(k);
    else sp.set(k, v);
  }
  const qs = sp.toString();
  const next = location.pathname + (qs ? `?${qs}` : "");
  if (next !== location.pathname + location.search) {
    history.replaceState(history.state, "", next);
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function interactionHint(page: PageEntry, fun: boolean): string | null {
  if (fun && page.fun) return page.fun;
  const first = page.verbs?.[0];
  return first ? VERB_HINT[first] : null;
}

const TOP_LINK =
  "matter-target relative inline-flex h-control-sm items-center gap-1 rounded-control px-2 text-small font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ShowcaseView({
  material,
  page,
  muted,
  setMuted,
}: {
  material: Material;
  page: PageEntry;
  muted: boolean;
  setMuted: (m: boolean) => void;
}) {
  const world = materialOf(material);
  const device = material === "device";
  const flat = flatLike(material);
  const plain = material === "plain";
  const fun = useFun();

  const [frame, setFrameState] = useState<ShowcaseFrame>(readFrame);
  const [chromeHidden, setChromeHidden] = useState<boolean>(readChromeHidden);
  const [recordMode] = useState<boolean>(readRecordMode);
  const [resizeWidth, setResizeWidth] = useState<number>(readResizeWidth);
  const [dragging, setDragging] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [touched, setTouched] = useState(false);
  const link = location.href;
  const [copyState, copyText] = useCopy(link);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [worldOpen, setWorldOpen] = useState(false);
  const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
  const [statusNote, setStatusNote] = useState("");

  const titleRef = useRef<HTMLHeadingElement>(null);
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);

  /* Ordered list of components in this world (curated set first, then the rest) for Prev / Next stepping. */
  const worldPages = useMemo(() => shelvesOf(material).flatMap((s) => s.pages), [material]);
  const index = useMemo(() => worldPages.findIndex((p) => p.id === page.id), [worldPages, page.id]);
  const availableWorlds = useMemo(() => MATERIALS.filter((w) => inWorld(page, w.id)), [page]);

  /* Reset interaction cue and replay counter when switching component or world. */
  useEffect(() => {
    setTouched(false);
    setReplayKey(0);
  }, [material, page.id]);

  useEffect(() => {
    setFailedUrl(null);
    setStatusNote("");
  }, [link]);

  useEffect(() => {
    if (copyState === "copied") {
      setFailedUrl(null);
      setStatusNote("Showcase link copied");
    } else if (copyState === "failed") {
      setFailedUrl(location.href);
      setStatusNote("Copy failed. Select the URL and copy it by hand.");
    }
  }, [copyState]);

  const setFrame = useCallback((next: ShowcaseFrame) => {
    setFrameState(next);
    syncSearch({ frame: next === "free" ? null : next, w: next === "resize" ? String(resizeWidth) : null });
  }, [resizeWidth]);

  const setWidth = useCallback((next: number) => {
    const cap = Math.min(RESIZE_MAX, Math.max(RESIZE_MIN, window.innerWidth - 48));
    const clamped = Math.max(RESIZE_MIN, Math.min(cap, Math.round(next)));
    setResizeWidth(clamped);
    syncSearch({ w: String(clamped) });
  }, []);

  const stepComponent = useCallback(
    (delta: number) => {
      if (worldPages.length < 2 || index < 0) return;
      const target = worldPages[(index + delta + worldPages.length) % worldPages.length]!;
      navigate(`${material}/take/${target.id}`, { replace: true, preserveQuery: true });
    },
    [worldPages, index, material],
  );

  const replay = useCallback(() => {
    setTouched(false);
    setReplayKey((k) => k + 1);
    setStatusNote(`Replayed ${page.title}`);
  }, [page.title]);

  const copyLink = useCallback(() => {
    copyText(location.href);
  }, [copyText]);

  /* Keyboard shortcuts: H toggles chrome, Esc restores chrome, R replays, [ / ] steps components.
     Ignored while typing in any editable control inside the showcased component. */
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setChromeHidden((v) => !v);
      } else if (e.key === "Escape" && chromeHidden) {
        e.preventDefault();
        setChromeHidden(false);
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        replay();
      } else if (e.key === "[") {
        e.preventDefault();
        stepComponent(-1);
      } else if (e.key === "]") {
        e.preventDefault();
        stepComponent(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chromeHidden, replay, stepComponent]);

  const onHandleDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startW: resizeWidth };
    setDragging(true);
    setTouched(true);
  };

  const onHandleMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    /* Container stays centered on the stage, so moving the right edge by dx widens the box by 2 * dx (1:1 under pointer). */
    const dx = e.clientX - dragRef.current.startX;
    const cap = Math.min(RESIZE_MAX, Math.max(RESIZE_MIN, window.innerWidth - 48));
    const next = Math.max(RESIZE_MIN, Math.min(cap, Math.round(dragRef.current.startW + dx * 2)));
    setResizeWidth(next);
  };

  const onHandleUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    dragRef.current = null;
    setDragging(false);
    syncSearch({ w: String(resizeWidth) });
  };

  const onHandleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 64 : 16;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setWidth(resizeWidth - step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setWidth(resizeWidth + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      setWidth(RESIZE_MIN);
    } else if (e.key === "End") {
      e.preventDefault();
      setWidth(RESIZE_MAX);
    }
  };

  const hint = interactionHint(page, Boolean(fun));
  const lede = lineIn(page, "lede", material);
  const autoPlay = new URLSearchParams(location.search).get("still") !== "1";

  const liveComponent = (
    <Toaster>
      <PreviewContext.Provider value="tile">
        <SelfRunProvider on={autoPlay}>
          <Suspense fallback={null}>
            <div
              key={`${material}:${page.id}:${replayKey}`}
              onPointerDown={(e) => e.isTrusted && setTouched(true)}
              onKeyDown={(e) => e.isTrusted && setTouched(true)}
              className="grid w-full min-w-0 place-items-center [&>*]:min-w-0"
            >
              <page.Component />
            </div>
          </Suspense>
        </SelfRunProvider>
      </PreviewContext.Provider>
    </Toaster>
  );

  const stageSurfaceClass = device
    ? DEVICE_PLATE
    : plain
      ? "bg-canvas outline-1 -outline-offset-1 outline-line"
      : flat
        ? "rounded-surface bg-well"
        : "rounded-surface bg-surface-1 outline-1 -outline-offset-1 outline-line";

  let stageBody: ReactNode;
  if (frame === "square") {
    stageBody = (
      <div
        ref={setFrameEl}
        data-showcase-capture=""
        data-part={device ? "plate" : undefined}
        className={
          "@container relative grid aspect-square w-full max-w-[min(74svh,640px)] min-w-0 place-items-center overflow-hidden p-6 sm:p-12 contain-layout " +
          (chromeHidden
            ? device
              ? DEVICE_PLATE
              : flat
                ? "bg-well"
                : "bg-canvas"
            : stageSurfaceClass + (flat ? " outline-1 -outline-offset-1 outline-line" : ""))
        }
      >
        <OverlayRoot container={frameEl}>{liveComponent}</OverlayRoot>
      </div>
    );
  } else if (frame === "phone") {
    stageBody = (
      <div
        ref={setFrameEl}
        data-showcase-capture=""
        data-part={device ? "plate" : undefined}
        className={
          "@container relative grid w-full max-w-[390px] min-h-136 max-h-[min(76svh,760px)] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden contain-layout " +
          (device
            ? DEVICE_PLATE
            : plain
              ? "bg-canvas outline-1 -outline-offset-1 outline-line"
              : "rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line shadow-float")
        }
      >
        <div aria-hidden="true" className="flex items-center justify-center pt-3 pb-1">
          <span className="h-1 w-12 rounded-pill bg-line-strong" />
        </div>
        <div className="grid min-h-0 min-w-0 place-items-center overflow-y-auto px-4 py-6">
          <DeviceProvider mode="phone">
            <OverlayRoot container={frameEl}>{liveComponent}</OverlayRoot>
          </DeviceProvider>
        </div>
        <div aria-hidden="true" className="flex items-center justify-center pt-1 pb-3">
          <span className="h-1 w-24 rounded-pill bg-line-strong" />
        </div>
      </div>
    );
  } else if (frame === "resize") {
    stageBody = (
      <div className="grid w-full justify-items-center gap-3">
        {!chromeHidden && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-caption text-fg-muted">
            <span className="font-mono tabular-nums text-fg">{resizeWidth}px</span>
            <span aria-hidden="true" className="text-fg-subtle">·</span>
            <div role="group" aria-label="Preset widths" className="flex items-center gap-1">
              {RESIZE_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant={Math.abs(resizeWidth - preset) <= 4 ? "secondary" : "ghost"}
                  aria-pressed={Math.abs(resizeWidth - preset) <= 4}
                  onClick={() => setWidth(preset)}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div
          ref={setFrameEl}
          data-showcase-capture=""
          data-part={device ? "plate" : undefined}
          style={{ width: `min(100%, ${resizeWidth}px)` }}
          className={
            "@container relative grid min-h-80 min-w-0 place-items-center overflow-visible p-6 sm:p-8 contain-layout " +
            stageSurfaceClass +
            (flat ? " outline-1 -outline-offset-1 outline-line" : "")
          }
        >
          <OverlayRoot container={frameEl}>{liveComponent}</OverlayRoot>
          {!chromeHidden && (
            <button
              type="button"
              role="slider"
              aria-label="Resize showcase width"
              aria-valuemin={RESIZE_MIN}
              aria-valuemax={RESIZE_MAX}
              aria-valuenow={resizeWidth}
              aria-valuetext={`${resizeWidth} pixels`}
              onPointerDown={onHandleDown}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              onDoubleClick={() => setWidth(RESIZE_DEFAULT)}
              onKeyDown={onHandleKey}
              className={
                "group/handle absolute top-1/2 -right-3 flex h-16 w-6 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-control " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              }
            >
              <span
                aria-hidden="true"
                className={
                  "h-10 w-1.5 rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
                  (dragging ? "bg-fg" : "bg-line-strong group-hover/handle:bg-fg-muted")
                }
              />
            </button>
          )}
        </div>
      </div>
    );
  } else {
    /* Free: calm full-viewport stage at 1:1 product scale (philpitus.com/try style). */
    stageBody = (
      <div
        data-showcase-capture=""
        data-part={device ? "plate" : undefined}
        className={
          "@container grid w-full max-w-4xl min-w-0 place-items-center " +
          (device ? DEVICE_PLATE + " p-8 sm:p-12" : "p-4 sm:p-8")
        }
      >
        {liveComponent}
      </div>
    );
  }

  return (
    <div
      data-showcase=""
      data-showcase-frame={frame}
      data-showcase-chrome={chromeHidden ? "hidden" : "visible"}
      className="relative grid min-h-dvh w-full grid-rows-[auto_minmax(0,1fr)_auto] bg-canvas text-fg"
    >
      {/* Top 3-slot bar — hidden completely in clean record/present mode. */}
      {!chromeHidden ? (
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-[max(var(--space-4),env(safe-area-inset-top,0px))] pb-2 sm:px-6">
          <div className="flex min-w-0 items-center justify-self-start">
            <a href={routeHref(material)} className={TOP_LINK + " -ml-2"}>
              <ChevronLeftIcon />
              <span className="truncate">{world.name}</span>
            </a>
          </div>
          <div className="flex min-w-0 items-center gap-1 justify-self-center">
            {worldPages.length > 1 && (
              <Button iconOnly size="sm" variant="ghost" aria-label="Previous component" title="Previous ([)" onClick={() => stepComponent(-1)}>
                <ChevronLeftIcon />
              </Button>
            )}
            <h1 ref={titleRef} tabIndex={-1} className="min-w-0 truncate px-1 text-body font-title text-fg outline-none">
              {page.title}
            </h1>
            {worldPages.length > 1 && (
              <Button iconOnly size="sm" variant="ghost" aria-label="Next component" title="Next (])" onClick={() => stepComponent(1)}>
                <ChevronRightIcon />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1 justify-self-end">
            <Button size="sm" variant="ghost" icon={<RetryIcon />} title="Replay (R)" onClick={replay}>
              <span className="max-sm:sr-only">Replay</span>
            </Button>
            <a href={routeHref(`${material}/${page.id}`)} className={TOP_LINK}>
              <span className="max-sm:sr-only">Page</span>
              <ArrowUpRightIcon />
            </a>
            <Button size="sm" variant="ghost" icon={<EyeOffIcon />} title="Hide controls (H)" onClick={() => setChromeHidden(true)}>
              <span className="max-sm:sr-only">Hide UI</span>
            </Button>
          </div>
        </header>
      ) : (
        <div aria-hidden="true" />
      )}

      {/* Center studio stage */}
      <main id="main" tabIndex={-1} className="grid min-h-0 min-w-0 place-items-center px-4 py-6 outline-none sm:px-8">
        <div className="grid w-full min-w-0 justify-items-center gap-4">
          {stageBody}
          {!chromeHidden && (
            <div className="grid min-h-6 justify-items-center text-center">
              {!touched && hint ? (
                <p data-showcase-hint="" className="text-caption text-fg-subtle">
                  {hint}
                </p>
              ) : lede ? (
                <p className="max-w-xl text-caption text-fg-muted">{lede}</p>
              ) : null}
            </div>
          )}
        </div>
      </main>

      {/* Bottom studio dock — frame, world, theme/finish, and share link. */}
      {!chromeHidden ? (
        <footer className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-[max(var(--space-6),env(safe-area-inset-bottom,0px))]">
          <div
            data-stage-controls=""
            role="toolbar"
            aria-label="Showcase controls"
            className={
              "flex flex-wrap items-center justify-center gap-2 p-1 sm:gap-1 " +
              (plain
                ? "border border-line bg-canvas"
                : "rounded-surface bg-surface-1 outline-1 -outline-offset-1 outline-line")
            }
          >
            <div role="group" aria-label="Stage frame" className="flex items-center gap-1">
              {FRAMES.map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant={frame === f.id ? "secondary" : "ghost"}
                  aria-pressed={frame === f.id}
                  onClick={() => setFrame(f.id)}
                >
                  {f.label}
                </Button>
              ))}
            </div>

            {availableWorlds.length > 1 && (
              <>
                <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-line sm:block" />
                <Popover open={worldOpen} onOpenChange={setWorldOpen}>
                  <PopoverTrigger asChild>
                    <Button size="sm" variant="ghost" aria-label={`Switch world, current ${world.name}`}>
                      {world.name}
                      <ChevronDownIcon />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent label="World" side="top" align="center" size="sm" padded={false}>
                    <div role="group" aria-label="Available worlds" className="grid p-1">
                      {availableWorlds.map((w) => {
                        const active = w.id === material;
                        return (
                          <PopoverClose key={w.id} asChild>
                            <button
                              type="button"
                              aria-current={active ? "true" : undefined}
                              onClick={() => {
                                if (w.id !== material) {
                                  navigate(`${w.id}/take/${page.id}`, { replace: true, preserveQuery: true });
                                }
                              }}
                              className={
                                "flex h-control-md w-full items-center justify-between gap-2 rounded-control px-3 text-left text-small select-none " +
                                "transition-colors duration-(--dur-instant) ease-matter " +
                                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                                (active ? "bg-surface-2 font-title text-fg" : "text-fg-muted hover:bg-surface-2 hover:text-fg")
                              }
                            >
                              <span>{w.name}</span>
                              {active && <CheckIcon className="text-fg" />}
                            </button>
                          </PopoverClose>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
              </>
            )}

            <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-line sm:block" />
            <ThemeToggle />
            {device && <FinishKey />}
            {device && <MuteKey muted={muted} setMuted={setMuted} />}

            <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-line sm:block" />
            <Button
              size="sm"
              variant="ghost"
              icon={copyState === "copied" ? <CheckIcon /> : <LinkIcon />}
              onClick={copyLink}
              title={`Copy ${takeAddress(material, page.id)}`}
            >
              <span className="max-sm:sr-only">
                {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy link"}
              </span>
            </Button>
          </div>
          {failedUrl && (
            <div className="mt-2 flex items-center justify-center gap-2">
              <input
                type="text"
                readOnly
                value={failedUrl}
                aria-label="Showcase link"
                onFocus={(e) => e.currentTarget.select()}
                className="h-control-sm w-full max-w-sm rounded-control border border-line-control bg-surface-1 px-control-pad-sm text-small text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>
          )}
        </footer>
      ) : (
        <div aria-hidden="true" />
      )}

      {/* When chrome is hidden interactively (via H or Hide UI), keep a discreet hover/focus escape hatch.
          When ?chrome=0 or ?record=1 is passed in the URL for automated recording, omit it completely. */}
      {chromeHidden && !recordMode && (
        <div className="fixed right-4 bottom-4 z-50">
          <Button
            size="sm"
            variant="secondary"
            icon={<EyeIcon />}
            onClick={() => setChromeHidden(false)}
            className="opacity-20 transition-opacity duration-(--dur-instant) ease-matter hover:opacity-100 focus-visible:opacity-100"
          >
            Show UI (H)
          </Button>
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {statusNote}
      </span>
    </div>
  );
}
