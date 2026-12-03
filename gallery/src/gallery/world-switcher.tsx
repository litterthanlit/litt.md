/**
 * WorldSwitcher & SpaceTopNav: visual popover panel to navigate across all six worlds (Press, Flat, Device, Plain,
 * Rack, Heat) using scaled live renders of each world's Cover scene, plus full-bleed spaces and the gallery views.
 *
 * - Quiet at rest: a single trigger in the header (the active world's name + chevron inside a world, or "Worlds" in
 *   the gallery shell). Hovering or focusing the trigger preloads all six Cover scenes so opening is instant.
 * - Anchored floating popover on desktop (3×2 visual grid of live scaled Cover scenes + compact Spaces strip), and a
 *   bottom DialogSheet on phones (< 640px) so it stays native on touch and never overflows 320px.
 * - Every destination is a real clean-path <a> link (no #).
 */
import { Suspense, use, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixPopover from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import { MaterialProvider, StillMotion, useDevice, useExit, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { ChartBarIcon, ChevronDownIcon, MoonIcon, SlidersIcon, SunIcon, TerminalIcon, XIcon } from "@/components/icons";
import { useCustomize, useDark } from "./customize-state";
import { lookAttributes, MATERIALS, type Material, type MaterialInfo } from "./look";
import { routeHref } from "./route";
import { scenesOf } from "./systems";

export type SpaceEntry = {
  id: string;
  label: string;
  world: Material;
  route: string;
  icon: "workspace" | "analytics" | "settings";
};

export const SPACES: SpaceEntry[] = [
  { id: "agent-workspace", label: "Flat · Agent workspace", world: "flat", route: "flat/agent-workspace", icon: "workspace" },
  { id: "flat-analytics", label: "Flat · Usage & analytics", world: "flat", route: "flat/flat-analytics", icon: "analytics" },
  { id: "flat-settings", label: "Flat · Studio settings", world: "flat", route: "flat/flat-settings", icon: "settings" },
  { id: "press-agent-workspace", label: "Press · Agent workspace", world: "press", route: "press/press-agent-workspace", icon: "workspace" },
];

/** Warm every world's Cover scene chunk once on hover/focus so opening the visual switcher is immediate. */
let warmed = false;
function warmAllWorlds() {
  if (warmed) return;
  warmed = true;
  for (const m of MATERIALS) void scenesOf(m.id);
}

const SCENE_WIDTH = 448;

/** Live Cover scene from systems/<world>.tsx, rendered inside the world's real tokens and scaled cleanly to the card. */
function CoverScene({ world }: { world: MaterialInfo }) {
  const { scenes, cover } = use(scenesOf(world.id));
  const scene = scenes.find((s) => s.id === cover) ?? scenes[0];
  if (!scene) return null;
  const { Render } = scene;
  return (
    <MaterialProvider material={world.id}>
      <StillMotion active>
        <div className="grid w-full min-w-0 px-5 pt-5">
          <Render />
        </div>
      </StillMotion>
    </MaterialProvider>
  );
}

/** Clipped miniature viewport showing a world's live Cover scene at exact geometric scale. */
function WorldCoverThumb({ world, dark }: { world: MaterialInfo; dark: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.42);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(0.65, Math.max(0.24, w / SCENE_WIDTH)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={box}
      {...lookAttributes({ accent: "world", material: world.id }, dark)}
      aria-hidden="true"
      inert
      className="relative h-24 w-full overflow-hidden rounded-surface bg-canvas text-fg outline-1 -outline-offset-1 outline-line"
    >
      <div
        className="pointer-events-none origin-top-left select-none [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
        style={{ width: SCENE_WIDTH, height: Math.ceil(96 / scale), transform: `scale(${scale})` }}
      >
        <Suspense fallback={<div className="h-full w-full bg-well" />}>
          <CoverScene world={world} />
        </Suspense>
      </div>
    </div>
  );
}

const CARD_BASE =
  "litt-target relative group grid min-w-0 content-start gap-2 rounded-surface p-1.5 text-left select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";
const CARD_IDLE = "hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]";
const CARD_CURRENT =
  "bg-surface-2 outline-1 -outline-offset-1 outline-line-strong in-[[data-material=flat]]:bg-surface-3 in-[[data-material=flat]]:outline-0 forced-colors:border";

const SPACE_ROW_BASE =
  "litt-target relative flex min-h-9 min-w-0 items-center gap-2 rounded-control px-2.5 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11 ";
const SPACE_ROW_IDLE = "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const SPACE_ROW_CURRENT = "bg-surface-2 font-title text-fg in-[[data-material=flat]]:bg-surface-3 forced-colors:border";

const FOOT_LINK =
  "litt-target relative inline-flex h-control-sm items-center rounded-control px-2 text-caption font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

/** Shared content rendered inside both the desktop anchored popover and the phone bottom sheet. */
function SwitcherBody({
  current,
  activeSpace,
  dark,
  onPick,
}: {
  current?: Material;
  activeSpace?: string;
  dark: boolean;
  onPick: () => void;
}) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <p className="px-1.5 text-caption text-fg-subtle">Worlds</p>
        <ul aria-label="Worlds" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MATERIALS.map((w) => {
            const isCurrent = current === w.id && !activeSpace;
            return (
              <li key={w.id} className="grid min-w-0">
                <a
                  href={routeHref(w.id)}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={onPick}
                  className={CARD_BASE + (isCurrent ? CARD_CURRENT : CARD_IDLE)}
                >
                  <WorldCoverThumb world={w} dark={dark} />
                  <span className="grid min-w-0 gap-0.5 px-1 pb-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-small font-title text-fg">{w.name}</span>
                      {isCurrent && <span className="shrink-0 text-caption font-normal text-fg-muted">Current</span>}
                    </span>
                    <span className="truncate text-caption font-normal text-fg-muted">{w.line}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-1.5 border-t border-line pt-3 in-[[data-material=flat]]:border-t-0">
        <p className="px-2.5 text-caption text-fg-subtle">Spaces</p>
        <ul aria-label="Spaces" className="grid gap-1 sm:grid-cols-2">
          {SPACES.map((space) => {
            const isCurrent = activeSpace === space.id;
            const Icon = space.icon === "analytics" ? ChartBarIcon : space.icon === "settings" ? SlidersIcon : TerminalIcon;
            return (
              <li key={space.id} className="grid min-w-0">
                <a
                  href={routeHref(space.route)}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={onPick}
                  className={SPACE_ROW_BASE + (isCurrent ? SPACE_ROW_CURRENT : SPACE_ROW_IDLE)}
                >
                  <Icon size={14} aria-hidden="true" className="shrink-0 text-fg-subtle" />
                  <span className="min-w-0 flex-1 truncate">{space.label}</span>
                  {isCurrent && <span className="shrink-0 text-caption font-normal text-fg-muted">Current</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 in-[[data-material=flat]]:border-t-0">
        <a href={routeHref("systems")} onClick={onPick} className={FOOT_LINK}>
          All worlds &amp; studies
        </a>
        <a href={routeHref("overview")} onClick={onPick} className={FOOT_LINK}>
          Component overview
        </a>
      </div>
    </div>
  );
}

const FLOATING = ".litt-glass, [data-popover-surface]";
const FLAT_PANEL =
  "in-[[data-material=flat]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat]]:[--glass-border:transparent] " +
  "in-[[data-material=flat]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat]]:[--glass-blur:0px]";

const NUDGE: Record<"top" | "right" | "bottom" | "left", { x?: number; y?: number }> = {
  bottom: { y: -1 },
  top: { y: 1 },
  right: { x: -1 },
  left: { x: 1 },
};

/** Desktop anchored visual popover surface matching litt Popover's glass, solid-over-glass, and responsive motion rules. */
function DesktopPanel({
  align,
  current,
  activeSpace,
  dark,
  onPick,
}: {
  align: "start" | "center" | "end";
  current?: Material;
  activeSpace?: string;
  dark: boolean;
  onPick: () => void;
}) {
  const om = useOverlayMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = om.switches ? om.switchIn : springIn;
  const exit = om.switches ? om.switchOut : springOut;
  const fullTravel = useTravel();
  const travel = om.slides ? fullTravel : 0;
  const [placed, setPlaced] = useState<"top" | "right" | "bottom" | "left" | null>(null);
  const [overFloating, setOverFloating] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const s = el.getAttribute("data-side") as "top" | "right" | "bottom" | "left" | null;
    setPlaced(s ?? "bottom");
    const trigger = el.id ? document.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`) : null;
    setOverFloating(Boolean(trigger?.closest(FLOATING)));
  }, []);

  const dir = NUDGE[placed ?? "bottom"];
  const offset = { x: (dir.x ?? 0) * travel * 0.25, y: (dir.y ?? 0) * travel * 0.25 };
  const motionProps = {
    initial: { opacity: 0, scale: om.grow, ...offset },
    animate: { opacity: 1, scale: 1, x: 0, y: 0 },
    exit: { opacity: 0, scale: om.grow, ...offset, transition: exit },
    transition: enter,
  };

  return (
    <RadixPopover.Content
      ref={box}
      forceMount
      asChild
      side="bottom"
      align={align}
      sideOffset={8}
      collisionPadding={12}
      aria-label="Switch world or space"
    >
      <motion.div
        data-popover-surface=""
        {...motionProps}
        style={{ transformOrigin: "var(--radix-popover-content-transform-origin)" }}
        className={
          "litt-glass z-50 w-[min(42rem,calc(100vw-1.5rem))] max-h-[min(var(--radix-popover-content-available-height),44rem)] overflow-y-auto overscroll-contain rounded-surface p-3.5 text-fg outline-none " +
          "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-none in-[[data-material=plain]]:outline-1 in-[[data-material=plain]]:-outline-offset-1 in-[[data-material=plain]]:outline-line-control " +
          "in-[[data-material=heat]]:rounded-none " +
          (overFloating ? "[--glass-bg:var(--surface-2)] [--glass-shadow:var(--shadow-float)] " : "") +
          FLAT_PANEL
        }
      >
        <SwitcherBody current={current} activeSpace={activeSpace} dark={dark} onPick={onPick} />
      </motion.div>
    </RadixPopover.Content>
  );
}

const NAV_BTN_BASE =
  "litt-target relative inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-control px-2 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md ";
const NAV_BTN_IDLE = "text-fg-muted hover:text-fg";
const NAV_BTN_ACTIVE = "text-fg";

const COMPACT_BTN =
  "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1 rounded-control px-2 text-caption font-title text-fg-subtle select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const COMPACT_LINK_SM =
  "litt-target relative hidden h-8 cursor-pointer items-center gap-1 rounded-control px-2 text-caption text-fg-subtle select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:inline-flex";

/** Quiet header trigger that opens the visual 2×3 / 3×2 Worlds & Spaces popover (or bottom sheet on phones). */
export function WorldSwitcher({
  current,
  activeSpace,
  activeHere = false,
  align = "start",
  compact = false,
  label = "Worlds",
}: {
  current?: Material;
  activeSpace?: string;
  /** Highlight trigger in full ink when currently on this world's home. */
  activeHere?: boolean;
  align?: "start" | "center" | "end";
  compact?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const dark = useDark();
  const { compact: phone } = useDevice();
  const overlayRoot = useOverlayRoot();
  const close = useCallback(() => setOpen(false), []);

  const triggerButton = (
    <button
      type="button"
      aria-label={`Switch world or space (${label})`}
      onPointerEnter={warmAllWorlds}
      onFocus={warmAllWorlds}
      className={compact ? COMPACT_BTN : NAV_BTN_BASE + (activeHere || open ? NAV_BTN_ACTIVE : NAV_BTN_IDLE)}
    >
      <span>{label}</span>
      <ChevronDownIcon
        size={12}
        aria-hidden="true"
        className={
          "text-fg-subtle transition-transform duration-(--dur-instant) ease-litt " + (open ? "rotate-180" : "rotate-0")
        }
      />
    </button>
  );

  if (phone) {
    return (
      <RadixDialog.Root open={open} onOpenChange={(next) => (next && warmAllWorlds(), setOpen(next))}>
        <RadixDialog.Trigger asChild>{triggerButton}</RadixDialog.Trigger>
        <DialogSheet open={open} onDismiss={close} described={false} className={FLAT_PANEL}>
          <div className="grid gap-3 px-4 pt-3 pb-5">
            <div className="flex items-center justify-between gap-2">
              <RadixDialog.Title className="text-body font-title text-fg">Switch world</RadixDialog.Title>
              <RadixDialog.Close asChild>
                <Button iconOnly size="sm" variant="ghost" aria-label="Close">
                  <XIcon />
                </Button>
              </RadixDialog.Close>
            </div>
            <SwitcherBody current={current} activeSpace={activeSpace} dark={dark} onPick={close} />
          </div>
        </DialogSheet>
      </RadixDialog.Root>
    );
  }

  return (
    <RadixPopover.Root open={open} onOpenChange={(next) => (next && warmAllWorlds(), setOpen(next))}>
      <RadixPopover.Trigger asChild>{triggerButton}</RadixPopover.Trigger>
      <RadixPopover.Portal container={overlayRoot} forceMount>
        <AnimatePresence>
          {open && <DesktopPanel align={align} current={current} activeSpace={activeSpace} dark={dark} onPick={close} />}
        </AnimatePresence>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

/** Shared top actions bar for full-bleed spaces (Flat Agent Workspace, Flat Usage & Analytics, Flat Studio Settings, Press Agent Workspace). */
export function SpaceTopNav({
  material,
  activeSpace,
}: {
  material: "flat" | "press";
  activeSpace: "agent-workspace" | "flat-analytics" | "flat-settings" | "press-agent-workspace";
}) {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const worldName = material === "flat" ? "Flat" : "Press";

  return (
    <>
      <WorldSwitcher current={material} activeSpace={activeSpace} label={worldName} align="end" compact />
      <a href={routeHref(`${material}/components`)} className={COMPACT_LINK_SM}>
        Components
      </a>
      <button
        type="button"
        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className={COMPACT_BTN}
      >
        {dark ? <SunIcon size={13} /> : <MoonIcon size={13} />}
        <span>{dark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}
