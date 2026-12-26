/**
 * WorldSwitcher & SpaceTopNav: compact keyboard-operable popover (desktop) and native bottom
 * DialogSheet (phone < 640px) listing all seven worlds with each world's name, one-line tagline
 * from look.ts, and a checkmark on the current world.
 *
 * - Switching worlds keeps the visitor on the same page (e.g. /depth/button -> /device/button).
 * - If the target world lacks the current page, lands on that world's Button page and announces
 *   it once in the app's polite live region (live-announce.tsx).
 * - ArrowUp/ArrowDown/Home/End move focus across worlds; Enter picks; Esc closes and returns
 *   focus to the trigger.
 * - Under prefers-reduced-motion: reduce, the popover and sheet appear without movement.
 */
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixPopover from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import { useDevice, useExit, useMotionDial, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { CheckIcon, ChevronDownIcon, MoonIcon, SunIcon, XIcon } from "@/components/icons";
import { useCustomize, useDark } from "./customize-state";
import { announcePolite } from "./live-announce";
import { internalRoute, materialOf, MATERIALS, type Material } from "./look";
import { inWorld, pages } from "./registry";
import { routeHref, WORLD_INDEXES } from "./route";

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
  { id: "dashboard", label: "Depth · Usage & analytics", world: "flat", route: "flat/dashboard", icon: "analytics" },
  { id: "settings", label: "Depth · Studio settings", world: "flat", route: "flat/settings", icon: "settings" },
  { id: "agent-workspace", label: "Press · Agent workspace", world: "press", route: "press/agent-workspace", icon: "workspace" },
  { id: "agent-workspace", label: "Device · Agent workspace", world: "device", route: "device/agent-workspace", icon: "workspace" },
];

const WORLD_IDS = new Set<string>(MATERIALS.map((m) => m.id));

