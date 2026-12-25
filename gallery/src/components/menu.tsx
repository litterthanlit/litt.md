/**
 * Menu: a dropdown on @radix-ui/react-dropdown-menu (roles, focus, typeahead,
 * submenus) with everything visual written here.
 *
 * - The anatomy (taste/anatomies.md, Menu): the loud thing is the row under the pointer or the keys, on one soft fill;
 *   nothing else is filled. A shortcut (`keys`) is grey at the row's end. Icons show only when every row of the list
 *   has one, so a half-iconed list never drifts: the panel hides the icon cells itself. A group gets a grey MenuLabel,
 *   not a line; the one line (Depth and Matte draw it) comes before the destructive row, whose words are red
 *   (`danger`). A row's props are `icon`, `keys`, `danger`, `disabled` and `onSelect`.
 * - Menu opens under its trigger and keeps to the viewport. A button in the last third of its block (the nearest
 *   world body, header or main) is aligned to by its end, so the panel opens inward. ContextMenu is the same panel at the pointer (below).
 * - Bodies: the panel (its surface, corner, shadow and motion) and the look of its rows (height, tone, label, separator,
 *   icon cell, hint) are drawn by the body the material picks (byWorld): MENU's default look below, or Matte's
 *   (worlds/matte/menu.tsx): white paper at the 18px popover corner on a 0.5px ring and a soft fall, rows 42 tall with
 *   grey icons, a grey well under the row in hand, hairline separators, red words for a destructive row, opening from its
 *   trigger on 180ms of cubic-bezier(.23, 1, .32, 1) from 0.97. Roles, focus, typeahead, submenus and the drill-down are this file's, in every world.
 * - Flat: a solid surface-1 card (no glass, no hairline), the float shadow; rows are grey bubbles at the panel
 *   radius less its 4px padding, and a separator is a gap, not a line.
 * - Plain: the page inside one line (matter-glass is --canvas inside a 1px --line-control edge, no shadow); rows are grey
 *   words, the one under the hand or the keys is --fg in four corner brackets, and the glide draws no wash or ring.
 * - Surface: floating glass (matter-glass, default float shadow), rounded-surface,
 *   p-1 (4px), min width 240. Rows are 44px and rounded-control, which sits
 *   concentric inside the 4px inset. A submenu is opened from a floating
 *   surface, so it is solid (bg-surface-2 + shadow-float), never glass on glass.
 * - Motion, responsive tier, in the material's language (useOverlayMotion, @/motion/deal): it grows from the trigger
 *   from 0.9 under Flat and 0.98 under Press, and under Device it switches on in steps with no slide. Radix gives
 *   --radix-dropdown-menu-content-transform-origin, and it travels a quarter of
 *   the travel token from the side it actually opens on (after collision
 *   flipping). We wait for Radix to place it, then read data-side. Exit uses
 *   useExit. AnimatePresence + forceMount + controlled open lets the exit play.
 * - The highlight inside is the shared glide (glide.tsx). Radix keeps the active
 *   row on DOM focus, so rows report onFocus and the glide follows it.
 * - Focus by modality: opened with the pointer, no row is highlighted until the
 *   pointer moves or a key is pressed. Opened with Enter, Space or ArrowDown,
 *   Radix focuses the first row and it shows the keyboard ring.
 * - Checkbox and radio rows keep a fixed 16px cell, so toggling never shifts text.
 *
 * On a phone (foundations.md section 6; useDevice().compact, so a desktop can preview it with
 * <DeviceProvider mode="phone">)
 * - The menu stays beside its button, but a submenu never flies out sideways, where it would
 *   land off the screen. It replaces the list inside the same panel, with a Back row first.
 *   The rows of both lists are real menu items, so the arrow keys, Home, End and typeahead
 *   work as before: the list that is not showing is disabled for Radix, and hidden.
 * - The two lists cross-fade and slide as Tabs panels do: the new one enters half of the travel
 *   token from the side it comes from, the old one leaves a quarter of it the other way.
 *   Responsive tier, transform and opacity only. The panel's height snaps to the new list.
 *   (A glass panel cannot clip its content, because its shadow lives on ::before, so an inner
 *   box does it.)
 * - Focus: after a keyboard drill the Back row has it, after Back the row that opened the
 *   submenu has it again, and after a tap or click the panel has it, so nothing is lit.
 *   ArrowRight drills in, ArrowLeft goes back, and Escape still closes the whole menu.
 * - Touch rows fill when pressed (pointer-coarse:active:, instant tier, color only) and the
 *   shortcut hints are hidden. On coarse the glide does not light a row on touch, so the press
 *   fill is the one feedback.
 *
 * At the pointer (ContextMenu)
 * - Radix scopes each menu family to its own root, so a DropdownMenu.Item cannot live inside a
 *   the pointer menu. The rows and the panel take their Radix parts from a context instead (MenuParts):
 *   DropdownMenu's by default and in Menu, ContextMenu's in ContextMenu. So the same rows work in
 *   both, with the same panel, glide, focus by modality, solid submenus and phone drill-down.
 * - Open. A right-click opens it at the pointer. Shift+F10 or the menu key opens it on the focused element inside
 *   the target, at that element's bottom-left corner, with the first row lit and ringed. On touch a press and hold of
 *   500ms (the tooltip's hold: an interaction delay, not a motion token) opens it at the finger; lifting early,
 *   drifting past a small slop or scrolling cancels the hold, and the click a hold may leave behind is swallowed.
 * - The target takes only Radix's open handler, because Radix holds for 700ms and React bubbles events out of
 *   portals rendered from inside the target (a row's "⋯" Menu, a Dialog). Nested targets work: the innermost opens.
 *   While it is open the browser's own menu is held back.
 * - MenuPanel is the panel itself. Each way in passes its
 *   parts to it, so a Menu inside a pointer menu's target (a row's "⋯" button) keeps its own.
 */
import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import * as ContextMenuPrimitive from "@radix-ui/react-context-menu";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, animate, motion, useMotionValue, usePresence } from "motion/react";
import { byWorld, useDevice, useExit, useMaterial, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useMatteMotion, useOverlayMotion } from "@/motion/deal";
import { CheckIcon, ChevronRightIcon } from "./icons";
import { GLIDE_ROW, useGlide, type Glide } from "./glide";
import { MENU_CALM_LOOK, MenuMattePanel } from "@/worlds/matte/menu";

type Side = "top" | "right" | "bottom" | "left";

/**
 * The Radix parts the rows and the panel are built from, and the classes that read the Radix variables of
 * that family. Menu uses DropdownMenu's; ContextMenu passes ContextMenu's to MenuPanel.
 */
