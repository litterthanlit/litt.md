/**
 * AppShell: the frame around an app's pages. A sidebar for moving between them and a main area for the page.
 * Compose it from AppShell, SidebarNav and SidebarLink.
 *
 * - Desktop (components.md, App shell): a 240px sidebar on surface-1 with a line hairline on its edge. The
 *   sidebar COLUMN is as tall as the page, so it reaches the bottom of a long page (a full-page screenshot, a
 *   tall table). Its content is sticky and as tall as the window (`--shell-height`, 100svh by default), so the
 *   wordmark and the links stay in view while the page scrolls. The page scrolls as one document: there is no
 *   fixed-height shell with an inner scroller, which would hide everything below the first screen.
 * - Wordmark: the first row of the sidebar, as tall as the header (--header-h), body size, fg.
 * - Links: 36px rows at the small size and the control radius, 12px side padding. The current page is raised
 *   (R3): the press material's block (--block, --block-lift) in fg, as a switch's block and the selected segment are,
 *   and aria-current="page"; the others are fg-muted, with an fg-6% fill and brighter text on hover
 *   (instant tier, color only). No dots, no accent, no weight change. On a coarse pointer a row is 44px and a pressed row
 *   fills like a hovered one. Focus is an inset 2px ring, as in a list.
 * - Main: its own landmark, with the page gutter at the sides and space-8 above and below.
 *
 * On compact screens (useDevice().compact, so <DeviceProvider mode="phone"> previews it) there is no sidebar. A
 * glass top bar, sticky at the safe-area inset like the Header, holds the wordmark and an icon-only menu button
 * (44px, aria-label "Open navigation", aria-expanded and aria-controls from Radix Dialog). It opens the same nav
 * in DialogSheet, the bottom sheet Dialog and Popover share: 44px rows, a heading, a close button, drag to close,
 * Esc, a tap on the scrim. Picking a link closes it. The sheet never uses up the view's expressive moment.
 * Before the page has hydrated a phone shows the top bar and no sidebar, by CSS (max-sm), so there is no flash.
 *
 * - Matte: the current row is a grey well, since its white block would not show on white paper; the phone's bar has no
 *   shadow, only a hairline once the page runs under it.
 * - Device (worlds/device/app-shell.tsx): the sidebar is the body itself behind one rule, and a groove beside the links
 *   holds an ink pointer at the current page, which slides to the next one. The same groove is in the phone's sheet.
 * - Flat: no sidebar or footer rule; the current row is a grey bubble and other rows take one on hover.
 * - `ground`: the nav lies on the page's own ground. The sidebar is 208px with no panel or rule, the current page is ink
 *   at the title weight with no raised row, and the phone's top bar is the ground too, with no glass or shadow. The
 *   sheet is the same.
 *
 * Motion: none of its own outside Device's pointer. The sheet's is the Dialog's.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ComponentProps, type ComponentType, type CSSProperties, type ElementType, type MouseEvent, type ReactNode } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { byWorld, useDevice, useMaterial } from "@/motion";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { useFramed } from "@/components/framed";
import { MenuIcon, XIcon } from "@/components/icons";
import { useSound } from "@/motion/sound";
import { SidebarDeviceRail } from "@/worlds/device/app-shell";
import { SIDEBAR_HEAT } from "@/worlds/heat/app-shell";
import { SHELL_RACK, SIDEBAR_RACK, SidebarTileRack } from "@/worlds/rack/app-shell";

/* Whether a link is drawn in the phone sheet or on the page's ground, and how to close the sheet. */
const ShellContext = createContext<{ sheet: boolean; ground: boolean; close: () => void }>({ sheet: false, ground: false, close: () => {} });

export type AppShellProps = {
  /** The brand: usually a link home around the studio's name or a logo (a logo needs an aria-label). It shows in the sidebar and in the phone's top bar, so do not give it an id. */
  wordmark: ReactNode;
  /** The navigation: one or more SidebarNav. It is the sidebar's body on a desktop and the sheet's body on a phone. */
  nav: ReactNode;
  /** Pinned under the nav, such as the signed-in person or a theme switch. It shows in the sidebar and under the nav in the sheet. */
  footer?: ReactNode;
  /** The menu button's accessible name on a phone. */
  menuLabel?: string;
  /** The sheet's heading on a phone. It also names the sheet for screen readers. */
  sheetTitle?: string;
  /** How tall the window is, for the sticky sidebar. 100svh is right for a page. Set a fixed height such as "34rem" when the shell sits in a scrolling frame. */
  viewportHeight?: string;
  /**
   * The page goes in the main landmark. Set false when the shell is shown inside another page that has its own main
   * landmark, such as a preview in a docs site: the page area is then a div, so the page keeps one main. It is false
   * by default inside a Framed, and true otherwise.
   */
  mainLandmark?: boolean;
  /** Lays the nav on the page's ground: no sidebar panel or rules, no raised current row, and a plain top bar on a phone. */
  ground?: boolean;
  /** Extra classes for the shell, such as a background. */
  className?: string;
  /** The page. It goes in the main landmark, which sets the gutter and the vertical space. */
  children: ReactNode;
};

