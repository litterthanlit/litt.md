/**
 * Button: the reference component. Read this before writing another one.
 *
 * - Slightly rounded, three sizes on the shared control scale (R9). Labels sit in
 *   .matter-trim, so side padding equals the visible air at sm and md. lg runs wider
 *   (--button-pad-lg), so a short label never makes a square block.
 * - The label is at the title weight (R8, font-title). State changes color and fill only; the
 *   box never resizes, pending included.
 * - Loading is busy, not disabled: the button keeps its variant's colour and its focus (a disabled button drops focus
 *   to the page), and a click does nothing, a submit's included, until it ends.
 * - While it works, Press's key stays down: sunk as far as a finger takes it, the wall gone and the inset shade of a
 *   slot over it, with no spinner. It goes down in --dur-down and rises over --dur-back when the work ends. Reduced
 *   motion takes the look at once with no travel. Forced colors can't draw a sunk key, so there a spinner shows. In
 *   the other worlds the spinner takes the key hint's place, or the icon's. A button that is words alone shows the
 *   spinner in its centre instead of the words, which stay in the layout and in its name.
 * - Material (R3), Press's body: a block standing on the surface, raised once, by its cast, with no outline around it
 *   (matter-principles.md, Press: the boards of 26 October 2026). A secondary block is --block with its cast
 *   (--block-lift); the primary is the accent with its lit top edge and its glow. A press sinks it: the cast tightens
 *   (--block-press), the face takes its hover fill and the label drops --press-depth (half a pixel), all at once, never
 *   faded (R2). Ghost lies flat, and so does a disabled button: --surface-2 inside a 1px --line, nothing to push.
 * - More contrast (prefers-contrast: more): the secondary block takes a 1px inset --line-control ring, so its edge
 *   reaches 3:1 against the surface for the people who ask for it. Nobody else sees an outline.
 * - Forced colors drops the cast, so a raised block carries a 1px transparent outline that forced colors draws as its
 *   edge. Focus replaces it with the --focus outline.
 * - Danger (R7): a destructive action is the same raised block with its words in --danger. Inside a dialog's footer
 *   ([data-dialog-footer], matched structurally with Tailwind's in-* variant) it is the confirm of the dialog that
 *   asks, the one red fill: --danger with --danger-fg words and the primary's lit top edge, with no cast and no glow
 *   (the glow is the primary's, R6). Until the dialog's condition is met it is disabled, so it lies flat like any
 *   disabled button.
 * - Motion: the instant tier. Hover is a CSS transition on --dur-instant, which tokens.css owns. A press drops the
 *   label --press-depth (half a pixel) rather than shrinking the box. Tailwind's translate-y-* sets the CSS
 *   `translate` property, not `transform`, so the transition names `translate`; naming `transform` instead would
 *   let the press snap.
 * - Touch: a pressed button also takes its hover fill, so a press still shows under reduced motion (which sets the
 *   depth to 0). The OS tap flash is turned off so the two do not double. Rows and segments fill (see Tabs, List).
 * - Children: one child is the label, trimmed to its cap height. An icon and a word
 *   (`<Button><PlusIcon /> New</Button>`, as shadcn writes it) sit side by side: each
 *   run of text is a trimmed label, and each element sits in the row. A child SVG is
 *   16px, like every button icon. The icon prop is still the documented way.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the press goes deeper (1px) and the sink moves on fun mode's press spring, as a CSS linear() easing, so the release springs back with a little life. Only the
 *   sink's timing changes; fills keep the instant tier. Still CSS, no script per press. Reduced motion turns it off.
 * - Flat: primary uses blue by default. Primary and secondary share a shallow top light,
 *   a ghost is words alone, and a disabled button is a grey fill with --fg-disabled words and no hairline.
 * - Corners: rounded-control (4px in Matter UI v0.5). Icon-only buttons use their world’s control corners and need an aria-label.
 * - Bodies (proposals/worlds.md): this file is the contract (props, the real <button>, aria-busy and aria-disabled,
 *   the sizes, the label, the spinner) and Press's body. It resolves them once into ButtonBodyProps and picks a body
 *   by the material on <html> (byWorld, useMaterial). Flat's pill is worlds/flat/button.tsx; Device's key on its 2px
 *   skirt is worlds/device/button.tsx. Heat keeps the block on its plate that Press had until 2026-11-16, in
 *   worlds/heat/button.tsx. A frame that sets its own material (a study strip, a side-by-side preview)
 *   wraps its buttons in a MaterialProvider to draw that body.
 *   Rack's flat key in a 1px outline is worlds/rack/button.tsx: the accent fill for the primary, a darker outline for a press, nothing that moves.
 */