export type MenuParts = {
  Item: typeof DropdownMenu.Item;
  CheckboxItem: typeof DropdownMenu.CheckboxItem;
  ItemIndicator: typeof DropdownMenu.ItemIndicator;
  RadioGroup: typeof DropdownMenu.RadioGroup;
  RadioItem: typeof DropdownMenu.RadioItem;
  Label: typeof DropdownMenu.Label;
  Group: typeof DropdownMenu.Group;
  Separator: typeof DropdownMenu.Separator;
  Sub: typeof DropdownMenu.Sub;
  SubTrigger: typeof DropdownMenu.SubTrigger;
  SubContent: typeof DropdownMenu.SubContent;
  Portal: typeof DropdownMenu.Portal;
  /** The root panel. A context menu's ignores side, align and sideOffset: it opens at the pointer. */
  Content: typeof DropdownMenu.Content;
  /** The transform origin Radix measures, so the panel grows from its trigger or the pointer. */
  origin: string;
  /** The height left on screen, which caps a phone panel's scrolling list. */
  fit: string;
};

const DROPDOWN_PARTS: MenuParts = {
  Item: DropdownMenu.Item,
  CheckboxItem: DropdownMenu.CheckboxItem,
  ItemIndicator: DropdownMenu.ItemIndicator,
  RadioGroup: DropdownMenu.RadioGroup,
  RadioItem: DropdownMenu.RadioItem,
  Label: DropdownMenu.Label,
  Group: DropdownMenu.Group,
  Separator: DropdownMenu.Separator,
  Sub: DropdownMenu.Sub,
  SubTrigger: DropdownMenu.SubTrigger,
  SubContent: DropdownMenu.SubContent,
  Portal: DropdownMenu.Portal,
  Content: DropdownMenu.Content,
  origin: "origin-(--radix-dropdown-menu-content-transform-origin)",
  fit: "max-h-(--radix-dropdown-menu-content-available-height)",
};
const PartsCtx = createContext<MenuParts>(DROPDOWN_PARTS);
const useParts = () => useContext(PartsCtx);

/**
 * On a phone the submenus are lists inside the one panel, not panels of their own. `stack` holds
 * the ids of the submenus that are open, outermost first, and `slot` is the box they render into.
 */
type Drill = {
  stack: string[];
  /** +1 while going in, -1 while going back: the side the new list comes from. */
  dir: 1 | -1;
  slot: HTMLElement | null;
  backLabel: string;
  push: (id: string, trigger: HTMLElement | null) => void;
  pop: () => void;
};

type PanelContext = {
  glide: Glide;
  setSubOpen: (open: boolean) => void;
  releaseSub: () => void;
  /** Null on a wide screen, where a submenu is a fly-out panel. */
  drill: Drill | null;
  /** The primary pointer is a finger. */
  coarse: boolean;
  /** Rows are --control-sm tall instead of --control-md. */
};
const PanelCtx = createContext<PanelContext | null>(null);
function usePanel() {
  const ctx = useContext(PanelCtx);
  if (!ctx) throw new Error("Menu items must be rendered inside <Menu>");
  return ctx;
}

/**
 * Where the list a row sits in is in a drill. A list that has finished leaving is "hidden": display
 * none, and its rows are disabled for Radix, so the arrow keys and typeahead only meet the visible list.
 * A list that is leaving is still whole, so its rows do not flash gray while they fade.
 */
type Phase = "current" | "leaving" | "hidden";
const ViewCtx = createContext<Phase>("current");

/** A tap would focus the row it lands on, and a focused row looks keyboard-lit. */
const keepFocus = (e: MouseEvent) => e.preventDefault();

/**
 * What every row needs from its list and its device: whether Radix may reach it, whether the glide may light
 * it, and, for a finger, not to take focus. A finger shows the press on the row itself (its fill). Letting the
 * tap focus the row too would leave it lit, with the keyboard ring, long after the finger has gone.
 */
function useRowView() {
  const phase = useContext(ViewCtx);
  const { coarse } = usePanel();
  return {
    off: phase === "hidden",
    glideRow: phase === "current" ? GLIDE_ROW : undefined,
    onMouseDown: coarse ? keepFocus : undefined,
  };
}

/** Flat: the glass panel becomes a solid surface-1 card with the float shadow and no hairline. */
const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px]";

/** Heat: a solid square black slab in a crisp 1px line, zero glass blur. */
const HEAT_PANEL =
  "in-[[data-material=heat]]:[--glass-bg:var(--canvas)] in-[[data-material=heat]]:[--glass-border:var(--line-strong)] " +
  "in-[[data-material=heat]]:[--highlight:0_0_0_0_transparent] in-[[data-material=heat]]:[--glass-blur:0px]";