/** The shell. It needs no router and no provider. */
export function AppShell({
  wordmark,
  nav,
  footer,
  menuLabel = "Open navigation",
  sheetTitle = "Navigation",
  viewportHeight = "100svh",
  mainLandmark,
  ground = false,
  className = "",
  children,
}: AppShellProps) {
  const framed = useFramed();
  const material = useMaterial();
  const device = material === "device";
  const screen = byWorld<{ panel: string; words: CSSProperties } | null>(material, { press: null, rack: SHELL_RACK });
  const Rail = byWorld(material, { press: NoRail, device: SidebarDeviceRail });
  const PageArea = (mainLandmark ?? !framed) ? "main" : "div";
  const { compact } = useDevice();
  const [open, setOpen] = useState(false);
  /* A window that grows past the compact width has no sheet to leave open. */
  useEffect(() => {
    if (!compact) setOpen(false);
  }, [compact]);
  const inSheet = useMemo(() => ({ sheet: true, ground: false, close: () => setOpen(false) }), []);
  const inBar = useMemo(() => ({ sheet: false, ground, close: () => {} }), [ground]);
  const [bar, under] = useUnderBar();

  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <div
        className={"flex min-h-(--shell-height) w-full " + (compact ? "flex-col " : "max-sm:flex-col ") + className}
        style={{ "--shell-height": viewportHeight } as CSSProperties}
      >
        {!compact && (
          <div className={"shrink-0 max-sm:hidden " + (ground ? "w-52" : "w-60 border-r " + (screen?.panel ?? "border-line bg-surface-1") + " in-[[data-material=device]]:bg-transparent in-[[data-material=flat],[data-material=matte],[data-material=plain]]:border-r-0")} style={ground ? undefined : screen?.words}>
            <div className="sticky top-0 flex h-(--shell-height) flex-col">
              <div className={wordmarkRow + (ground ? " mt-2 px-8" : device ? " px-5" : " px-6")}>{wordmark}</div>
              <div className={"grid min-h-0 flex-1 content-start gap-6 overflow-y-auto pb-6 in-[[data-material=rack]]:pt-px " + (ground || device ? "px-5" : "px-3")}>
                <ShellContext value={inBar}>
                  <Rail>{nav}</Rail>
                </ShellContext>
              </div>
              {footer && <div className={"shrink-0 " + (ground ? "px-5 py-3" : "border-t border-line in-[[data-material=flat],[data-material=matte],[data-material=plain]]:border-t-0 p-3 in-[[data-material=device]]:px-5")}>{footer}</div>}
            </div>
          </div>
        )}

        {/* The top bar: shown on compact screens, and hidden from 640 up until the page knows which one it is. */}
        {/* The wrapper is what sticks: a header can only stick as far as its parent is tall. */}
        <div ref={bar} className={"sticky top-[env(safe-area-inset-top,0px)] z-30 " + (compact ? "" : "sm:hidden")}>
          <header data-under={under || undefined} className={(ground ? "bg-canvas" : "matter-glass " + BAR_EDGE) + " relative rounded-none"}>
            <div className="flex h-(--header-h) items-center justify-between gap-4 px-gutter">
              <div className={wordmarkRow}>{wordmark}</div>
              <RadixDialog.Trigger asChild>
                <Button icon={<MenuIcon />} variant="ghost" aria-label={menuLabel} />
              </RadixDialog.Trigger>
            </div>
          </header>
        </div>

        <PageArea className={"min-w-0 flex-1 px-gutter py-8 " + (ground ? (compact ? "pt-2!" : "max-sm:pt-2!") : "")}>{children}</PageArea>
      </div>

      {compact && (
        <DialogSheet open={open} onDismiss={() => setOpen(false)} described={false}>
          <div className="grid content-start pt-6 pr-4 pl-6" style={{ gridArea: "head" }}>
            <RadixDialog.Title className="text-h4 text-fg text-balance">{sheetTitle}</RadixDialog.Title>
          </div>
          <div className="self-start pt-6 pr-4" style={{ gridArea: "close" }}>
            <RadixDialog.Close asChild>
              <Button icon={<XIcon />}
                size="sm"
                variant="ghost"
                aria-label="Close"
                className="-mt-1 pointer-coarse:-mt-2.5 pointer-coarse:h-control-md pointer-coarse:w-control-md"
               />
            </RadixDialog.Close>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pt-6 pb-(--sheet-foot)" style={{ gridArea: "body" }}>
            <ShellContext value={inSheet}>
              <div className={"grid content-start gap-6 " + (device ? "px-3" : "")}>
                <Rail>{nav}</Rail>
              </div>
              {footer && <div className="mt-6 border-t border-line in-[[data-material=flat],[data-material=matte],[data-material=plain]]:border-t-0 pt-3">{footer}</div>}
            </ShellContext>
          </div>
        </DialogSheet>
      )}
    </RadixDialog.Root>
  );
}

