/**
 * WorldSwitcher & SpaceTopNav: visual popover panel to navigate across all eight worlds (Press, Flat, Device, Plain,
 * Rack, Heat, Quiet) using purpose-built miniature UI specimens rendered in each world's real tokens and typeface, plus the
 * active world's sub-pages (Overview, Components, About, Sound), full-bleed spaces, and gallery views.
 *
 * - Ultra-minimal top bar (Q3-C): the header keeps only Home / [World ▾] on the left and theme (plus Device mute) on
 *   the right; the active world's pages and Spaces live cleanly inside the popover.
 * - Anchored floating popover on desktop (3×2 visual specimen grid + active world strip + Spaces strip), and a bottom
 *   DialogSheet on phones (< 640px) so it stays native on touch and never overflows 320px.
 * - Every destination is a real clean-path <a> link (no #).
 */
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixPopover from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import { useDevice, useExit, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { ChartBarIcon, ChevronDownIcon, MoonIcon, SlidersIcon, SunIcon, TerminalIcon, XIcon } from "@/components/icons";
import { useCustomize, useDark } from "./customize-state";
import { DEVICE_PLATE } from "./kit";
import { lookAttributes, materialOf, MATERIALS, type Material, type MaterialInfo } from "./look";
import { routeHref } from "./route";

export type SpaceEntry = {
  id: string;
  label: string;
  world: Material;
  route: string;
  icon: "workspace" | "analytics" | "settings";
};

export type WorldHere = "home" | "components" | "about" | "own" | "page";

export const SPACES: SpaceEntry[] = [
  { id: "agent-workspace", label: "Depth · Agent workspace", world: "flat", route: "flat/agent-workspace", icon: "workspace" },
  { id: "flat-analytics", label: "Depth · Usage & analytics", world: "flat", route: "flat/flat-analytics", icon: "analytics" },
  { id: "flat-settings", label: "Depth · Studio settings", world: "flat", route: "flat/flat-settings", icon: "settings" },
  { id: "press-agent-workspace", label: "Press · Agent workspace", world: "press", route: "press/press-agent-workspace", icon: "workspace" },
  { id: "device-agent-workspace", label: "Device · Agent console", world: "device", route: "device/device-agent-workspace", icon: "workspace" },
];

const HEAT_STRIPES = "[background-image:repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)]";

/** Purpose-built miniature UI specimen rendered natively at card size inside each world's real tokens and typeface. */
function WorldSpecimenThumb({ world, dark }: { world: MaterialInfo; dark: boolean }) {
  const scope = lookAttributes({ accent: "world", material: world.id }, dark);

  if (world.id === "press") {
    return (
      <div
        {...scope}
        aria-hidden="true"
        className="flex h-24 w-full flex-col justify-between overflow-hidden rounded-surface bg-canvas p-2.5 font-sans text-fg outline-1 -outline-offset-1 outline-line [--radius-control:4px] [--radius-surface:8px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-caption font-title text-fg-muted">Release v2.4</span>
          <span className="shrink-0 rounded-control bg-surface-2 px-1.5 py-0.5 text-caption font-title text-accent-text outline-1 -outline-offset-1 outline-line">
            Live
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-control bg-tray p-1 shadow-(--tray-shade)">
          <span className="flex-1 rounded-control bg-accent py-1 text-center text-caption font-title text-accent-fg shadow-(--block-lift)">
            Deploy
          </span>
          <span className="rounded-control bg-block px-2 py-1 text-caption font-title text-fg shadow-(--block-lift)">
            Logs
          </span>
        </div>
      </div>
    );
  }

  if (world.id === "flat") {
    return (
      <div
        {...scope}
        aria-hidden="true"
        className="flex h-24 w-full items-center justify-center overflow-hidden rounded-surface bg-canvas p-2.5 font-sans text-fg"
      >
        <div className="flex w-full items-center justify-between gap-1.5 rounded-surface bg-surface-1 px-2.5 py-2">
          <div className="grid min-w-0 leading-tight">
            <span className="text-caption font-normal text-fg-muted">Readers</span>
            <span className="text-h2 font-label text-fg tabular-nums leading-none">1,204</span>
          </div>
          <span className="shrink-0 rounded-control bg-accent px-2.5 py-1 text-caption font-title text-accent-fg">
            Follow
          </span>
        </div>
      </div>
    );
  }

  if (world.id === "device") {
    return (
      <div {...scope} aria-hidden="true" className="h-24 w-full [--radius-control:4px] [--radius-surface:8px]">
        <div className={"flex h-full w-full flex-col justify-between overflow-hidden p-2.5 font-sans text-fg " + DEVICE_PLATE}>
          <div className="flex items-center justify-between rounded-control bg-field px-2.5 py-1.5 outline-1 -outline-offset-1 outline-field-line">
            <span className="text-small font-title tracking-wider text-field-ink tabular-nums">00:24</span>
            <span className="flex items-center gap-1.5 text-caption text-field-ink-subtle">
              <span className="inline-block size-1.5 rounded-pill bg-accent" />
              <span>Wait</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex-1 rounded-control bg-block py-1 text-center text-caption font-title text-fg shadow-(--key-lift)">
              Approve
            </span>
            <span className="rounded-control bg-block px-2 py-1 text-caption font-title text-fg shadow-(--key-lift)">
              Hold
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (world.id === "plain") {
    return (
      <div
        {...scope}
        aria-hidden="true"
        className="flex h-24 w-full flex-col justify-between overflow-hidden rounded-surface bg-canvas p-2.5 font-sans text-fg outline-1 -outline-offset-1 outline-line"
      >
        <div className="grid gap-0.5">
          <span className="text-caption font-normal text-fg-muted">Project</span>
          <span className="border-b border-line-control pb-0.5 text-caption font-normal text-fg">Halo site</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="border-x border-fg px-1.5 py-0.5 text-caption font-title text-fg">Start</span>
          <span className="text-caption font-normal text-accent-text underline underline-offset-2">View docs</span>
        </div>
      </div>
    );
  }

  if (world.id === "rack") {
    return (
      <div
        {...scope}
        aria-hidden="true"
        className="flex h-24 w-full flex-col justify-between overflow-hidden rounded-surface bg-canvas p-2 font-sans text-fg outline-1 -outline-offset-1 outline-line-strong"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption font-title text-fg tabular-nums">124 BPM · 3/3</span>
          <span className="rounded-control bg-accent px-1.5 py-0.5 text-caption font-label leading-none text-accent-fg outline-1 -outline-offset-1 outline-fg">
            On
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          <span className="truncate rounded-control bg-data-amber-tint px-1 py-1.5 text-center text-caption font-title text-data-amber-text outline-1 -outline-offset-1 outline-line-strong">
            Kick
          </span>
          <span className="truncate rounded-control bg-data-blue-tint px-1 py-1.5 text-center text-caption font-title text-data-blue-text outline-1 -outline-offset-1 outline-line-strong">
            Bass
          </span>
          <span className="truncate rounded-control bg-data-violet-tint px-1 py-1.5 text-center text-caption font-title text-data-violet-text outline-1 -outline-offset-1 outline-line-strong">
            Lead
          </span>
        </div>
      </div>
    );
  }

  /* Quiet Flat: ink on white paper over the light ground, a 0.5px ring and a lit ink key (the world's own tokens, nothing written). */
  if (world.id === "calm") {
    return (
      <div {...scope} aria-hidden="true" className="relative h-24 w-full overflow-hidden rounded-surface bg-canvas p-3 font-sans text-fg">
        <div className="matter-paper grid gap-2 rounded-surface px-3 py-2.5">
          <span className="text-caption font-normal text-fg-muted">Balance</span>
          <div className="flex items-end justify-between gap-2">
            <span className="text-h2 font-label text-fg tabular-nums leading-none">$350</span>
            <span className="matter-lit grid h-6 place-items-center rounded-control px-2.5 text-caption font-label text-[color:var(--calm-on-accent)]">Pay</span>
          </div>
        </div>
      </div>
    );
  }

  if (world.id === "quiet") {
    return (
      <div {...scope} aria-hidden="true" className="quiet-ground relative h-24 w-full overflow-hidden rounded-surface font-sans text-fg [--radius-surface:20px] [&::after]:absolute [&::before]:absolute">
        <div className="matter-paper absolute inset-x-3 top-3 grid gap-0.5 rounded-surface px-3 py-2">
          <span className="text-caption font-normal text-fg-muted">Buying power</span>
          <span className="text-h2 font-label tracking-tight text-fg tabular-nums leading-none">$350.00</span>
        </div>
      </div>
    );
  }

  /* Heat: striped header band, square dark/sepia slab, amber bracketed selection. */
  return (
    <div
      {...scope}
      aria-hidden="true"
      className="flex h-24 w-full flex-col justify-between overflow-hidden rounded-surface bg-canvas font-sans text-fg outline-1 -outline-offset-1 outline-line-strong"
    >
      <div className={"flex items-center justify-between border-b border-line-strong px-2.5 py-1 " + HEAT_STRIPES}>
        <span className="text-caption font-label tracking-wider text-fg-muted">Tuning</span>
        <span className="bg-accent px-1 text-caption font-label leading-none text-accent-fg">×3</span>
      </div>
      <div className="grid gap-1 px-2.5 pb-2">
        <div className="flex items-center justify-between border-x-2 border-accent bg-accent-tint px-2 py-0.5 text-caption font-label text-accent-text">
          <span>Handling</span>
          <span>+2</span>
        </div>
        <div className="flex items-center justify-between px-2 text-caption font-normal text-fg-muted">
          <span>Nitrous</span>
          <span>Max</span>
        </div>
      </div>
    </div>
  );
}

const CARD_BASE =
  "matter-target relative group grid min-w-0 content-start gap-2 rounded-surface p-1.5 text-left select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";
const CARD_IDLE = "hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]";
const CARD_CURRENT =
  "bg-surface-2 outline-1 -outline-offset-1 outline-line-strong in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:bg-surface-3 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:outline-0 forced-colors:border";

const WORLD_PAGE_BASE =
  "matter-target relative inline-flex h-control-sm items-center rounded-control px-2.5 text-caption font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md ";
const WORLD_PAGE_IDLE = "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const WORLD_PAGE_CURRENT = "bg-surface-2 text-fg in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:bg-surface-3 forced-colors:border";

const SPACE_ROW_BASE =
  "matter-target relative flex min-h-9 min-w-0 items-center gap-2 rounded-control px-2.5 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11 ";
const SPACE_ROW_IDLE = "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const SPACE_ROW_CURRENT = "bg-surface-2 font-title text-fg in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:bg-surface-3 forced-colors:border";

const FOOT_LINK =
  "matter-target relative inline-flex h-control-sm items-center rounded-control px-2 text-caption font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

/** Shared content rendered inside both the desktop anchored popover and the phone bottom sheet. */
function SwitcherBody({
  current,
  here,
  activeSpace,
  dark,
  onPick,
}: {
  current?: Material;
  here?: WorldHere;
  activeSpace?: string;
  dark: boolean;
  onPick: () => void;
}) {
  const currentWorld = current ? materialOf(current) : null;
  const worldPages: { label: string; route: string; active: boolean }[] = current
    ? [
        { label: "Overview", route: current, active: here === "home" && !activeSpace },
        { label: "Components", route: `${current}/components`, active: here === "components" },
        { label: "About", route: `${current}/about`, active: here === "about" },
        ...(current === "device" ? [{ label: "Sound", route: "device/sound", active: here === "own" }] : []),
      ]
    : [];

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
                  <WorldSpecimenThumb world={w} dark={dark} />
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

      {currentWorld && (
        <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
          <span className="px-2 text-caption text-fg-subtle">{currentWorld.name}</span>
          {worldPages.map((p) => (
            <a
              key={p.route}
              href={routeHref(p.route)}
              aria-current={p.active ? "page" : undefined}
              onClick={onPick}
              className={WORLD_PAGE_BASE + (p.active ? WORLD_PAGE_CURRENT : WORLD_PAGE_IDLE)}
            >
              {p.label}
            </a>
          ))}
        </div>
      )}

      <div className="grid gap-1.5 border-t border-line pt-3 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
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

      <div className="flex flex-wrap items-center gap-1 border-t border-line pt-2.5 in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0">
        <a href={routeHref("showcase")} onClick={onPick} className={FOOT_LINK}>
          Showcase
        </a>
        <a href={routeHref("compare-worlds")} onClick={onPick} className={FOOT_LINK}>
          Compare worlds
        </a>
        <a href={routeHref("changelog")} onClick={onPick} className={FOOT_LINK}>
          Changelog
        </a>
        <a href={routeHref("ai")} onClick={onPick} className={FOOT_LINK}>
          AI tools
        </a>
      </div>
    </div>
  );
}

const FLOATING = ".matter-glass, [data-popover-surface]";
const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-blur:0px]";

const NUDGE: Record<"top" | "right" | "bottom" | "left", { x?: number; y?: number }> = {
  bottom: { y: -1 },
  top: { y: 1 },
  right: { x: -1 },
  left: { x: 1 },
};

/** Desktop anchored visual popover surface matching matter Popover's glass, solid-over-glass, and responsive motion rules. */
function DesktopPanel({
  align,
  current,
  here,
  activeSpace,
  dark,
  onPick,
}: {
  align: "start" | "center" | "end";
  current?: Material;
  here?: WorldHere;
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
          "matter-glass z-50 w-[min(42rem,calc(100vw-1.5rem))] max-h-[min(var(--radix-popover-content-available-height),46rem)] overflow-y-auto overscroll-contain rounded-surface p-3.5 text-fg outline-none [--glass-shadow:var(--shadow-modal)] " +
          "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-none in-[[data-material=plain]]:outline-1 in-[[data-material=plain]]:-outline-offset-1 in-[[data-material=plain]]:outline-line-control " +
          "in-[[data-material=heat]]:rounded-none " +
          (overFloating ? "[--glass-bg:var(--surface-2)] " : "") +
          FLAT_PANEL
        }
      >
        <SwitcherBody current={current} here={here} activeSpace={activeSpace} dark={dark} onPick={onPick} />
      </motion.div>
    </RadixPopover.Content>
  );
}