import { Children, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";
import { animate } from "motion/react";
import { byWorld, useFun, useDevice, useMaterial, useMotionDial, useTransition } from "@/motion";
import { ButtonFlatBody, CopyButtonFlatBody } from "@/worlds/flat/button";
import { ButtonDeviceBody, CopyButtonDeviceBody } from "@/worlds/device/button";
import { ButtonPlainBody } from "@/worlds/plain/button";
import { ButtonMatteBody, CopyButtonMatteBody } from "@/worlds/matte/button";
import { ButtonRackBody, SpinnerRackBody } from "@/worlds/rack/button";
import { ButtonHeatBody } from "@/worlds/heat/button";
import { CopyIcon } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Primary is the one accent fill in a view. Secondary is the default. Ghost is for quiet actions like Cancel. Danger is a destructive action, a block with red words; in a dialog's footer it is the confirm, filled red once it is enabled. */
  variant?: ButtonVariant;
  /** Height on the shared control scale: sm is 32, md is 44, lg is 56. Use lg for hero actions only, md in a page form and a dialog. */
  size?: ButtonSize;
  /** Waiting on something. The width holds. In Press the key stays down, with no spinner, until this is false again (forced colors shows the spinner instead). In other worlds a spinner takes the key hint's place (or the icon's), and the words stay; with neither, it sits in the centre in place of the words, which a screen reader still hears. The button stays focusable and keeps its look, sets aria-busy and aria-disabled, and ignores clicks (a submit's too) until pending ends. */
  pending?: boolean;
  /** 16px icon before the label. With an icon and no children the button is icon-only, with the world's control corners; give it an aria-label. */
  icon?: ReactNode;
  /** The shortcut that does the same thing, written as people read it ("⌘↵", "N"). Drawn inside the button, in grey, after the label, and part of its name. Not drawn for a coarse pointer. Set aria-keyshortcuts when the key really works. */
  keys?: string;
  ref?: React.Ref<HTMLButtonElement>;
};

const base =
  "matter-target matter-press relative inline-flex shrink-0 items-center justify-center gap-control whitespace-nowrap select-none font-title cursor-pointer " +
  "[-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed data-loading:cursor-wait " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-control-pad-sm text-small",
  md: "h-control-md px-control-pad-md text-body",
  lg: "h-control-lg px-button-pad-lg text-(length:--control-text-lg)",
};
const iconSizes: Record<ButtonSize, string> = { sm: "w-control-sm", md: "w-control-md", lg: "w-control-lg" };

/* Press's sizes. The height and the text are the control scale's. The block once stood on a plate, a border 2px wide at
   sm and 3px at md and lg; the plate is gone and its width comes back as side padding, so the button keeps its size. */
const pressSizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-[calc(var(--control-pad-sm)+2px)] text-small",
  md: "h-control-md px-[calc(var(--control-pad-md)+3px)] text-body",
  lg: "h-control-lg px-[calc(var(--button-pad-lg)+3px)] text-(length:--control-text-lg)",
};
const pressIconSizes: Record<ButtonSize, string> = { sm: "h-control-sm text-small", md: "h-control-md text-body", lg: "h-control-lg text-(length:--control-text-lg)" };

/* A raised block has no line of its own, so forced colors (which drops the cast) draws this one as its edge. */
const edge = "outline-1 outline-solid outline-transparent ";