/* Heat: four 8px amber corner brackets and a flat dark block on the highlighted menu row. */
const HEAT_ROW =
  "in-[[data-material=heat]]:rounded-none in-[[data-material=heat]]:font-title " +
  "in-[[data-material=heat]]:data-[highlighted]:bg-block in-[[data-material=heat]]:data-[highlighted]:bg-no-repeat " +
  "in-[[data-material=heat]]:data-[highlighted]:[background-image:linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text)),linear-gradient(var(--accent-text),var(--accent-text))] " +
  "in-[[data-material=heat]]:data-[highlighted]:[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "in-[[data-material=heat]]:data-[highlighted]:[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/* ------------------------------------------------------------------ rows */

const row =
  "group/row relative flex h-control-md w-full scroll-my-1 cursor-pointer select-none items-center gap-3 rounded-control px-3 text-small outline-none in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)] " +
  HEAT_ROW + " " +
  "[-webkit-tap-highlight-color:transparent] " +
  "matter-press data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled " +
  "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] in-[[data-material=plain]]:pointer-coarse:active:bg-transparent forced-colors:data-[highlighted]:[forced-color-adjust:none] forced-colors:data-[highlighted]:text-[HighlightText] forced-colors:data-[highlighted]:**:text-[HighlightText]";
/* Under Device the highlight is the selection blue, so the lit row's words and marks take its ink, the red row's too. */
const ON_SELECT =
  "in-[[data-material=device]]:in-[.matter-glass]:data-[highlighted]:text-select-ink in-[[data-material=device]]:in-[.matter-glass]:data-[highlighted]:**:text-select-ink " +
  "in-[[data-material=device]]:in-[.matter-glass]:data-[state=open]:text-select-ink in-[[data-material=device]]:in-[.matter-glass]:data-[state=open]:**:text-select-ink";
const tone =
  "text-fg-muted in-[[data-material=flat]]:text-fg data-[highlighted]:text-fg pointer-coarse:active:text-fg in-[[data-material=plain]]:data-[state=checked]:text-fg in-[[data-material=heat]]:data-[highlighted]:text-accent-text " +
  ON_SELECT;
/* status-ok: destructive action. Its red word names what it does, not a state. */
const toneDanger = "text-danger " + ON_SELECT;
/** The group label row, and the caption that names a submenu's list. */
const labelRow = "flex h-control-sm items-center px-3 text-caption text-fg-subtle matter-legend";

/* Plain: four corner marks round the row's word, each two 1px bars 4px long, in its color. Shown only on the row under the
   hand or the keys (or the one being pressed by a finger). Everywhere else they are hidden. */
const BRACKETS =
  "hidden in-[[data-material=plain]]:group-data-[highlighted]/row:block in-[[data-material=plain]]:pointer-coarse:group-active/row:block " +
  "pointer-events-none absolute -inset-x-2 -inset-y-1.5 bg-no-repeat " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/**
 * A row's label. Under Press, Flat and Device it truncates with an ellipsis, as before. Under Plain the label sits in
 * a relative box that hugs the words, so the brackets can frame them: the box is trimmed to the caps, the words
 * truncate inside it, and the brackets are siblings of the words, so the truncation does not clip them.
 */
function Label({ children }: { children: ReactNode }) {
  return (
    <span className="min-w-0 truncate in-[[data-material=plain]]:overflow-visible">
      <span className="relative in-[[data-material=plain]]:inline-block in-[[data-material=plain]]:max-w-full in-[[data-material=plain]]:leading-none in-[[data-material=plain]]:[text-box:trim-both_cap_alphabetic]">
        <span aria-hidden="true" className={BRACKETS} />
        <span className="in-[[data-material=plain]]:block in-[[data-material=plain]]:whitespace-nowrap">{children}</span>
      </span>
    </span>
  );
}

/** The fixed 16px cell at the start of every row. */
function Cell({ children, danger = false, icon = true }: { children?: ReactNode; danger?: boolean; icon?: boolean }) {
  const look = useLook();
  return (
    <span data-icon={icon ? "" : undefined} className={danger && look.cellDanger ? look.cell + " " + look.cellDanger : look.cell}>
      {children}
    </span>
  );
}

/** A hint, so it is for a keyboard: a finger has no use for it, and it hides on coarse screens. */
function Shortcut({ children }: { children: ReactNode }) {
  return <span className={useLook().shortcut}>{children}</span>;
}

export type MenuItemProps = {
  /** 16px icon in a fixed cell before the label. Show one on every row or on none: when a row of the list has no icon, the panel hides them all. */
  icon?: ReactNode;
  /** The row's key hint, in grey at the end, for example ⌘D. It is a hint only: it does not bind the key. */
  keys?: string;
  /** Danger words, for an action that deletes something. Put a MenuSeparator before it: that is the menu's one line. */
  danger?: boolean;
  /** Dims the row and skips it for the pointer and the arrow keys. */
  disabled?: boolean;
  /** Runs on click, Enter or Space. The menu closes afterward; call event.preventDefault() to keep it open. */
  onSelect?: (event: Event) => void;
  /** The row label. It truncates with an ellipsis instead of wrapping. */
  children: ReactNode;
};

/** A row that does something when it is chosen. */
export function MenuItem({ icon, keys, danger, disabled, onSelect, children }: MenuItemProps) {
  const P = useParts();
  const { glide } = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  return (
    <P.Item
      {...glideRow}
      onMouseDown={onMouseDown}
      disabled={disabled || off}
      onSelect={onSelect}
      onFocus={(e) => glide.focusRow(e.currentTarget)}
      data-destructive={danger || undefined}
      className={rowOf(look, danger ? look.toneDanger : look.tone)}
    >
      {icon !== undefined && <Cell danger={danger}>{icon}</Cell>}
      <Label>{children}</Label>
      {keys && <Shortcut>{keys}</Shortcut>}
    </P.Item>
  );
}

const indicator =
  "grid size-4 shrink-0 place-items-center opacity-0 transition-opacity duration-(--dur-instant) ease-matter data-[state=checked]:opacity-100";

/** What a world's body decides about the rows: the classes, never the behavior. */
export type MenuLook = {
  /** A row's box, type and states. */
  row: string;
  /** The words of a row and of the row under the hand or the keys. */
  tone: string;
  /** The words of a destructive row. */
  toneDanger: string;
  /** The group label row, and the caption that names a submenu's list. */
  labelRow: string;
  /** The line between groups. */
  separator: string;
  /** The fixed 16px cell at the start of a row, and what a destructive row adds to it. */
  cell: string;
  cellDanger: string;
  /** The hint at the end of a row. */
  shortcut: string;
  /** The check cell of a checkbox or radio row. */
  indicator: string;
  /** The corner of the phone panel's clipping box, which is the panel's own. */
  clip: string;
  /** What the glide's highlight looks like in the phone panel's clipping box (the panel itself carries its own). */
  ring: string;
};

const DEFAULT_LOOK: MenuLook = {
  row,
  tone,
  toneDanger,
  labelRow,
  /* Depth draws the one line, before the destructive row; every other gap is space. */
  separator: "-mx-1 my-1 h-px bg-line in-[[data-material=flat]]:bg-transparent in-[[data-material=flat]]:has-[+[data-destructive]]:bg-line-strong",
  cell: "grid size-4 shrink-0 place-items-center",
  cellDanger: "",
  shortcut: "ml-auto shrink-0 pl-4 text-caption font-normal text-fg-subtle pointer-coarse:hidden",
  indicator,
  clip: "rounded-surface",
  ring: "",
};

const useLook = (): MenuLook => byWorld(useMaterial(), { press: DEFAULT_LOOK, matte: MENU_CALM_LOOK });
/** A row's classes: its look, then its tone. */
const rowOf = (look: MenuLook, ...more: string[]) => [look.row, ...more].join(" ");

type CheckboxProps = {
  /** Whether the option is on. You own the state: pass it in and update it in onCheckedChange. */
  checked: boolean;
  /** Called with the new value when the row is toggled. */
  onCheckedChange: (checked: boolean) => void;
  /** The row's key hint, in grey at the end, for example ⌘T. It is a hint only: it does not bind the key. */
  keys?: string;
  /** The option label. It truncates with an ellipsis instead of wrapping. */
  children: ReactNode;
};

/** A row that turns one option on or off. The check sits in a fixed 16px cell, so toggling never shifts the label. */
export function MenuCheckboxItem({ checked, onCheckedChange, keys, children }: CheckboxProps) {
  const P = useParts();
  const { glide } = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  return (
    <P.CheckboxItem
      {...glideRow}
      onMouseDown={onMouseDown}
      disabled={off}
      checked={checked}
      onCheckedChange={onCheckedChange}
      /* Several options can change in one visit, so a toggle keeps the menu open. */
      onSelect={(e) => e.preventDefault()}
      onFocus={(e) => glide.focusRow(e.currentTarget)}
      className={rowOf(look, look.tone)}
    >
      <P.ItemIndicator forceMount className={look.indicator}>
        <CheckIcon />
      </P.ItemIndicator>
      <Label>{children}</Label>
      {keys && <Shortcut>{keys}</Shortcut>}
    </P.CheckboxItem>
  );
}

/** Holds the single choice for a set of MenuRadioItem rows. */
export function MenuRadioGroup({
  value,
  onValueChange,
  children,
}: {
  /** The value of the selected row. You own the state: pass it in and update it in onValueChange. */
  value: string;
  /** Called with the value of the row that was picked. */
  onValueChange: (value: string) => void;
  /** The MenuRadioItem rows. */
  children: ReactNode;
}) {
  const P = useParts();
  return (
    <P.RadioGroup value={value} onValueChange={onValueChange}>
      {children}
    </P.RadioGroup>
  );
}

/** One choice inside a MenuRadioGroup. It shows the check when its value matches the group's value. */
export function MenuRadioItem({
  icon,
  value,
  children,
}: {
  /** 16px icon before the label, such as a logo. The check then stands at the end of the row. */
  icon?: ReactNode;
  /** What this row stands for. It is passed to onValueChange when the row is picked. */
  value: string;
  /** The choice label. It truncates with an ellipsis instead of wrapping. */
  children: ReactNode;
}) {
  const P = useParts();
  const { glide } = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  const check = (
    <P.ItemIndicator forceMount className={look.indicator}>
      <CheckIcon />
    </P.ItemIndicator>
  );
  return (
    <P.RadioItem
      {...glideRow}
      onMouseDown={onMouseDown}
      disabled={off}
      value={value}
      /* Several choices can change in one visit, so a pick keeps the menu open. */
      onSelect={(e) => e.preventDefault()}
      onFocus={(e) => glide.focusRow(e.currentTarget)}
      className={rowOf(look, look.tone)}
    >
      {icon !== undefined ? <Cell>{icon}</Cell> : check}
      <Label>{children}</Label>
      {icon !== undefined && <span className="ml-auto shrink-0 pl-4">{check}</span>}
    </P.RadioItem>
  );
}

/**
 * A row that is set rather than chosen, for a control a body draws inside it: Left and Right (and the Page keys) step it,
 * Home and End take it to its ends, and Up and Down leave it as they leave any row. Choosing it does nothing and the menu
 * stays open. No wash lands on it, so the control shows its own focus (group-focus-visible/adjust).
 */
export function MenuAdjustItem({
  label,
  onStep,
  children,
}: {
  /** The row's accessible name, with what it is set to: "Thinking, Medium". */
  label: string;
  /** Called with how far to move: -1 or 1, or -Infinity or Infinity for an end. */
  onStep: (by: number) => void;
  /** The control, drawn. */
  children: ReactNode;
}) {
  const P = useParts();
  const { glide } = usePanel();
  const { off, glideRow, onMouseDown } = useRowView();
  return (
    <P.Item
      {...glideRow}
      onMouseDown={onMouseDown}
      disabled={off}
      aria-label={label}
      aria-keyshortcuts="ArrowLeft ArrowRight Home End"
      onSelect={(e) => e.preventDefault()}
      onFocus={() => glide.hide()}
      onKeyDown={(e) => {
        const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: -1, PageUp: 1, Home: -Infinity, End: Infinity }[e.key];
        if (by === undefined) return;
        /* Home, End and the Page keys would move the menu's own focus. */
        e.preventDefault();
        e.stopPropagation();
        onStep(by);
      }}
      className="group/adjust block outline-none"
    >
      {/* Without an icon cell of its own this row would hide every other row's. */}
      <span data-icon="" hidden />
      {children}
    </P.Item>
  );
}