function NoRail({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** Matte's top bar casts nothing: one hairline, and only while the page runs under it. Plain's has the hairline under it and no box. */
const BAR_EDGE =
  "in-[[data-material=matte]]:before:shadow-none! in-[[data-material=matte]]:data-under:before:border-b in-[[data-material=matte]]:data-under:before:border-line " +
  "in-[[data-material=plain]]:before:shadow-none! in-[[data-material=plain]]:before:border-b in-[[data-material=plain]]:before:border-line";

/** Whether the page has scrolled under a sticky bar: the bar then sits below the top of the box that holds it. */
function useUnderBar() {
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  const [under, setUnder] = useState(false);
  useEffect(() => {
    const box = bar?.parentElement;
    if (!bar || !box) return;
    const check = () => setUnder(bar.getBoundingClientRect().top - box.getBoundingClientRect().top > 0.5);
    check();
    /* Captured, so a scroller around the shell counts as well as the window. */
    window.addEventListener("scroll", check, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", check, { capture: true });
  }, [bar]);
  return [setBar, under] as const;
}

const wordmarkRow =
  "flex h-(--header-h) shrink-0 items-center text-body font-title text-fg [&_a]:inline-flex [&_a]:min-h-6 [&_a]:items-center [&_a]:rounded-control [&_a:focus-visible]:outline-2 " +
  "[&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-focus pointer-coarse:[&_a]:inline-flex " +
  "pointer-coarse:[&_a]:h-control-md pointer-coarse:[&_a]:items-center";

/* -------------------------------------------------------------------------- */
/* SidebarNav, SidebarLink                                                    */
/* -------------------------------------------------------------------------- */

export type SidebarNavProps = {
  /** The landmark's name, such as "Main". Give each nav its own when there are several. */
  label: string;
  /** A small title over the group, such as "Workspace". Leave it out for the first group. */
  heading?: string;
  /** SidebarLinks. */
  children: ReactNode;
};

/** A group of links in a nav landmark. */
export function SidebarNav({ label, heading, children }: SidebarNavProps) {
  return (
    <nav aria-label={label}>
      {heading && <p className="px-3 pb-2 text-caption text-fg-subtle matter-legend">{heading}</p>}
      <ul className="grid gap-1">{children}</ul>
    </nav>
  );
}

/* The links sit 4px apart; an invisible 2px past each edge covers the gap, so a pointer between two rows is always on
   one and the hover never flickers off and on (no dead gaps). */
const row =
  "relative flex w-full items-center gap-3 rounded-control px-3 whitespace-nowrap select-none after:absolute after:inset-x-0 after:-inset-y-0.5 " +
  "[-webkit-tap-highlight-color:transparent] transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

export type SidebarLinkProps = Omit<ComponentProps<"a">, "ref"> & {
  /** Marks the page you are on: sets aria-current="page" and fills the row. Set it on at most one link. */
  current?: boolean;
  /** A 16px icon before the label. It is decorative, so the label must say everything. */
  icon?: ReactNode;
  /** The element to draw, for a router's link: `as={Link}`. It receives the same props as an anchor. */
  as?: ElementType;
  /** The label. Keep it to one or two short words. */
  children: ReactNode;
};

const SIDEBAR_DEVICE = { body: "device", current: "font-title text-fg", marks: null };

/** One link in the nav. In the phone sheet it is 44px tall, and picking it closes the sheet. */
export function SidebarLink({ current = false, icon, as: Tag = "a", className = "", children, onClick, ...rest }: SidebarLinkProps) {
  const { sheet, ground, close } = useContext(ShellContext);
  const material = useMaterial();
  const own = byWorld<{ body: string; current: string; marks: ReactNode } | null>(material, { press: null, heat: SIDEBAR_HEAT, device: SIDEBAR_DEVICE, rack: SIDEBAR_RACK });
  const Mark = byWorld<ComponentType<{ current: boolean }> | null>(material, { press: null, rack: SidebarTileRack });
  const { play } = useSound();
  return (
    <li>
      <Tag
        aria-current={current ? "page" : undefined}
        data-body={current ? own?.body : undefined}
        className={
          [
            row,
            sheet ? "h-control-md text-body" : "h-9 text-small pointer-coarse:h-control-md",
            current
              ? (own ? own.current : ground ? "font-title text-fg" : "bg-block text-fg shadow-(--block-lift) in-[[data-material=matte]]:bg-surface-3 in-[[data-material=matte]]:shadow-none") + " forced-colors:border"
              : "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] in-[[data-material=flat],[data-material=matte]]:hover:bg-surface-3 hover:text-fg " +
                "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:text-fg in-[[data-material=device]]:hover:bg-transparent",
            className,
          ].join(" ")
        }
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          /* Device's pointer clicks into its new place. */
          if (material === "device" && !current) play("switch");
          onClick?.(e);
          if (sheet) close();
        }}
        {...rest}
      >
        {current && own?.marks}
        {Mark && !icon && <Mark current={current} />}
        {icon && <span className={"grid shrink-0 place-items-center [&>svg]:size-4 " + (current && material === "device" ? "text-fg" : "text-fg-subtle")}>{icon}</span>}
        <span className="matter-trim">{children}</span>
      </Tag>
    </li>
  );
}
