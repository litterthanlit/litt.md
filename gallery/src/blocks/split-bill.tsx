/**
 * SplitBill: a receipt with a slip for each person along its foot. A block for your own page, in Matte's material. Pick a
 * person's slip, then press the lines they had. When every line has someone, the slips tear off and go out.
 *
 * - The lines are yours, in the currency's smallest unit (cents). Put tax or a tip in as a line of its own, and Share the
 *   rest splits it between everyone.
 * - A line two people had is shared between them. The odd cent goes to the first who shared it, so the slips always add
 *   up to the bill.
 * - The hand: press a line, or run a mouse down several. A finger taps, so a swipe still scrolls the page.
 * - Tear and send waits for `onSend`. If it throws or rejects, the receipt stays whole and says so, and the same button
 *   tries again. When it is done the slips tear along the dots.
 * - Keys: the slips are one tab stop, the arrows pick a person. Each line is a checkbox; the up and down arrows move
 *   between them.
 * - More than four people stand in rows of two to four, and a slip takes a new row before its words would be cut.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Avatar, AvatarGroup } from "@/components/avatar";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { StatusIcon } from "@/components/icons";
import { inWords, sentence } from "@/motion/words";

export type BillLine = {
  id: string;
  name: string;
  /** In the currency's smallest unit: 2650 is $26.50. */
  price: number;
};

export type Bill = {
  /** Where it was. */
  place: string;
  lines: BillLine[];
  /** An ISO currency code. The default is USD. */
  currency?: string;
};

export type BillPerson = {
  id: string;
  name: string;
  /** Their photo. Without one, their initials. */
  src?: string;
};

export type SplitBillProps = {
  bill: Bill;
  people: BillPerson[];
  /** Who had each line: person ids by line id. */
  had: Record<string, string[]>;
  onHadChange: (had: Record<string, string[]>) => void;
  /** Sends each person their amount, by person id, in the bill's smallest unit. Reject or throw and the block says it didn't send. */
  onSend: (owes: Record<string, number>) => Promise<unknown> | void;
};

/** How far each slip turns as it comes off, in degrees. */
const TURN = [-1.6, 0.9, -0.7, 1.5];
/** The holes it was torn along, cut out of the paper's edge. */
const HOLES_TOP = "[mask:radial-gradient(circle_at_4px_0,transparent_2.6px,#000_3px)_0_0/8px_100%]";
const HOLES_FOOT = "[mask:radial-gradient(circle_at_4px_100%,transparent_2.6px,#000_3px)_0_0/8px_100%]";
const RING_IN = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
/** The faces drawn on a line before they fold into a count. */
const FACES = 4;

/** What each person owes, by id. The amounts add up to every line that has someone. */
export function owed(lines: BillLine[], people: BillPerson[], had: Record<string, string[]>): Record<string, number> {
  const owes: Record<string, number> = Object.fromEntries(people.map((p) => [p.id, 0]));
  for (const line of lines) {
    const who = people.filter((p) => had[line.id]?.includes(p.id));
    who.forEach((p, i) => (owes[p.id]! += Math.floor(line.price / who.length) + (i < line.price % who.length ? 1 : 0)));
  }
  return owes;
}

function money(currency: string) {
  const f = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const unit = 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2);
  return (amount: number) => f.format(amount / unit);
}