/* For a person who asks their system for more contrast (prefers-contrast: more), the secondary and danger blocks also take a 1px
   inset --line-control ring, so its edge reaches 3:1 against the surface (WCAG 1.4.11). Everyone else sees the block
   raised once, by its cast. The ring is its own shadow layer, so the cast and the press stay as they are. */
const moreContrast = "contrast-more:enabled:inset-ring contrast-more:enabled:inset-ring-line-control";
/* The danger block wears the same ring, but not as a dialog's confirm, where it is a red fill with an edge of its own. */
const moreContrastDanger = "not-in-[[data-dialog-footer]]:contrast-more:enabled:inset-ring not-in-[[data-dialog-footer]]:contrast-more:enabled:inset-ring-line-control";

/* A key stands --block-wall off the surface on a wall of its own colour. Under the finger it goes down that far and the
   wall is gone, so its foot never moves. */
const wall = "shadow-[0_var(--block-wall)_0_var(--key-wall),var(--block-lift)] enabled:not-data-loading:active:translate-y-(--press-sink) enabled:not-data-loading:active:shadow-(--block-press) ";

const variants: Record<ButtonVariant, string> = {
  primary:
    edge + wall + "[--key-wall:color-mix(in_oklab,var(--accent),black_34%)] bg-accent text-accent-fg hover:bg-accent-hover enabled:pointer-coarse:active:bg-accent-hover " +
    "inset-shadow-[0_1px_0_color-mix(in_oklab,white_22%,transparent)]",
  secondary:
    edge + wall + "[--key-wall:color-mix(in_oklab,var(--block),var(--fg)_22%)] bg-block text-fg " +
    "hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " + moreContrast,
  ghost:
    "bg-transparent text-fg-muted hover:text-fg hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
    "enabled:pointer-coarse:active:text-fg enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]",
  danger:
    /* status-ok: destructive action. Its red word names what it does, not a state. */
    edge + wall + "[--key-wall:color-mix(in_oklab,var(--block),var(--fg)_22%)] bg-block text-danger " +
    "hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " + moreContrastDanger + " " +
    /* A dialog's confirm. These rules sort after the block's, so they win its ties (active, a finger's press). */
    "in-[[data-dialog-footer]]:enabled:bg-danger in-[[data-dialog-footer]]:enabled:text-danger-fg " +
    "in-[[data-dialog-footer]]:enabled:[--key-wall:color-mix(in_oklab,var(--danger),black_34%)] " +
    "in-[[data-dialog-footer]]:enabled:inset-shadow-[0_1px_0_color-mix(in_oklab,white_22%,transparent)] " +
    "in-[[data-dialog-footer]]:enabled:hover:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)] " +
    "in-[[data-dialog-footer]]:enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};
/* Working: the key is held down, as far as a finger takes it, so letting go of the press does not lift it. The wall
   gives way to a slot's inset shade, which is what tells a held key from one at rest. Going down takes --dur-down; the
   way up is the press's own --dur-back (tokens.css gives it both). Ghost has no wall to lose, so it only sits lower, as flat things do. */
const held = "enabled:data-loading:shadow-[var(--slot-shade),var(--block-press)] enabled:data-loading:inset-shadow-none ";
/* A standing key travels as far as under a finger; ghost is flat already. */
const sunk = held + "enabled:data-loading:translate-y-(--press-sink) ";
const heldVariants: Record<ButtonVariant, string> = {
  primary: sunk + "enabled:data-loading:bg-accent-hover",
  secondary: sunk + "enabled:data-loading:bg-(--block-hover)",
  ghost: held + "enabled:data-loading:translate-y-(--press-depth) enabled:data-loading:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]",
  danger:
    sunk + "enabled:data-loading:bg-(--block-hover) in-[[data-dialog-footer]]:enabled:data-loading:bg-[color-mix(in_oklab,var(--danger),var(--fg)_10%)]",
};

/* Disabled lies flat: a --surface-2 face inside a 1px --line, with no cast and no lit edge. */
const disabledLook =
  "disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:inset-shadow-none ";

/* One child is the label. Several (an icon and a word) sit in the row: text runs are trimmed labels, elements sit as they are. */
function label(children: ReactNode): ReactNode {
  const parts = Children.toArray(children);
  if (parts.length < 2) return parts.length ? <span className="matter-trim">{children}</span> : null;
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    const t = text.trim();
    if (t) out.push(<span key={`label-${out.length}`} className="matter-trim">{t}</span>);
    text = "";
  };
  for (const part of parts) {
    if (typeof part === "string" || typeof part === "number") text += part;
    else { flush(); out.push(part); }
  }
  flush();
  return out;
}

