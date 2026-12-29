/**
 * Unified sticky top navigation header shared by Shell (app.tsx) and WorldSite (world-site.tsx).
 *
 * - >= 1024px: single-line bar with Logo / World picker ▾ · Components · Blocks · Screens · Showcase · All parts ·
 *   Search ⌘K · Theme. Where the names list stands beside the page, All parts and Search are in it and not here.
 * - < 1024px: collapses to Logo / World picker ▾ · Search · Menu.
 * - All parts and Menu open one sheet: every part's name with its search (parts-list.tsx), open at the part you are on,
 *   and below 1024px the primary links and the theme too.
 * - The mark beside the name is the seven worlds' logos taking turns (mark/turning-mark.tsx).
 * - The home page has no world picker here (noWorlds): its own row is the picker.
 * - Picking a name closes the sheet and moves focus to the page h1; closing it any other way returns focus to whichever
 *   control opened it.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { ListIcon, MenuIcon, XIcon } from "@/components/icons";
import { itemMeta } from "./catalog";
import { FinishKey } from "./finish";
import { materialOf, type Material } from "./look";
import { TurningMark } from "./mark/turning-mark";
import { MuteKey } from "./mute";
import { PartsList } from "./parts-list";
import { pages } from "./registry";
import { routeHref } from "./route";
import { SearchButton } from "./search";
import { ThemeToggle, WorldSwitcher, type WorldHere } from "./world-switcher";

type NavKey = "components" | "blocks" | "screens" | "showcase";

/** The sections in the header. All but Showcase are pages of the world you are in. */
const PRIMARY_NAV: readonly { key: NavKey; label: string }[] = [
  { key: "components", label: "Components" },
  { key: "blocks", label: "Blocks" },
  { key: "screens", label: "Screens" },
  { key: "showcase", label: "Showcase" },
];