/** A receipt that tears into a slip for each person. */
export function SplitBill({ bill, people, had, onHadChange, onSend }: SplitBillProps) {
  const { place, lines, currency = "USD" } = bill;
  const [picked, setPicked] = useState(people[0]?.id);
  const [state, setState] = useState<"open" | "sending" | "failed" | "torn">("open");
  const slips = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  /* Set by a button that goes away when it is pressed, so focus has somewhere to land. */
  const next = useRef<"main" | "slip" | null>(null);
  const touch = useRef(false);
  const paint = useRef<{ on: boolean; had: Record<string, string[]>; stop: () => void } | null>(null);

  const cash = money(currency);
  const who = people.find((p) => p.id === picked) ?? people[0];
  const owes = owed(lines, people, had);
  const facesOf = (line: BillLine) => people.filter((p) => had[line.id]?.includes(p.id));
  const open = lines.filter((l) => !facesOf(l).length);
  const still = state === "sending" || state === "torn";
  const torn = state === "torn";
  const short = (p: BillPerson) => p.name.split(" ")[0]!;

  const mark = (from: Record<string, string[]>, line: string, on: boolean) => ({
    ...from,
    [line]: people.filter((p) => (p.id === who?.id ? on : from[line]?.includes(p.id))).map((p) => p.id),
  });
  const change = (to: Record<string, string[]>) => {
    if (state === "failed") setState("open");
    onHadChange(to);
  };

  /* A mouse marks the line it lands on and every line it runs over, all the same way. */
  const start = (e: ReactPointerEvent<HTMLElement>, line: string) => {
    touch.current = e.pointerType !== "mouse";
    if (touch.current || e.button || still || !who) return;
    const on = !had[line]?.includes(who.id);
    const move = (ev: PointerEvent) => {
      const p = paint.current;
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-line]")?.dataset.line;
      if (!p || over === undefined || !lines.some((l) => l.id === over) || !!p.had[over]?.includes(who.id) === p.on) return;
      p.had = mark(p.had, over, p.on);
      change(p.had);
    };
    const stop = () => {
      paint.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    paint.current = { on, had: mark(had, line, on), stop };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    change(paint.current.had);
  };
  useEffect(() => () => paint.current?.stop(), []);
  useEffect(() => {
    if (next.current === "main") main.current?.focus();
    else if (next.current === "slip") slips.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    next.current = null;
  });

  const lineKey = (e: KeyboardEvent<HTMLElement>) => {
    const by = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault();
    const all = [...e.currentTarget.closest("ul")!.querySelectorAll<HTMLElement>("[data-line]")];
    all[all.indexOf(e.currentTarget) + by]?.focus();
  };
  const slipKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const by = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!by || still) return;
    e.preventDefault();
    const to = (i + by + people.length) % people.length;
    setPicked(people[to]!.id);
    slips.current?.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
  };

  const send = async () => {
    setState("sending");
    try {
      await onSend(owes);
      setState("torn");
    } catch {
      setState("failed");
    }
  };
  const again = () => {
    next.current = "slip";
    setState("open");
    onHadChange({});
  };

  const perRow = Math.ceil(people.length / Math.ceil(people.length / 4));
  const lineCount = `${sentence(inWords(open.length))} ${open.length === 1 ? "line has" : "lines have"} nobody yet`;

  return (
    <div data-body="matte" className="@container mx-auto w-full max-w-[31rem] min-w-0 text-fg">
      <div className={"rounded-t-surface border border-b-0 border-line bg-surface-1 px-5 pt-5 pb-2 @min-[26rem]:px-7 @min-[26rem]:pt-7 @min-[26rem]:pb-3 " + (torn ? HOLES_FOOT : "")}>
        <Heading level={2} className="m-0 text-h3 text-fg">
          {place}
        </Heading>
        <p className="m-0 mt-1 mb-5 text-figure-lg text-[length:min(2.5rem,15cqi)]! tabular-nums">{cash(lines.reduce((sum, l) => sum + l.price, 0))}</p>
        <ul aria-label="Lines" className="m-0 -mx-3 grid list-none p-0">
          {lines.map((line) => {
            const faces = facesOf(line);
            const mine = !!who && faces.includes(who);
            return (
              <li key={line.id} className="min-w-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={mine}
                  aria-disabled={still || undefined}
                  aria-label={`${who ? short(who) : "Someone"} had ${line.name}, ${cash(line.price)}${faces.length ? `. Shared by ${faces.map((p) => p.name).join(", ")}` : ". Nobody yet"}`}
                  data-line={line.id}
                  onPointerDown={(e) => start(e, line.id)}
                  /* The mouse marked it on the way down. A finger, a key or a screen reader marks it here. */
                  onClick={(e) => {
                    if (!still && (touch.current || e.detail === 0)) change(mark(had, line.id, !mine));
                  }}
                  onKeyDown={lineKey}
                  className={
                    "flex min-h-12 w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-control px-3 py-2 text-start text-reading select-none [-webkit-tap-highlight-color:transparent] forced-colors:aria-checked:outline @min-[26rem]:gap-x-3 " +
                    RING_IN +
                    (still ? " cursor-default" : " cursor-pointer") +
                    (torn ? "" : mine ? " bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]" : still ? "" : " hover:bg-[color-mix(in_oklab,var(--fg)_3%,transparent)]")
                  }
                >
                  <span className="min-w-0 flex-[1_1_6rem] wrap-anywhere">{line.name}</span>
                  {faces.length > FACES ? (
                    <AvatarGroup size="sm">
                      {faces.map((p) => (
                        <Avatar key={p.id} name={p.name} src={p.src} />
                      ))}
                    </AvatarGroup>
                  ) : (
                    <span className="flex shrink-0 -space-x-1.5 *:rounded-pill *:shadow-[0_0_0_2px_var(--surface-1)]">
                      {faces.map((p) => (
                        <Avatar key={p.id} name={p.name} src={p.src} size="sm" />
                      ))}
                    </span>
                  )}
                  <span className="ms-auto min-w-14 shrink-0 text-end tabular-nums @min-[26rem]:min-w-16">{cash(line.price)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={torn ? "" : "overflow-clip rounded-b-surface bg-surface-1 shadow-(--matte-shadow)"}>
        <div ref={slips} role="radiogroup" aria-label="Whose lines" className={"flex flex-wrap " + (torn ? "" : "-ms-0.5")}>
          {people.map((p, i) => {
            const on = p.id === who?.id && !torn;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === who?.id}
                aria-disabled={still || undefined}
                aria-label={`${p.name}, ${cash(owes[p.id]!)}`}
                tabIndex={p.id === who?.id ? 0 : -1}
                onClick={() => !still && setPicked(p.id)}
                onKeyDown={(e) => slipKey(e, i)}
                className={
                  "min-w-0 text-fg [-webkit-tap-highlight-color:transparent] " +
                  RING_IN +
                  (still ? " cursor-default" : " cursor-pointer") +
                  /* It leaves on its own, a beat after the one before it. */
                  (torn ? " translate-y-4.5 px-1 transition-[translate,rotate] duration-(--dur-expressive) ease-expressive filter-[drop-shadow(0_14px_12px_var(--matte-drop-key))]" : "")
                }
                style={{
                  flex: `1 0 max(${(Math.floor(100000 / perRow) / 1000).toFixed(3)}%, 4.25rem)`,
                  ...(torn && { rotate: `${TURN[i % TURN.length]}deg`, transitionDelay: `calc(var(--stagger) * ${Math.min(i, 4)})` }),
                }}
              >
                <span
                  className={
                    "grid h-full justify-items-center gap-0.5 px-1 pt-5 pb-4.5 " +
                    (torn
                      ? "rounded-b-control bg-surface-1 " + HOLES_TOP
                      : "border-s-2 border-t-2 border-dotted border-line-control " + (on ? "bg-fg text-surface-1" : "")) // matter-allow: the dots the slips tear along, not a stripe
                  }
                >
                  <Avatar name={p.name} src={p.src} aria-hidden="true" />
                  <span className={"mt-2 max-w-full truncate text-body " + (on ? "" : "text-fg-muted")}>{short(p)}</span>
                  <span className="text-reading tabular-nums">{cash(owes[p.id]!)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={"flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-3 " + (torn ? "mt-12" : "mt-7")}>
        <p role="status" className="m-0 flex min-w-0 items-center gap-2 text-body text-fg-muted">
          {state === "failed" && <StatusIcon status="failed" size={16} aria-hidden="true" className="shrink-0 text-danger-mark forced-colors:text-[CanvasText]" />}
          {torn ? "Everyone has their slip." : state === "failed" ? "It didn't send. Try again." : open.length ? lineCount : "Every line has someone"}
        </p>
        <div className="flex flex-wrap gap-2">
          {open.length > 0 && !torn && (
            <Button
              onClick={() => {
                next.current = "main";
                change({ ...had, ...Object.fromEntries(open.map((l) => [l.id, people.map((p) => p.id)])) });
              }}
            >
              Share the rest
            </Button>
          )}
          <Button key="main" ref={main} variant={torn ? "secondary" : "primary"} disabled={!torn && open.length > 0} pending={state === "sending"} onClick={torn ? again : send}>
            {torn ? "Start again" : "Tear and send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
