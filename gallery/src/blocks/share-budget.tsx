/**
 * ShareBudget: one amount shared between a few things, on a desk of motor faders. A block for your own page, in Device's
 * material. The whole never changes: push one fader up and the others drive themselves down, each by its size.
 *
 * - The hand: take a cap and the share follows one to one. A drag always works from where it began, so going back puts
 *   everyone back where they were. Press beside a cap and it drives there. With a finger only the cap drags, so a swipe
 *   beside it still scrolls the page.
 * - Lock a share and it stays where it is, whatever the others do. With only one left unlocked there is nothing to trade
 *   with, so no fader moves, and a line under the desk says what to do.
 * - Small shares get more of the travel than large ones, so a small one can still be set by hand.
 * - Put back returns to how it was before the first change. Share evenly splits what is not locked.
 * - Keys: each fader is a slider. The arrows move it by `step`, Page Up and Page Down by ten, Home and End to the ends.
 * - The amounts are yours: you hold `shares` and give each one its `note`, the words under its amount, from whatever it
 *   buys. What the whole split comes to is the one loud line, and you pass it as children.
 * - Sound follows Device's: a notch as an amount passes, a switch for the keys. Reduced motion sets every fader at once.
 */
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { useMotionDial, useSound } from "@/motion";

export type BudgetShare = {
  id: string;
  name: string;
  /** Its part of the whole. */
  amount: number;
  /** A locked share keeps its amount. */
  locked?: boolean;
  /** A few words under the amount, such as what it buys. */
  note?: string;
};

export type ShareBudgetProps = {
  /** The shares. Together they are the whole, which never changes. Three to six read best. */
  shares: BudgetShare[];
  onSharesChange: (shares: BudgetShare[]) => void;
  /** The smallest amount that moves. */
  step?: number;
  /** Writes an amount in your currency. The default is whole US dollars. */
  format?: (amount: number) => string;
  /** What the split comes to: the block's one loud line. */
  children?: ReactNode;
};

const dollars = (n: number) => "$" + n.toLocaleString("en-US");
/** How much more of the travel a small share gets. 1 is an even scale. */
const TAPER = 1.7;
/** Half a cap, in px: how far the ends of the travel sit inside the fader. */
const REACH = 26;
const TICKS = Array.from({ length: 11 }, (_, i) => i / 10);

const wholeOf = (shares: BudgetShare[]) => shares.reduce((sum, s) => sum + s.amount, 0);
const free = (s: BudgetShare) => !s.locked;

/** Splits `room` in the same proportions as `parts`, in whole steps, and hands what is left over to the largest remainders. */
function split(parts: number[], room: number, step: number): number[] {
  const had = parts.reduce((a, b) => a + b, 0);
  const exact = parts.map((p) => (had ? (p / had) * room : room / parts.length));
  const cut = exact.map((x) => Math.floor(x / step) * step);
  let over = room - cut.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - cut[i]!, i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    const add = Math.min(step, over);
    cut[i]! += add;
    over -= add;
  }
  return cut;
}

/** Gives one share a new amount and takes it from the unlocked others by their size. The whole stays what it was. */
export function reshare(shares: BudgetShare[], id: string, want: number, step: number): BudgetShare[] {
  const others = shares.filter((s) => s.id !== id && free(s));
  const self = shares.find((s) => s.id === id);
  if (!self || self.locked || !others.length) return shares;
  const room = self.amount + wholeOf(others);
  const mine = Math.max(0, Math.min(room, Math.round(want / step) * step));
  const rest = split(others.map((s) => s.amount), room - mine, step);
  const amounts = new Map(others.map((s, i) => [s.id, rest[i]!]));
  return shares.map((s) => (s.id === id ? { ...s, amount: mine } : { ...s, amount: amounts.get(s.id) ?? s.amount }));
}

