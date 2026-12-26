/**
 * WeightBoard: a task board where a card is as tall as the work in it, and a column's tray is as deep as the work it may
 * hold. A block for your own page, in Press's material. It takes your cards, columns and order, and hands back the new
 * order once, when a card is put down.
 *
 * - A card stands one step tall for each day of work, and its wall gets thicker with it. A tray with a limit is exactly
 *   that many days deep, so the space left in it is the time left. A card that does not fit does not go in: the tray's
 *   edge turns to ink and the words over it say why.
 * - The hand: drag a card with a mouse, or hold it for a moment with a finger, so a swipe still scrolls. The gap behind
 *   it closes and a slot opens where it will land. A light card swings as it is carried and a heavy one hardly does; a
 *   heavy one also takes longer to come down. Escape puts it back.
 * - Keys: the board is one tab stop. The arrows move between cards, Space or Enter lifts one, the arrows then move it,
 *   Space puts it down and Escape puts it back. A column with no room is passed over and named.
 * - In a finished column (`done`) a card lies flat, flush with the tray, with a check.
 * - Semantics: each column is a list named by its heading. The cards are drawn in one layer, so a card that is in the
 *   hand never leaves its place in the page, and each list owns its cards in order (aria-owns).
 * - On a narrow page the columns are three quarters of it wide and scroll sideways, a column at a time. Sizes are in
 *   rem, so a card keeps room for its words at any text size. Reduced motion puts every card in its place at once.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Avatar } from "@/components/avatar";
import { Heading } from "@/components/framed";
import { CheckIcon } from "@/components/icons";
import { useMotionDial } from "@/motion";
import { inWords, sentence } from "@/motion/words";

export type BoardCard = {
  id: string;
  title: string;
  /** Days of work. The card is this many steps tall. One to five read best. */
  days: number;
  /** Who has it. */
  who?: string;
};

export type BoardColumn = {
  id: string;
  name: string;
  /** The most days of work it may hold. Leave it out for no limit. */
  holds?: number;
  /** The work here is over: its cards lie flat with a check. */
  done?: boolean;
};

/** The card ids in each column, top to bottom, by column id. */
export type BoardOrder = Record<string, string[]>;

export type WeightBoardProps = {
  cards: BoardCard[];
  columns: BoardColumn[];
  /** The card ids in each column, top to bottom, by column id. */
  order: BoardOrder;
  /** Called with the whole new order once a card is put down somewhere else. */
  onOrderChange: (order: BoardOrder) => void;
  /** The board's accessible name. */
  label?: string;
};

/* The board's measures, in rem: a day's height, the gap between cards, the tray's lip and the gap between trays. */
const DAY = 3.125;
const GAP = 0.375;
const PAD = 0.375;
const GUTTER = 0.75;
/** The least a tray with no limit is deep, in days. */
const SHALLOW = 4;
/** A finger holds a card this long to lift it, in ms, and may drift this far, in px, before it is a scroll. */
const TOUCH_HOLD = 180;
const SLOP = 5;
/** How near a side of a scrolling board a held card starts to move it, in px. */
const EDGE = 44;
const TILT = 4;

const RING = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const daysOf = (n: number) => `${inWords(n)} ${n === 1 ? "day" : "days"}`;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sameOrder = (a: BoardOrder, b: BoardOrder, columns: BoardColumn[]) => columns.every((c) => (a[c.id] ?? []).join("\n") === (b[c.id] ?? []).join("\n"));

type Drag = {
  id: string;
  start: { x: number; y: number };
  last: { x: number; y: number };
  /** Where the card was in the layer, and the layer on the screen, as it was taken. */
  from: { x: number; y: number; width: number };
  layer: { x: number; y: number };
  tilt: number;
  live: boolean;
  frame: number;
  stop: () => void;
};

