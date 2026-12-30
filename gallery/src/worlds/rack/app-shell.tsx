/**
 * App shell, Rack's sidebar: one black panel down the side, with a square tile before every link. The page you are on has
 * the bright tile and its name in pale ink; the others wait in the dark. The rows, the sheet and the keys stay
 * app-shell.tsx's.
 */
import { ON_SCREEN, Tile } from "@/motion/tiles";

/** The side panel is a black screen with pale words, day and night. */
export const SHELL_RACK = { panel: "border-transparent bg-[var(--tile-screen)]", words: ON_SCREEN };

/** The current row's classes. Its tile is drawn by SidebarTileRack, as every row's is. */
export const SIDEBAR_RACK = { body: "rack", current: "font-title text-fg", marks: null };

/** The square before a link: bright on the page you are on. */
export function SidebarTileRack({ current }: { current: boolean }) {
  return <Tile hue={current ? "blue" : "off"} className="size-5 shrink-0 forced-colors:border" />;
}