/** What a body gets from the contract: the resolved state, the geometry the control scale sets, and the element's attributes. A body adds its look and its data-body, and nothing else about what the button is. */
export type ButtonBodyProps = {
  variant: ButtonVariant;
  size: ButtonSize;
  iconOnly: boolean;
  loading: boolean;
  disabled: boolean | undefined;
  /** The control scale's height, side padding and text size for this size. */
  sizeClass: string;
  /** Control corners, plus the matching width for an icon-only button. */
  shapeClass: string;
  /** The caller's className. */
  className: string;
  /** Fun mode's press (the deeper sink and its spring) as a style; undefined when fun mode is off. */
  fun: CSSProperties | undefined;
  /** The row: icon, label and key hint, with the spinner in the place of the key hint (or the icon) while pending. */
  children: ReactNode;
  /** type, disabled, aria-busy, aria-disabled, data-loading, the caller's style and other attributes, and the click handler that ignores presses while loading. */
  rootProps: ComponentPropsWithRef<"button"> & { "data-loading"?: true; "data-variant"?: ButtonVariant };
};

/** Press's body: a block standing on the surface, raised once by its cast, that goes down under a press and stays down while it works. The default, and what a world without a body of its own gets. */
function PressBody({ variant, size, iconOnly, shapeClass, className, fun, children, rootProps }: ButtonBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <button
      {...root}
      data-body="press"
      className={[base, iconOnly ? pressIconSizes[size] : pressSizes[size], variants[variant], heldVariants[variant], disabledLook, shapeClass, className].join(" ")}
      style={fun ? { ...fun, ...style } : style}
    >
      {children}
    </button>
  );
}

