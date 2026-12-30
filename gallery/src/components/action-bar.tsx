/**
 * ActionBar (taste/anatomies.md, Action bar): what can be done to what someone has selected, in a bar that floats at
 * the foot of the list while the selection lasts.
 *
 * - Loud: the count, in words and ink ("Three pictures selected"; digits past twenty). No hairline parts it from the
 *   actions.
 * - Actions are ghost Buttons, quiet words. A destructive one is a danger Button, which the bar lays flat: red words
 *   and no fill. Clear is a ghost icon button. Never an accent fill: the view's one primary action is elsewhere.
 * - Device: the actions are its keys, standing on the plate, the destructive one with red words. Clear stays flat.
 * - It is a box because it floats: the world's own floating surface (matter-glass), frosted in Depth and the ringed
 *   paper in Matte.
 * - It shows while `count` is above zero. Place it after the list, inside the same scrolling area: it sticks 16px above
 *   the bottom of the view while the list scrolls and rests under the list at its end, so it never covers the last row.
 *   On a narrow screen the actions draw closer, and with less room than that, or at larger text, they wrap under the count.
 * - Motion: a press brings it up by --travel on the responsive tier and drops it on the exit token. A key, or reduced
 *   motion, shows and removes it at once. It never animates on first paint.
 * - Keyboard: it appears without taking focus. It is a toolbar: Tab enters it once, the arrow keys move between its
 *   buttons, Home and End go to the ends. Esc clears, from the bar or from anywhere in the area that holds it (but not
 *   from a text field, where Esc has its own job). After × or Esc with focus in the bar, focus goes back to where it
 *   came from.
 * - Accessibility: role="toolbar" named for what it acts on, and a polite status that says it has appeared ("Three
 *   pictures selected. Actions below."), then each new count, then "Selection cleared.".
 */
import { Children, cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Button } from "@/components/button";
import { XIcon } from "@/components/icons";
import { AT_ONCE, lastInput, useExit, useMaterial, useTransition, useTravel } from "@/motion";
import { Roll } from "@/motion/change";
import { inWords, sentence } from "@/motion/words";

export type ActionBarProps = {
  /** How many are selected. The bar shows while it is above zero, so render it always and let it decide. */
  count: number;
  /** What is selected, in the plural: "pictures" makes "One picture selected" too. For a word that does more than drop its s, pass both: ["entry", "entries"]. */
  noun?: string | [one: string, many: string];
  /** Clears the selection. Clear and Esc call it. */
  onClear: () => void;
  /** The actions, as ghost Buttons, and a danger Button for one that destroys. Words are required. */
  children: ReactNode;
  /** Extra classes for the sticky wrapper, such as a different bottom offset. */
  className?: string;
};

/* Where Esc already means something else. */
const TYPING =
  "input:not([type=checkbox], [type=radio]), textarea, select, [contenteditable]:not([contenteditable=false]), [role=combobox], [aria-haspopup][aria-expanded=true]";

