/**
 * Unified sticky top navigation header shared by Shell (app.tsx) and WorldSite (world-site.tsx).
 *
 * - >= 760px: single-line bar with Logo / World picker ▾ · Components · Blocks · Screens · Showcase · Search ⌘K · Theme.
 * - < 760px: collapses to Logo / World picker ▾ · Search · Menu. Opening Menu presents the native bottom
 *   DialogSheet containing the exact same filterable LibrarySidebar plus primary links and Theme toggle.
 * - Picking an item in the phone sheet closes the sheet and moves focus to the page h1.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { MenuIcon, XIcon } from "@/components/icons";
import { itemMeta } from "./catalog";
import { FinishKey } from "./finish";
import { SidebarContent } from "./library-sidebar";
import { materialOf, type Material } from "./look";
import { MuteKey } from "./mute";
import { pages } from "./registry";
import { routeHref } from "./route";
import { SearchButton } from "./search";
import { ThemeToggle, WorldSwitcher, type WorldHere } from "./world-switcher";

type NavKey = "components" | "blocks" | "screens" | "showcase";

const PRIMARY_NAV: readonly { key: NavKey; label: string; route: string }[] = [
  { key: "components", label: "Components", route: "matte/components" },
  { key: "blocks", label: "Blocks", route: "blocks" },
  { key: "screens", label: "Screens", route: "screens" },
  { key: "showcase", label: "Showcase", route: "showcase" },
];

const WORDMARK_LINK =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center rounded-control px-2 text-small font-title text-fg whitespace-nowrap sm:min-w-26 " +
  "select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md";

const NAV_LINK_BASE =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center rounded-control px-2 text-small font-title whitespace-nowrap " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md ";

const NAV_LINK_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4";

const NAV_LINK_ACTIVE =
  "bg-surface-2 text-fg in-[[data-material=flat]]:bg-(--flat-study-well) in-[[data-material=matte]]:bg-surface-3 " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline in-[[data-material=plain]]:underline-offset-4 forced-colors:border";

const MOBILE_PILL_BASE =
  "matter-target relative inline-flex min-h-9 shrink-0 items-center rounded-control px-2.5 text-caption font-title whitespace-nowrap " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus ";

const MOBILE_PILL_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline";

const MOBILE_PILL_ACTIVE =
  "bg-surface-2 text-fg in-[[data-material=flat]]:bg-(--flat-study-well) in-[[data-material=matte]]:bg-surface-3 " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline forced-colors:border";

const SHEET_FOOT_LINK =
  "matter-target relative inline-flex h-control-sm items-center rounded-control px-2 text-caption font-title text-fg-muted " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md";

const FLAT_SHEET =
  "in-[[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=matte]]:[--glass-blur:0px]";

function resolveActiveKey(activeRoute?: string, here?: WorldHere): NavKey | null {
  const clean = (activeRoute ?? "").replace(/^#/, "").replace(/^\/+/, "").replace(/\/+$/, "");
  if (clean === "blocks") return "blocks";
  if (clean === "screens") return "screens";
  if (clean === "showcase") return "showcase";
  if (clean === "components" || clean.endsWith("/components") || here === "components") return "components";

  if (here === "home") return "components";

  if (here === "page" || clean.includes("/")) {
    const segs = clean.split("/");
    const pageId = segs[segs.length - 1];
    const found = pages.find((p) => p.id === pageId);
    if (found && found.group && found.group !== "Worlds" && !found.world && !found.wall) {
      const section = itemMeta(found).section;
      if (section === "components" || section === "blocks" || section === "screens") {
        return section;
      }
      if (section === "instruments") return "components";
    }
    if (clean.includes("/study/")) return "components";
  }
  return null;
}

/** Moves focus to the page h1 after the mobile sheet closes on navigation. */
function focusMainHeading() {
  const attempt = (left: number) => {
    const h1 = document.querySelector<HTMLElement>("main h1");
    if (h1) {
      if (!h1.hasAttribute("tabindex")) h1.setAttribute("tabindex", "-1");
      h1.focus({ preventScroll: true });
      return;
    }
    if (left > 0) requestAnimationFrame(() => attempt(left - 1));
  };
  /* Two frames so Radix Dialog's synchronous onCloseAutoFocus runs first, then focus settles on h1. */
  requestAnimationFrame(() => requestAnimationFrame(() => attempt(12)));
}

