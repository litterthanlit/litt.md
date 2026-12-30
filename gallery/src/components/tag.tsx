/**
 * Tag (taste/anatomies.md, Tag): a small label that names something (Framer, Billing) or says how it stands (Ready,
 * Failed).
 *
 * - Loud: the word. Grey words on a soft tint, no border, and no icon unless it is a status mark.
 * - A status tag puts its mark beside the word; the colour is only on the mark, and the word says the status (R5), so
 *   colour never carries it alone. The status set is the tokens' own: success, info (under way, such as In review),
 *   warning and danger, plus neutral. Keep warning for what needs the person.
 * - A removable tag (`onRemove`) shows its × when reached for: on hover or focus, and always on a touch screen. The ×
 *   is a real button named for its tag ("Remove Billing"), 24px under a mouse and 44px on a coarse pointer, as its own
 *   box. In a field, Backspace removes the last one: that key belongs to the field that holds the tags.
 * - Props: `children`, `status`, `onRemove`, plus the span's own attributes (className, title, aria-*).
 * - One contract, seven bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the label and the
 *   remove button. It resolves them once into TagBodyProps and renders the body the material picks (byWorld).
 *   PressBody, below, is the default: a small block (--block with --block-lift). worlds/flat/tag.tsx is Depth's,
 *   worlds/device/tag.tsx Device's small plate, worlds/rack/tag.tsx Rack's small key, worlds/heat/tag.tsx Heat's
 *   square badge, worlds/matte/tag.tsx Matte's chip and worlds/plain/tag.tsx Plain's hairline box.
 * - Static: no motion of its own. The × fades on the instant tier; it never moves. A tag without `onRemove` takes no
 *   focus: it is a label, not a control.
 */
import { useId, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { StatusDot, XIcon } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";
import { TagDeviceBody } from "@/worlds/device/tag";
import { TagFlatBody } from "@/worlds/flat/tag";
import { TagHeatBody } from "@/worlds/heat/tag";
import { TagMatteBody } from "@/worlds/matte/tag";
import { TagPlainBody } from "@/worlds/plain/tag";
import { TagRackBody } from "@/worlds/rack/tag";

export type TagStatus = "success" | "info" | "warning" | "danger" | "neutral";

export type TagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** The word. Keep it to a word or two, because a tag never wraps. */
  children: ReactNode;
  /** Leave it out for a plain label. Set it for a status: a mark in the status's colour beside the word, which says the status. */
  status?: TagStatus;
  /** Shows a × when the tag is reached for (hover or focus, always on touch), named "Remove" and the tag's word. Called when it is pressed: remove the tag in the handler and move focus somewhere sensible, such as the field the tags sit in. */
  onRemove?: () => void;
};

/**
 * What the contract hands a body: the tag resolved once. A body draws the span (with `group/tag`, so the × shows on
 * hover), keeps the label and the remove button inside it as given, says a status in words (the mark is decoration,
 * aria-hidden), stays 24px tall or more, and carries data-body on the span.
 */
export type TagBodyProps = {
  status?: TagStatus;
  /** The label, truncated when it is plain text. */
  label: ReactNode;
  /** The × button, last in the tag, or nothing. */
  remove: ReactNode;
  /** The span's other props. */
  rest: HTMLAttributes<HTMLSpanElement>;
  className: string;
};

/* The ×: 24px under a mouse and 44px on a coarse pointer, as its own box, with negative margins that give the room back
   so the tag stays its height. Hidden by opacity until the tag is hovered or the × has focus, so it stays in the tab
   order; always shown on touch and in forced colors. */
const REMOVE =
  "relative -mr-1.5 ml-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-muted " +
  "opacity-0 matter-press group-hover/tag:opacity-100 focus-visible:opacity-100 hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-0 focus-visible:outline-focus " +
  /* Matte keeps the × in sight, quiet, so no tag has an empty end. */
  "in-[[data-material=matte]]:ml-0 in-[[data-material=matte]]:text-fg-subtle in-[[data-material=matte]]:opacity-100 in-[[data-material=matte]]:hover:text-fg " +
  "pointer-coarse:-my-2.5 pointer-coarse:-mr-3.5 pointer-coarse:size-11 pointer-coarse:opacity-100 forced-colors:opacity-100";

export type TagRemoveProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  /** The button, for a field that walks its Tags' × buttons with the arrow keys. */
  ref?: Ref<HTMLButtonElement>;
};

/**
 * The Tag's ×, for a part that holds Tags and owns their keys (Combobox): the same 12px cross, 24px box under a mouse
 * and 44px on a coarse pointer, shown when its Tag is reached for. Put it last inside the Tag and name it
 * ("Remove Billing"). Children are read before the cross, for a name of your own.
 */
export function TagRemove({ className = "", children, ...props }: TagRemoveProps) {
  return (
    <button type="button" {...props} className={REMOVE + (className ? " " + className : "")}>
      {children}
      <XIcon size={12} aria-hidden="true" />
    </button>
  );
}

const BASE = "group/tag inline-flex h-6 max-w-full shrink-0 items-center whitespace-nowrap px-2 text-caption ";

/** Press, the default: a small block at the control radius, its word on the face. A × it has always shows, so no chip holds an empty tail for one. */
function PressBody({ status, label, remove, rest, className }: TagBodyProps) {
  return (
    <span
      data-body="press"
      className={BASE + "rounded-control bg-block shadow-(--block-lift) [&_button]:opacity-100 " + (status ? "gap-1.5 text-fg" : "text-fg-muted") + " " + className}
      {...rest}
    >
      {status && <StatusDot tone={status} />}
      {label}
      {remove}
    </span>
  );
}

/** A small label: grey words on a soft tint. Add `status` for a mark beside the word, or `onRemove` for a × when reached for. */
export function Tag({ status, onRemove, children, className = "", ...rest }: TagProps) {
  const Body = byWorld(useMaterial(), { press: PressBody, flat: TagFlatBody, device: TagDeviceBody, rack: TagRackBody, heat: TagHeatBody, matte: TagMatteBody, plain: TagPlainBody });
  const id = useId();
  const labelId = `${id}-label`;
  const text = typeof children === "string" || typeof children === "number";
  const label = text ? (
    <span className="min-w-0 truncate">
      {children}
    </span>
  ) : onRemove ? (
    <span id={labelId} className="contents">
      {children}
    </span>
  ) : (
    children
  );
  const remove = onRemove ? (
    <TagRemove
      id={`${id}-remove`}
      {...(text ? { "aria-label": `Remove ${children}` } : { "aria-labelledby": `${id}-remove ${labelId}` })}
      onClick={onRemove}
    >
      {!text && <span className="sr-only">Remove</span>}
    </TagRemove>
  ) : null;
  return <Body status={status} label={label} remove={remove} rest={rest} className={className} />;
}