/** A floating bar for the current selection: the count, the actions and Clear. Place it after the list. */
export function ActionBar({ count, noun = "items", onClear, children, className = "" }: ActionBarProps) {
  const [one, many] = typeof noun === "string" ? [noun.replace(/s$/, ""), noun] : noun;
  const phrase = `${sentence(inWords(count))} ${count === 1 ? one : many} selected`;
  const [said, setSaid] = useState("");
  const before = useRef(count);
  useEffect(() => {
    const was = before.current;
    if (was === count) return;
    before.current = count;
    setSaid(count === 0 ? "Selection cleared." : was === 0 ? `${phrase}. Actions below.` : `${phrase}.`);
  }, [count, phrase]);

  /* The selection is made outside the bar, so Esc has to be heard there too: in whatever holds the list and the bar. It is
     heard on the document, after everything in the list has had its turn, so an item that uses Esc itself keeps it. */
  const wrap = useRef<HTMLDivElement>(null);
  const clear = useRef(onClear);
  clear.current = onClear;
  const up = count > 0;
  useEffect(() => {
    const area = wrap.current?.parentElement;
    if (!up || !area) return;
    const onEscape = (e: globalThis.KeyboardEvent) => {
      const from = e.target as Element;
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || !area.contains(from) || from.closest(TYPING)) return;
      e.preventDefault();
      clear.current();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [up]);

  const atOnce = lastInput() === "keyboard";
  return (
    <div ref={wrap} className={"@container pointer-events-none sticky bottom-4 z-10 flex w-full justify-center " + className}>
      <AnimatePresence initial={false} custom={atOnce}>
        {up && (
          <Bar key="bar" atOnce={atOnce} phrase={phrase} noun={many} onClear={onClear}>
            {children}
          </Bar>
        )}
      </AnimatePresence>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

const ITEMS = "button:not(:disabled), a[href], [role=menuitem]";

/* A danger Button is a block in most worlds. Here it is words like its neighbours, in red. Device draws the block as a
   key of its own inside the button, so that goes too. */
const WORDS =
  "[&_button[data-variant=danger]]:border-transparent [&_button[data-variant=danger]]:bg-transparent [&_button[data-variant=danger]]:bg-none " +
  "[&_button[data-variant=danger]]:shadow-none [&_button[data-variant=danger]:enabled:active]:shadow-none " +
  "[@media(hover:hover)_and_(pointer:fine)]:[&_button[data-variant=danger]:hover]:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "[&_button[data-variant=danger][data-body=device]>[aria-hidden]]:hidden [&_button[data-variant=danger][data-body=device]>[data-part=key]]:hidden";

/* On a phone the actions draw closer, so the count and two of them share a line. With less room than that they wrap, their
   words under the count's, with Clear at the end of the line. The words never get smaller to fit. */
const NARROW =
  "@max-[26rem]:gap-x-3 @max-[26rem]:[&>div]:-ms-2 @max-[26rem]:[&>div]:grow @max-[26rem]:[&>div]:justify-start @max-[26rem]:[&>div>:last-child]:ms-auto @max-[26rem]:pl-3 @max-[26rem]:[&_button[data-variant]:not([aria-label])]:px-2 " +
  "@max-[26rem]:[&_button[data-variant]:not([aria-label])]:text-small @max-[26rem]:[&_button[aria-label]]:w-8";

function Bar({
  atOnce,
  phrase,
  noun,
  onClear,
  children,
}: {
  atOnce: boolean;
  phrase: string;
  noun: string;
  onClear: () => void;
  children: ReactNode;
}) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const matte = useMaterial() === "matte";
  const present = useIsPresent();
  /* Device's actions are keys on the plate, not words (the danger one is already its own). */
  const device = useMaterial() === "device";
  const actions = device
    ? Children.map(children, (child) => (isValidElement<{ variant?: string }>(child) && child.props.variant === "ghost" ? cloneElement(child, { variant: "secondary" }) : child))
    : children;
  const bar = useRef<HTMLDivElement>(null);
  /* Where focus came from, to give it back if the bar goes while focus is inside it. */
  const cameFrom = useRef<HTMLElement | null>(null);
  const inside = useRef(false);

  const items = () => Array.from(bar.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []);

  /* Roving tabindex: one Tab stop, on the item focused last (the first one to start with). */
  const rove = (active: HTMLElement | undefined) => {
    for (const el of items()) el.tabIndex = el === active ? 0 : -1;
  };
  useEffect(() => {
    const all = items();
    rove(all.find((el) => el.tabIndex === 0) ?? all[0]);
  });

  /* Focus goes back as the bar starts to leave, not after it has gone. */
  useLayoutEffect(() => {
    if (present || !inside.current) return;
    if (!bar.current?.contains(document.activeElement) && document.activeElement !== document.body) return;
    const back = cameFrom.current;
    if (back?.isConnected) back.focus({ preventScroll: true });
  }, [present]);

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    inside.current = true;
    const from = e.relatedTarget as HTMLElement | null;
    if (from && !e.currentTarget.contains(from)) cameFrom.current = from;
    if (e.target instanceof HTMLElement && items().includes(e.target)) rove(e.target);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const to = e.key === fwd ? (at + 1) % all.length : e.key === back ? (at - 1 + all.length) % all.length : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    all[to]!.focus();
  };

  return (
    <motion.div
      ref={bar}
      role="toolbar"
      data-depth-float="action-bar"
      aria-label={`Actions for the selected ${noun}`}
      onFocus={onFocus}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) inside.current = false;
      }}
      onKeyDown={onKeyDown}
      className={
        "matter-glass pointer-events-auto flex w-fit max-w-full min-w-[min(25rem,100%)] flex-wrap items-center gap-x-2 rounded-surface py-1.5 pr-1.5 pl-4 [--glass-shadow:var(--shadow-float)] " +
        NARROW +
        " " +
        (device ? "gap-x-5! gap-y-2 py-2! pr-2! @max-[26rem]:[&>div]:ms-0! forced-colors:border" : WORDS)
      }
      custom={atOnce}
      variants={{
        off: { opacity: 0, y: travel },
        on: (now: boolean) => ({ opacity: 1, y: 0, transition: now ? AT_ONCE : enter }),
        gone: (now: boolean) => ({ opacity: 0, y: travel / 2, transition: now ? AT_ONCE : exit }),
      }}
      initial={atOnce ? false : "off"}
      animate="on"
      exit="gone"
    >
      <span data-count="" className="me-auto min-w-0 text-small font-title text-fg tabular-nums">
        {matte ? <Roll id={phrase}>{phrase}</Roll> : phrase}
      </span>
      <div data-hook="action-bar-actions" className="ms-auto flex max-w-full flex-wrap items-center justify-end gap-1 @max-[26rem]:gap-0 in-[[data-material=device]]:gap-2!">
        {actions}
        <Button variant="ghost" icon={<XIcon />} aria-label="Clear selection" onClick={onClear} />
      </div>
    </motion.div>
  );
}