/** A small padlock, open or shut. */
const Lock = ({ shut }: { shut: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="7" width="10" height="6.5" rx="1.5" fill={shut ? "currentColor" : "none"} />
    <path d={shut ? "M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" : "M5.2 7V4.6a2.8 2.8 0 0 1 5.4-1"} />
  </svg>
);

/** One amount shared between a few things: move one and the others make room. */
export function ShareBudget({ shares, onSharesChange, step = 50, format = dollars, children }: ShareBudgetProps) {
  const uid = useId();
  const { play } = useSound();
  const { reduced } = useMotionDial();
  const [held, setHeld] = useState<string | null>(null);
  /* Who moved the faders last: the hand and the keys set them at once, the motor drives them. */
  const [by, setBy] = useState<"hand" | "key" | "motor">("motor");
  const [first, setFirst] = useState<BudgetShare[] | null>(null);
  const grab = useRef<{ base: BudgetShare[]; y: number; at: number; travel: number } | null>(null);
  const touch = useRef(false);
  const notch = useRef(0);

  const whole = wholeOf(shares);
  const loose = shares.filter(free);
  const travelOf = (amount: number) => (whole ? Math.pow(amount / whole, 1 / TAPER) : 0);
  const amountAt = (travel: number) => Math.pow(Math.max(0, Math.min(1, travel)), TAPER) * whole;
  /* Another budget may have come in since. Then there is nothing to go back to. */
  const back = first && wholeOf(first) === whole && first.length === shares.length && first.every((s, i) => s.id === shares[i]!.id) ? first : null;

  const set = (next: BudgetShare[], how: typeof by) => {
    setBy(how);
    if (next.every((s, i) => s.amount === shares[i]!.amount)) return;
    if (!back) setFirst(shares);
    onSharesChange(next);
  };
  const tick = (amount: number) => {
    const now = Math.round(amount / (step * 4));
    if (now === notch.current) return;
    notch.current = now;
    play("notch");
  };
  const measure = (el: HTMLElement, y: number) => {
    const box = el.getBoundingClientRect();
    const travel = box.height - REACH * 2;
    return { travel, at: 1 - (y - box.top - REACH) / travel };
  };

  const onDown = (e: ReactPointerEvent<HTMLElement>, s: BudgetShare) => {
    touch.current = e.pointerType === "touch";
    if (e.button || !e.isPrimary || s.locked || loose.length < 2) return;
    const { travel, at } = measure(e.currentTarget, e.clientY);
    const mine = travelOf(s.amount);
    const onCap = Math.abs(at - mine) * travel < REACH;
    if (touch.current && !onCap) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { base: shares, y: e.clientY, at: onCap ? mine : at, travel };
    setHeld(s.id);
    if (!onCap) set(reshare(shares, s.id, amountAt(at), step), "motor");
  };
  const onMove = (e: ReactPointerEvent, s: BudgetShare) => {
    const g = grab.current;
    if (!g || e.clientY === g.y) return;
    const next = reshare(g.base, s.id, amountAt(g.at + (g.y - e.clientY) / g.travel), step);
    /* A lock may have been set from outside, and the notes are the host's: only the amounts move. */
    set(shares.map((k) => ({ ...k, amount: next.find((x) => x.id === k.id)?.amount ?? k.amount })), "hand");
    tick(next.find((k) => k.id === s.id)!.amount);
  };
  const onUp = () => {
    grab.current = null;
    setHeld(null);
  };
  const onKey = (e: KeyboardEvent, s: BudgetShare) => {
    const by = ({ ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 10, PageDown: -step * 10, Home: -whole, End: whole } as Record<string, number>)[e.key];
    if (by === undefined) return;
    e.preventDefault();
    const next = reshare(shares, s.id, s.amount + by, step);
    set(next, "key");
    tick(next.find((k) => k.id === s.id)!.amount);
  };
  const even = () => {
    const each = split(loose.map(() => 1), wholeOf(loose), step);
    set(shares.map((s) => (free(s) ? { ...s, amount: each[loose.indexOf(s)]! } : s)), "motor");
    play("switch");
  };
  const lock = (s: BudgetShare) => {
    onSharesChange(shares.map((k) => (k.id === s.id ? { ...k, locked: !k.locked } : k)));
    play("switch");
  };

  return (
    <div data-body="device" className="@container w-full min-w-0 text-fg">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">{children}</div>
        <div className="flex flex-wrap gap-2">
          {back && (
            <Button
              variant="ghost"
              onClick={() => {
                setBy("motor");
                onSharesChange(shares.map((s, i) => ({ ...s, amount: back[i]!.amount, locked: back[i]!.locked })));
                setFirst(null);
                play("switch");
              }}
            >
              Put back
            </Button>
          )}
          <Button disabled={loose.length < 2} onClick={even}>
            Share evenly
          </Button>
        </div>
      </div>

      <div role="group" aria-label="Shares" data-part="well" className="mt-8 grid gap-px grid-cols-[repeat(auto-fit,minmax(min(100%,max(3.4rem,100%/var(--n)-1px)),1fr))] overflow-hidden rounded-surface bg-[color-mix(in_oklab,var(--tray)_45%,transparent)] p-px shadow-(--tray-shade) forced-colors:border" style={{ "--n": shares.length } as CSSProperties}>
        {shares.map((s) => {
          const stuck = !!s.locked || loose.length < 2;
          return (
            <div key={s.id} className="grid min-w-0 justify-items-center gap-1 pt-5 pb-4 text-center shadow-[0_0_0_1px_var(--line-strong)]">
              <p className="m-0 text-body font-title tabular-nums @xl:text-h1">{format(s.amount)}</p>
              <p className="m-0 min-h-5 text-caption font-normal text-fg-muted tabular-nums @xl:text-small">{s.note}</p>
              <div
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={s.name}
                aria-valuemin={0}
                aria-valuemax={whole}
                aria-valuenow={s.amount}
                aria-valuetext={`${format(s.amount)} of ${format(whole)}${s.note ? `, ${s.note}` : ""}${s.locked ? ", locked" : ""}`}
                aria-disabled={stuck || undefined}
                aria-describedby={loose.length < 2 ? `${uid}-stuck` : undefined}
                onPointerDown={(e) => onDown(e, s)}
                onPointerMove={(e) => onMove(e, s)}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                /* A tap beside the cap: the press was left to the page, in case it was a scroll. */
                onClick={(e) => {
                  if (!touch.current || stuck) return;
                  const { travel, at } = measure(e.currentTarget, e.clientY);
                  if (Math.abs(at - travelOf(s.amount)) * travel >= REACH) set(reshare(shares, s.id, amountAt(at), step), "motor");
                }}
                onKeyDown={(e) => onKey(e, s)}
                className={
                  "relative h-64 w-full max-w-24 touch-pan-y rounded-control select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus @xl:h-80 " +
                  (stuck ? "cursor-not-allowed" : "cursor-ns-resize")
                }
              >
                <span aria-hidden="true" data-part="slot" className="absolute inset-y-3.5 left-1/2 w-2 -translate-x-1/2 rounded-control bg-slot shadow-(--slot-shade) forced-colors:border" />
                {/* The scale is printed beside the slot. */}
                <span aria-hidden="true" className="absolute inset-y-6.5 left-1/2 w-11.5 -translate-x-1/2 @xl:w-13">
                  {TICKS.map((t) => (
                    <span key={t} className="absolute inset-x-0 flex justify-between *:h-px *:w-2 *:bg-notch forced-colors:*:bg-[CanvasText]" style={{ top: `${t * 100}%` }}>
                      <span />
                      <span />
                    </span>
                  ))}
                </span>
                {/* The run is as long as the travel, so the cap rides it on a transform alone. */}
                <span
                  aria-hidden="true"
                  className={"pointer-events-none absolute inset-x-0 inset-y-6.5 " + (held === s.id && by === "hand" ? "" : by === "key" ? "" : "transition-[translate] duration-(--dur-instant) ease-matter")}
                  style={{
                    translate: `0 ${((1 - travelOf(s.amount)) * 100).toFixed(3)}%`,
                    ...(by === "motor" && !reduced && { transitionDuration: "var(--motor-dur)", transitionTimingFunction: "var(--motor-ease)" }),
                  }}
                >
                  <span
                    data-part="cap"
                    className={
                      "absolute -top-6.5 left-1/2 h-13 w-9 -translate-x-1/2 rounded-surface forced-colors:border forced-colors:bg-[Canvas] @xl:w-10.5 " +
                      (stuck ? "bg-slot shadow-[inset_0_0_0_1px_var(--line-control)]" : "pointer-events-auto touch-none bg-cap bg-(image:--device-fader-face) " + (held === s.id ? "shadow-(--device-fader-held)" : "shadow-(--device-fader-lift)"))
                    }
                  >
                    <span className={"absolute inset-x-0 top-1/2 h-0.75 -translate-y-1/2 forced-colors:bg-[CanvasText] " + (held === s.id ? "bg-accent" : "bg-fg")} />
                  </span>
                </span>
              </div>
              <p className="m-0 max-w-full px-1 text-small font-title wrap-anywhere @xl:text-body">{s.name}</p>
              <button
                type="button"
                aria-pressed={!!s.locked}
                aria-label={`Lock ${s.name}`}
                onClick={() => lock(s)}
                className={
                  "matter-target relative mt-1 grid h-9 w-11 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-2px)] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
                  (s.locked ? "translate-y-(--press-depth) bg-fg text-surface-1" : "bg-block text-fg shadow-(--key-lift)")
                }
              >
                <Lock shut={!!s.locked} />
              </button>
            </div>
          );
        })}
      </div>
      <p id={`${uid}-stuck`} role="status" className="m-0 mt-3 text-body text-fg-muted empty:hidden">
        {loose.length === 1 ? `Unlock another share to move ${loose[0]!.name}.` : loose.length === 0 ? "Every share is locked. Unlock two to move them." : null}
      </p>
    </div>
  );
}