export function Button({
  variant = "secondary",
  size = "md",
  pending = false,
  icon,
  keys,
  className = "",
  children,
  disabled,
  type = "button",
  style,
  onClick,
  ...rest
}: ButtonProps) {
  const fun = useFun();
  const material = useMaterial();
  /* A finger has no keys, so a coarse pointer is not shown one. */
  const hint = useDevice().coarse ? undefined : keys;
  const loading = pending;
  const iconOnly = icon != null && Children.toArray(children).length === 0;
  const Body = byWorld(material, { press: PressBody, flat: ButtonFlatBody, device: ButtonDeviceBody, plain: ButtonPlainBody, rack: ButtonRackBody, heat: ButtonHeatBody, matte: ButtonMatteBody });
  /* Press's and Device's keys say they are working by staying down, so their spinner is drawn only where that can't be seen. */
  const holds = Body === PressBody || material === "device";
  /* Pending: the spinner takes the key hint's place, else the icon's; with neither, the words' own, dead centre. The
     words are only made clear (opacity, not visibility), so they hold the width and stay the button's name. */
  const centred = loading && !hint && icon == null;
  const swap = (node: ReactNode) => (
    <span className="relative inline-grid place-items-center [&>span>svg]:size-4 [&>span>svg]:shrink-0">
      <span className={"inline-flex items-center " + (holds ? "forced-colors:invisible" : "invisible")}>{node}</span>
      <span className={"absolute inset-0 place-items-center " + (holds ? "hidden forced-colors:grid" : "grid")} aria-hidden="true"><Spinner /></span>
    </span>
  );
  /* Fun mode: the way back takes the press spring; what the press does stays the world's. */
  const press: CSSProperties | undefined = fun
    ? ({
        "--dur-back": `${fun.press.duration}ms`,
        "--ease-back": fun.press.easing,
      } as CSSProperties)
    : undefined;
  return (
    <Body
      variant={variant}
      size={size}
      iconOnly={iconOnly}
      loading={loading}
      disabled={disabled}
      sizeClass={sizes[size]}
      shapeClass={iconOnly ? `${iconSizes[size]} px-0 rounded-control` : "rounded-control"}
      className={className}
      fun={press}
      rootProps={{
        type,
        disabled,
        "aria-busy": loading || undefined,
        "aria-disabled": loading || undefined,
        "data-loading": loading || undefined,
        "data-variant": variant,
        style,
        ...rest,
        onClick: loading ? (e) => e.preventDefault() : onClick,
      }}
    >
      <span
        className={
          "inline-flex items-center gap-control [&>svg]:size-4 [&>svg]:shrink-0" +
          (centred ? " relative " + (holds ? "forced-colors:[&>:not([data-spinner])]:opacity-0" : "[&>:not([data-spinner])]:opacity-0") : "")
        }
      >
        {icon != null && (loading && !hint ? swap(icon) : icon)}
        {!iconOnly && label(children)}
        {hint && (
          <span className="text-caption font-normal tabular-nums text-fg-subtle in-data-[variant=primary]:text-current in-data-[variant=primary]:opacity-80 in-data-[variant=danger]:text-current in-data-[variant=danger]:opacity-80">
            {loading ? swap(hint) : hint}
          </span>
        )}
        {centred && (
          <span data-spinner="" aria-hidden="true" className={"absolute top-1/2 left-1/2 -translate-1/2 " + (holds ? "hidden forced-colors:block" : "block")}>
            <Spinner />
          </span>
        )}
      </span>
    </Body>
  );
}

/** 16px spinner, 1.5px stroke, currentColor; in Rack four small tiles that change places. The rotation is a loading signal, not decoration; under reduced motion the arc holds still and aria-busy says the rest. */
export function Spinner({
  size = 16,
}: {
  /** Width and height in px. */
  size?: number;
}) {
  const Body = byWorld(useMaterial(), { press: PressSpinner, rack: SpinnerRackBody });
  return <Body size={size} />;
}