export function SiteHeader({
  material,
  here,
  activeRoute,
  pageTitle,
  ownLabel,
  sidebarCurrentId,
  muted = false,
  onToggleMute,
  showMute = false,
}: {
  material?: Material;
  here?: WorldHere;
  activeRoute?: string;
  pageTitle?: string;
  ownLabel?: string;
  /** Active item id inside the sidebar (used inside the phone navigation sheet). */
  sidebarCurrentId?: string;
  muted?: boolean;
  onToggleMute?: () => void;
  showMute?: boolean;
}): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);
  const sheetBodyRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const pickFromSheet = useCallback(() => {
    setMenuOpen(false);
    focusMainHeading();
  }, []);

  /* Close the phone sheet automatically if the viewport widens to >= 760px where the sidebar is shown. */
  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia("(min-width: 760px)");
    const onWide = () => {
      if (mq.matches) setMenuOpen(false);
    };
    mq.addEventListener("change", onWide);
    return () => mq.removeEventListener("change", onWide);
  }, [menuOpen]);

  const activeKey = resolveActiveKey(activeRoute, here);
  const sheetContext = ownLabel ?? pageTitle;
  const effectiveMaterial: Material = material ?? "flat";
  const navRoute = (item: (typeof PRIMARY_NAV)[number]) =>
    item.key === "components" ? `${material ?? "matte"}/components` : item.route;

  return (
    <header
      className={
        "relative z-30 h-14 w-full border-b border-line min-[760px]:sticky min-[760px]:top-0 " +
        (activeRoute === "systems" ? "bg-[light-dark(var(--flat-paper),var(--canvas))] " : "bg-canvas ") +
        "in-[[data-material=flat]]:border-b-0 in-[[data-material=flat]]:bg-(--flat-study-ground) " +
        "in-[[data-material=matte]]:border-b-0"
      }
    >
      <div className="mx-auto flex h-full w-full max-w-wide flex-nowrap items-center justify-between gap-2 px-gutter">
        {/* Left: Logo / World picker */}
        <div className="flex min-w-0 shrink-0 items-center gap-1">
          <a href={routeHref("systems")} aria-label="Matter UI home" className={WORDMARK_LINK}>
            <span className="matter-wordmark">Matter UI</span>
          </a>
          <span aria-hidden="true" className="select-none text-small text-fg-subtle sm:w-2 sm:text-center">
            /
          </span>
          <WorldSwitcher
            current={material ?? "matte"}
            activeRoute={activeRoute}
            pageTitle={pageTitle}
            label={material ? materialOf(material).name : "Matte"}
            here={here}
            activeHere={here === "home"}
            align="start"
          />
        </div>

        {/* Center: Primary navigation (>= 760px, single line) */}
        <nav aria-label="Primary" className="hidden min-w-0 shrink items-center gap-0.5 min-[760px]:flex">
          {PRIMARY_NAV.map((item) => {
            const active = activeKey === item.key;
            return (
              <a
                key={item.key}
                href={routeHref(navRoute(item))}
                aria-current={active ? "page" : undefined}
                className={NAV_LINK_BASE + (active ? NAV_LINK_ACTIVE : NAV_LINK_IDLE)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Search ⌘K, Device tools (>= 760px), Theme toggle (>= 760px), Menu (< 760px) */}
        <div className="flex shrink-0 flex-nowrap items-center gap-1">
          <SearchButton place="header" />
          {showMute && material === "device" && (
            <div className="hidden items-center min-[760px]:flex">
              <FinishKey />
            </div>
          )}
          {showMute && onToggleMute && (
            <div className="hidden items-center min-[760px]:flex">
              <MuteKey muted={muted} setMuted={() => onToggleMute()} />
            </div>
          )}
          <div className="hidden items-center min-[760px]:flex">
            <ThemeToggle />
          </div>

          <div className="flex items-center min-[760px]:hidden">
            <RadixDialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <RadixDialog.Trigger asChild>
                <Button icon={<MenuIcon />} size="sm" variant="ghost" aria-label="Open navigation menu" />
              </RadixDialog.Trigger>
              <DialogSheet open={menuOpen} onDismiss={closeMenu} described={false} className={FLAT_SHEET}>
                <div style={{ gridArea: "head" }} className="grid gap-0.5 px-4 pt-5 pb-2">
                  <RadixDialog.Title className="text-body font-title text-fg">
                    {material ? materialOf(material).name : "Navigation"}
                  </RadixDialog.Title>
                  {sheetContext && <p className="truncate text-caption font-normal text-fg-muted">{sheetContext}</p>}
                </div>
                <div style={{ gridArea: "close" }} className="px-3 pt-4 pb-2">
                  <RadixDialog.Close asChild>
                    <Button icon={<XIcon />} size="sm" variant="ghost" aria-label="Close" />
                  </RadixDialog.Close>
                </div>
                <div
                  ref={sheetBodyRef}
                  style={{ gridArea: "body" }}
                  className="library-sidebar-scroll grid content-start gap-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-4"
                >
                  <nav aria-label="Mobile sections" className="flex flex-wrap gap-1 border-b border-line pb-3 in-[[data-material=flat],[data-material=matte]]:border-b-0">
                    {PRIMARY_NAV.map((item) => {
                      const active = activeKey === item.key;
                      return (
                        <a
                          key={item.key}
                          href={routeHref(navRoute(item))}
                          aria-current={active ? "page" : undefined}
                          onClick={pickFromSheet}
                          className={MOBILE_PILL_BASE + (active ? MOBILE_PILL_ACTIVE : MOBILE_PILL_IDLE)}
                        >
                          {item.label}
                        </a>
                      );
                    })}
                  </nav>

                  <nav aria-label="Components">
                    <SidebarContent
                      currentId={sidebarCurrentId}
                      material={effectiveMaterial}
                      touch
                      onPick={pickFromSheet}
                      scrollContainerRef={sheetBodyRef}
                    />
                  </nav>
                </div>
                <div
                  style={{ gridArea: "foot" }}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 pt-3 pb-(--sheet-foot) in-[[data-material=flat],[data-material=matte]]:border-t-0"
                >
                  <div className="flex flex-wrap items-center gap-1">
                    <a href={routeHref("systems")} onClick={pickFromSheet} className={SHEET_FOOT_LINK}>
                      Home
                    </a>
                    {showMute && material === "device" && <FinishKey />}
                    {showMute && onToggleMute && <MuteKey muted={muted} setMuted={() => onToggleMute()} />}
                  </div>
                  <ThemeToggle />
                </div>
              </DialogSheet>
            </RadixDialog.Root>
          </div>
        </div>
      </div>
    </header>
  );
}
