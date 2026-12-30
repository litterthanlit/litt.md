/**
 * Avatar, Matte's face: a small painting made from the name, the same one every time, in place of initials. Colour runs
 * through it like paint in water, from a lively neighbour through one hue to a pale light, with a fine grain and nothing dark. The hue is the one the name
 * picks everywhere (components/avatar.tsx). A photo or a company's mark still comes first.
 *
 * It is drawn once per name and size, and it reads its colours from the light theme, so a person looks the same at night.
 * The hue's own tint stands behind it until it is drawn.
 */
import { useLayoutEffect, useRef } from "react";

type Hue = "blue" | "amber" | "teal" | "violet" | "rose";
type Lab = [number, number, number];
type Stop = [number, Lab];

/* ------------------------------------------------------------------ the noise */

/** mulberry32: a small seeded generator, so a name always places its art the same way. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(i: number, j: number, s: number): number {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 362437)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Value noise, smoothly interpolated. */
function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Four octaves of noise, 0 to 1. */
function fbm(x: number, y: number, s: number): number {
  let t = 0;
  let amp = 0.5;
  let f = 1;
  for (let o = 0; o < 4; o++) {
    t += amp * noise(x * f, y * f, s + o * 101);
    f *= 2;
    amp *= 0.5;
  }
  return t / 0.9375;
}
/* ------------------------------------------------------------------ the colours */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/* sRGB and OKLab, so a blend between two colors stays clean instead of going grey in the middle. */
const toLin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function labOf([r, g, b]: Lab): Lab {
  r = toLin(r);
  g = toLin(g);
  b = toLin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function rgbOfLab([L, A, B]: Lab): Lab {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    toSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}
const mixLab = (a: Lab, b: Lab, t: number): Lab => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A gradient map: the color at t along the stops. */
function ramp(stops: Stop[], t: number): Lab {
  if (t <= stops[0]![0]) return stops[0]![1];
  for (let k = 1; k < stops.length; k++) {
    if (t <= stops[k]![0]) return mixLab(stops[k - 1]![1], stops[k]![1], (t - stops[k - 1]![0]) / (stops[k]![0] - stops[k - 1]![0]));
  }
  return stops[stops.length - 1]![1];
}

/* The tokens the painting is made of. Read once, from the light theme. */
let palette: Record<Hue, Lab> | null = null;
function paletteOf(): Record<Hue, Lab> {
  if (palette) return palette;
  const probe = document.createElement("span");
  probe.setAttribute("data-theme", "light");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  document.body.appendChild(probe);
  /* Any CSS colour the token holds (hex, rgb, oklch) comes out as sRGB through a one-pixel canvas. */
  const pixel = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const read = (token: string): Lab => {
    probe.style.color = `var(${token})`;
    if (!pixel) return labOf([0, 0, 0]);
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = getComputedStyle(probe).color;
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
    return labOf([r!, g!, b!]);
  };
  palette = { blue: read("--data-blue"), amber: read("--data-amber"), teal: read("--data-teal"), violet: read("--data-violet"), rose: read("--data-rose") };
  probe.remove();
  return palette;
}

/* ------------------------------------------------------------------ the painting */

/** How strong the grain is, in OKLab lightness. */
const GRAIN = 0.05;

/**
 * A field mapped through a gradient, balanced per name: the field is sampled inside the circle first, and its own 8th,
 * 50th and 92nd percentiles are moved to `anchors` on the gradient. So no seed comes out all strong or all pale: every
 * mark spans the gradient, with its middle where the anchors put it.
 */
function balanced(field: (u: number, v: number) => number, stops: Stop[], anchors: [number, number, number]): (u: number, v: number) => Lab {
  const n = 24;
  const values: number[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n;
      const y = (j + 0.5) / n;
      if ((x - 0.5) ** 2 + (y - 0.5) ** 2 <= 0.25) values.push(field(x, y));
    }
  }
  values.sort((a, b) => a - b);
  const at = (q: number) => values[Math.min(values.length - 1, Math.floor(q * values.length))]!;
  const lo = at(0.08);
  const mid = at(0.5);
  const hi = at(0.92);
  const [a, b, c] = anchors;
  const place = (t: number) => (t < mid ? a + ((b - a) * (t - lo)) / Math.max(1e-6, mid - lo) : b + ((c - b) * (t - mid)) / Math.max(1e-6, hi - mid));
  return (u, v) => ramp(stops, clamp01(place(field(u, v))));
}