/** A group label: caption size, fg-subtle. It is not a row, so the arrow keys skip it. */
export function MenuLabel({
  children,
}: {
  /** The label text. */
  children: ReactNode;
}) {
  const P = useParts();
  return <P.Label className={useLook().labelRow}>{children}</P.Label>;
}

/** Wraps related rows in a role="group". It adds no visual of its own; use MenuLabel and MenuSeparator for that. */
export function MenuGroup({
  children,
}: {
  /** The rows in the group. */
  children: ReactNode;
}) {
  const P = useParts();
  return <P.Group>{children}</P.Group>;
}

/** Full-bleed 1px hairline: it ignores the 4px inset of the panel. */
export function MenuSeparator() {
  const P = useParts();
  return <P.Separator className={useLook().separator} />;
}

/** What the two submenu implementations share. */
type SubProps = {
  icon?: ReactNode;
  label: string;
  value?: string;
  children: ReactNode;
};

/** A submenu. On a wide screen its panel flies out beside the row and is solid, because it floats over a floating surface. On a phone it replaces the list in the same panel, with a Back row first. It opens on hover, click, Enter, Space or ArrowRight. */
export function MenuSub({
  icon,
  label,
  value,
  children,
}: {
  /** 16px icon in a fixed cell before the label, like MenuItem. */
  icon?: ReactNode;
  /** Text of the row that opens the submenu. */
  label: string;
  /** What is chosen inside now, in grey before the arrow, such as "Medium". */
  value?: string;
  /** The submenu rows. Use the same parts as Menu. */
  children: ReactNode;
}) {
  const { drill } = usePanel();
  return drill ? (
    <DrillSub drill={drill} icon={icon} label={label} value={value}>
      {children}
    </DrillSub>
  ) : (
    <FlySub icon={icon} label={label} value={value}>
      {children}
    </FlySub>
  );
}

/** The end of a row that opens a submenu: what is chosen inside, then the arrow. */
function SubEnd({ value }: { value?: string }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-4 text-fg-subtle">
      {value && (
        <span className="matter-trim text-fg-muted">
          <span className="sr-only">, </span>
          {value}
        </span>
      )}
      <ChevronRightIcon />
    </span>
  );
}

/** The wide-screen submenu: a solid panel that flies out beside its row. */
function FlySub({ icon, label, value, children }: SubProps) {
  const P = useParts();
  const overlayRoot = useOverlayRoot();
  const parent = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  const [open, setOpen] = useState(false);
  const change = (next: boolean) => {
    setOpen(next);
    parent.setSubOpen(next);
    if (next) parent.glide.setRing(false);
    else parent.releaseSub();
  };
  return (
    <P.Sub open={open} onOpenChange={change}>
      <P.SubTrigger
        {...glideRow}
        onMouseDown={onMouseDown}
        disabled={off}
        onFocus={(e) => parent.glide.focusRow(e.currentTarget)}
        className={rowOf(look, look.tone, "data-[state=open]:text-fg")}
      >
        {icon !== undefined && <Cell>{icon}</Cell>}
        <Label>{label}</Label>
        <SubEnd value={value} />
      </P.SubTrigger>
      <AnimatePresence>
        {open && (
          <P.Portal container={overlayRoot} forceMount key="sub">
            <MenuPanel sub>{children}</MenuPanel>
          </P.Portal>
        )}
      </AnimatePresence>
    </P.Sub>
  );
}

