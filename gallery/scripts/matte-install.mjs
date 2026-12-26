/**
 * What only Matte's install needs (gen-registry.mjs, buildWorlds): the setup item that makes a fresh shadcn app look like
 * the gallery, the dark rule that keeps parts and page together, and files with nothing in them but Matte.
 */

/* ------------------------------------------------------------------ dark with the page */

const SYSTEM_DARK = "@media (prefers-color-scheme: dark)";
const SYSTEM_ROOT = ':root:not([data-theme="light"], .light)';
/** :where() keeps the rule at its old weight, so it still sits between Matte's light values and an accent's. */
const SYSTEM_ROOT_MATTE_ASKS = ':root:not([data-theme="light"], .light, :where([data-material="matte"]:not([data-theme="system"])))';

/**
 * A shadcn page turns dark with .dark and with nothing else, so under Matte the computer's setting alone changes no
 * token: dark parts on a light page is worse than light parts. data-theme="system" asks for it, for an app whose own
 * colours follow the computer. Every other world keeps the rule it has.
 */
export function matteDarkWithPage(css) {
  const block = css[SYSTEM_DARK];
  if (!Object.keys(block ?? {}).some((k) => k.includes(SYSTEM_ROOT))) throw new Error(`matte-install.mjs: the CSS has no ${SYSTEM_DARK} { ${SYSTEM_ROOT} } to rewrite`);
  return { ...css, [SYSTEM_DARK]: Object.fromEntries(Object.entries(block).map(([k, v]) => [k.replace(SYSTEM_ROOT, SYSTEM_ROOT_MATTE_ASKS), v])) };
}

/* ------------------------------------------------------------------- weights as drawn */

const MATTE_BLOCK = ':root[data-material="matte"][data-material="matte"], [data-material="matte"][data-material="matte"]';
/** A part of another world on a Matte page goes back to its own weights. */
const OTHER_IN_MATTE = '[data-material="matte"] [data-material]:not([data-material="matte"])';

/**
 * Matte's Geist at 380 and 450, as the gallery draws it. `weights` is app.css's own rule, so the two cannot drift, and
 * `defaults` the same names from :root. A static Geist has neither weight and draws the nearest it has, 400 and 500.
 */
export function withMatteWeights(css, weights, defaults) {
  if (!css[MATTE_BLOCK]) throw new Error(`matte-install.mjs: the CSS has no ${MATTE_BLOCK} to put Matte's weights in`);
  return { ...css, [MATTE_BLOCK]: { ...css[MATTE_BLOCK], ...weights }, ...(defaults && { [OTHER_IN_MATTE]: defaults }) };
}

/* -------------------------------------------------------------------------- the setup */

/** The greys `shadcn init` writes and nobody chose: --background, then --muted-foreground and --ring, light and dark. */
const SHADCN = { white: 1, muted: [0.556, 0.708], ring: [0.708, 0.556] };

function oklch(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const v = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, v);
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: c < 1e-4 ? 0 : c, h: c < 1e-4 ? 0 : ((Math.atan2(v, a) * 180) / Math.PI + 360) % 360 };
}
const num = (n) => String(Number(n.toFixed(4)));

/**
 * `from` with each untouched grey swapped for Matte's colour, and any other colour as it is. CSS cannot compare two
 * colours, but it can count: `hit` is 1 when the lightness is the grey's to a thousandth and there is no chroma, else 0,
 * and the difference to Matte's colour is added that many times.
 */
function swap(from, pairs) {
  const hit = (grey) => `clamp(0, 1.5 - max(l - ${grey}, ${grey} - l) * 1000, 1) * clamp(0, 1.5 - c * 1000, 1)`;
  const add = (channel) => {
    const terms = pairs.map(([grey, to]) => [grey, channel === "l" ? to.l - grey : to[channel]]).filter(([, d]) => Math.abs(d) >= 0.00005);
    return terms.length ? `calc(${channel}${terms.map(([grey, d]) => ` + ${hit(grey)} * ${num(d)}`).join("")})` : channel;
  };
  return `oklch(from ${from} ${add("l")} ${add("c")} ${add("h")})`;
}

const ON_PAGE = ':where(:root[data-material="matte"])';
/** Past tokens.css's own Matte block, which reads the host's colours as they are. */
const OVER_MATTE = '[data-material="matte"]'.repeat(4);
/** tokens.css hides the ring from a hand on a pointer, which this must not bring back. */
const KEYS_IN_USE = `${OVER_MATTE}:not([data-hand="pointer"], [data-hand="pointer"] *)`;

/**
 * r/matte/setup.json's CSS. `tokens(theme, name)` is a value from tokens.css, by its name there; `fonts` is Matte's own
 * font list. Everything else on the page itself is :where() in a layer, so any rule of the app's own wins.
 */
