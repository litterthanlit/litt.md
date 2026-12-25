/**
 * ContextMeter, the Matte body: how full the window is, and what filled it, on one white card.
 *
 * - The percent is the one figure. Under it is the low bar in colour with its line of names (SplitBar, below): point at a
 *   part and the figure becomes that part's share, its name in place of the grey words.
 * - Past 90% a line at the foot has the yellow triangle and "Nearly full", and, with `onCompact`, "Sum it up?", which
 *   calls it. It takes Compact's place, so the card asks once.
 *
 * Nothing animates: the parts and the figure change in place.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import type { ContextMeterBodyProps } from "@/components/context-meter";
import { WarningIcon } from "@/components/icons";

const short = (n: number) => (n >= 1e6 ? `${Number((n / 1e6).toFixed(2))}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

export function ContextMeterMatteBody({ title, sources, limit, free, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const parts = foldParts(sources.map((s) => ({ name: s.name, weight: s.tokens })));
  const of = (tokens: number) => `${Math.round((tokens / Math.max(1, limit)) * 100)}%`;
  const on = picked === null ? undefined : parts[picked];
  /* "Sum it up?" leaves once there is room again; a keyboard that was on it lands on the card, not the page. */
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
        <p className="flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <span className="text-figure-lg text-[length:min(3.5rem,14cqi)]! leading-none! tracking-[-0.04em]! tabular-nums">{on ? of(on.weight) : `${share}%`}</span>{" "}
          {on ? (
            <span className="min-w-0 pb-1 text-body text-fg-muted [overflow-wrap:anywhere]">{on.name}</span>
          ) : (
            <span className="pb-1 text-body text-fg-muted">of {short(limit)} tokens</span>
          )}
        </p>

        <SplitBar label="What fills it" parts={parts.map((p) => ({ ...p, said: of(p.weight) }))} rest={free} on={on ? picked : null} onPick={setPicked}>
          {onCompact && !nearly && (
            <span className="ms-auto flex min-h-8 shrink-0 items-center pointer-coarse:min-h-11">
              <Button
                size="sm"
                variant="ghost"
                type="button"
                onClick={onCompact}
                className="-me-3 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0"
              >
                Compact
              </Button>
            </span>
          )}
        </SplitBar>

        {nearly && (
          <p className="-mt-2 flex min-w-0 flex-wrap items-center gap-x-1.5 text-small">
            <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
            <span>{onCompact ? "Nearly full." : "Nearly full"}</span>
            {onCompact && (
              <button
                type="button"
                onClick={(e) => {
                  asked.current = e.currentTarget === document.activeElement;
                  onCompact();
                }}
                className="matter-target relative min-h-6 cursor-pointer rounded-control text-small underline underline-offset-4 matter-press focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
              >
                Sum it up?
              </button>
            )}
          </p>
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
  /** Its amount, for a screen reader: "34%". */
  said: string;
};

/** The bar's row, and the shape of one piece in it: 24px high, 3px apart, its corner 4px less than a button's. */
export const BAR_ROW = "flex h-6 gap-[3px]";
export const PIECE = "min-w-1.5 basis-0 rounded-[calc(var(--radius-control)-4px)]";
/** The part of the bar nothing fills yet. */
export const IDLE_PIECE = "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]";

const HUES = ["bg-data-sky", "bg-data-violet", "bg-data-bubblegum", "bg-data-amber"];

/** At most four parts: past that the fourth is Other, the rest of them together, with one of yours already called that. */
export function foldParts<T extends { name: string; weight: number }>(parts: T[]): { name: string; weight: number; folded?: boolean }[] {
  if (parts.length <= HUES.length) return parts;
  const own = parts.filter((p) => p.name !== "Other").slice(0, HUES.length - 1);
  return [...own, { name: "Other", weight: parts.filter((p) => !own.includes(p)).reduce((sum, p) => sum + p.weight, 0), folded: true }];
}

/**
 * SplitBar: Matte's one way to show what a whole is made of: a low bar in up to four colours and a line of names, under a
 * big number the card draws itself. ContextMeter, Usage and Allowance share it.
 *
 * - 24px high, a 6px corner (4px less than a button's), 3px between the parts. A thing you read is low and a thing you touch is 44px, so it never
 *   looks like the slider. PIECE and BAR_ROW are the shape alone, for Deployment's steps.
 * - `fill` paints the bar one colour instead, for a bar of one part at its limit.
 * - No part's amount is written. Point at a part or its name, touch it, or arrow to it, and `onPick` says which, so the card
 *   can turn its number into that part's while the others fade. Leave, or press Escape, and it is the whole again.
 * - Four hues, always in this order: sky, violet, bubblegum, amber. `foldParts` joins the fourth and the rest into Other.
 * - The names are one Tab stop, a list the arrows walk, and each is read with its amount. The bar repeats it, so it is
 *   hidden from a screen reader.
 *
 * Nothing animates.
 */
export function SplitBar({ label, parts, rest = 0, fill, on, onPick, children }: { label: string; parts: SplitPart[]; rest?: number; fill?: string; on: number | null; onPick: (at: number | null) => void; children?: ReactNode }) {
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
      className="-mb-2 grid min-w-0 gap-4 pointer-coarse:-mb-3 pointer-coarse:gap-2"
    >
      <div aria-hidden="true" data-part="bar" onMouseDown={(e) => e.preventDefault()} className={BAR_ROW}>
        {parts.map(
          (part, i) =>
            part.weight > 0 && (
              <span
                key={i}
                data-off={on === null || on === i ? undefined : ""}
                style={{ flexGrow: part.weight }}
                className={PIECE + " [-webkit-tap-highlight-color:transparent] forced-colors:bg-[CanvasText] " + (fill ?? HUES[i]) + " data-off:opacity-25"}
                {...touch(i)}
              />
            ),
        )}
        {rest > 0 && <span style={{ flexGrow: rest }} onPointerEnter={() => onPick(null)} className={PIECE + " forced-colors:border " + IDLE_PIECE} />}
      </div>

      <div className="flex min-w-0 items-end justify-between gap-x-1 @min-[24rem]:gap-x-4">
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
              "m-0 min-w-0 list-none justify-start rounded-control p-0 text-small @min-[24rem]:flex @min-[24rem]:flex-wrap @min-[24rem]:gap-x-5 " +
              /* Four names go two by two in a narrow card. Fewer fit on one line. */
              (parts.length === HUES.length ? "grid grid-cols-[repeat(2,auto)] gap-x-3 " : "flex flex-wrap gap-x-4 ") +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus"
            }
          >
            {parts.map((part, i) => (
              <li
                key={i}
                id={`${uid}-${i}`}
                role="option"
                aria-selected={on === i}
                className="flex min-h-8 min-w-0 cursor-default items-center gap-2 [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-11"
                {...touch(i)}
              >
                <span aria-hidden="true" className={"size-2 shrink-0 rounded-pill forced-colors:hidden " + (fill ?? HUES[i])} />
                <span className="min-w-0 break-words">
                  {part.name}
                  <span className="sr-only">, {part.said}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </div>
  );
}
