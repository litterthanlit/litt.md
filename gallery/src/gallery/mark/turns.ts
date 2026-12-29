/**
 * Matter's seven logos taking turns on one small canvas. Each is today's mark, its two corners, in one world's material.
 *
 * - One turns half way round and is the next when it lands: half a turn brings the mark back onto itself, so nothing jumps.
 *   In between, each does one small thing of its own (Press swaps its keys, Device's lights dim and come back) and rests.
 * - Matte opens, because it is the closest to the flat mark it takes over from.
 * - The place is kept while the tab is open, so a new page goes on from the logo you last saw.
 */
import { AIR, openLamp, SPAN, type Lamp, type Stuff } from "./lamp";

type Ctx = CanvasRenderingContext2D;
/** How long each one's own moment takes, in ms, in the order they take turns. Device and Heat both have three lines, so
    they stay apart. */
const MOMENT = { matte: 1000, press: 420, heat: 850, flat: 900, rack: 1150, plain: 700, device: 1300 } as const;
type Logo = keyof typeof MOMENT;
const TURNS: readonly Logo[] = ["matte", "press", "heat", "flat", "rack", "plain", "device"];
const after = (logo: Logo): Logo => TURNS[(TURNS.indexOf(logo) + 1) % TURNS.length] ?? "matte";
/** Before its moment, after it, and the turn itself, in ms. */
const SETTLE = 900, REST = 3600, TURN = 900;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const out = (x: number) => 1 - (1 - clamp(x)) ** 3;

type Pose = { night: boolean; /** In half turns, clockwise. */ turn: number; /** Its own moment, 0 to 1. */ moment: number };

const isLit = (logo: Logo): logo is Stuff => logo === "matte" || logo === "press" || logo === "device" || logo === "flat";
function lit(ctx: Ctx, lamp: Lamp, size: number, logo: Stuff, { night, turn, moment: t }: Pose) {
  const busy = t > 0 && t < 1, matte = logo === "matte", swap = smooth(t);
  const drawn = lamp.draw(size, {
    stuff: logo,
    night,
    turn: matte && busy ? turn + smooth((t - 0.08) / 0.84) : turn,
    fuse: matte ? smooth(t / 0.3) * smooth((1 - t) / 0.34) : 0,
    down: [swap, 1 - swap],
    pulse: !matte && busy ? t : -1,
  });
  if (drawn) ctx.drawImage(lamp.el, -AIR, -AIR, SPAN, SPAN);
  return drawn;
}

/* The logos' own paint, the same in every world and on any page, so it is not the page's tokens. */
const INK = { day: "#161616", night: "#f0f0ee" }; // matter-allow: color
const HUES = ["#7ccf62", "#2fd0ba", "#ffc933", "#ff9a5c", "#ff7f9f", "#3fb8ff", "#8f9bff", "#c08cff", "#ff9a5c", "#ffc933"]; // matter-allow: color
const UNLIT = { day: "#b9bcc1", night: "#56585c" }, EDGE = "rgb(0 0 0 / .72)"; // matter-allow: color
const STRIPES = { day: ["#d92a1c", "#f0a51f", "#12100e"], night: ["#ff4a30", "#f0a51f", "#f1ead8"] }; // matter-allow: color

/** Plain: square corners in ink, which step apart and close again. */
const SQUARE = new Path2D("M4 4H41.3V18.5H18.5V41.3H4Z");
function plain(ctx: Ctx, { night, moment }: Pose) {
  const apart = 3.2 * out(moment / 0.25) * (1 - smooth((moment - 0.45) / 0.55));
  ctx.fillStyle = night ? INK.night : INK.day;
  for (const half of [0, 1]) {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(half * Math.PI);
    ctx.translate(-32 - apart, -32 - apart);
    ctx.fill(SQUARE);
    ctx.restore();
  }
}

/** Rack: ten clips, which light one after another. */
const PART = 11.4;
const CORNER: [x: number, y: number, w: number, h: number][] = [[4, 18.5 + PART, 14.5, PART], [4, 18.5, 14.5, PART], [4, 4, 14.5, 14.5], [18.5, 4, PART, 14.5], [18.5 + PART, 4, PART, 14.5]];
const CLIPS = [...CORNER, ...CORNER.map(([x, y, w, h]) => [64 - x - w, 64 - y - h, w, h] as const)];
function rack(ctx: Ctx, { night, moment }: Pose) {
  const busy = moment > 0 && moment < 1;
  CLIPS.forEach(([x, y, w, h], i) => {
    ctx.beginPath();
    ctx.roundRect(x + 0.4, y + 0.4, w - 0.8, h - 0.8, 0.7);
    ctx.fillStyle = busy && moment < 0.12 + i * 0.085 ? (night ? UNLIT.night : UNLIT.day) : (HUES[i] ?? "");
    ctx.fill();
    if (night) return;
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = EDGE;
    ctx.stroke();
  });
}