/** A task board whose cards are as tall as their work. */
export function WeightBoard({ cards, columns, order, onOrderChange, label = "Board" }: WeightBoardProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const scroller = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  /* Where things would be if the card in the hand were put down now. The host hears of it only when it is. */
  const [preview, setPreview] = useState<BoardOrder | null>(null);
  const [held, setHeld] = useState<{ id: string; by: "hand" | "key" } | null>(null);
  const [full, setFull] = useState<string | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [byKey, setByKey] = useState(false);
  const [stop, setStop] = useState<string | null>(null);
  const [says, setSays] = useState("");

  const byId = new Map(cards.map((c) => [c.id, c]));
  const listed = (o: BoardOrder, column: BoardColumn) => (o[column.id] ?? []).filter((id) => byId.has(id));
  const shown = preview ?? order;
  const latest = useRef({ order, shown });
  latest.current = { order, shown };

  const columnOf = (o: BoardOrder, id: string) => columns.find((c) => listed(o, c).includes(id));
  const stepsOf = (id: string, column: BoardColumn) => (column.done ? 1 : byId.get(id)!.days);
  const loadOf = (o: BoardOrder, column: BoardColumn) => listed(o, column).reduce((sum, id) => sum + byId.get(id)!.days, 0);
  const topOf = (o: BoardOrder, column: BoardColumn, id: string) => {
    const above = listed(o, column);
    return PAD + above.slice(0, above.indexOf(id)).reduce((sum, k) => sum + stepsOf(k, column) * DAY, 0);
  };
  const deepest = Math.max(SHALLOW, ...columns.map((c) => Math.max(c.holds ?? 0, listed(shown, c).reduce((sum, id) => sum + stepsOf(id, c), 0))));
  const depthOf = (steps: number) => steps * DAY - GAP + PAD * 2;

  /** The order with the card at that place, or null where it does not fit. It always fits where it already is. */
  const put = (o: BoardOrder, id: string, column: BoardColumn, at: number): BoardOrder | null => {
    const home = columnOf(o, id)?.id === column.id;
    if (!home && column.holds !== undefined && loadOf(o, column) + byId.get(id)!.days > column.holds) return null;
    const next: BoardOrder = Object.fromEntries(Object.entries(o).map(([k, ids]) => [k, ids.filter((x) => x !== id)]));
    const list = next[column.id] ?? [];
    next[column.id] = [...list.slice(0, Math.max(0, at)), id, ...list.slice(Math.max(0, at))];
    return next;
  };
  const show = (next: BoardOrder) => {
    if (!sameOrder(next, latest.current.shown, columns)) setPreview(next);
  };
  const commit = () => {
    const { order: was, shown: now } = latest.current;
    if (!sameOrder(was, now, columns)) onOrderChange(now);
    setPreview(null);
  };
  const nodeOf = (id: string) => layer.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`) ?? null;
  const placeOf = (o: BoardOrder, id: string) => {
    const column = columnOf(o, id)!;
    return { x: `var(--way) * (${columns.indexOf(column)} * (100% + ${PAD * 2 + GUTTER}rem) + ${PAD}rem)`, y: topOf(o, column, id) };
  };

  /* ------------------------------------------------------------------------------------------------- the hand */

  /** Puts the held card under the hand. It is written straight to the element, so a frame of dragging is not a render. */
  const paint = () => {
    const d = drag.current;
    const node = d && nodeOf(d.id);
    if (!d?.live || !node) return;
    const now = layer.current!.getBoundingClientRect();
    const home = placeOf(latest.current.order, d.id);
    const dx = d.last.x - d.start.x - (now.left - d.layer.x);
    const dy = d.last.y - d.start.y - (now.top - d.layer.y);
    node.style.translate = `calc(${home.x} + ${dx}px) calc(${home.y}rem + ${dy}px)`;
    node.style.rotate = reduced ? "" : `${d.tilt.toFixed(2)}deg`;
    return { x: d.from.x + dx, y: d.from.y + dy };
  };
  useLayoutEffect(() => {
    paint();
  });

  const track = () => {
    const d = drag.current;
    const at = paint();
    const o = latest.current.order;
    if (!d || !at || !columnOf(o, d.id)) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const middle = at.x + d.from.width / 2;
    const trays = [...layer.current!.querySelectorAll<HTMLElement>("[data-tray]")];
    const off = trays.map((t) => Math.max(t.offsetLeft - middle, middle - t.offsetLeft - t.offsetWidth, 0));
    const column = columns[off.indexOf(Math.min(...off))]!;
    /* It goes after every card whose middle it has passed. A tall card is read near its top, where the hand is. */
    const y = at.y / rem + Math.min(byId.get(d.id)!.days * DAY, DAY * 2) / 2;
    let top = PAD;
    let place = 0;
    for (const id of listed(o, column)) {
      if (id === d.id) continue;
      const tall = stepsOf(id, column) * DAY;
      if (y > top + tall / 2) place++;
      top += tall;
    }
    const next = put(o, d.id, column, place);
    setFull(next ? null : column.id);
    show(next ?? o);
  };

  const grab = (e: ReactPointerEvent<HTMLElement>, id: string) => {
    if (e.button || !e.isPrimary || drag.current || held) return;
    setByKey(false);
    setLanded(null);
    setStop(id);
    const touch = e.pointerType === "touch";
    const el = e.currentTarget;
    const pointer = e.pointerId;
    const box = layer.current!.getBoundingClientRect();
    const own = nodeOf(id)!;
    const start = { x: e.clientX, y: e.clientY };
    const ownBox = own.getBoundingClientRect();
    const scroll = scroller.current!;
    const light = 0.22 / Math.max(1, byId.get(id)!.days);

    const frame = () => {
      const s = scroll.getBoundingClientRect();
      if (scroll.scrollWidth > scroll.clientWidth + 2) scroll.scrollLeft += d.last.x < s.left + EDGE ? -9 : d.last.x > s.right - EDGE ? 9 : 0;
      d.tilt *= 0.88;
      track();
      d.frame = requestAnimationFrame(frame);
    };
    const lift = () => {
      d.live = true;
      scroll.style.scrollSnapType = "none";
      if (touch) navigator.vibrate?.(8);
      setHeld({ id, by: "hand" });
      d.frame = requestAnimationFrame(frame);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      if (!d.live) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < SLOP) return;
        if (touch) return d.stop();
        lift();
      }
      d.tilt = clamp(d.tilt + (ev.clientX - d.last.x) * light, -TILT, TILT);
      d.last = { x: ev.clientX, y: ev.clientY };
    };
    const finish = (keep: boolean) => {
      const { live } = d;
      if (live && keep) track();
      d.stop();
      if (!live) return;
      setHeld(null);
      setFull(null);
      own.style.rotate = "";
      if (!keep) return setPreview(null);
      if (!reduced) setLanded(id);
      /* The last move may not have been drawn yet, so the order is settled after it is. */
      settle.current = id;
    };
    const up = (ev: PointerEvent) => ev.pointerId === pointer && finish(true);
    const cancel = (ev: PointerEvent) => ev.pointerId === pointer && finish(false);
    const escape = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape" || !d.live) return;
      ev.preventDefault();
      ev.stopPropagation();
      finish(false);
    };
    const still = (ev: TouchEvent) => d.live && ev.preventDefault();
    const d: Drag = {
      id,
      start,
      last: start,
      from: { x: ownBox.left - box.left, y: ownBox.top - box.top, width: ownBox.width },
      layer: { x: box.left, y: box.top },
      tilt: 0,
      live: false,
      frame: 0,
      stop: () => {
        clearTimeout(hold);
        cancelAnimationFrame(d.frame);
        scroll.style.scrollSnapType = "";
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", escape, true);
        el.removeEventListener("touchmove", still);
        drag.current = null;
      },
    };
    const hold = touch ? window.setTimeout(lift, TOUCH_HOLD) : 0;
    drag.current = d;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape, true);
    el.addEventListener("touchmove", still, { passive: false });
  };
  useEffect(() => () => drag.current?.stop(), []);

  const settle = useRef<string | null>(null);
  useEffect(() => {
    const id = settle.current;
    if (!id || held) return;
    settle.current = null;
    setSays(`${byId.get(id)?.title}, ${columnOf(shown, id)?.name}`);
    commit();
  });

  /* ------------------------------------------------------------------------------------------------- the keys */

  const lifted = held?.by === "key" ? held.id : null;
  const focus = (id: string | undefined) => {
    if (!id) return;
    setStop(id);
    nodeOf(id)?.querySelector("button")?.focus();
  };
  const toggle = (id: string) => {
    const column = columnOf(shown, id)!;
    setByKey(true);
    if (lifted) {
      setHeld(null);
      setSays(`Down in ${column.name}`);
      return commit();
    }
    setHeld({ id, by: "key" });
    setSays("Lifted. Arrow keys move it, Space puts it down, Escape puts it back.");
  };
  const onKey = (e: KeyboardEvent, id: string) => {
    if ((e.key === "Enter" || e.key === " ") && e.repeat) return e.preventDefault();
    if (e.key === "Escape" && lifted) {
      e.preventDefault();
      e.stopPropagation();
      setHeld(null);
      setPreview(null);
      return setSays("Put back");
    }
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const by = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-rtl, 0], ArrowRight: [rtl, 0] } as Record<string, [number, number]>)[e.key];
    if (!by || drag.current) return;
    e.preventDefault();
    setByKey(true);
    const column = columnOf(shown, id)!;
    const row = listed(shown, column).indexOf(id);
    const [across, down] = by;
    if (!lifted) {
      if (down) return focus(listed(shown, column)[row + down]);
      for (let i = columns.indexOf(column) + across; columns[i]; i += across) {
        const there = listed(shown, columns[i]!);
        if (there.length) return focus(there[Math.min(row, there.length - 1)]);
      }
      return;
    }
    if (down) {
      if (row + down < 0 || row + down >= listed(shown, column).length) return;
      setPreview(put(shown, id, column, row + down));
      return setSays(`${column.name}, place ${row + down + 1}`);
    }
    let passed = "";
    for (let i = columns.indexOf(column) + across; columns[i]; i += across) {
      const to = columns[i]!;
      const next = put(shown, id, to, row);
      if (next) {
        setPreview(next);
        return setSays(`${passed}${to.name}, place ${listed(next, to).indexOf(id) + 1}`);
      }
      passed += `No room in ${to.name}. `;
    }
    if (passed) setSays(passed.trim());
  };
  useEffect(() => {
    if (lifted) nodeOf(lifted)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [preview, lifted]);

  /* ------------------------------------------------------------------------------------------------- drawn */

  const placed = cards.filter((c) => columnOf(shown, c.id));
  const tabStop = placed.some((c) => c.id === stop) ? stop : columns.flatMap((c) => listed(shown, c))[0];
  const itemId = (id: string) => `${uid}-card-${cards.findIndex((c) => c.id === id)}`;
  const n = columns.length;
  const width = `(100% - ${GUTTER * (n - 1)}rem) / ${n}`;
  const heldDays = held ? (byId.get(held.id)?.days ?? 0) : 0;
  const under = (c: BoardColumn) => {
    if (full === c.id) return `No room for ${inWords(heldDays)} more ${heldDays === 1 ? "day" : "days"}`;
    const count = listed(shown, c).length;
    if (c.done) return count ? `${sentence(inWords(count))} finished` : "Nothing yet";
    const load = loadOf(shown, c);
    if (c.holds !== undefined) return `${sentence(inWords(load, "none"))} of ${daysOf(c.holds)}`;
    return load ? sentence(daysOf(load)) : "Empty";
  };

  return (
    <div data-body="press" className="@container w-full min-w-0 text-fg [--way:1] rtl:[--way:-1]" style={{ "--n": n } as CSSProperties}>
      {/* A narrow board runs to the page's edges and scrolls. A wide one clips nothing, so a card can be carried over its edge. */}
      <div ref={scroller} className="-my-6 overflow-x-auto py-6 @2xl:overflow-visible @max-2xl:-mx-4 @max-2xl:snap-x @max-2xl:snap-mandatory @max-2xl:scroll-px-4 @max-2xl:overscroll-x-contain @max-2xl:px-4 @max-2xl:[scrollbar-width:none]">
        <div className="@max-2xl:w-[calc(var(--n)*74cqw)]">
          <div className="mb-3.5 grid grid-cols-[repeat(var(--n),minmax(0,1fr))] items-end gap-3">
            {columns.map((c) => (
              <div key={c.id} className="min-w-0 px-1.5 @max-2xl:snap-start">
                <Heading level={2} id={`${uid}-${c.id}`} className="m-0 text-h3 text-fg">
                  {c.name}
                </Heading>
                <p className={"m-0 mt-0.5 text-body " + (full === c.id ? "font-title text-fg" : "text-fg-muted")}>{under(c)}</p>
              </div>
            ))}
          </div>
          <div ref={layer} role="group" aria-label={label} className="relative" style={{ height: `${depthOf(deepest)}rem` }}>
            {columns.map((c, i) => {
              const ids = listed(shown, c);
              return (
                <div
                  key={c.id}
                  data-tray=""
                  {...(ids.length > 0 && { role: "list", "aria-labelledby": `${uid}-${c.id}`, "aria-owns": ids.map(itemId).join(" ") })}
                  className={
                    "absolute top-0 rounded-panel bg-tray shadow-(--tray-shade) forced-colors:border " +
                    (full === c.id ? "outline-2 -outline-offset-2 outline-fg" : "")
                  }
                  style={{ insetInlineStart: `calc(${i} * (${width} + ${GUTTER}rem))`, width: `calc(${width})`, height: `${depthOf(c.holds ?? deepest)}rem` }}
                />
              );
            })}
            {held?.by === "hand" && columnOf(shown, held.id) && (
              <div
                aria-hidden="true"
                className="absolute start-0 top-0 rounded-[calc(var(--radius-surface)-2px)] bg-slot shadow-(--slot-shade) forced-colors:border forced-colors:border-dashed"
                style={{
                  width: `calc(${width} - ${PAD * 2}rem)`,
                  height: `${stepsOf(held.id, columnOf(shown, held.id)!) * DAY - GAP}rem`,
                  translate: `calc(${placeOf(shown, held.id).x}) ${placeOf(shown, held.id).y}rem`,
                }}
              />
            )}
            {placed.map((c) => {
              const column = columnOf(shown, c.id)!;
              const up = held?.id === c.id;
              const inHand = up && held.by === "hand";
              const done = !!column.done && !up;
              const low = done || c.days <= 1;
              const at = placeOf(shown, c.id);
              return (
                <div
                  key={c.id}
                  id={itemId(c.id)}
                  role="listitem"
                  data-card={c.id}
                  className={
                    "absolute start-0 top-0 " +
                    (up ? "z-20 " : landed === c.id ? "z-10 " : "") +
                    (inHand || byKey ? "" : "transition-[translate,rotate] duration-(--dur-responsive) ease-responsive")
                  }
                  style={{
                    width: `calc(${width} - ${PAD * 2}rem)`,
                    height: `${(up ? c.days : stepsOf(c.id, column)) * DAY - GAP}rem`,
                    /* In the hand, paint() places it. */
                    translate: inHand ? undefined : `calc(${at.x}) ${at.y}rem`,
                    /* A heavy card comes down slower. */
                    transitionDuration: landed === c.id ? `calc(var(--dur-responsive) * ${0.7 + Math.min(c.days, 5) * 0.1})` : undefined,
                  }}
                >
                  <button
                    type="button"
                    tabIndex={tabStop === c.id ? 0 : -1}
                    aria-label={`${c.title}, ${daysOf(c.days)}${c.who ? `, ${c.who}` : ""}`}
                    aria-describedby={`${uid}-keys`}
                    aria-pressed={lifted === c.id}
                    title={low ? c.title : undefined}
                    onPointerDown={(e) => grab(e, c.id)}
                    onFocus={() => setStop(c.id)}
                    onBlur={() => lifted === c.id && toggle(c.id)}
                    /* A key or a screen reader presses with no click count. A mouse carries. */
                    onClick={(e) => e.detail === 0 && toggle(c.id)}
                    onKeyDown={(e) => onKey(e, c.id)}
                    onContextMenu={(e) => e.preventDefault()}
                    onTransitionEnd={(e) => e.target === e.currentTarget && e.propertyName === "translate" && landed === c.id && setLanded(null)}
                    className={
                      "group/card absolute inset-0 block w-full touch-manipulation rounded-[calc(var(--radius-surface)-2px)] text-start text-fg select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] forced-colors:border " +
                      RING +
                      (byKey ? "" : landed === c.id ? " transition-[translate] duration-(--dur-responsive) ease-responsive" : " matter-press") +
                      (inHand ? " cursor-grabbing" : " cursor-grab") +
                      (up ? " -translate-y-1.25" : landed === c.id ? " translate-y-0.75" : "") +
                      (done ? " bg-[color-mix(in_oklab,var(--block)_42%,var(--tray))]" : "")
                    }
                  >
                    {!done && <span aria-hidden="true" className="absolute inset-0 rounded-[calc(var(--radius-surface)-2px)] bg-(--load-side) shadow-(--load-lift)" />}
                    <span aria-hidden="true" className={"pointer-events-none absolute inset-0 rounded-[calc(var(--radius-surface)-2px)] shadow-(--load-held) transition-opacity duration-(--dur-instant) ease-matter " + (up ? "" : "opacity-0")} />
                    {/* The face, over the wall it stands on: thicker the more work there is. */}
                    <span
                      className={
                        "absolute inset-x-0 top-0 flex gap-x-2 gap-y-1 overflow-hidden rounded-[calc(var(--radius-surface)-2px)] ps-3.5 pe-3 " +
                        (low ? "items-center justify-between " : "flex-col justify-between pt-3 pb-2.5 ") +
                        (done ? "" : "bg-block shadow-(--load-top)")
                      }
                      style={{ bottom: done ? 0 : `${2 + Math.min(c.days, 5)}px` }}
                    >
                      <span className={"min-w-0 text-reading leading-snug font-title " + (low ? "truncate" : "line-clamp-2 wrap-anywhere")}>{c.title}</span>
                      {done ? (
                        <CheckIcon size={18} aria-hidden="true" className="shrink-0 text-done-mark forced-colors:text-[CanvasText]" />
                      ) : (
                        <span className="flex shrink-0 items-center justify-between gap-2 text-small text-fg-muted">
                          {!low && sentence(daysOf(c.days))}
                          {c.who && <Avatar name={c.who} size="sm" aria-hidden="true" />}
                        </span>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p id={`${uid}-keys`} hidden>
        Space lifts it, the arrow keys move it, Space puts it down.
      </p>
      <p role="status" className="sr-only">
        {says}
      </p>
    </div>
  );
}
