/**
 * Unified top navigation header shared by Shell (app.tsx) and WorldSite (world-site.tsx).
 *
 * Keeps Matter UI's restrained chrome across all six worlds (Press, Depth, Device, Plain, Rack, Heat)
 * in both light and dark themes, with a native bottom DialogSheet on mobile (< md) so 320px/390px
 * viewports never overflow horizontally.
 */
import { useCallback, useState, type ReactElement } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { MenuIcon, XIcon } from "@/components/icons";
import { itemMeta } from "./catalog";
import { FinishKey } from "./finish";
import { materialOf, type Material } from "./look";
import { MuteKey } from "./mute";
import { pages } from "./registry";
import { routeHref } from "./route";
import { SearchButton } from "./search";
import { ThemeToggle, WorldSwitcher, type WorldHere } from "./world-switcher";

type NavKey = "components" | "blocks" | "screens" | "showcase" | "docs";

const PRIMARY_NAV: readonly { key: NavKey; label: string; route: string }[] = [
  { key: "components", label: "Components", route: "calm/components" },
  { key: "blocks", label: "Blocks", route: "blocks" },
  { key: "screens", label: "Screens", route: "screens" },
  { key: "showcase", label: "Showcase", route: "showcase" },
  { key: "docs", label: "Docs", route: "ai" },
];

const WORDMARK_LINK =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center rounded-control px-2 text-small font-title text-fg " +
  "select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

const NAV_LINK_BASE =
  "matter-target relative inline-flex h-control-sm shrink-0 items-center rounded-control px-2 text-small font-title " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md ";

const NAV_LINK_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4";

const NAV_LINK_ACTIVE =
  "bg-surface-2 text-fg in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:bg-surface-3 " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline in-[[data-material=plain]]:underline-offset-4 forced-colors:border";

const MOBILE_LINK_BASE =
  "matter-target relative flex min-h-11 items-center justify-between rounded-control px-3 text-small font-title " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ";

const MOBILE_LINK_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline";

const MOBILE_LINK_ACTIVE =
  "bg-surface-2 text-fg in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:bg-surface-3 " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline forced-colors:border";

const SHEET_FOOT_LINK =
  "matter-target relative inline-flex h-control-sm items-center rounded-control px-2 text-caption font-title text-fg-muted " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

const FLAT_SHEET =
  "in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:[--glass-blur:0px]";

function resolveActiveKey(activeRoute?: string, here?: WorldHere): NavKey | null {
  const clean = (activeRoute ?? "").replace(/^#/, "").replace(/^\/+/, "").replace(/\/+$/, "");
  if (clean === "blocks") return "blocks";
  if (clean === "screens") return "screens";
  if (clean === "showcase") return "showcase";
  if (clean === "ai" || clean === "docs" || clean === "changelog") return "docs";
  if (clean === "components" || clean.endsWith("/components") || here === "components") return "components";

  if (here === "page" || clean.includes("/")) {
    const segs = clean.split("/");
    const pageId = segs[segs.length - 1];
    const found = pages.find((p) => p.id === pageId);
    if (found && found.group && found.group !== "Worlds" && !found.world && !found.wall) {
      const section = itemMeta(found).section;
      if (section === "components" || section === "blocks" || section === "screens") {
        return section;
      }
    }
  }
  return null;
}

export function SiteHeader({
  material,
  here,
  activeRoute,
  pageTitle,
  ownLabel,
  muted = false,
  onToggleMute,
  showMute = false,
}: {
  material?: Material;
  here?: WorldHere;
  activeRoute?: string;
  pageTitle?: string;
  ownLabel?: string;
  muted?: boolean;
  onToggleMute?: () => void;
  showMute?: boolean;
}): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const activeKey = resolveActiveKey(activeRoute, here);
  const sheetContext = ownLabel ?? pageTitle;
  const navRoute = (item: (typeof PRIMARY_NAV)[number]) =>
    item.key === "components" ? `${material ?? "calm"}/components` : item.route;

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 items-center gap-2 lg:gap-4">
        <a href={routeHref("systems")} aria-label="Matter UI home" className={WORDMARK_LINK}>
          <span className="matter-wordmark">Matter UI</span>
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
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
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <WorldSwitcher
          current={material ?? "calm"}
          label={material ? materialOf(material).name : "Worlds"}
          here={here}
          activeHere={here === "home"}
          align="end"
        />
        <SearchButton place="header" />
        {showMute && material === "device" && <FinishKey />}
        {showMute && onToggleMute && <MuteKey muted={muted} setMuted={() => onToggleMute()} />}
        <ThemeToggle />

        <div className="md:hidden">
          <RadixDialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <RadixDialog.Trigger asChild>
              <Button iconOnly size="sm" variant="ghost" aria-label="Open navigation menu">
                <MenuIcon />
              </Button>
            </RadixDialog.Trigger>
            <DialogSheet open={menuOpen} onDismiss={closeMenu} described={false} className={FLAT_SHEET}>
              <div style={{ gridArea: "head" }} className="grid gap-0.5 px-4 pt-5 pb-2">
                <RadixDialog.Title className="text-body font-title text-fg">Navigation</RadixDialog.Title>
                {sheetContext && <p className="truncate text-caption font-normal text-fg-muted">{sheetContext}</p>}
              </div>
              <div style={{ gridArea: "close" }} className="px-3 pt-4 pb-2">
                <RadixDialog.Close asChild>
                  <Button iconOnly size="sm" variant="ghost" aria-label="Close">
                    <XIcon />
                  </Button>
                </RadixDialog.Close>
              </div>
              <nav
                aria-label="Mobile navigation"
                style={{ gridArea: "body" }}
                className="grid gap-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-4"
              >
                {PRIMARY_NAV.map((item) => {
                  const active = activeKey === item.key;
                  return (
                    <a
                      key={item.key}
                      href={routeHref(navRoute(item))}
                      aria-current={active ? "page" : undefined}
                      onClick={closeMenu}
                      className={MOBILE_LINK_BASE + (active ? MOBILE_LINK_ACTIVE : MOBILE_LINK_IDLE)}
                    >
                      <span>{item.label}</span>
                      {active && <span className="text-caption font-normal text-fg-muted">Current</span>}
                    </a>
                  );
                })}
              </nav>
              <div
                style={{ gridArea: "foot" }}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 pt-3 pb-(--sheet-foot) in-[[data-material=flat],[data-material=quiet],[data-material=calm]]:border-t-0"
              >
                <div className="flex items-center gap-1">
                  <a href={routeHref("systems")} onClick={closeMenu} className={SHEET_FOOT_LINK}>
                    Home
                  </a>
                  <a href={routeHref("instruments")} onClick={closeMenu} className={SHEET_FOOT_LINK}>
                    Instruments
                  </a>
                  <a href={routeHref("changelog")} onClick={closeMenu} className={SHEET_FOOT_LINK}>
                    Changelog
                  </a>
                </div>
              </div>
            </DialogSheet>
          </RadixDialog.Root>
        </div>
      </div>
    </header>
  );
}
