/**
 * ContextMeter, the Matte body: how full the window is, and what filled it, on one white card.
 *
 * - The percent is the one figure. Under it is the bar of blocks in up to four colours, its parts named with their share
 *   (SplitBar, below): point at a part and it comes up, and the figure turns to its share, with its name in place of the
 *   grey words.
 * - Past 90% the yellow triangle and "Nearly full" stand at the top, and, with `onCompact`, "Sum it up" under the parts
 *   calls it. They take Compact's place, so the card asks once.
 *
 * Its moment is the summing up: the blocks press together, the room they leave opens, and the figure turns down.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/button";
import { useMotionDial } from "@/motion";
import type { ContextMeterBodyProps } from "@/components/context-meter";
import { Tag } from "@/components/tag";
import { Roll, RollingNumber, useChange } from "@/motion/change";
import { motion } from "motion/react";

const short = (n: number) => (n >= 1e6 ? `${Number((n / 1e6).toFixed(2))}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

export function ContextMeterMatteBody({ title, sources, limit, free, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const parts = foldParts(sources.map((s) => ({ name: s.name, weight: s.tokens })));
  const of = (tokens: number) => `${Math.round((tokens / Math.max(1, limit)) * 100)}%`;
  const on = picked === null ? undefined : parts[picked];
  /* "Sum it up" leaves once there is room again; a keyboard that was on it lands on the card, not the page. */
  const root = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (nearly || !asked.current) return;
    asked.current = false;
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
  }, [nearly]);

  return (
    <div role="group" aria-label={title} data-body="matte" data-depth-part="context-meter" ref={root} tabIndex={-1} className={"group @container w-full max-w-md min-w-0 rounded-surface focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " + className}>
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-6 rounded-surface p-6 text-fg forced-colors:border @min-[24rem]:p-8">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="text-figure-lg text-[length:var(--matte-figure-size)]! leading-[1.1]! tabular-nums"><RollingNumber value={on ? of(on.weight) : `${share}%`} /></span>{" "}
            <span className="min-w-0 text-body text-fg-muted [overflow-wrap:anywhere]"><Roll>{on ? on.name : `of ${short(limit)} tokens`}</Roll></span>
          </p>
          {nearly ? (
            <Tag status="warning">Nearly full</Tag>
          ) : (
            onCompact && (
              <Button
                size="sm"
                variant="ghost"
                type="button"
                onClick={onCompact}
                className="-me-3 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0"
              >
                Compact
              </Button>
            )
          )}
        </div>

        <SplitBar label="What fills it" parts={parts.map((p) => ({ ...p, said: of(p.weight) }))} rest={free} on={on ? picked : null} onPick={setPicked} />

        {nearly && onCompact && (
          <button
            type="button"
            onClick={(e) => {
              asked.current = e.currentTarget === document.activeElement;
              onCompact();
            }}
            className="matter-press matter-target relative -my-2 min-h-11 cursor-pointer justify-self-start rounded-control text-body text-fg underline decoration-line-strong underline-offset-4 [-webkit-tap-highlight-color:transparent] hover:decoration-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            Sum it up
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the bar */

export type SplitPart = {
  name: string;
  /** Its size, in the unit `rest` is in. */
  weight: number;
  /** Its amount, written after its name: "34%". */
  said: string;
};

/** One block: 28px high, its corner 4px less than a button's. It catches the light at its top edge. */
const BLOCK = "relative block h-full rounded-[calc(var(--radius-control)-4px)] forced-colors:border forced-colors:shadow-none ";
const LYING = "shadow-[inset_0_1px_0_rgb(255_255_255/.4),0_1px_2px_rgb(0_0_0/.16)]"; /* matter-allow: light on a block */
const SHADE = "before:absolute before:inset-0 before:rounded-[inherit] before:shadow-[0_10px_14px_-5px_rgb(0_0_0/.38)] before:transition-opacity before:duration-(--dur-instant) before:ease-matter "; /* matter-allow: the shadow of a block in the hand */
/** How far a block comes up, in px. */
const LIFT = 8;

/** The four hues, always in this order. */
const HUES = ["bg-data-sky", "bg-data-violet", "bg-data-bubblegum", "bg-data-amber"];

/** At most four parts: past that the fourth is Other, the rest of them together, with one of yours already called that. */
export function foldParts<T extends { name: string; weight: number }>(parts: T[]): { name: string; weight: number; folded?: boolean }[] {
  if (parts.length <= HUES.length) return parts;
  const own = parts.filter((p) => p.name !== "Other").slice(0, HUES.length - 1);
  return [...own, { name: "Other", weight: parts.filter((p) => !own.includes(p)).reduce((sum, p) => sum + p.weight, 0), folded: true }];
}

/**
 * SplitBar: Matte's one way to show what a whole is made of: a row of blocks in up to four colours and the parts'
 * names with their amounts, under a number the card draws itself. ContextMeter, Usage and Allowance share it.
 *
 * - `fill` paints the bar one colour instead, for a bar of one part at its limit.
 * - Point at a part or its name, touch it, or arrow to it, and its block comes up and `onPick` says which, so the card can
 *   turn its number into that part's. Leave, or press Escape, and it is the whole again.
 * - `shown` is how many have arrived, for a bar that adds itself up. The room of the others stays grey.
 * - `foldParts` joins the fourth and the rest into Other.
 * - The names are one Tab stop, a list the arrows walk. The bar repeats it, so it is hidden from a screen reader.
 * - When the amounts change the blocks press together or spread, on the expressive spring.
 */
export function SplitBar({ label, parts, rest = 0, shown = parts.length, fill, on, onPick }: { label: string; parts: SplitPart[]; rest?: number; shown?: number; fill?: string; on: number | null; onPick: (at: number | null) => void }) {
  const move = useChange("expressive");
  const lift = useChange("responsive");
  const { reduced } = useMotionDial();
  const left = rest + parts.slice(shown).reduce((sum, p) => sum + p.weight, 0);
  const uid = useId();
  const reach = useRef<HTMLDivElement>(null);

  /* A finger leaves its part up until it touches somewhere else. */
  useEffect(() => {
    if (on === null) return;
    const away = (e: PointerEvent) => {
      if (!reach.current?.contains(e.target as Node)) onPick(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [on, onPick]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && on !== null) {
      e.preventDefault();
      return onPick(null);
    }
    const last = parts.length - 1;
    const forward = on === null ? 0 : Math.min(last, on + 1);
    const back = on === null ? last : Math.max(0, on - 1);
    const to = { ArrowRight: forward, ArrowDown: forward, ArrowLeft: back, ArrowUp: back, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onPick(to);
  };

  const touch = (i: number) => ({
    onPointerEnter: (e: ReactPointerEvent) => {
      if (e.pointerType !== "touch") onPick(i);
    },
    onPointerDown: () => onPick(i),
  });

  return (
    <div
      ref={reach}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch" && !e.currentTarget.querySelector(":focus-visible")) onPick(null);
      }}
      className="-mb-1.5 grid min-w-0 gap-3 pointer-coarse:-mb-3 pointer-coarse:gap-1.5"
    >
      {/* The gaps are padding, so a block with no weight yet takes no room at all. */}
      <div aria-hidden="true" data-part="bar" onMouseDown={(e) => e.preventDefault()} className="flex h-7">
        {parts.map(
          (part, i) =>
            part.weight > 0 && (
              <motion.span
                key={i}
                initial={false}
                animate={{ flexGrow: i < shown ? part.weight : 0 }}
                transition={move}
                className={"relative block basis-0 [-webkit-tap-highlight-color:transparent] after:absolute after:inset-x-0 after:-inset-y-2 " + (i < shown ? "min-w-2" + (i < parts.length - 1 || left > 0 ? " pe-[3px]" : "") : "min-w-0")}
                {...touch(i)}
              >
                <motion.span initial={false} animate={{ y: on === i && !reduced ? -LIFT : 0, opacity: i < shown ? 1 : 0 }} transition={lift} className={BLOCK + LYING + " " + SHADE + (on === i ? "" : "before:opacity-0") + " forced-colors:bg-[CanvasText] " + (fill ?? HUES[i])} />
              </motion.span>
            ),
        )}
        {left > 0 && (
          <motion.span key="rest" initial={false} animate={{ flexGrow: left }} transition={move} onPointerEnter={() => onPick(null)} className="block min-w-2 basis-0">
            <span className={BLOCK + "bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]"} />
          </motion.span>
        )}
      </div>

      {parts.length > 0 && (
        <ul
          role="listbox"
          aria-label={label}
          aria-orientation="horizontal"
          tabIndex={0}
          aria-activedescendant={on === null ? undefined : `${uid}-${on}`}
          onKeyDown={onKeyDown}
          onBlur={() => onPick(null)}
          className={
            "m-0 min-w-0 list-none rounded-control p-0 text-small focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus " +
            /* Four go two by two where there is room. Fewer fit on one line. */
            (parts.length === HUES.length ? "grid grid-cols-1 gap-x-8 @min-[19rem]:grid-cols-2" : "flex flex-wrap gap-x-5")
          }
        >
          {parts.map((part, i) => (
            <li
              key={i}
              id={`${uid}-${i}`}
              role="option"
              aria-selected={on === i}
              className={"flex min-h-7 min-w-0 cursor-default items-center gap-2 transition-opacity duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-11 " + (i < shown ? "" : "opacity-0")}
              {...touch(i)}
            >
              <span aria-hidden="true" className={"size-2 shrink-0 rounded-[calc(var(--radius-control)-8px)] forced-colors:hidden " + (fill ?? HUES[i])} />
              <span className={"min-w-0 break-words transition-colors duration-(--dur-instant) ease-matter " + (on === i ? "text-fg" : "text-fg-muted")}>
                {part.name}
                <span className="sr-only">, </span>
              </span>
              <span className={"tabular-nums text-fg " + (parts.length === HUES.length ? "ms-auto" : "")}>{part.said}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