/** Resolves the destination route when switching to `target`, preserving the current page where possible. */
export function resolveWorldTarget(
  target: Material,
  activeRoute?: string,
  pageTitle?: string,
): { route: string; fallbackNotice: string | null } {
  const clean = internalRoute((activeRoute ?? "").replace(/^#/, "").replace(/^\/+/, "").replace(/\/+$/, ""));
  const [first = "", ...restParts] = clean.split("/");
  const sub = restParts.join("/");

  /* On /systems or any non-world page, or at a world's opening Button route, open target world's opening Button page. */
  if (!WORLD_IDS.has(first) || !sub) {
    return { route: target, fallbackNotice: null };
  }

  if (sub === "about" || sub === "components" || WORLD_INDEXES.includes(sub)) {
    return { route: `${target}/${sub}`, fallbackNotice: null };
  }

  const targetName = materialOf(target).name;

  if (sub.startsWith("study/")) {
    if (target === "flat") return { route: clean, fallbackNotice: null };
    return {
      route: target,
      fallbackNotice: `${pageTitle ?? "That study"} isn't in ${targetName}. Opened Button instead.`,
    };
  }

  if (sub === "sound") {
    if (target === "device") return { route: "device/sound", fallbackNotice: null };
    return {
      route: target,
      fallbackNotice: `Sound isn't in ${targetName}. Opened Button instead.`,
    };
  }

  const found = pages.find((p) => p.id === sub && p.group && p.group !== "Worlds" && !p.world);
  if (found && inWorld(found, target)) {
    return { route: `${target}/${found.id}`, fallbackNotice: null };
  }

  return {
    route: target,
    fallbackNotice: `${found?.title ?? pageTitle ?? sub} isn't in ${targetName}. Opened Button instead.`,
  };
}

/* Keep the inner curve concentric with its panel, including square worlds. */
const ROW_BASE =
  "matter-target relative flex w-full min-w-0 min-h-15 items-center justify-between gap-3 px-3 py-1 text-left " +
  "rounded-control [--radius-control:max(0px,calc(var(--radius-surface)_-_var(--world-inset)))] " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus ";

const ROW_IDLE = "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";
const ROW_CURRENT =
  "bg-surface-2 in-[[data-material=flat]]:bg-(--flat-study-well) in-[[data-material=matte]]:bg-surface-3 forced-colors:outline";

/** Keyboard-operable 7-world list shared by the desktop popover and the phone bottom sheet. */
function SwitcherBody({
  current,
  activeRoute,
  pageTitle,
  onPick,
  showHeading = false,
}: {
  current?: Material;
  activeRoute?: string;
  pageTitle?: string;
  onPick: () => void;
  showHeading?: boolean;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const links = listRef.current
      ? [...listRef.current.querySelectorAll<HTMLAnchorElement>("a[href]")]
      : [];
    if (!links.length) return;
    const idx = links.findIndex((a) => a === document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      links[(idx + 1 + links.length) % links.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      links[(idx - 1 + links.length) % links.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      links[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      links[links.length - 1]?.focus();
    }
  };

  return (
    <div className="grid gap-1.5">
      {showHeading && <p className="px-2.5 pt-0.5 text-caption text-fg-subtle">Worlds</p>}
      <ul
        ref={listRef}
        aria-label="Worlds"
        onKeyDown={onKeyDown}
        className="grid gap-0.5"
      >
        {MATERIALS.map((w) => {
          const isCurrent = current === w.id;
          const { route, fallbackNotice } = resolveWorldTarget(w.id, activeRoute, pageTitle);
          return (
            <li key={w.id} className="grid min-w-0">
              <a
                href={routeHref(route)}
                aria-current={isCurrent ? "true" : undefined}
                data-world-option={w.id}
                onClick={() => {
                  onPick();
                  if (fallbackNotice && !isCurrent) {
                    announcePolite(fallbackNotice);
                  }
                }}
                className={ROW_BASE + (isCurrent ? ROW_CURRENT : ROW_IDLE)}
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate text-small leading-4.5 font-title text-fg">{w.name}</span>
                  <span className="line-clamp-2 text-caption font-normal leading-4 text-fg-muted">{w.tagline}</span>
                </span>
                {isCurrent ? (
                  <CheckIcon
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-(--focus-blue) forced-colors:text-[Highlight]"
                  />
                ) : <span aria-hidden="true" className="w-3.5 shrink-0" />}
                {isCurrent && <span className="sr-only"> (current)</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const FLOATING = ".matter-glass, [data-popover-surface]";
const FLAT_PANEL =
  "in-[[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=matte]]:[--glass-blur:0px]";

const NUDGE: Record<"top" | "right" | "bottom" | "left", { x?: number; y?: number }> = {
  bottom: { y: -1 },
  top: { y: 1 },
  right: { x: -1 },
  left: { x: 1 },
};

/** Desktop anchored popover surface matching Matter UI's overlay glass and reduced-motion rules. */
function DesktopPanel({
  align,
  current,
  activeRoute,
  pageTitle,
  onPick,
}: {
  align: "start" | "center" | "end";
  current?: Material;
  activeRoute?: string;
  pageTitle?: string;
  onPick: () => void;
}) {
  const { reduced } = useMotionDial();
  const om = useOverlayMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = om.switches ? om.switchIn : springIn;
  const exit = om.switches ? om.switchOut : springOut;
  const fullTravel = useTravel();
  const travel = reduced || !om.slides ? 0 : fullTravel;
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
  const motionProps = reduced
    ? {
        initial: false as const,
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: exit },
        transition: enter,
      }
    : {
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
      aria-label="Switch world"
      onOpenAutoFocus={(e) => {
        const currentLink = box.current?.querySelector<HTMLAnchorElement>('a[aria-current="true"]');
        const firstLink = box.current?.querySelector<HTMLAnchorElement>("a[href]");
        const target = currentLink ?? firstLink;
        if (target) {
          e.preventDefault();
          target.focus();
        }
      }}
    >
      <motion.div
        data-popover-surface=""
        {...motionProps}
        style={{ transformOrigin: "var(--radix-popover-content-transform-origin)" }}
        className={
          "matter-glass z-50 w-[min(22rem,calc(100vw-1.5rem))] max-h-[min(var(--radix-popover-content-available-height),34rem)] overflow-y-auto overscroll-contain rounded-surface [--world-inset:0.25rem] p-(--world-inset) text-fg outline-none [--glass-shadow:var(--shadow-modal)] " +
          "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-none in-[[data-material=plain]]:outline-1 in-[[data-material=plain]]:-outline-offset-1 in-[[data-material=plain]]:outline-line-control " +
          "in-[[data-material=heat]]:rounded-none " +
          (overFloating ? "[--glass-bg:var(--surface-2)] " : "") +
          FLAT_PANEL
        }
      >
        <SwitcherBody
          current={current}
          activeRoute={activeRoute}
          pageTitle={pageTitle}
          onPick={onPick}
        />
      </motion.div>
    </RadixPopover.Content>
  );
}

const NAV_BTN_BASE =
  "matter-target relative inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1 rounded-control px-2 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md ";
const NAV_BTN_IDLE = "text-fg-muted hover:text-fg";
const NAV_BTN_ACTIVE = "text-fg";

const COMPACT_BTN =
  "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-control px-2 text-caption font-title text-fg-subtle select-none [-webkit-tap-highlight-color:transparent] " +
  "hover:bg-surface-2 hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** Quiet header trigger that opens the 7-world popover (or bottom sheet on phones < 640px). */
export function WorldSwitcher({
  current,
  activeRoute,
  pageTitle,
  activeHere = false,
  align = "start",
  compact = false,
  label = "Worlds",
  asButton = false,
}: {
  /** The trigger is a Button, for a row in the page where the header's quiet text would have no surface in Depth. */
  asButton?: boolean;
  current?: Material;
  /** Retained for caller compatibility; navigation links live in the top bar. */
  here?: WorldHere;
  activeRoute?: string;
  pageTitle?: string;
  activeSpace?: string;
  /** Highlight trigger in full ink when currently on this world's home. */
  activeHere?: boolean;
  align?: "start" | "center" | "end";
  compact?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const { compact: phone } = useDevice();
  const { reduced } = useMotionDial();
  const overlayRoot = useOverlayRoot();
  const fadeIn = useTransition("instant");
  const fadeOut = useExit("instant");
  const close = useCallback(() => setOpen(false), []);

  const triggerButton = asButton ? (
    <Button size="sm" variant="ghost" aria-label={`${label}, switch world`}>
      {label}
      <ChevronDownIcon size={12} aria-hidden="true" className="shrink-0 text-fg-subtle" />
    </Button>
  ) : (
    <button
      type="button"
      aria-label={`${label}, switch world`}
      className={compact ? COMPACT_BTN : NAV_BTN_BASE + (activeHere || open ? NAV_BTN_ACTIVE : NAV_BTN_IDLE)}
    >
      <span className="truncate">{label}</span>
      <ChevronDownIcon
        size={12}
        aria-hidden="true"
        className={
          "shrink-0 text-fg-subtle transition-transform duration-(--dur-instant) ease-matter motion-reduce:transition-none " +
          (open ? "rotate-180" : "rotate-0")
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
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: fadeIn }}
                exit={{ opacity: 0, transition: fadeOut }}
                className="pointer-events-none fixed inset-0 z-40 backdrop-blur-md"
              />
            )}
          </AnimatePresence>
        </RadixDialog.Portal>
        <DialogSheet open={open} onDismiss={close} described={false} className={FLAT_PANEL}>
          <div style={{ gridArea: "head" }} className="px-4 pt-4 pb-2">
            <RadixDialog.Title className="text-body font-title text-fg">Switch world</RadixDialog.Title>
          </div>
          <div style={{ gridArea: "close" }} className="px-3 pt-3 pb-2">
            <RadixDialog.Close asChild>
              <Button icon={<XIcon />} size="sm" variant="ghost" aria-label="Close" />
            </RadixDialog.Close>
          </div>
          <div style={{ gridArea: "body" }} className="overflow-y-auto overscroll-contain [--world-inset:0.75rem] px-(--world-inset) pt-1 pb-(--sheet-foot)">
            <SwitcherBody
              current={current}
              activeRoute={activeRoute}
              pageTitle={pageTitle}
              onPick={close}
              showHeading={false}
            />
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
            <DesktopPanel
              key="panel"
              align={align}
              current={current}
              activeRoute={activeRoute}
              pageTitle={pageTitle}
              onPick={close}
            />
          )}
        </AnimatePresence>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

/** One quiet ghost control to flip between light and dark, shared across WorldSite and Shell. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  if (compact) {
    return (
      <Button icon={dark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
        size="sm"
        variant="ghost"
        aria-label={label}
        title={label}
        onClick={() => setTheme(dark ? "light" : "dark")}
       />
    );
  }
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      title={label}
      icon={dark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <span className="max-lg:sr-only">{dark ? "Light" : "Dark"}</span>
    </Button>
  );
}

/** Ultra-minimal top actions bar for full-bleed spaces: just the WorldSwitcher and Light/Dark toggle. */
export function SpaceTopNav({
  material,
  activeSpace,
}: {
  material: "flat" | "press" | "device";
  activeSpace: "agent-workspace" | "dashboard" | "settings";
}) {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const worldName = material === "flat" ? "Depth" : material === "press" ? "Press" : "Device";

  return (
    <>
      <WorldSwitcher
        current={material}
        here="page"
        activeRoute={`${material}/${activeSpace}`}
        activeSpace={activeSpace}
        label={worldName}
        align="end"
        compact
      />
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
