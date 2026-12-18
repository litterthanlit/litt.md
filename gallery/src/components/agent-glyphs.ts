/* Depth agent glyphs. 24-unit viewBox. Each entry is one part (class="p"), in pulse order.
   Filled unless "stroke" (a round-capped line of that width, no fill). "edge" = also stroke the fill
   with that width and round joins, to soften its tips. */
export type GlyphPart =
  | { el: "path"; d: string; stroke?: number; edge?: number }
  | { el: "circle"; cx: number; cy: number; r: number }
  | { el: "ellipse"; cx: number; cy: number; rx: number; ry: number; transform?: string }
  | { el: "rect"; x: number; y: number; width: number; height: number; rx: number };

export const GLYPHS = { "vesper": [
  { "el": "ellipse", "cx": 12, "cy": 5.4, "rx": 2.7, "ry": 3.5, "transform": "rotate(0 12 12.6)" },
  { "el": "ellipse", "cx": 12, "cy": 5.4, "rx": 2.7, "ry": 3.5, "transform": "rotate(72 12 12.6)" },
  { "el": "ellipse", "cx": 12, "cy": 5.4, "rx": 2.7, "ry": 3.5, "transform": "rotate(144 12 12.6)" },
  { "el": "ellipse", "cx": 12, "cy": 5.4, "rx": 2.7, "ry": 3.5, "transform": "rotate(216 12 12.6)" },
  { "el": "ellipse", "cx": 12, "cy": 5.4, "rx": 2.7, "ry": 3.5, "transform": "rotate(288 12 12.6)" } ], "oriel": [
  { "el": "path", "d": "M15.7273 2.7745A9.95 9.95 0 0 1 21.2255 8.2727A2.1 2.1 0 0 1 17.3313 9.846A5.75 5.75 0 0 0 14.154 6.6687A2.1 2.1 0 0 1 15.7273 2.7745Z" },
  { "el": "path", "d": "M21.2255 15.7273A9.95 9.95 0 0 1 15.7273 21.2255A2.1 2.1 0 0 1 14.154 17.3313A5.75 5.75 0 0 0 17.3313 14.154A2.1 2.1 0 0 1 21.2255 15.7273Z" },
  { "el": "path", "d": "M8.2727 21.2255A9.95 9.95 0 0 1 2.7745 15.7273A2.1 2.1 0 0 1 6.6687 14.154A5.75 5.75 0 0 0 9.846 17.3313A2.1 2.1 0 0 1 8.2727 21.2255Z" },
  { "el": "path", "d": "M2.7745 8.2727A9.95 9.95 0 0 1 8.2727 2.7745A2.1 2.1 0 0 1 9.846 6.6687A5.75 5.75 0 0 0 6.6687 9.846A2.1 2.1 0 0 1 2.7745 8.2727Z" } ], "rill": [
  { "el": "path", "d": "M2 9C8 0 14 12 20 5C22 3.5 23 7 21 9C14 16 10 5 4 12C2 13.5 1 10.5 2 9Z" },
  { "el": "path", "d": "M4.092898 15.905726C8.817898 8.255726 13.542898 18.455726 18.267898 12.505726C19.842898 11.230726 20.630398 14.205726 19.055398 15.905726C13.542898 21.855726 10.392898 12.505726 5.667898 18.455726C4.092898 19.730726 3.305398 17.180726 4.092898 15.905726Z" } ], "admiral": [
  { "el": "ellipse", "cx": 7.6, "cy": 7.6, "rx": 3.3, "ry": 5.4, "transform": "rotate(-38 7.6 7.6)" },
  { "el": "ellipse", "cx": 16.4, "cy": 7.6, "rx": 3.3, "ry": 5.4, "transform": "rotate(38 16.4 7.6)" },
  { "el": "ellipse", "cx": 15.4, "cy": 17.2, "rx": 2.9, "ry": 3.8, "transform": "rotate(-28 15.4 17.2)" },
  { "el": "ellipse", "cx": 8.6, "cy": 17.2, "rx": 2.9, "ry": 3.8, "transform": "rotate(28 8.6 17.2)" } ], "crocus": [
  { "el": "path", "d": "M8.4 20.2C5.6 19 4.2 16.2 4.3 12.6", "stroke": 3.6 },
  { "el": "ellipse", "cx": 12, "cy": 9.4, "rx": 2.8, "ry": 6.6 },
  { "el": "path", "d": "M15.6 20.2C18.4 19 19.8 16.2 19.7 12.6", "stroke": 3.6 } ], "moss": [
  { "el": "circle", "cx": 7.9, "cy": 7.6, "r": 4.4 },
  { "el": "ellipse", "cx": 17.3, "cy": 9.2, "rx": 3.3, "ry": 5.6, "transform": "rotate(-18 17.3 9.2)" },
  { "el": "ellipse", "cx": 9.6, "cy": 18, "rx": 4.8, "ry": 3.2, "transform": "rotate(-10 9.6 18)" } ], "dawn": [
  { "el": "path", "d": "M4.4 11.6a7.6 7.6 0 0 1 15.2 0Z", "edge": 1 },
  { "el": "rect", "x": 2.6, "y": 13.9, "width": 18.8, "height": 3.2, "rx": 1.6 },
  { "el": "rect", "x": 7, "y": 19, "width": 10, "height": 3, "rx": 1.5 } ], "equinox": [
  { "el": "path", "d": "M3.6 13.2C5.2 8.4 9.6 4.6 15.6 3.6 14 8.6 9.6 12.2 3.6 13.2Z", "edge": 1.6 },
  { "el": "path", "d": "M20.4 10.8C18.8 15.6 14.4 19.4 8.4 20.4 10 15.4 14.4 11.8 20.4 10.8Z", "edge": 1.6 } ] } as const satisfies Record<string, GlyphPart[]>;

/* Colour: oklch(L C h). Beni oklch(.58 .20 22) is reserved for "sorry". */
export const AGENTS = [
  { id: "vesper", name: "Vesper", glyph: "vesper", colour: "ruri", label: "瑠璃 Ruri", h: 258, L: 0.56, C: 0.19 },
  { id: "oriel", name: "Oriel", glyph: "oriel", colour: "sumire", label: "菫 Sumire", h: 300, L: 0.56, C: 0.19 },
  { id: "rill", name: "Rill", glyph: "rill", colour: "shu", label: "朱 Shu", h: 40, L: 0.66, C: 0.2 },
  { id: "admiral", name: "Admiral", glyph: "admiral", colour: "wakatake", label: "若竹 Wakatake", h: 160, L: 0.66, C: 0.15 },
  { id: "crocus", name: "Crocus", glyph: "crocus", colour: "asagi", label: "浅葱 Asagi", h: 215, L: 0.68, C: 0.13 },
  { id: "moss", name: "Moss", glyph: "moss", colour: "moegi", label: "萌黄 Moegi", h: 128, L: 0.72, C: 0.18 },
  { id: "dawn", name: "Dawn", glyph: "dawn", colour: "yamabuki", label: "山吹 Yamabuki", h: 78, L: 0.8, C: 0.17 },
  { id: "equinox", name: "Equinox", glyph: "equinox", colour: "tsutsuji", label: "躑躅 Tsutsuji", h: 352, L: 0.62, C: 0.21 },
] as const;