const NAV_BTN_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-control px-2 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md ";
const NAV_BTN_IDLE = "text-fg-muted hover:text-fg";
const NAV_BTN_ACTIVE = "text-fg";

const COMPACT_BTN =
  "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1 rounded-control px-2 text-caption font-title text-fg-subtle select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const BACKDROP_SCRIM = "fixed inset-0 z-40 bg-[color-mix(in_oklab,var(--canvas)_55%,transparent)] backdrop-blur-md";

/** Quiet header trigger that opens the visual 2×3 / 3×2 Worlds, active-world pages & Spaces popover (or bottom sheet on phones). */
export function WorldSwitcher({
  current,
  here,
  activeSpace,
  activeHere = false,
  align = "start",
  compact = false,
  label = "Worlds",
}: {
  current?: Material;
  /** Active sub-page inside the current world, highlighted inside the popover's world strip. */
  here?: WorldHere;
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
  const fadeIn = useTransition("instant");
  const fadeOut = useExit("instant");
  const close = useCallback(() => setOpen(false), []);

  const triggerButton = (
    <button
      type="button"
      aria-label={`${label}, switch world or space`}
      className={compact ? COMPACT_BTN : NAV_BTN_BASE + (activeHere || open ? NAV_BTN_ACTIVE : NAV_BTN_IDLE)}
    >
      <span>{label}</span>
      <ChevronDownIcon
        size={12}
        aria-hidden="true"
        className={
          "text-fg-subtle transition-transform duration-(--dur-instant) ease-matter " + (open ? "rotate-180" : "rotate-0")
        }
      />
    </button>
  );

  if (phone) {
    return (
      <RadixDialog.Root open={open} onOpenChange={setOpen}>
        <RadixDialog.Trigger asChild>{triggerButton}</RadixDialog.Trigger>
        <RadixDialog.Portal container={overlayRoot} forceMount>
          <AnimatePresence>
            {open && (
              <motion.div
                key="phone-blur"
                data-switcher-backdrop=""
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: fadeIn }}
                exit={{ opacity: 0, transition: fadeOut }}
                className="pointer-events-none fixed inset-0 z-40 backdrop-blur-md"
              />
            )}
          </AnimatePresence>
        </RadixDialog.Portal>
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
            <SwitcherBody current={current} here={here} activeSpace={activeSpace} dark={dark} onPick={close} />
          </div>
        </DialogSheet>
      </RadixDialog.Root>
    );
  }

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>{triggerButton}</RadixPopover.Trigger>
      <RadixPopover.Portal container={overlayRoot} forceMount>
        <AnimatePresence>
          {open && (
            <motion.div
              key="backdrop"
              data-switcher-backdrop=""
              aria-hidden="true"
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: fadeIn }}
              exit={{ opacity: 0, transition: fadeOut }}
              className={BACKDROP_SCRIM}
            />
          )}
          {open && (
            <DesktopPanel
              key="panel"
              align={align}
              current={current}
              here={here}
              activeSpace={activeSpace}
              dark={dark}
              onPick={close}
            />
          )}
        </AnimatePresence>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

/** One quiet ghost control to flip between light and dark, shared across WorldSite and Shell. */
export function ThemeToggle() {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      title={label}
      icon={dark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? "Light" : "Dark"}
    </Button>
  );
}

/** Ultra-minimal top actions bar for full-bleed spaces: just the visual WorldSwitcher and Light/Dark toggle. */
export function SpaceTopNav({
  material,
  activeSpace,
}: {
  material: "flat" | "press" | "device";
  activeSpace: "agent-workspace" | "flat-analytics" | "flat-settings" | "press-agent-workspace" | "device-agent-workspace";
}) {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const worldName = material === "flat" ? "Depth" : material === "press" ? "Press" : "Device";

  return (
    <>
      <WorldSwitcher current={material} here="page" activeSpace={activeSpace} label={worldName} align="end" compact />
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