const ALL_PARTS = "matter:all-parts";
/** Opens the header's All parts sheet from elsewhere on the page, and returns focus to `from` when it closes. */
export const openAllParts = (from: HTMLElement) => window.dispatchEvent(new CustomEvent(ALL_PARTS, { detail: from }));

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
  if (clean.endsWith("/blocks")) return "blocks";
  if (clean.endsWith("/screens")) return "screens";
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
  currentId,
  noWorlds = false,
  muted = false,
  onToggleMute,
  showMute = false,
  listed = false,
}: {
  material?: Material;
  here?: WorldHere;
  activeRoute?: string;
  pageTitle?: string;
  ownLabel?: string;
  /** The part on screen, marked in the All parts sheet. */
  currentId?: string;
  /** The page offers the worlds itself (the home page's row), so the header does not. */
  noWorlds?: boolean;
  muted?: boolean;
  onToggleMute?: () => void;
  showMute?: boolean;
  /** The page has the names list beside it from 1024px, whose box opens search, so the header offers it only below that. */
  listed?: boolean;
}): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);
  /* Where focus goes when the sheet closes: the control that opened it, or nowhere once a pick has moved on. */
  const opener = useRef<HTMLElement | null>(null);
  const open = useCallback((from: HTMLElement) => {
    opener.current = from;
    setMenuOpen(true);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const pickFromSheet = useCallback(() => {
    opener.current = null;
    setMenuOpen(false);
    focusMainHeading();
  }, []);

  useEffect(() => {
    const on = (e: Event) => open((e as CustomEvent<HTMLElement>).detail);
    window.addEventListener(ALL_PARTS, on);
    return () => window.removeEventListener(ALL_PARTS, on);
  }, [open]);

  const activeKey = resolveActiveKey(activeRoute, here);
  const sheetContext = ownLabel ?? pageTitle;
  const effectiveMaterial: Material = material ?? "matte";
  /* A part's own page is under Components or a sibling section, so the link to that section is where you are, not the page. */
  const exact = (route: string) => (activeRoute ?? "") === route;
  const navRoute = (item: (typeof PRIMARY_NAV)[number]) =>
    item.key === "showcase" ? item.key : `${effectiveMaterial}/${item.key}`;

  return (
    <header
      className={
        "relative z-30 flex min-h-14 w-full border-b border-line min-[760px]:sticky min-[760px]:top-0 " +
        "bg-canvas " +
        "in-[[data-material=flat]]:border-b-0 in-[[data-material=flat]]:bg-(--flat-study-ground) " +
        "in-[[data-material=matte]]:border-b-0"
      }
    >
      <div className="mx-auto flex w-full max-w-[90rem] flex-nowrap items-center justify-between gap-2 px-gutter">
        {/* Left: Logo / World picker */}
        {/* It wraps when large text leaves no room for both, so the header never pushes the page sideways. */}
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <a href={routeHref("systems")} aria-label="Matter UI home" className={WORDMARK_LINK}>
            <span className="matter-wordmark">
              <TurningMark />
              Matter UI
            </span>
          </a>
          {!noWorlds && (
            <>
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
            </>
          )}
        </div>

        {/* Center: Primary navigation (>= 1024px, single line) */}
        <nav aria-label="Primary" className="hidden min-w-0 shrink items-center gap-0.5 lg:flex">
          {PRIMARY_NAV.map((item) => {
            const active = activeKey === item.key;
            return (
              <a
                key={item.key}
                href={routeHref(navRoute(item))}
                aria-current={active ? (exact(navRoute(item)) ? "page" : "true") : undefined}
                className={NAV_LINK_BASE + (active ? NAV_LINK_ACTIVE : NAV_LINK_IDLE)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Search ⌘K, Device tools (>= 1024px), Theme toggle (>= 1024px), Menu (< 1024px) */}
        <div className="flex shrink-0 flex-nowrap items-center gap-1 in-[[data-material=plain]]:gap-5">
          <div className="hidden items-center lg:flex">
            {/* An icon on a small laptop, where the words would run into the section links. */}
            <Button size="sm" variant="ghost" aria-haspopup="dialog" icon={<ListIcon aria-hidden="true" />} aria-label="All parts" title="All parts" className={material ? "lg:hidden" : ""} onClick={(e) => open(e.currentTarget)}>
              <span className="max-xl:sr-only">All parts</span>
            </Button>
          </div>
          <div data-header-search="" className={"items-center " + (listed ? "flex min-[1024px]:hidden" : "flex")}>
            <SearchButton place="header" />
          </div>
          {showMute && material === "device" && (
            <div className="hidden items-center lg:flex">
              <FinishKey />
            </div>
          )}
          {showMute && onToggleMute && (
            <div className="hidden items-center lg:flex">
              <MuteKey muted={muted} setMuted={() => onToggleMute()} />
            </div>
          )}
          <div className="hidden items-center lg:flex">
            <ThemeToggle />
          </div>

          <div className="flex items-center lg:hidden">
            <Button icon={<MenuIcon />} size="sm" variant="ghost" aria-haspopup="dialog" aria-expanded={menuOpen} aria-label="Open navigation menu" onClick={(e) => open(e.currentTarget)} />
          </div>
          <RadixDialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogSheet
              open={menuOpen}
              onDismiss={closeMenu}
              described={false}
              className={FLAT_SHEET}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                opener.current?.focus({ preventScroll: true });
              }}
            >
              <div style={{ gridArea: "head" }} className="grid gap-0.5 px-4 pt-5 pb-2">
                <RadixDialog.Title className="text-body font-title text-fg">All parts</RadixDialog.Title>
                <p className="truncate text-caption font-normal text-fg-muted">
                  {materialOf(effectiveMaterial).name}
                  {sheetContext ? `, on ${sheetContext}` : ""}
                </p>
              </div>
              <div style={{ gridArea: "close" }} className="px-3 pt-4 pb-2">
                <RadixDialog.Close asChild>
                  <Button icon={<XIcon />} size="sm" variant="ghost" aria-label="Close" />
                </RadixDialog.Close>
              </div>
              {/* The section links and the search stay put and the names scroll under them. Where large text or a short
                  screen leaves the names no room, the whole body scrolls instead. */}
              <div style={{ gridArea: "body" }} className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pt-1">
                <nav aria-label="Sections" className="flex shrink-0 flex-wrap gap-1 lg:hidden">
                  {PRIMARY_NAV.map((item) => {
                    const active = activeKey === item.key;
                    return (
                      <a
                        key={item.key}
                        href={routeHref(navRoute(item))}
                        aria-current={active ? (exact(navRoute(item)) ? "page" : "true") : undefined}
                        onClick={pickFromSheet}
                        className={MOBILE_PILL_BASE + (active ? MOBILE_PILL_ACTIVE : MOBILE_PILL_IDLE)}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
                <nav aria-label="All parts" className="flex min-h-0 flex-1 flex-col">
                  <PartsList material={effectiveMaterial} currentId={currentId} onPick={pickFromSheet} layout="sheet" />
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
    </header>
  );
}
