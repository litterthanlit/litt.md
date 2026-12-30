/**
 * Empty, loading and error states (components.md, "Empty and loading states").
 *
 * - Empty: what will appear here, in one sentence, and one action to make it appear.
 *   Left-aligned in its container. No illustration, but for Matte's quiet blocks (worlds/matte/states.tsx).
 * - Where a name is enough to make the thing, a list takes an AddRow (add-row.tsx) as its first row instead; Empty is
 *   for inviting, connecting, importing, carts, activity and searches that found nothing.
 * - Skeleton: a surface-2 block at the real content's dimensions, so nothing jumps when
 *   the content arrives. Loading groups the blocks and says what is loading.
 * - ErrorState: what went wrong in plain words, then how to fix it or retry. The status
 *   color is on the icon only.
 * - Device (worlds/device/states.tsx): a skeleton is small dots with a light passing over them while a Loading group
 *   waits, and an empty or failed panel has no box: its words and its key sit straight on the body.
 * - Rack (worlds/rack/states.tsx): a few bright tiles run over the grey blocks in hard steps.
 * - Elsewhere static. Nothing here moves, so there is no tier. The spec allows a skeleton to pulse in
 *   opacity for at most 240ms a pass, but no tier token gives a duration for a pulse (instant is the
 *   hover tween, the others run longer than 240ms) and a literal would break the rules, so the
 *   skeleton stays still. A state that swaps for the next one appears at once.
 * - Corners: the panel is rounded-surface; skeleton blocks are rounded-control (text, covers),
 *   rounded-surface (a card) or rounded-pill (an avatar), concentric as everywhere.
 */
import { useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { AlertIcon, StatusIcon } from "./icons";
import { byWorld, useMaterial } from "@/motion";
import { StateArt } from "@/worlds/matte/states";
import { SkeletonDeviceBody } from "@/worlds/device/states";
import { SkeletonRackBody } from "@/worlds/rack/states";

/** The panel Empty and ErrorState sit in: a surface-2 fill and a line hairline, no shadow. Flat: paper on the ground (v1.17), no hairline. */
const PANEL = "rounded-surface bg-surface-2 p-8 shadow-[inset_0_0_0_1px_var(--line)] matter-paper in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat]]:shadow-none in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:shadow-none";

/** Matte's cards stand on its own soft edge; the other worlds' panel is PANEL alone. */
function usePanel(bare: boolean) {
  const edge = byWorld(useMaterial(), { press: "", matte: "in-[[data-material=matte]]:shadow-(--matte-shadow) " });
  return bare ? "" : PANEL + " " + edge;
}

/** The drawing over a whole search or error screen: only Matte has one, and a bare state (inside another box) has none. */
function useArt(bare: boolean) {
  const Art = byWorld<((props: { kind: "search" | "error" }) => ReactNode) | null>(useMaterial(), { press: null, matte: StateArt });
  return bare ? null : Art;
}

/* -------------------------------------------------------------------------- */
/* Empty                                                                      */
/* -------------------------------------------------------------------------- */

export type EmptyProps = HTMLAttributes<HTMLDivElement> & {
  /** Optional short line that says what is empty, such as "No projects yet." Leave it out when the sentence says it all. */
  title?: ReactNode;
  /** The one sentence: what will appear here. */
  children: ReactNode;
  /** The one action that makes it appear, usually a Button. A ghost button needs -ml-control-pad-sm so its label lines up with the text. */
  action?: ReactNode;
  /** A search or filter found nothing, not that there is nothing yet. Matte draws faded rows over it, and sets a first empty screen in the middle. */
  search?: boolean;
  /** Drops the fill, hairline and padding, for a container that already draws its own box. */
  bare?: boolean;
  /** Extra classes for the panel. */
  className?: string;
};

/**
 * What will appear here, and the one action that makes it appear. Left-aligned, no illustration (Matte draws a few quiet blocks).
 * Pass role="status" when it shows up in answer to something, such as a filter, so it is announced.
 */
export function Empty({ title, children, action, bare = false, search = false, className = "", ...rest }: EmptyProps) {
  const Art = useArt(bare);
  const panel = usePanel(bare);
  /* Matte sets a first empty screen in the middle and close together: what is missing, one line and one button. */
  const middle = byWorld(useMaterial(), { press: false, matte: !bare && !search });
  return (
    <div
      data-depth-part="states"
      data-states-kind="empty"
      data-hook={bare ? undefined : "panel"}
      data-bare={bare ? "" : undefined}
      className={"grid grid-cols-[minmax(0,1fr)] " + (middle ? "justify-items-center gap-5 text-center " : "justify-items-start gap-6 ") + panel + className}
      {...rest}
    >
      {Art && search && <Art kind="search" />}
      <div className="grid max-w-(--measure) gap-1">
        {title && <p className={"text-body font-title " + (middle ? "text-fg" : "text-fg-muted in-[[data-material=device]]:text-fg")}>{title}</p>}
        <p className={"text-pretty " + (title ? "text-small text-fg-subtle in-[[data-material=device]]:text-fg-muted" : "text-body text-fg-muted")}>{children}</p>
      </div>
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton and Loading                                                       */
/* -------------------------------------------------------------------------- */

export type SkeletonText = "caption" | "small" | "body" | "reading" | "h4" | "h3" | "h2" | "h1";
export type SkeletonRadius = "control" | "cover" | "surface" | "pill";

const TEXT: Record<SkeletonText, string> = {
  caption: "text-caption",
  small: "text-small",
  body: "text-body",
  reading: "text-reading",
  h4: "text-h4",
  h3: "text-h3",
  h2: "text-h2",
  h1: "text-h1",
};

const RADIUS: Record<SkeletonRadius, string> = {
  control: "rounded-control",
  cover: "rounded-[calc(var(--radius-surface)-4px)]",
  surface: "rounded-surface",
  pill: "rounded-pill",
};

export type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  /** Sizes the block as one line of that text style: a bar about as tall as the letters, centred in the line's real height, so a row never changes height when the text arrives. Leave it out for a plain block sized by className. */
  text?: SkeletonText;
  /** The corners: control for text and tags, cover for a cover set 4px into a card (as Card's), surface for a card, pill for an avatar. */
  radius?: SkeletonRadius;
  /** Size it here, to the real content's: w-40, h-10, size-8 or aspect-[8/5]. With text set, it sets the width only. */
  className?: string;
};

/* Matte's surface-2 is all but its ground by day, so its blocks take the track grey there; night is surface-2 as before. */
const FILL = "bg-surface-2 in-[[data-material=matte]]:bg-(--matte-wait)";
/* Press's surface-2 is its mist ground by day, so its blocks take the step below. */
const PRESS_FILL = "bg-surface-3";

/* Every other world draws a skeleton block as one flat fill. */
function FilledBlock(props: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />;
}

/**
 * A placeholder at the real content's dimensions, filled with surface-2 (surface-3 in Press, Matte's track grey by day). Static, and hidden from
 * screen readers: wrap blocks in Loading to say what is loading.
 */
export function Skeleton({ text, radius = "control", className = "", ...rest }: SkeletonProps) {
  const material = useMaterial();
  const Block = byWorld(material, { press: FilledBlock, device: SkeletonDeviceBody, rack: SkeletonRackBody });
  const fill = material === "device" ? "" : material === "rack" ? "bg-slot" : material === "press" ? PRESS_FILL : FILL;
  if (text) {
    return (
      <div
        data-depth-part="states"
        data-states-kind="skeleton"
        aria-hidden="true"
        className={`flex h-lh items-center ${TEXT[text]} ${className}`}
        {...rest}
      >
        {/* Device's dots stand in two whole rows. */}
        <Block className={`${material === "device" ? "h-2.5" : "h-[0.75em]"} w-full ${fill} ${RADIUS[radius]}`} />
      </div>
    );
  }
  return (
    <Block
      data-depth-part="states"
      data-states-kind="skeleton"
      aria-hidden="true"
      className={`${fill} ${RADIUS[radius]} ${className}`}
      {...rest}
    />
  );
}

export type LoadingProps = HTMLAttributes<HTMLDivElement> & {
  /** What is loading, read to screen readers: "Loading projects". The skeleton blocks stay silent. */
  label?: string;
  /** The Skeleton blocks, laid out as the real content will be. */
  children: ReactNode;
  /** Extra classes for the group, such as the list's box or the grid's columns. */
  className?: string;
};

/** Groups Skeleton blocks and announces its label once as a status. Swap it for the content when it arrives. */
export function Loading({ label = "Loading", children, className = "", ...rest }: LoadingProps) {
  /* The status mounts empty and takes its label a frame later: screen readers often stay silent for a live region
     that arrives with its words already in it. */
  const [said, setSaid] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSaid(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div data-depth-part="states" data-states-kind="loading" role="status" className={className} {...rest}>
      <span className="sr-only">{said ? label : ""}</span>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Error                                                                      */
/* -------------------------------------------------------------------------- */

export type ErrorStateProps = HTMLAttributes<HTMLDivElement> & {
  /** What went wrong, in plain words: "The deploy to atelier-nord.com failed." */
  title: ReactNode;
  /** The cause and how to fix it, in a sentence or two. Give this or an action, so the reader is never left with only the bad news. */
  children?: ReactNode;
  /** The retry or the fix, usually a Button. */
  action?: ReactNode;
  /** Drops the fill, hairline and padding, for a container that already draws its own box. */
  bare?: boolean;
  /** Extra classes for the panel. */
  className?: string;
};

/**
 * What went wrong, then how to fix it or retry. The danger color is on the icon only, and the words
 * say it too. It is a role="alert", so it is announced when it appears; pass role="status" if it is not urgent.
 */
export function ErrorState({ title, children, action, bare = false, className = "", ...rest }: ErrorStateProps) {
  const mark = byWorld(useMaterial(), { press: <AlertIcon />, matte: <StatusIcon status="failed" /> });
  const Art = useArt(bare);
  const panel = usePanel(bare);
  const message = (
    <>
      {/* The wrapper takes the title's line height, so the 16px icon centres on the first line. */}
      <span className="grid h-lh shrink-0 place-items-center text-body text-danger-mark">
        {mark}
      </span>
      <div className="grid min-w-0 max-w-(--measure) justify-items-start gap-6">
        <div className="grid gap-1">
          <p className="text-body font-title text-fg">{title}</p>
          {children && <p className="text-pretty text-small text-fg-subtle">{children}</p>}
        </div>
        {action}
      </div>
    </>
  );
  return (
    <div
      data-depth-part="states"
      data-states-kind="error"
      data-bare={bare ? "" : undefined}
      role="alert"
      data-hook={bare ? undefined : "panel"}
      className={(Art ? "grid justify-items-start gap-6 " : "flex items-start gap-2 ") + panel + className}
      {...rest}
    >
      {Art ? (
        <>
          <Art kind="error" />
          <div className="flex items-start gap-2">{message}</div>
        </>
      ) : (
        message
      )}
    </div>
  );
}