/**
 * The phone submenu. Its row stays in the parent list and is a plain menu item that drills in; its
 * rows render into the panel's slot, as a list of their own with a Back row first. They stay
 * children of this component, so state in them stays live while another list shows.
 */
function DrillSub({ drill, icon, label, value, children }: SubProps & { drill: Drill }) {
  const P = useParts();
  const { glide } = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  const id = useId();
  const heading = useId();
  const trigger = useRef<HTMLDivElement | null>(null);
  const open = drill.stack.includes(id);
  const top = drill.stack[drill.stack.length - 1] === id;
  return (
    <>
      <P.Item
        ref={trigger}
        {...glideRow}
        onMouseDown={onMouseDown}
        disabled={off}
        aria-haspopup="menu"
        /* Keep the menu open: the list changes, the panel stays. */
        onSelect={(e) => {
          e.preventDefault();
          drill.push(id, trigger.current);
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight") return;
          e.preventDefault();
          drill.push(id, trigger.current);
        }}
        onFocus={(e) => glide.focusRow(e.currentTarget)}
        className={rowOf(look, look.tone)}
      >
        {icon !== undefined && <Cell>{icon}</Cell>}
        <Label>{label}</Label>
        <SubEnd value={value} />
      </P.Item>
      {drill.slot &&
        createPortal(
          <AnimatePresence>
            {open && (
              <SubView key={id} current={top}>
                <BackItem />
                <P.Group aria-labelledby={heading}>
                  <P.Label id={heading} className={look.labelRow}>
                    {label}
                  </P.Label>
                  {children}
                </P.Group>
              </SubView>
            )}
          </AnimatePresence>,
          drill.slot,
        )}
    </>
  );
}

/** The first row of a submenu's list: a real menu item, so the arrow keys reach it like any other. */
function BackItem() {
  const P = useParts();
  const { glide, drill } = usePanel();
  const look = useLook();
  const { off, glideRow, onMouseDown } = useRowView();
  if (!drill) return null;
  return (
    <P.Item
      {...glideRow}
      onMouseDown={onMouseDown}
      disabled={off}
      onSelect={(e) => {
        e.preventDefault();
        drill.pop();
      }}
      onFocus={(e) => glide.focusRow(e.currentTarget)}
      className={rowOf(look, look.tone)}
    >
      <Cell icon={false}>
        <span className="grid rotate-180">
          <ChevronRightIcon />
        </span>
      </Cell>
      <Label>{drill.backLabel}</Label>
    </P.Item>
  );
}

/** A submenu's list, which AnimatePresence keeps mounted while it leaves. */
function SubView({ current, children }: { current: boolean; children: ReactNode }) {
  const [present, safeToRemove] = usePresence();
  return (
    <DrillView current={current} present={present} onGone={safeToRemove ?? undefined} born>
      {children}
    </DrillView>
  );
}

/**
 * One list of a drill: the menu's own rows, or a submenu's. The one that shows sits in the flow, so the
 * panel is exactly as tall as it. It enters half of the travel token from the side it comes from, and the
 * one it replaces leaves a quarter of it the other way, taken out of the flow while it goes (as a Tabs
 * panel is), so the height snaps and never animates. Responsive tier, transform and opacity only.
 */
function DrillView({
  current,
  present = true,
  onGone,
  born = false,
  children,
}: {
  /** This is the list the stack ends on. */
  current: boolean;
  /** False while its AnimatePresence is removing it. */
  present?: boolean;
  /** Tells AnimatePresence the exit is done. */
  onGone?: () => void;
  /** Added by a drill, so it enters. The menu's own first list is simply there. */
  born?: boolean;
  children: ReactNode;
}) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  /* From context, not a prop: AnimatePresence keeps a leaving list's old props, and the way it leaves is the way back. */
  const dir = usePanel().drill?.dir ?? 1;
  const shown = current && present;
  /* The exit has finished: the list is display none until it is shown again. */
  const [settled, setSettled] = useState(false);
  const x = useMotionValue(born ? dir * (travel / 2) : 0);
  const opacity = useMotionValue(born ? 0 : 1);
  const latest = useRef({ enter, exit, travel, dir, onGone });
  latest.current = { enter, exit, travel, dir, onGone };

  useEffect(() => {
    const { enter, exit, travel, dir } = latest.current;
    let alive = true;
    const runs: { stop: () => void }[] = [];
    if (shown) {
      setSettled(false);
      /* Coming back from the side, or from a half-finished exit: start from where a new list starts. */
      if (opacity.get() < 1) {
        x.jump(dir * (travel / 2));
        opacity.jump(0);
      }
      runs.push(animate(x, 0, enter), animate(opacity, 1, enter));
    } else {
      runs.push(animate(x, -dir * (travel / 4), exit));
      runs.push(
        animate(opacity, 0, {
          ...exit,
          onComplete: () => {
            if (!alive) return;
            setSettled(true);
            latest.current.onGone?.();
          },
        }),
      );
    }
    return () => {
      alive = false;
      runs.forEach((r) => r.stop());
    };
  }, [shown, present, x, opacity]);

  const phase: Phase = shown ? "current" : settled ? "hidden" : "leaving";
  return (
    <ViewCtx.Provider value={phase}>
      <motion.div
        style={{ x, opacity }}
        inert={phase !== "current"}
        className={
          "p-1 " + (phase === "hidden" ? "hidden" : phase === "leaving" ? "pointer-events-none absolute inset-x-0 top-0" : "")
        }
      >
        {children}
      </motion.div>
    </ViewCtx.Provider>
  );
}

/* ----------------------------------------------------------------- panel */

type MenuPanelProps = {
  /** The Radix parts to build from: a root panel passes its family's, a submenu's panel inherits them. */
  parts?: MenuParts;
  /** A submenu's panel: solid, never glass on glass, and never a drill of its own. */
  sub?: boolean;
  /** The menu's accessible name. */
  label?: string;
  /** Which side of its button a root panel lines up with. */
  edge?: "start" | "end";
  /** The rows. */
  children: ReactNode;
};

/** What a body draws a panel from: the surface and its motion. Radix, the glide, the focus and the drill are the contract's. */
export type MenuPanelBodyProps = Omit<ComponentProps<typeof motion.div>, "className"> & {
  /** A submenu's panel, which floats over a floating surface. */
  sub: boolean;
  /** On a phone the lists carry the inset, so the panel has none. */
  drilling: boolean;
  /** What every panel needs to work (position, stacking, Radix's origin, closed pointer events, the inset): add the look to it. */
  frame: string;
  /** The rest is the panel's: Radix's role, aria and key handlers (it wraps the body with asChild), the ref, the glide's handlers, the entrance and exit and the nudge. Spread all of it on the one root, which carries data-body. */
};