/** Heat: three stripes that run along each corner, and run in again one behind the other. */
const WIDE = 14.5 / 3;
function heat(ctx: Ctx, { night, moment }: Pose) {
  const busy = moment > 0 && moment < 1, hues = night ? STRIPES.night : STRIPES.day;
  ctx.lineWidth = WIDE - 0.9;
  for (const half of [0, 1]) {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(half * Math.PI);
    ctx.translate(-32, -32);
    hues.forEach((hue, i) => {
      const c = 4 + WIDE * (i + 0.5), long = (41.3 - c) * 2, way = busy ? out((moment * MOMENT.heat - i * 90) / 620) : 1;
      if (way <= 0) return;
      ctx.beginPath();
      ctx.moveTo(c, 41.3);
      ctx.lineTo(c, c);
      ctx.lineTo(41.3, c);
      ctx.strokeStyle = hue;
      ctx.setLineDash(way < 1 ? [long * way, long * 2] : []);
      ctx.stroke();
    });
    ctx.restore();
  }
}
const FLAT = { plain, rack, heat };

/** Kept between pages, so the logos go on from where they were. */
let at: Logo = "matte";

export type Turns = { night(on: boolean): void; /** Holds still once what is moving has landed, and goes on after. */ hold(on: boolean): void; stop(): void };
/**
 * Plays them on `canvas`, and tells `onStart` when the first is drawn. Null where the light can't be drawn, and `onLost`
 * if the browser takes it back later: the flat mark stands in both times.
 */
export function playTurns(canvas: HTMLCanvasElement, on: { night: boolean; onStart: () => void; onLost: () => void }): Turns | null {
  const ctx = canvas.getContext("2d"), spare = document.createElement("canvas"), other = spare.getContext("2d"), lamp = ctx && other && openLamp();
  if (!ctx || !other || !lamp) return null;
  let night = on.night, size = 0, frame = 0, timer = 0, held = false, waiting: (() => void) | null = null, ended = false;

  const stop = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    watch.disconnect();
    lamp.close();
  };
  const layer = (logo: Logo, alpha: number, turn: number, moment: number) => {
    if (alpha <= 0) return true;
    const k = size / SPAN;
    other.setTransform(k, 0, 0, k, AIR * k, AIR * k);
    other.clearRect(-AIR, -AIR, SPAN, SPAN);
    if (isLit(logo)) { if (!lit(other, lamp, size, logo, { night, turn, moment })) return false; }
    else {
      other.translate(32, 32);
      other.rotate(turn * Math.PI);
      other.translate(-32, -32);
      FLAT[logo](other, { night, turn, moment });
    }
    /* Added up, so two logos that cross are never see-through between them. */
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(spare, 0, 0);
    return true;
  };
  type Still = { moment: number; /** How far it has turned into the next, 0 to 1. */ turn: number };
  let still: Still = { moment: 0, turn: 0 };
  const paint = (now: Still) => {
    still = now;
    if (!size) return;
    const mix = smooth((now.turn - 0.3) / 0.4);
    ctx.clearRect(0, 0, size, size);
    if (layer(at, 1 - mix, now.turn, now.moment) && layer(after(at), mix, now.turn - 1, 0)) return;
    stop();
    on.onLost();
  };

  const run = (ms: number, draw: (t: number) => void, then: () => void) => {
    let clock = 0, last = 0;
    const step = (time: number) => {
      /* A slow frame, or a tab that was away, goes on from where it was. */
      clock += last ? Math.min(60, time - last) : 0;
      last = time;
      draw(clamp(clock / ms));
      if (ended) return;
      if (clock < ms) frame = requestAnimationFrame(step);
      else then();
    };
    frame = requestAnimationFrame(step);
  };
  const wait = (ms: number, then: () => void) => {
    timer = window.setTimeout(() => { if (held) waiting = then; else then(); }, ms);
  };
  const cycle = () =>
    wait(SETTLE, () =>
      run(MOMENT[at], (t) => paint({ moment: t, turn: 0 }), () =>
        wait(REST, () =>
          run(TURN, (t) => paint({ moment: 1, turn: t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }), () => {
            at = after(at);
            paint({ moment: 0, turn: 0 });
            cycle();
          }))));

  const watch = new ResizeObserver(() => {
    const next = Math.round(canvas.clientWidth * Math.min(3, Math.max(2, devicePixelRatio)));
    if (!next || next === size) return;
    const first = !size;
    size = canvas.width = canvas.height = spare.width = spare.height = next;
    paint(still);
    if (first && !ended) { on.onStart(); cycle(); }
  });
  watch.observe(canvas);
  return {
    night(now) { if (now !== night) { night = now; if (!ended) paint(still); } },
    hold(now) {
      held = now;
      const go = waiting;
      if (held || !go || ended) return;
      waiting = null;
      go();
    },
    stop,
  };
}