export function matteSetupCss({ tokens, fonts }) {
  const matte = (theme, name) => oklch(tokens(theme, name));
  const both = (greys, name) => [[greys[0], matte("light", name)], [greys[1], matte("dark", name)]];
  const muted = swap("var(--muted-foreground, var(--matter-matte-muted))", both(SHADCN.muted, "--matte-muted"));
  const ground = swap("var(--background, var(--matter-matte-ground))", [[SHADCN.white, matte("light", "--matte-ground")]]);
  const font = `var(--font-sans, var(--font-geist-sans, "Geist Variable", ${fonts}))`;
  return {
    /* The variable Geist: Matte's 380 and 450 are between the weights a static one has. */
    '@import "@fontsource-variable/geist"': {},
    '@import "@fontsource/geist-mono/400.css"': {},
    "@layer base": {
      /* shadcn init leaves --font-sans pointing at itself, which is no font at all, and only then is Geist read. It goes
         into the rule shadcn wrote for <html>, where its owner will look. */
      html: { "font-family": font },
      [ON_PAGE]: { "color-scheme": "light", "--matter-font-choice": font },
      [`${ON_PAGE}:where([data-theme="dark"], .dark)`]: { "color-scheme": "dark" },
      [`${ON_PAGE}:where([data-theme="system"])`]: { "color-scheme": "light dark" },
      /* shadcn paints <body> itself, over the ground. */
      ':where(:root[data-material="matte"] > body:not([data-material]))': { "--background": "var(--matter-canvas)", "--muted-foreground": "var(--matter-fg-muted)" },
    },
    "@supports (color: oklch(from white l c h))": {
      [OVER_MATTE]: { "--matter-canvas": ground, "--matter-well": ground },
      [KEYS_IN_USE]: { "--matter-focus": swap("var(--ring, var(--matter-matte-focus))", both(SHADCN.ring, "--matte-focus")) },
      /* Asked for more contrast, tokens.css turns the greys to ink. */
      "@media not (prefers-contrast: more)": { [OVER_MATTE]: { "--matter-fg-muted": muted, "--matter-fg-subtle": muted } },
    },
  };
}

/* ------------------------------------------------------------------ nothing but Matte */

/** Drop the custom properties and keyframes named for another world that nothing in Matte's install reads. */
export function pruneForeign(css, themeVars, texts) {
  const foreign = /^--matter-(?:flat|device|plain|rack|heat)-/;
  const readIn = (s) => [...s.matchAll(/--matter-[\w-]+/g)].map((m) => m[0]);
  const values = new Map();
  const read = new Set([...Object.values(themeVars), ...texts].flatMap(readIn));
  const animations = [...Object.values(themeVars), ...texts];
  (function walk(o) {
    for (const [k, v] of Object.entries(o)) {
      if (typeof v !== "string") walk(v);
      else if (foreign.test(k)) values.set(k, [...(values.get(k) ?? []), v]);
      else {
        readIn(v).forEach((n) => read.add(n));
        animations.push(v);
      }
    }
  })(css);
  const queue = [...read];
  while (queue.length) for (const n of (values.get(queue.pop()) ?? []).flatMap(readIn)) if (!read.has(n)) { read.add(n); queue.push(n); }
  const used = animations.join("\n");
  const keep = (o) =>
    Object.fromEntries(
      Object.entries(o).flatMap(([k, v]) => {
        if (typeof v === "string") return foreign.test(k) && !read.has(k) ? [] : [[k, v]];
        const frames = /^@keyframes ([\w-]+)$/.exec(k);
        if (frames && !new RegExp(`(?<![\\w-])${frames[1]}(?![\\w-])`).test(used)) return [];
        const kept = keep(v);
        return Object.keys(v).length && !Object.keys(kept).length ? [] : [[k, kept]];
      }),
    );
  return keep(css);
}

/** lib/matter/motion/sound.ts for Matte: the same names, and silent, since only Device has a voice. */
export const QUIET_SOUND = `/**
 * Sound belongs to Device. Matte is silent, so this keeps the names the parts call and plays nothing.
 */
import { createContext, createElement, useContext, type ReactNode } from "react";

export type VoiceName = "key-down" | "key-up" | "switch" | "notch" | "digit";
export type PlayOptions = { pitch?: number; gain?: number };

const Muted = createContext(false);

export function SoundProvider({ muted = false, children }: { muted?: boolean; children: ReactNode }) {
  return createElement(Muted.Provider, { value: muted }, children);
}

const play: (name: VoiceName, options?: PlayOptions) => void = () => {};

export function useSound() {
  return { play, on: false, muted: useContext(Muted) };
}
`;