/** The surface of every world but Matte: glass in Press, a solid card in the flat worlds, a square line in Plain. */
function MenuDefaultPanel({ sub, drilling: _drilling, frame, children, ...rest }: MenuPanelBodyProps) {
  const surface =
    "rounded-surface in-[[data-material=flat],[data-material=matte]]:[&>[data-ring]]:rounded-[calc(var(--radius-surface)-4px)] " +
    /* Plain and Heat: the glide draws no wash and no focus ring; the brackets on the row are the highlight (forced colors keeps its Highlight). */
    "in-[[data-material=plain]]:[&>[data-ring]]:bg-transparent in-[[data-material=plain]]:[&>[data-ring]]:shadow-none in-[[data-material=plain]]:forced-colors:[&>[data-ring]]:bg-[Highlight] " +
    "in-[[data-material=heat]]:[&>[data-ring]]:bg-transparent in-[[data-material=heat]]:[&>[data-ring]]:shadow-none in-[[data-material=heat]]:forced-colors:[&>[data-ring]]:bg-[Highlight] " +
    frame;
  return (
    <motion.div
      {...rest}
      data-depth-part="menu"
      className={
        surface +
        (sub
          ? "bg-surface-2 shadow-float in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-[0_0_0_1px_var(--line-control)] in-[[data-material=heat]]:bg-canvas in-[[data-material=heat]]:shadow-[0_0_0_1px_var(--line-strong)]"
          : "matter-glass " + FLAT_PANEL + " " + HEAT_PANEL)
      }
    >
      {children}
    </motion.div>
  );
}

/**
 * The animated surface for a menu, a context menu and a submenu. Render it inside its family's Portal with
 * forceMount, under AnimatePresence, as Menu and ContextMenu do.
 */
function MenuPanel({ parts: own, sub = false, label, edge = "start", children }: MenuPanelProps) {
  /* A context menu opens at the pointer, so it names no side; a menu opens under its trigger. */
  const side = own === CONTEXT_PARTS ? undefined : "bottom";
  const align = own === CONTEXT_PARTS ? undefined : edge;
  const sideOffset = own === CONTEXT_PARTS ? undefined : 8;
  const backLabel = "Back";
  const inherited = useParts();
  const material = useMaterial();
  const Surface = byWorld(material, { press: MenuDefaultPanel, matte: MenuMattePanel });
  const look = useLook();
  const calm = useMatteMotion();
  const matte = material === "matte";
  const P = own ?? inherited;
  /* The material's motion language (@/motion/deal): it grows from om.grow, and under Device it switches on and off
     in steps where it stands, with no slide. */
  const om = useOverlayMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = matte ? calm.menuIn : om.switches ? om.switchIn : springIn;
  const exit = matte ? calm.menuOut : om.switches ? om.switchOut : springOut;
  const grow = matte ? calm.grow : om.grow;
  const fullTravel = useTravel();
  const travel = om.slides ? fullTravel : 0;
  const latest = useRef(enter);
  latest.current = enter;
  const { compact, coarse } = useDevice();
  /* On a phone the menu's submenus are lists inside this panel, not panels of their own. */
  const drilling = compact && !sub;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const el = useRef<HTMLDivElement | null>(null);
  /* null until Radix has placed the panel; then the side it really opened on. */
  const [placed, setPlaced] = useState<Side | null>(null);
  const subOpen = useRef(false);

  const glide = useGlide({ focusRows: true, keepOnLeave: () => subOpen.current });
  const glideRef = glide.ref;

  /* The glide measures rows against the box that holds them: the panel, or on a phone the inner box that clips. */
  const scroller = useRef<HTMLDivElement | null>(null);
  const setPanel = useCallback(
    (node: HTMLDivElement | null) => {
      el.current = node;
      if (!drilling) glideRef(node);
    },
    [glideRef, drilling],
  );
  const setScroller = useCallback(
    (node: HTMLDivElement | null) => {
      scroller.current = node;
      if (drilling) glideRef(node);
    },
    [glideRef, drilling],
  );

  /* The drill: which submenus are open, which way the last move went, and where the next list renders. */
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [stack, setStack] = useState<string[]>([]);
  const [dir, setDir] = useState<1 | -1>(1);
  const stackRef = useRef(stack);
  stackRef.current = stack;
  const triggers = useRef(new Map<string, HTMLElement>());
  const input = useRef<"key" | "pointer">("pointer");
  const moved = useRef<{ via: "key" | "pointer"; to: HTMLElement | null } | null>(null);

  const push = useCallback((id: string, trigger: HTMLElement | null) => {
    if (trigger) triggers.current.set(id, trigger);
    moved.current = { via: input.current, to: null };
    setDir(1);
    setStack((s) => [...s, id]);
  }, []);
  const pop = useCallback(() => {
    const id = stackRef.current[stackRef.current.length - 1];
    if (id === undefined) return;
    moved.current = { via: input.current, to: triggers.current.get(id) ?? null };
    setDir(-1);
    setStack((s) => s.slice(0, -1));
  }, []);

  useEffect(() => {
    if (!drilling) setStack([]);
  }, [drilling]);

  /* After the lists have swapped: start at the top, let go of the old highlight, and put focus where it
     belongs. A key moved us, so a row has it (the Back row going in, the opening row going back) and shows
     the ring. A finger or a mouse moved us, so the panel has it and nothing is lit. */
  useLayoutEffect(() => {
    const m = moved.current;
    if (!m) return;
    moved.current = null;
    if (scroller.current) scroller.current.scrollTop = 0;
    glide.hide();
    if (m.via === "pointer") el.current?.focus({ preventScroll: true });
    else (m.to ?? scroller.current?.querySelector<HTMLElement>("[data-glide-row]"))?.focus({ preventScroll: true });
  }, [stack]);

  /* A quarter of the travel, starting nearer the trigger than the resting place. */
  const offset = (s: Side) => {
    const d = travel / 4;
    return { x: s === "left" ? d : s === "right" ? -d : 0, y: s === "top" ? d : s === "bottom" ? -d : 0 };
  };

  const onPlaced = () => {
    const s = (el.current?.dataset.side as Side | undefined) ?? "bottom";
    const o = offset(s);
    x.jump(o.x);
    y.jump(o.y);
    setPlaced(s);
  };

  useEffect(() => {
    if (!placed) return;
    animate(x, 0, latest.current);
    animate(y, 0, latest.current);
  }, [placed, x, y]);

  const out = offset(placed ?? (sub ? "right" : "bottom"));
  const drill: Drill | null = drilling ? { stack, dir, slot, backLabel, push, pop } : null;
  const ctx: PanelContext = {
    glide,
    setSubOpen: (open) => {
      subOpen.current = open;
    },
    releaseSub: glide.release,
    drill,
    coarse,
  };

  /* Radix forwards onPlaced to its popper, but the menu types omit it. */
  const placedProp = { onPlaced } as Record<string, unknown>;

  const gp = glide.props;
  const motionProps = {
    ref: setPanel,
    ...gp,
    onKeyDownCapture: (e: KeyboardEvent) => {
      input.current = "key";
      gp.onKeyDownCapture(e);
    },
    onPointerDownCapture: (e: PointerEvent) => {
      input.current = "pointer";
      /* A finger's press shows on the row itself (its own fill), so the glide does not light it as well. */
      if (coarse && e.pointerType === "touch") return;
      gp.onPointerDownCapture(e);
    },
    /* ArrowLeft goes back, as it closes a fly-out submenu. */
    onKeyDown: (e: KeyboardEvent) => {
      if (!drilling || e.key !== "ArrowLeft" || stackRef.current.length === 0) return;
      e.preventDefault();
      pop();
    },
    initial: { opacity: 0, scale: grow },
    animate: { opacity: placed ? 1 : 0, scale: placed ? 1 : grow, transition: enter },
    exit: { opacity: 0, scale: grow, x: out.x, y: out.y, transition: exit },
    style: { x, y },
  };
  const frame =
    "relative z-50 min-w-[min(15rem,calc(100vw-2rem))] outline-none " +
    P.origin +
    " data-[state=closed]:pointer-events-none " +
    /* Icons show only when every row has one. */
    "has-[[role=menuitem]:not(:has([data-icon]))]:[&_[data-icon]]:hidden " +
    (drilling ? "" : "p-1 ");

  /* A glass surface cannot clip: its shadow lives on ::before. So on a phone an inner box clips the list that is
     leaving, and scrolls a list taller than the screen. The lists carry the 4px inset, so the panel has none. */
  const body = drill ? (
    <div
      ref={setScroller}
      className={
        "relative " +
        P.fit +
        " overflow-x-hidden overflow-y-auto overscroll-contain " + look.clip + " " + look.ring + " " +
        "in-[[data-material=plain]]:[&>[data-ring]]:bg-transparent in-[[data-material=plain]]:[&>[data-ring]]:shadow-none in-[[data-material=plain]]:forced-colors:[&>[data-ring]]:bg-[Highlight] " +
        "in-[[data-material=heat]]:[&>[data-ring]]:bg-transparent in-[[data-material=heat]]:[&>[data-ring]]:shadow-none in-[[data-material=heat]]:forced-colors:[&>[data-ring]]:bg-[Highlight]"
      }
    >
      {glide.highlight}
      <DrillView current={stack.length === 0}>
        {children}
      </DrillView>
      <div ref={setSlot} />
    </div>
  ) : (
    <>
      {glide.highlight}
      {children}
    </>
  );

  return (
    <PartsCtx.Provider value={P}>
      <PanelCtx.Provider value={ctx}>
        {sub ? (
          <P.SubContent
            forceMount
            asChild
            sideOffset={4}
            alignOffset={-4}
            collisionPadding={8}
            loop
            {...placedProp}
          >
            <Surface sub drilling={drilling} frame={frame} {...motionProps}>
              {body}
            </Surface>
          </P.SubContent>
        ) : (
          <P.Content
            forceMount
            asChild
            aria-label={label}
            /* Radix names the menu by its trigger (aria-labelledby), which beats aria-label.
               A label you pass should win, so clear it then. */
            {...(label ? { "aria-labelledby": undefined } : {})}
            /* Only what is set: ContextMenu passes none, so Radix's own "right of the pointer" stands. Radix 2.4
               spreads our props after its defaults, so an explicit undefined would erase them and centre the panel
               on the pointer, where releasing the right button picks a row. */
            {...(side ? { side } : {})}
            {...(align ? { align } : {})}
            {...(sideOffset !== undefined ? { sideOffset } : {})}
            collisionPadding={8}
            loop
            {...placedProp}
          >
            <Surface sub={false} drilling={drilling} frame={frame} {...motionProps}>
              {body}
            </Surface>
          </P.Content>
        )}
      </PanelCtx.Provider>
    </PartsCtx.Provider>
  );
}