/** A hue at a set lightness and strength, in OKLab, turned round the wheel by `turn` degrees. */
function vivid([, a, b]: Lab, light: number, strength: number, turn = 0): Lab {
  const at = Math.atan2(b, a) + (turn * Math.PI) / 180;
  return [light, strength * Math.cos(at), strength * Math.sin(at)];
}

/** Which way each hue runs, so its second colour is a lively one: orange to pink, teal to sky, violet to pink, blue to violet, rose to orange. */
const TURN: Record<Hue, number> = { blue: 34, amber: -42, teal: 44, violet: 42, rose: 40 };

/** Warped noise from the hue's lively neighbour, through the hue, to a pale light. Nothing in it is dark. */
function fluid(name: Hue, hue: Lab, rand: () => number): (u: number, v: number) => Lab {
  const ox = rand() * 50;
  const oy = rand() * 50;
  const s = Math.floor(rand() * 1e6);
  const turn = TURN[name];
  const stops: Stop[] = [
    [0, vivid(hue, 0.66, 0.2, turn * 0.7)],
    [0.3, vivid(hue, 0.7, 0.19, turn * 0.2)],
    [0.55, vivid(hue, 0.78, 0.155)],
    [0.78, vivid(hue, 0.89, 0.085, -turn * 0.4)],
    [1, vivid(hue, 0.97, 0.025, -turn)],
  ];
  return balanced(
    (u, v) => {
      const x = u * 1.5 + ox;
      const y = v * 1.5 + oy;
      const wx = fbm(x, y, s);
      const wy = fbm(x + 5.2, y + 1.3, s + 7);
      return fbm(x + 2.2 * wx, y + 2.2 * wy, s + 13);
    },
    stops,
    [0.06, 0.48, 0.94],
  );
}

/* Drawn pictures by hue, name and pixel size, so a list that shows a name twice draws it once. */
const drawn = new Map<string, ImageData>();

/** The picture for a name, `w` device pixels across. */
function pictureOf(hue: Hue, seed: number, w: number, ctx: CanvasRenderingContext2D): ImageData {
  const key = `${hue}|${w}|${seed}`;
  const hit = drawn.get(key);
  if (hit) return hit;
  const shade = fluid(hue, paletteOf()[hue], seeded(seed ^ 0x51ed270b));
  const img = ctx.createImageData(w, w);
  const grainSeed = seed & 0xffff;
  for (let j = 0; j < w; j++) {
    for (let i = 0; i < w; i++) {
      const lab = shade((i + 0.5) / w, (j + 0.5) / w);
      /* Grain: one screen pixel, still, the same for a name every time. */
      const g = (hash2(i, j, grainSeed) - 0.5) * 2 * GRAIN;
      const [r, gg, b] = rgbOfLab([lab[0] + g, lab[1], lab[2]]);
      const o = (j * w + i) * 4;
      img.data[o] = r;
      img.data[o + 1] = gg;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  }
  if (drawn.size > 256) drawn.clear();
  drawn.set(key, img);
  return img;
}

/** Fills its parent. `seed` is the name's own number and `size` its side in px. Decorative: the avatar has the name. */
export function AvatarMatteFace({ hue, seed, size }: { hue: Hue; seed: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const w = size * Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
    canvas.width = w;
    canvas.height = w;
    ctx.putImageData(pictureOf(hue, seed, w, ctx), 0, 0);
  }, [hue, seed, size]);
  return <canvas ref={ref} data-body="matte" aria-hidden="true" className="absolute inset-0 size-full" />;
}
