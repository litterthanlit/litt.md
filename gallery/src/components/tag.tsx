/**
 * Tag: a small label that names something (Framer, Site), files it under a category (Finance),
 * or reports its status (Live, Review).
 *
 * - Press (a small block): 24px tall at the control radius, a --block with --block-lift (its lit top edge and a short
 *   cast, no drawn line), and the sans at the caption size and the label weight (R8, v0.12), in sentence case, the word
 *   on its face. A plain tag is fg-muted.
 * - A status tag is a mark and the word: a small dot in the status's mark color, then the word in --fg (SKILL.md, Status).
 *   The word says the status, so color never carries it alone, and the status color never reaches the text.
 * - The status set is the tokens' own: success, warning and danger, plus neutral (fg-subtle).
 *   There is no accent status: the accent is chosen per project, and it does not promise
 *   4.5:1 for caption text.
 * - A hue tag (R7, v0.11) files the thing under a category, so its color carries data: the
 *   hue's tint as the fill, its -text tone for the label (4.5:1 on the tint, checked by
 *   check.mjs), and a hairline of the hue under the top highlight. One hue means one category
 *   in a view. A hue is never a status: a tag that says how something stands takes `status`.
 * - Raised (R3): a value you can lift out of a field (Combobox's picks) is
 *   the press material's block, --block with --block-lift, in --fg like the text typed beside it.
 *   It sits inside the field's control radius, so its corners are that radius less 2px. Forced
 *   colors drops the lift, so it keeps a 1px border. A hue tag files a category and never rises.
 * - Flat, worlds/flat/tag.tsx (proposals/flat-pill.md): the word in a grey pill (--surface-3), nothing raised and no
 *   hairline. A hue tag keeps its tint as a pill, and a raised tag is a --surface-1 pill, so it stands out of the grey
 *   field it sits in.
 * - Rack, worlds/rack/tag.tsx: a small square key. A hue tag is a clip (the tint, its text tone and a 1px edge of its mark
 *   tone at 40%), a status tag a flat outlined key with a square mark and the word in --fg, a raised tag the key itself.
 * - One contract, four bodies (proposals/worlds.md, Bodies). This file is the contract: the props and the plain span with
 *   its label. It resolves them once into TagBodyProps and renders the body the material picks (byWorld). PressBody, below,
 *   is the default; worlds/flat/tag.tsx and worlds/device/tag.tsx are the other two, each drawing its own span with data-body.
 * - Device, worlds/device/tag.tsx: the word engraved in capitals on a small plate; a status tag adds a lamp in its status
 *   color, and the word still says the status.
 * - Static: no motion and no states. A tag is a label, not a control, so it never takes
 *   focus. If you need something to press, use Button or a chip.
 */
import type { HTMLAttributes, ReactNode } from "react";
import { StatusDot } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";
import { TagDeviceBody } from "@/worlds/device/tag";
import { TagFlatBody } from "@/worlds/flat/tag";
import { TagHeatBody } from "@/worlds/heat/tag";
import { TagMatteBody } from "@/worlds/matte/tag";
import { TagRackBody } from "@/worlds/rack/tag";

export type TagStatus = "success" | "warning" | "danger" | "neutral";

/** The data hues, in their fixed order (R7): the five, then slots six to eight, Flat's own (elsewhere its teal, rose and amber). */
export type TagHue = "blue" | "amber" | "teal" | "violet" | "rose" | "sky" | "bubblegum" | "sun";

const HUE: Record<TagHue, string> = {
  blue: "bg-data-blue-tint text-data-blue-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-blue)_24%,transparent),var(--highlight)]",
  amber: "bg-data-amber-tint text-data-amber-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-amber)_24%,transparent),var(--highlight)]",
  teal: "bg-data-teal-tint text-data-teal-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-teal)_24%,transparent),var(--highlight)]",
  violet: "bg-data-violet-tint text-data-violet-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-violet)_24%,transparent),var(--highlight)]",
  rose: "bg-data-rose-tint text-data-rose-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-rose)_24%,transparent),var(--highlight)]",
  sky: "bg-data-sky-tint text-data-sky-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-sky)_24%,transparent),var(--highlight)]",
  bubblegum: "bg-data-bubblegum-tint text-data-bubblegum-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-bubblegum)_24%,transparent),var(--highlight)]",
  sun: "bg-data-sun-tint text-data-sun-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-sun)_24%,transparent),var(--highlight)]",
};

const PLAIN = "rounded-control bg-block shadow-(--block-lift) ";
/* In a field, 4px in: the field's radius less the inset, never under 2px (foundations.md, Concentric). */
const RAISED = "rounded-[max(calc(var(--radius-control)-4px),min(calc(var(--radius-control)-2px),2px))] bg-block shadow-(--block-lift) forced-colors:border ";

export type TagProps = HTMLAttributes<HTMLSpanElement> & {
  /** Leave it out for a plain label. Set it for a status: a dot takes the status's mark color and the word stays in ink. */
  status?: TagStatus;
  /** Files the thing under a category with one of the data hues: a tinted fill and the hue's text tone. Use one hue per category in a view, and never for a status. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; in every other world they are its teal, rose and amber. */
  hue?: TagHue;
  /** Draws a plain tag as a raised block, for a tag you can lift out of a field: Combobox uses it for its picks. Ignored with a hue. */
  raised?: boolean;
  /** The label. Keep it to a word or two, because a tag never wraps. */
  children: ReactNode;
  /** Extra classes for the tag. */
  className?: string;
};

/**
 * What the contract hands a body: the tag resolved once. A body draws the span and keeps the label inside it as given
 * (`label`), says a status in words (the lamp is decoration, aria-hidden), stays 24px tall, takes no focus, and
 * carries data-body on the span.
 */
export type TagBodyProps = {
  status?: TagStatus;
  hue?: TagHue;
  raised: boolean;
  /** The label, truncated when it is plain text. */
  label: ReactNode;
  /** The span's other props. */
  rest: HTMLAttributes<HTMLSpanElement>;
  className: string;
};

const BASE = "inline-flex h-6 max-w-full shrink-0 items-center whitespace-nowrap px-2 text-caption ";

/** Press, the block: today's chip (the flat step), or the raised block for a value in a field. */
function PressBody({ status, hue, raised, label, rest, className }: TagBodyProps) {
  const ink = status || raised ? "text-fg" : "text-fg-muted";
  return (
    <span
      data-body="press"
      className={BASE + (hue ? "rounded-control " + HUE[hue] : (raised ? RAISED : PLAIN) + ink) + (status && !hue ? " gap-1.5" : "") + " " + className}
      {...rest}
    >
      {status && !hue && <StatusDot tone={status} />}
      {label}
    </span>
  );
}

/** A 24px label at the control radius, in the sans at the label weight. Add `status` for a dot and the word in ink, `hue` to file it under a category, or `raised` for a value in a field. */
export function Tag({ status, hue, raised = false, children, className = "", ...rest }: TagProps) {
  const Body = byWorld(useMaterial(), { press: PressBody, flat: TagFlatBody, device: TagDeviceBody, rack: TagRackBody, heat: TagHeatBody, matte: TagMatteBody });
  const label = typeof children === "string" || typeof children === "number" ? <span className="min-w-0 truncate">{children}</span> : children;
  return <Body status={status} hue={hue} raised={raised} label={label} rest={rest} className={className} />;
}