/** A note of this repo's own, as comments cite it: taste/anatomies.md, SKILL.md, plans/024. */
const DOC = String.raw`(?:skills\/matter-ui\/)?(?:(?:taste|proposals|plans|plans\/audits|workflows)\/)?[\w-]+\.md\b|plans\/\d+`;
const CITED = new RegExp(DOC);
/** One character of the space between two words of a comment, the star that opens its next line included. */
const GAP = String.raw`(?:[ \t\n]|(?<=\n[ \t]*)\*(?!\/))`;
const OTHER_BODY = String.raw`(?:src\/)?worlds\/(?:flat|device|plain|rack|heat|<\w+>)\/(?:[\w-]+|<\w+>)\.tsx`;

/** What only this repo has. A shipped Matte comment with any of it left in stops the build (check-registry.mjs). */
export const REPO_ONLY = new RegExp(String.raw`${DOC}|check\.mjs|matter-allow|(?:^|[^\w/])(?:worlds|plans|proposals)\/|\bsrc\/(?:components|motion|worlds|lib|gallery|blocks)\/|@\/(?:motion|components)|bodies\/[\w<>-]+\.(?:flat|device|plain|rack|heat|<\w+>)\.tsx`);

/** Comments written for this repo's own hands: [the words, any spaces matching a line's end], and a buyer's words. */
const REWORDED = [
  ["KEEP IN STEP WITH skills/matter-ui/scripts/check.mjs. LIMITS mirrors its check 9 (motion) and check 7 (radius): change a bound there and change it here, in the same commit. workflows/evolve.md lists this file in the Propagate step.", "LIMITS holds the bounds Matter UI keeps for motion and radius."],
  ["spaceRule is a profile rule that check.mjs does not bound: foundations.md (Scale, R9) puts spacing on", "spaceRule is a profile rule, not a bound: spacing goes on"],
  [" (R4, check.mjs's BOUNCE_CAP)", ""],
  [" The anatomy is in taste/anatomies.md, Tabs.", ""],
  ["matter-allow: anatomies.md, Progress: with", "With"],
  ["foundations.md section 6: drags", "Drags"],
  ["; the others live in worlds/<world>/table.tsx", ""],
  [": Press here, Depth and Device in worlds/", ""],
  ["; Flat's and Device's live in src/worlds/<material>/<part>.tsx and are imported by the part, so the registry ships them in its item", "; another world's is a file the part imports"],
  ["the Depth body", "the body Matte shares with Depth"],
  ["the Flat dress", "the dress Matte shares with Depth"],
  ["Matter UI's check.mjs", "Matter UI's check"],
  ["check.mjs", "Matter UI's check"],
];

/** A parenthesis without the notes it cites: "(taste/anatomies.md, Toast)" goes, "(SKILL.md: never on load)" is "(never on load)". */
function uncite(inside) {
  return inside
    .split(/;\s*/)
    .map((part) => {
      const at = part.search(CITED);
      if (at < 0) return part;
      const before = part.slice(0, at).replace(/^[\s*]+|[\s*,:]+$/g, "");
      const said = new RegExp(`:${GAP}+(.+)$`, "s").exec(part.slice(at))?.[1] ?? "";
      return [/^(?:R\d.*|see)$/s.test(before) ? "" : before, said].filter(Boolean).join(": ");
    })
    .filter(Boolean)
    .join("; ");
}

/** Without the bullets that say how another world draws the part: its body is not in this install. */
function withoutOtherBodies(text) {
  const out = [];
  let bullet = null;
  const close = () => {
    if (bullet && !new RegExp(OTHER_BODY).test(bullet.join("\n"))) out.push(...bullet);
    bullet = null;
  };
  for (const line of text.split("\n")) {
    const starts = /^\s*\*\s+- /.test(line);
    const goesOn = bullet && /^\s*\*\s{3,}\S/.test(line);
    if (starts || !goesOn) close();
    if (starts) bullet = [line];
    else (bullet ?? out).push(line);
  }
  close();
  return out.join("\n");
}

/** A comment as a buyer reads it: none of this repo's notes, checks or paths, which they do not have. */
export function buyerComment(comment) {
  let text = comment.startsWith("/*") ? withoutOtherBodies(comment) : comment;
  for (const [was, now] of REWORDED) text = text.replace(new RegExp(was.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, `${GAP}+`), "g"), () => now);
  return text
    .replace(new RegExp(String.raw`((?:taste|proposals|plans|audits)\/)${GAP}+(?=[\w-]+\.md)`, "g"), "$1")
    .replace(new RegExp(String.raw`(${GAP}*)\(((?:[^()]|\([^()]*\))*)\)`, "g"), (all, gap, inside) => {
      const drawn = inside.replace(new RegExp(`^${OTHER_BODY}(?:,${GAP}+)?`), "");
      if (!CITED.test(inside) && drawn === inside) return all;
      const left = uncite(drawn);
      return left ? `${gap}(${left})` : "";
    })
    .replace(/matter-allow: /g, "")
    .replace(/@\/motion/g, "lib/matter/motion");
}