/* ------------------------------------------------------------------ root */

export type MenuProps = {
  /** The element that opens the menu, usually a Button. It receives the Radix trigger props. */
  trigger: ReactElement;
  /** The rows: MenuItem, MenuSub, MenuCheckboxItem, MenuRadioGroup, MenuLabel, MenuGroup and MenuSeparator. */
  children: ReactNode;
  /** Native: the menu's accessible name. Without it, the menu is named by its trigger, so name the trigger either way. */
  "aria-label"?: string;
};

/** Which side of the button the panel lines up with: its end when the button sits in the last third of its block. */
function edgeOf(button: HTMLElement): "start" | "end" {
  /* From the parent: the button carries its own data-body, and is not its own block. */
  const block = button.parentElement?.closest("[data-body], header, main")?.getBoundingClientRect() ?? { left: 0, width: window.innerWidth };
  const at = button.getBoundingClientRect();
  const along = (at.left + at.width / 2 - block.left) / block.width;
  return (getComputedStyle(button).direction === "rtl" ? 1 - along : along) > 2 / 3 ? "end" : "start";
}

/** A dropdown from a button. It wraps your trigger and the rows, and owns its open state, so there is no open prop. */
function ButtonMenu({ trigger, "aria-label": label, children }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [edge, setEdge] = useState<"start" | "end">("start");
  const button = useRef<HTMLButtonElement>(null);
  const overlayRoot = useOverlayRoot();
  const onOpenChange = (next: boolean) => {
    if (next && button.current) setEdge(edgeOf(button.current));
    setOpen(next);
  };
  return (
    /* Not modal: a modal menu locks the page's scroll and stops pointer events on the body, and either one makes the
       browser restyle the whole page as the menu opens, which stalls its first frames. A press outside closes it
       (and reaches what is there); focus, Esc and typeahead are as before. */
    <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenu.Trigger ref={button} asChild>{trigger}</DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal container={overlayRoot} forceMount key="menu">
            <MenuPanel parts={DROPDOWN_PARTS} label={label} edge={edge}>
              {children}
            </MenuPanel>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}

/* ---------------------------------------------------------------- at the pointer */

const HOLD_DELAY = 500; // ms of press and hold before it opens on touch: the tooltip's hold (an interaction delay, not animation)
const HOLD_SLOP = 10; // px a finger may drift during the hold before it counts as a scroll or a drag
const CLICK_WINDOW = 500; // ms after a hold ends in which the click it may leave behind is swallowed

const CONTEXT_PARTS: MenuParts = {
  Item: ContextMenuPrimitive.Item,
  CheckboxItem: ContextMenuPrimitive.CheckboxItem,
  ItemIndicator: ContextMenuPrimitive.ItemIndicator,
  RadioGroup: ContextMenuPrimitive.RadioGroup,
  RadioItem: ContextMenuPrimitive.RadioItem,
  Label: ContextMenuPrimitive.Label,
  Group: ContextMenuPrimitive.Group,
  Separator: ContextMenuPrimitive.Separator,
  Sub: ContextMenuPrimitive.Sub,
  SubTrigger: ContextMenuPrimitive.SubTrigger,
  SubContent: ContextMenuPrimitive.SubContent,
  Portal: ContextMenuPrimitive.Portal,
  /* It takes no side, align or sideOffset: it opens to the right of the pointer, and flips. */
  Content: ContextMenuPrimitive.Content as MenuParts["Content"],
  origin: "origin-(--radix-context-menu-content-transform-origin)",
  fit: "max-h-(--radix-context-menu-content-available-height)",
};

/** The handlers and looks the target element may already have. Each one still runs, before the menu's own. */
type OwnProps = {
  className?: string;
  style?: CSSProperties;
  onContextMenu?: (e: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLElement>) => void;
  onClickCapture?: (e: MouseEvent<HTMLElement>) => void;
};

type TargetProps = {
  element: ReactElement;
  coarse: boolean;
  /* What Radix's trigger hands its child through asChild. Its touch handlers (the 700ms hold) arrive too, and are dropped. */
  onContextMenu?: (e: MouseEvent<HTMLElement>) => void;
  style?: CSSProperties;
  "data-state"?: string;
};

/** An event from an element that really sits inside the target, not one React bubbled out of a portal. */
const inside = (e: { currentTarget: EventTarget; target: EventTarget }) => (e.currentTarget as Node).contains(e.target as Node);

/** Open at a point through the path a right-click takes, so Radix puts its anchor there. */
const openAt = (el: Element, x: number, y: number) =>
  el.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 }));