function PressSpinner({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className="animate-spin motion-reduce:animate-none" /* matter-allow: spinner */>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" />
      <path d="M14.25 8A6.25 6.25 0 0 0 8 1.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------------------------------------------------------- copy button */

/*

 * Copy button: a key that copies a command, and the line that shows it (proposals/device-studies.md, Copy button; the
 * Flat studies, Copy button). In Device and Flat (components.md, "Copy button").
 *
 * - One contract, a body for each world that needs one: this file is the contract (the clipboard, the state, the hold and the status) and
 *   Device's Silver body (CopyButtonPressBody, below, the default). the Flat body (worlds/flat/button.tsx) is Flat's: the command in a white
 *   pill and an ink circle that copies it, the line swapping to "Copied to clipboard" (byWorld). Device's,
 *   the Device body (worlds/device/button.tsx) draws this body on its Silver finish and a white field with a blue key on Screen.
 *   Matte's (worlds/matte/button.tsx) is a white sheet, and the key's mark and word become a check and Copied in one line.
 *
 * - Anatomy: a key (2.9em square: its face --block, its skirt and rim --key-lift) beside a well (--field,
 *   --field-ink, --field-shade) that shows the command in the mono, after a prompt in --field-ink-subtle. The key is
 *   the only control; the line is only a picture of what it copies.
 * - Press: the key sinks the whole --press-depth (2px under Device) onto its skirt, and --block-press replaces its lift,
 *   at once. Under Press and Flat the same depth is half a pixel and nothing, so it stays quiet there.
 * - Copied: the copy glyph crossfades to a check (opacity and scale on the responsive tier) and the check draws in, its
 *   stroke offset running from 1 to 0 after a short delay. The state is said in words (R5): the line reads "Copied" for
 *   the hold, and a polite status says it to a screen reader. Then it goes back by itself.
 * - The glitch wave: a copy clears the command from the line right to left, and it decodes back in left to right
 *   once the hold ends. Each character shows glyphs from the display's ROM (half-width katakana, digits and :=*+<>)
 *   for 140 to 340ms, swapping every 35 to 85ms at a flicker of 0.6 to 1.0, fading out or in as it settles. The
 *   whole wave takes at most 520ms. A hidden character keeps its width, so the line never moves. A second copy
 *   mid-wave reverses it from where it is. Every frame writes textContent, visibility and opacity on the spans and
 *   never React state, and the loop stops when every character has settled.
 * - Nothing moves on its own (R4): no rehearsal on mount, no sound in this wave. Reduced motion swaps the glyphs at once
 *   and draws nothing.
 * - A failed clipboard write selects the command on the line instead, so it can be copied by hand, and says so in
 *   the status.
 * - Accessibility: the key is a button named "Copy command" (or `label`); the command is real text for a screen reader
 *   and the glyph spans are hidden from it.
*/

export type CopyButtonProps = {
  /** What a press puts on the clipboard. */
  text: string;
  /** The key's name for a screen reader. */
  label?: string;
  /** What the line shows. Default: the text itself. Pass a shorter or prettier form when the text is long. */
  command?: string;
  /**
   * Plays the copy each time it changes, for a demo that runs itself: the line says Copied as a press would, but
   * nothing goes on the clipboard and nothing is said. Leave it out and only a press copies.
   */
  rehearse?: number;
  className?: string;
};

const HOLD_MS = 1800; // how long the key says Copied
const WAVE_MS = 520; // the longest a whole wave takes
const GLITCH_MIN = 140; // a character glitches 140 to 340ms
const GLITCH_SPREAD = 200;
const MAX_GAP_MS = 18; // the most one character waits for its neighbour
const CHECK_DELAY = 0.075; // seconds before the check starts to draw
const GLYPHS = [..."ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+<>"];

/* ---------------------------------------------------------------- the wave */

type Cell = {
  el: HTMLSpanElement;
  ch: string;
  /** Whitespace takes no part in the wave. */
  live: boolean;
  /** Where the cell is heading: shown or hidden. */
  target: boolean;
  mode: "idle" | "in" | "out";
  /** Progress through the glitch, 0 to 1, and the clock it is measured from. */
  p: number;
  p0: number;
  t0: number;
  dur: number;
  next: number;
  flick: number;
  text: string;
  vis: string;
  op: string;
};

type Wave = {
  /** Clear the line, right to left. */
  hide: () => void;
  /** Decode the line back in, left to right. */
  show: () => void;
  destroy: () => void;
};

const quantise = (a: number) => Math.round(a * 10) / 10;

/** The wave over the spans in `line`. `edge` hears true when the line has finished clearing and false the moment it starts back. */
function makeWave(line: HTMLElement, reduced: () => boolean, edge: (hidden: boolean) => void): Wave {
  const cells: Cell[] = [...line.children].map((el) => {
    const ch = el.textContent ?? "";
    return { el: el as HTMLSpanElement, ch, live: ch.trim() !== "", target: true, mode: "idle", p: 1, p0: 0, t0: 0, dur: 0, next: 0, flick: 1, text: ch, vis: "", op: "" };
  });
  let frame = 0;

  const write = (c: Cell, text: string, vis: string, op: string) => {
    if (c.text !== text) c.el.textContent = c.text = text;
    if (c.vis !== vis) c.el.style.visibility = c.vis = vis;
    if (c.op !== op) c.el.style.opacity = c.op = op;
  };
  const settle = (c: Cell) => {
    c.mode = "idle";
    c.p = 1;
    write(c, c.ch, c.target ? "" : "hidden", "");
  };

  const tick = (now: number) => {
    frame = 0;
    let active = false;
    for (const c of cells) {
      if (c.mode === "idle") continue;
      active = true;
      if (now < c.t0) continue; // still waiting its turn: it holds how it was
      c.p = Math.min(1, c.p0 + (now - c.t0) / c.dur);
      if (c.p >= 1) {
        settle(c);
        continue;
      }
      let text = c.text;
      if (now >= c.next || !GLYPHS.includes(text)) {
        text = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;
        c.next = now + 35 + Math.random() * 50;
        c.flick = 0.6 + Math.random() * 0.4;
      }
      const alpha = c.flick * (c.mode === "out" ? 1 - 0.7 * c.p : 0.35 + 0.65 * c.p);
      write(c, text, "", String(quantise(alpha)));
    }
    if (active) frame = requestAnimationFrame(tick);
    else edge(cells.every((c) => !c.live || !c.target));
  };

  const run = (showing: boolean) => {
    const now = performance.now();
    const order = (showing ? cells : [...cells].reverse()).filter((c) => c.live);
    const gap = order.length > 1 ? Math.min(MAX_GAP_MS, (WAVE_MS - GLITCH_MIN - GLITCH_SPREAD) / (order.length - 1)) : 0;
    if (showing) edge(false);
    let moved = false;
    order.forEach((c, rank) => {
      if (c.target === showing) return;
      c.target = showing;
      moved = true;
      if (reduced()) return settle(c);
      if (c.mode === "idle") {
        c.p = 0;
        c.p0 = 0;
        c.t0 = now + rank * gap;
        c.dur = GLITCH_MIN + Math.random() * GLITCH_SPREAD;
        c.next = 0;
      } else {
        c.p0 = 1 - c.p; // reverse from where it is
        c.t0 = now;
      }
      c.mode = showing ? "in" : "out";
    });
    if (!moved) return;
    if (reduced()) edge(!showing);
    else if (!frame) frame = requestAnimationFrame(tick);
  };

  return {
    hide: () => run(false),
    show: () => run(true),
    destroy: () => cancelAnimationFrame(frame),
  };
}

/* ---------------------------------------------------------------- the clipboard */

/** The old route, for pages without the async clipboard API. It must run inside the click. */
function copyBySelection(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/* ---------------------------------------------------------------- the glyphs */

const glyph = "col-start-1 row-start-1 size-4 transition-[opacity,scale] duration-(--dur-responsive) ease-responsive";

/** The default body, Device's: a key beside a line in a well that shows the command and decodes it back in after the copy. */
export function CopyButtonPressBody({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const { reduced } = useMotionDial();
  const move = useTransition("responsive");

  const line = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const check = useRef<SVGPathElement>(null);
  const wave = useRef<Wave | null>(null);
  const reducedNow = useRef(reduced);
  reducedNow.current = reduced;

  /* The wave reads its spans from the DOM, so it is built after the spans are, and again if the command changes. */
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    [...el.children].forEach((c, i) => {
      c.textContent = [...shown][i] ?? "";
      (c as HTMLElement).style.visibility = "";
      (c as HTMLElement).style.opacity = "";
    });
    word.current?.removeAttribute("data-on");
    const w = makeWave(el, () => reducedNow.current, (hidden) => {
      if (hidden) word.current?.setAttribute("data-on", "");
      else word.current?.removeAttribute("data-on");
    });
    wave.current = w;
    return () => {
      w.destroy();
      wave.current = null;
    };
  }, [shown]);

  /* A copy clears the line; the end of the hold decodes it back. A failed copy selects it, to copy by hand. */
  const was = useRef(state);
  useEffect(() => {
    if (state === was.current) return;
    was.current = state;
    if (state === "copied") wave.current?.hide();
    else if (state === "idle") wave.current?.show();
    else if (line.current) window.getSelection()?.selectAllChildren(line.current);
  }, [state]);

  /* The check draws in when the key says Copied. */
  useEffect(() => {
    const path = check.current;
    if (state !== "copied" || !path) return;
    if (reduced) {
      path.style.strokeDashoffset = "0";
      return;
    }
    const run = animate(path, { strokeDashoffset: [1, 0] }, { ...move, delay: CHECK_DELAY });
    return () => run.stop();
  }, [state, reduced, move]);

  const done = state === "copied";
  return (
    <span className={"inline-flex w-full max-w-lg items-center gap-3 text-body " + className}>
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className={
          "matter-target relative grid size-[2.9em] shrink-0 cursor-pointer select-none place-items-center rounded-control bg-block text-fg shadow-(--key-lift) forced-colors:border " +
          "matter-press [-webkit-tap-highlight-color:transparent] " +
          "hover:bg-(--block-hover) active:translate-y-(--press-sink) active:shadow-(--block-press) " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
        }
      >
        <span aria-hidden="true" className="grid place-items-center">
          <CopyIcon className={glyph + (done ? " scale-95 opacity-0" : " scale-100 opacity-100")} />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={glyph + (done ? " scale-100 opacity-100" : " scale-95 opacity-0")}>
            <path ref={check} d="M4 12.5L8.98 17.48Q9.5 18 9.99 17.46L20 6.5" pathLength={1} strokeDasharray={1} strokeDashoffset={1} />
          </svg>
        </span>
      </button>

      <span className="relative flex min-h-[2.9em] min-w-0 flex-1 items-start gap-2 rounded-control bg-field px-3 py-3 font-mono text-small font-normal text-field-ink shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)]">
        <span aria-hidden="true" className="select-none text-field-ink-subtle">
          $
        </span>
        <span className="sr-only">{shown}</span>
        <span className="relative min-w-0 flex-1">
          <span ref={line} aria-hidden="true" className="block break-all whitespace-pre-wrap">
            {[...shown].map((ch, i) => (
              <span key={i} suppressHydrationWarning className="inline-block w-[1ch] text-center whitespace-pre">
                {ch}
              </span>
            ))}
          </span>
          <span
            ref={word}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-(--dur-instant) ease-matter data-[on]:opacity-100"
          >
            Copied
          </span>
        </span>
      </span>

    </span>
  );
}

/** What the contract hands a body: the state and the press; the body draws the key and the line. */
export type CopyButtonBodyProps = {
  label: string;
  /** What the line shows. */
  shown: string;
  state: CopyState;
  /** Copies the text. */
  onPress: () => void;
  className: string;
};
export type CopyState = "idle" | "copied" | "failed";

/** A key that copies `text`, beside a line that shows the command; the line says when it is copied. */
export function CopyButton({ text, label = "Copy command", command, rehearse, className = "" }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  /* A rehearsed copy is not news: the status speaks only for a real one. */
  const [rehearsed, setRehearsed] = useState(false);
  const hold = useRef(0);
  useEffect(() => () => window.clearTimeout(hold.current), []);

  const copied = (real = true) => {
    setRehearsed(!real);
    setState("copied");
    window.clearTimeout(hold.current);
    hold.current = window.setTimeout(() => setState("idle"), HOLD_MS);
  };
  const press = () => {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => copied(), () => (copyBySelection(text) ? copied() : setState("failed")));
    else if (copyBySelection(text)) copied();
    else setState("failed");
  };

  const latestCopied = useRef(copied);
  latestCopied.current = copied;
  const firstRehearsal = useRef(rehearse);
  useEffect(() => {
    if (rehearse === undefined || rehearse === firstRehearsal.current) return;
    latestCopied.current(false);
  }, [rehearse]);

  const Body = byWorld(useMaterial(), { press: CopyButtonPressBody, flat: CopyButtonFlatBody, device: CopyButtonDeviceBody, rack: CopyButtonPressBody, heat: CopyButtonPressBody, plain: CopyButtonPressBody, matte: CopyButtonMatteBody });
  return (
    <>
      <Body label={label} shown={command ?? text} state={state} onPress={press} className={className} />
      <span role="status" className="sr-only">
        {state === "copied" ? (rehearsed ? "" : "Copied") : state === "failed" ? "Copy failed. The command is selected; copy it by hand." : ""}
      </span>
    </>
  );
}