/** The target element, with the menu's ways in added to its own handlers. */
function Target({ element, coarse, onContextMenu: open, style, "data-state": state }: TargetProps) {
  const own = element.props as OwnProps;
  /* `pending` is the hold's timer and where it started. `held` is true from the moment a hold opens the menu until
     that press ends; `swallowUntil` then covers the click the release may cause. */
  const pending = useRef<{ timer: number; x: number; y: number } | null>(null);
  const held = useRef(false);
  const swallowUntil = useRef(0);
  const cancelHold = () => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
  };
  useEffect(() => cancelHold, []);

  return cloneElement(element as ReactElement<OwnProps & { "data-state"?: string }>, {
    "data-state": state,
    style: { ...style, ...own.style },
    className: [own.className, "pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]"].filter(Boolean).join(" "),
    onContextMenu: (e: MouseEvent<HTMLElement>) => {
      own.onContextMenu?.(e);
      /* Handled already: by the element, by a target nested in this one, or held back while a menu is open. */
      if (e.defaultPrevented || !inside(e)) return;
      if (e.nativeEvent.isTrusted && pending.current) {
        /* The browser's own long press got there first: that open stands for the hold. */
        cancelHold();
        held.current = true;
      }
      open?.(e);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      own.onKeyDown?.(e);
      if (e.defaultPrevented || e.repeat || !inside(e) || !open) return;
      const menuKey = e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey);
      if (!menuKey) return;
      /* Ours, so the browser does not open its own menu as well. */
      e.preventDefault();
      const el = e.target as Element;
      const r = el.getBoundingClientRect();
      openAt(el, r.left, r.bottom);
    },
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      own.onPointerDown?.(e);
      cancelHold();
      held.current = false;
      swallowUntil.current = 0;
      if (!inside(e) || !e.isPrimary || e.button !== 0) return;
      /* A mouse right-clicks. A finger or a pen holds, and so does a mouse while a phone is previewed. */
      if (e.pointerType === "mouse" && !coarse) return;
      const el = e.target as Element;
      const x = e.clientX;
      const y = e.clientY;
      pending.current = {
        x,
        y,
        timer: window.setTimeout(() => {
          pending.current = null;
          held.current = true;
          openAt(el, x, y);
        }, HOLD_DELAY),
      };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      own.onPointerMove?.(e);
      const at = pending.current;
      if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > HOLD_SLOP) cancelHold();
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      own.onPointerUp?.(e);
      cancelHold();
      if (held.current) swallowUntil.current = performance.now() + CLICK_WINDOW;
      held.current = false;
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      own.onPointerCancel?.(e);
      cancelHold();
      held.current = false;
    },
    onClickCapture: (e: MouseEvent<HTMLElement>) => {
      own.onClickCapture?.(e);
      /* Opening the menu is not choosing the target. */
      if (performance.now() < swallowUntil.current) {
        swallowUntil.current = 0;
        e.preventDefault();
        e.stopPropagation();
      }
    },
  });
}

export type ContextMenuProps = {
  /** The target: one element, such as a list row, a card or a file grid, or a component that passes its props on to one. A right-click on it, a press and hold, or Shift+F10 on something focused inside it opens the menu. Put something focusable inside it, so the keys can reach it. */
  trigger: ReactElement;
  /** The rows, the Menu's own. Put every one of these actions somewhere else too. */
  children: ReactNode;
  /** Native: the menu's accessible name, for example "Founder landing actions". A target has no name to lend it, so it is required. */
  "aria-label": string;
};

/** A menu at the pointer, with the Menu's rows and panel. It wraps your target and owns its open state, so there is no open prop. */
export function ContextMenu({ trigger, "aria-label": label, children }: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const { coarse } = useDevice();
  const overlayRoot = useOverlayRoot();

  /* While it is open, the browser's own menu stays shut: no native menu stacks on top of this one. */
  useEffect(() => {
    if (!open) return;
    const hold = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", hold, true);
    return () => document.removeEventListener("contextmenu", hold, true);
  }, [open]);

  return (
    /* Modal, unlike the Menu: opened by a press and hold, it must outlast the finger lifting, which a non-modal menu
       would take for a press outside. */
    <ContextMenuPrimitive.Root open={open} onOpenChange={setOpen}>
      <ContextMenuPrimitive.Trigger asChild>
        <Target element={trigger} coarse={coarse} />
      </ContextMenuPrimitive.Trigger>
      <AnimatePresence>
        {open && (
          <ContextMenuPrimitive.Portal container={overlayRoot} forceMount key="menu">
            <MenuPanel parts={CONTEXT_PARTS} label={label}>
              {children}
            </MenuPanel>
          </ContextMenuPrimitive.Portal>
        )}
      </AnimatePresence>
    </ContextMenuPrimitive.Root>
  );
}

/** A dropdown of actions with one gliding highlight, under its button. */
export function Menu(props: MenuProps) {
  return <ButtonMenu {...props} />;
}
