/**
 * A look: the accent, the material and motion's feel, the three Customize choices that can leave this browser. A link
 * carries one (?look=pink-flat-fun), and Copy setup turns one into the edits a project makes after it installs matter. Type
 * and shape stay out: Matter UI's rules mark them Change (motion/rules.ts).
 *
 * Every word a look produces lives here. The file imports nothing, so scripts/test-look.mjs and scripts/gen-llms.mjs
 * run it alone under Node. index.html keeps a hand copy of the link's grammar for the first paint, and test-look runs
 * that copy against this one.
 */
/** "world" is the world's own accent (proposals/worlds.md, decision 14): Blue 4 on Press, neutral ink and blue actions on Depth, the ink with
    orange only in a lamp on Device (plans/024), yellow on Rack, amber on Heat, tokens.css with no data-accent. The others ask for one accent in any world. */
export type Accent = "world" | "blue4" | "mono" | "pink";
/** The depth ladder said in press (raised blocks in sunken trays, lit from the top), flat (fill alone, on greys), device
    (keys, wells and LCD glass on an aluminium body, proposals/device.md), plain (1px lines on white paper, the way HTML
    draws a page, proposals/plain.md) or rack (grey panels in 1px outlines and bright clip colours, what is on lit
    yellow, after Ableton Live, proposals/rack.md) or heat (black slabs and cream words, what is selected lit amber inside corner
    brackets, after a street-racing front end, proposals/heat.md) or quiet (frosted glass over a painted ground, Flat's calm with
    the colour in the ground and not the card) or calm (Quiet Flat: ink, white paper and hairline shadows, the gallery's default). */
export type Material = "press" | "flat" | "device" | "plain" | "rack" | "heat" | "quiet" | "calm";
export type Look = { readonly accent: Accent; readonly material: Material; readonly fun: boolean };
/** A look as a link names it: the world alone for its own accent (flat), else the accent, then -flat, -device, -plain, -rack or -heat (pink-flat;
    a look without a material is press), then -fun. One spelling per look, and no character URLSearchParams encodes. */
export type LookSlug = `${Material | `${Exclude<Accent, "world">}${"" | "-flat" | "-device" | "-plain" | "-rack" | "-heat" | "-quiet" | "-calm"}`}${"" | "-fun"}`;
export type AccentInfo = {
  id: Accent;
  name: string;
  short?: string;
  note: string;
  /** The data-accent value tokens.css answers; null for the world's own, which is tokens.css with no attribute. */
  attribute: "blue" | "mono" | "pink" | null;
};

/** The accents a look can ask for, each said in words (R5). The world's own comes first and is named by its world. */
export const ACCENTS: readonly AccentInfo[] = [
  { id: "world", name: "The world's own", note: "Blue 4 on Press, neutral ink and blue actions on Depth, the ink and an orange lamp on Device, link blue on Plain, yellow on Rack, amber on Heat, sky blue on Quiet", attribute: null },
  { id: "blue4", name: "Blue 4", note: "Matter's cobalt, Press's own", attribute: "blue" },
  { id: "mono", name: "Monochrome", short: "Mono", note: "Ink for controls and selections", attribute: "mono" },
  { id: "pink", name: "Pink", note: "A hot raspberry at Blue 4's weight", attribute: "pink" },
];
export const accentOf = (id: Accent) => ACCENTS.find((a) => a.id === id)!;

/**
 * What a world says about itself on its page (proposals/worlds.md): each is one short line, said in words (R5).
 * The gallery renders them as the Foundations cards; llms.txt ships them to agents.
 */
export type WorldFoundations = {
  color: string;
  type: string;
  light: string;
  shape: string;
  motion: string;
};
export type MaterialInfo = {
  id: Material;
  name: string;
  note: string;
  /** The data-material value tokens.css answers; null for Press, which is tokens.css with no attribute. */
  attribute: "flat" | "device" | "plain" | "rack" | "heat" | "quiet" | "calm" | null;
  /** The world's own accent, which it shows with no data-accent: an accent a look can ask for, or null for one only
      this world has (Device's ink, with orange only in a lamp). Asking for it in this world is the same as asking for nothing. */
  ownAccent: Exclude<Accent, "world"> | null;
  /** The own accent's name, said wherever the world's own is picked. */
  accentName: string;
  /** The world's own face, which it sets with no face chosen (typeface.ts has the stacks). */
  face: string;
  /** The world's one line, under its name on its page and on the home's hero. */
  tagline: string;
  /** Who the world is for, as the lede under the tagline. */
  audience: string;
  /** The object the world is, in a word (plans/018): what the Playground draws round its screen, in the screen's name. */
  object: string;
  /** The world as a system, in one line: what it is like, then who it is for. Under its card on the Systems page. */
  line: string;
  /** The block page (src/gallery/pages/30-*.tsx, meta.block) the world opens on, live at real size. */
  hero: string;
  /** Its motion language in one line (foundations.md, Motion languages). */
  foundations: WorldFoundations;
  /** What only this world can do (proposals/worlds.md, Depth): three or four lines, each an ability, for Only here. */
  abilities: string[];
};
/**
 * The materials in the order every picker shows them. A material is a world (proposals/worlds.md, decision 3): a page
 * you arrive on, named after it, with the one component tree under it. The world page's id is the material's id, and
 * the current world is look.material, so nothing here is state.
 */
export const MATERIALS: readonly MaterialInfo[] = [
  {
    id: "press",
    name: "Press",
    note: "Raised blocks in sunken trays, lit from the top",
    attribute: null,
    ownAccent: "blue4",
    accentName: "Blue 4",
    face: "Helvetica Neue",
    tagline: "Lit from above. Objects you can hold.",
    audience: "Product UI, settings and dashboards. What the registry installs.",
    object: "instrument",
    line: "Lit and solid, for product UI, settings and dashboards",
    hero: "dashboard",
    foundations: {
      color: "Warm stone neutrals at one hue, and Blue 4, its own accent, as the one fill. A project may ask for monochrome or pink.",
      type: "Helvetica Neue in three weights by role: text 400, titles 500, 12px labels 600. Nothing above 18px.",
      light: "One light from the top. Blocks rise from sunken trays, caps ride in slots, glass floats over the page.",
      shape: "Controls 4px, surfaces 8px, pills only for avatars and icon-only buttons, every corner concentric.",
      motion: "Things have weight. A set settles into place from above on the expressive spring; an overlay rises and settles. Nothing flies.",
    },
    abilities: [
      "One light from above: every raised thing catches it on its top edge and casts below.",
      "Glass that floats: overlays are frosted, lit and ringed, over anything.",
      "Caps in slots: a slider's cap rides in a slot and casts 3px, a thing you can hold.",
      "A press that sinks: a pressed block goes half a pixel down and its cast tightens.",
    ],
  },
  {
    id: "flat",
    name: "Depth",
    note: "Matte cards and softly lit actions",
    attribute: "flat",
    ownAccent: "mono",
    accentName: "Monochrome",
    face: "Geist",
    tagline: "Quiet surfaces. Clear actions.",
    audience: "Sites, portfolios and reading. What the gallery opens in.",
    object: "page",
    line: "Grey and quiet, for sites, portfolios and reading",
    hero: "case-study",
    foundations: {
      color: "Blue marks the primary button. Neutral ink carries the labels, and status always has a word. Explicit accent choices take precedence.",
      type: "Geist at 15px for reading, 14px for supporting detail and 21px for a decision.",
      light: "A soft shadow separates a standalone card from its background. Only primary and secondary buttons catch a top light.",
      shape: "Use 16px corners on dense cards and up to 26px on a standalone panel. Keep nested corners concentric.",
      motion: "Press for 100ms. Glide between choices in about 200ms. A dialog opens from its trigger in about 350ms and closes in 150ms.",
    },
    abilities: [
      "A button compresses under the pointer and returns on release.",
      "The selection moves while the labels stay still.",
      "A decision opens from its trigger without a bounce.",
      "With reduced motion, labels and shading show the new state immediately.",
    ],
  },
  {
    id: "device",
    name: "Device",
    note: "Crisp light and dark grounds with quiet panels, tactile 2px keys, recessed hardware wells, smoked mini-LCD instruments, and All Geist typography (Geist Mono for code)",
    attribute: "device",
    ownAccent: null,
    accentName: "Monochrome with orange lamps",
    face: "Geist",
    tagline: "Hardware. Clean surfaces, All Geist, tactile keys, and the Slab.",
    audience: "Agents, terminals and tools.",
    object: "slab",
    line: "Keys, wells and pale glass, for agents, terminals and tools",
    hero: "agent",
    foundations: {
      color: "Monochrome: crisp #fafafa and #0a0a0a grounds with clean #ffffff / #171717 everyday surfaces, quiet #f5f5f5 / #111111 panels, 1px hairlines, and ink primary keys. Three disciplined signals: cobalt blue for screen selection bars and focus rings; red for REC, playhead and danger; orange strictly for small hardware hold lamps, never a key's fill, a link or any text. No data hues: a chart is the ink at three levels.",
      type: "All Geist across headings, copy, controls, shortcuts and hardware readouts, with Geist Mono reserved strictly for code blocks and diffs, in the three role weights. Engraved uppercase legends appear only under hardware wells.",
      light: "Tactile contrast on quiet surfaces: everyday controls and overlays sit clean on 1px hairlines with zero black screen bezels, while 2px-skirt keys, recessed aluminium wells, smoked mini-LCD instruments, and the Slab's brushed-metal rim and continuous pale glass carry the physical weight.",
      shape: "Concentric radii: controls 4px, surfaces 8px, wells and plates nested cleanly so rims and keys stay aligned. Lamps, caps and the click-wheel dial are round.",
      motion: "Things are mechanisms. A set switches on in place in steps, as a display's segments light; an overlay switches on where it stands. Nothing fades or travels.",
    },
    abilities: [
      "The Slab: one brushed-metal rim wrapping a continuous sheet of pale glass with printed-on-glass readouts, hairline tape, and an opposite-finish click wheel.",
      "Keys on a skirt: tactile hardware keys that sink their whole 2px on press with Web Audio detents.",
      "Smoked mini-LCD instruments: recessed wells for seven-segment counts, tape reels, and agent mechanisms, leaving everyday UI clean and readable.",
      "Mechanisms for an agent at work: segments, a tuner, meters, a dot matrix, step lights and tape reels, moving only while tokens arrive.",
    ],
  },
  {
    id: "plain",
    name: "Plain",
    note: "1px lines on white paper, the way HTML draws a page, links in link blue",
    attribute: "plain",
    ownAccent: null,
    accentName: "Link blue",
    face: "System",
    tagline: "No UI. A page that works.",
    audience: "Docs, forms, admin and internal tools: anything that should just work.",
    object: "document",
    line: "Lines on paper, for docs, forms and tools that should just work",
    hero: "settings",
    foundations: {
      color: "White paper and black words, no fills, and link blue as its own accent, the blue a browser draws a link in. A project may ask for Blue 4, monochrome or pink.",
      type: "The system's own face, the one a page with no stylesheet gets, in the three role weights. Links are underlined.",
      light: "None. A control is its words: the main action and the current choice are held in four corner marks, the rest are grey, and a field is one line under what you type. No group has a frame, and an overlay is the page again inside one line.",
      shape: "Square: every corner 0, as a page is.",
      motion: "None. A page changes in place, at once: nothing fades, slides, grows or springs.",
    },
    abilities: [
      "Underlined links: a link looks like a link, in link blue, everywhere.",
      "Quiet: words in grey, the one that matters in the ink inside four corner marks, a field one line under the text. Nothing fills, casts, lifts or glows.",
      "Still: nothing moves, so a state changes the moment you ask, the way reduced motion has it everywhere.",
      "The system's face: no font to load, so the page is the reader's own from the first paint.",
    ],
  },
  {
    id: "rack",
    name: "Rack",
    note: "Grey panels in 1px outlines and bright clip colours, what is on lit yellow",
    attribute: "rack",
    ownAccent: null,
    accentName: "Yellow",
    face: "Inter",
    tagline: "An instrument. Grey to work in, and the colour is the music's.",
    audience: "Creative tools, editors and pro apps: screens full of parameters you touch all day.",
    object: "module",
    line: "Grey panels and coloured clips, for creative tools and pro apps",
    hero: "insights",
    foundations: {
      color: "Neutral greys, so the colour is the music's: five clip colours, a pastel clip with a dark mark in light and a deep clip with a bright mark in dark, each meaning one thing everywhere it shows. Yellow, its own accent, lights a switch that is on; links and the focus ring are the ink. A project may ask for Blue 4, monochrome or pink.",
      type: "Inter in the three role weights, dense and small. 12px labels stay in sentence case. Nothing above 18px.",
      light: "None, and nothing casts. A 1px outline says a thing is a key or a well, and its fill says which: a key is light, a well is dark, and a key that is on is lit.",
      shape: "Square: 2px controls in 6px panels, concentric.",
      motion: "Things cut in on the beat. A set appears in place, column by column like a scene launching across tracks; an overlay is there on the frame. Nothing travels, grows or bounces.",
    },
    abilities: [
      "Clip colours: a track, a clip or a category keeps one of five bright fills everywhere it shows, its mark and words on it.",
      "Lit switches: a toggle that is on fills with the one yellow, inside the outline it always has.",
      "Every value in reach: dense panels of small values, each a box you can set, in a sans built for small sizes.",
      "On the beat: a set cuts in column by column, all at once per column, and stops all at once.",
    ],
  },
  {
    id: "heat",
    name: "Heat",
    note: "Black slabs and cream words, what is selected lit amber inside corner brackets",
    attribute: "heat",
    ownAccent: null,
    accentName: "Amber",
    face: "Saira",
    tagline: "A night menu. Black slabs, cream words, and amber on what you pick.",
    audience: "Games, sports, racing and live events: menus you drive with keys and screens that keep score.",
    object: "menu",
    line: "Black slabs and one amber, for games and screens that keep score",
    hero: "usage",
    foundations: {
      color: "Black slabs and cream words at night, its own; by day the same menu on bleached sepia paper. Amber, its own accent, is the light of what is selected: its words, its corner brackets and its cell. By day it is only a fill and links are the ink. A project may ask for Blue 4, monochrome or pink.",
      type: "Saira, a wide squared face drawn for racing dashboards, in the three role weights. Labels in title case, set right against their values.",
      light: "None, and nothing casts or glows. A key is a flat dark cell in a 1px outline; panels are black slabs banded with diagonal stripes, framed by four corner brackets.",
      shape: "Square: every corner 0, as a cut sheet of metal.",
      motion: "Everything arrives at speed. A set whips in from the left, one after another like cars off the line, and leaves to the right all at once, quicker than it came; an overlay slides in from its side and never grows.",
    },
    abilities: [
      "The bracket: the row under the keys is held in four amber corner brackets, its label in amber and ‹ › beside its value.",
      "Key hints: what each key does, as a row of keycaps along the foot of the screen.",
      "Gauges in segments: a level is a row of amber dashes, filled up to the value.",
      "At speed: a set whips in from the side, one after another, and is gone at once when you leave.",
    ],
  },
  {
    id: "quiet",
    name: "Quiet",
    note: "Frosted glass over a painted ground: the colour is in the ground, the card is ink and glass",
    attribute: "quiet",
    ownAccent: null,
    accentName: "Sky blue",
    face: "Geist",
    tagline: "The quiet is in the card. The colour is in the ground.",
    audience: "Money, accounts and calm apps: a figure, a few rows and one thing to do, floating on a painted field.",
    object: "card",
    line: "Frosted glass on a painted ground, for money and calm apps",
    hero: "case-study",
    foundations: {
      color: "Ink and glass. The ground is painted, grainy and two-coloured (meadow, sky or lime), and paper is translucent, so it takes a tint of whatever is behind it. Its own accent is sky blue, for a switch that is on, a status, a range and the current step. Success green is for money gained; a loss stays ink, never red.",
      type: "Geist, the figure big and heavy (600 to 650, tabular, tight), titles 600, body 17px regular, secondary in a mid grey that keeps 4.5:1 on the glass. Rows run full-bleed between hairlines, a label and its line icon left, the value in ink right.",
      light: "Frosted glass lit at its top edge by a 1px white rim, a large soft shadow falling below, a blur that never animates. The primary button is ink lit from above; the secondary is white, lit.",
      shape: "Rounded rectangles: 28px cards, 16px controls, 10px chips. Pills only where something is round.",
      motion: "Flat's, kept calm: nothing moves at rest, a spring only on arrival, a press at 0.97. The glass never animates its blur.",
    },
    abilities: [
      "A painted ground: grainy two-colour fields with soft torn edges, drawn behind the page and never inside a part.",
      "Glass paper: a card takes a tint of the ground behind it, with a white rim and a soft fall of shadow.",
      "A heavy figure: one big tabular number is where the eye lands, with hairline rows beneath.",
      "Lit buttons: an ink primary and a white secondary, both lit from above.",
    ],
  },
  {
    id: "calm",
    name: "Quiet Flat",
    note: "Ink and white paper on a pale ground, lit from above, with a hairline of shadow where Depth has borders",
    attribute: "calm",
    ownAccent: "mono",
    accentName: "Monochrome",
    face: "Geist",
    tagline: "Ink, paper and a hair of shadow.",
    audience: "Products, dashboards and tools that want to be calm. What the gallery opens in.",
    object: "card",
    line: "Ink on white paper with hairline shadows, for products and dashboards",
    hero: "case-study",
    foundations: {
      color: "Neutral and calm: a pale ground (#f2f2f2, #0b0b0b at night), white paper (#171717), ink for the primary key and blue only for focus and links. Agents are four hues (sky, violet, gum, amber), as a 22% tint or a 6px dot, never a fill.",
      type: "Geist at 380 for body, 450 for titles and 300 for the one big figure. Rows are 42px, controls 40px.",
      light: "No borders: a 0.5px ring of shadow and a glow along the top edge. The ink key and the white key are lit from above in two stops, with a hairline ring and a highlight on top.",
      shape: "Corners of 22 on cards, 18 on popovers, 14 on controls, 10 on chips, 7 on checkboxes. Pills only where something is round.",
      motion: "Flat's, kept calm: one ease (.23, 1, .32, 1), 160ms for a press or a toggle, 180ms for a menu, 300ms for a panel, and a press at 0.97.",
    },
    abilities: [
      "A ring, not a border: depth is a 0.5px shadow ring with a glow on its top edge, and a 1px ring on a low-resolution screen.",
      "Ink first: the primary key is ink, lit from above; blue is for focus and links, and data-accent swaps the primary to blue or pink.",
      "Two keys: an ink primary and a white secondary, both lit from above with a hairline ring.",
      "A host's own colours: set --background, --primary or --radius the way a shadcn project does and Quiet Flat follows.",
    ],
  },
];
/** Flat, Quiet and Quiet Flat (calm) share Flat's layout and motion: Quiet is Flat's calm with the colour moved into the ground behind it. */
export const flatLike = (m: Material | null | undefined): boolean => m === "flat" || m === "quiet" || m === "calm";
export const materialOf = (id: Material) => MATERIALS.find((m) => m.id === id)!;
/** One spelling per look: the world's own accent asked for by name is the world's own. */
export const canonicalAccent = (accent: Accent, material: Material): Accent => (accent === materialOf(material).ownAccent ? "world" : accent);
/** An accent's name in a material: the world's own is named by its world (Blue 4, Monochrome, Monochrome with orange lamps). */
export const accentName = (accent: Accent, material: Material, short = false) => {
  const a = canonicalAccent(accent, material);
  if (a === "world") return materialOf(material).accentName;
  return short ? (accentOf(a).short ?? accentOf(a).name) : accentOf(a).name;
};
/** The accents a picker offers in a material, the world's own first, then every other it can ask for. */
export const accentsIn = (material: Material): readonly AccentInfo[] => ACCENTS.filter((a) => a.id !== materialOf(material).ownAccent);
/** The data-accent a look puts on <html>: none for the world's own. */
export const accentAttribute = (accent: Accent, material: Material) => accentOf(canonicalAccent(accent, material)).attribute;

/** What the gallery opens in, and what Reset goes back to: Quiet Flat's own, so a visitor meets the material before the color. */
export const GALLERY_LOOK: Look = { accent: "world", material: "calm", fun: false };
/**
 * The world an address is in (plans/019): each world is closed, so a page in it, /device or /device/button (or legacy
 * #device/button, or /systems/device/button), shows only Device, in its own accent, face, shape and Calm, whatever was
 * saved or linked. Every other page is the gallery's, Flat. index.html paints the first frame from a hand copy of this,
 * which test:look runs against it.
 */
// Keep the installed material, registry names and saved looks stable.
// Translate only complete gallery segments, including the two named spaces.
export function publicRoute(route: string): string {
  if (route === "flat/flat-settings" || route === "flat-settings") return "depth/studio-settings";
  if (route === "flat/flat-analytics" || route === "flat-analytics") return "depth/usage-analytics";
  return route.replace(/^flat(?=\/|$)/, "depth");
}
export function internalRoute(route: string): string {
  if (route === "depth/studio-settings") return "flat/flat-settings";
  if (route === "depth/usage-analytics") return "flat/flat-analytics";
  return route.replace(/^depth(?=\/|$)/, "flat");
}

function firstSegment(pathnameOrHash: string): string {
  const clean = pathnameOrHash.replace(/^#/, "").replace(/^\/+/, "").replace(/^systems(?:\/|$)/, "");
  return internalRoute(clean).split("/")[0] ?? "";
}
export function worldOfHash(hash: string): Material {
  const first = firstSegment(hash);
  return (["press", "flat", "device", "plain", "rack", "heat", "quiet", "calm"] as const).find((m) => m === first) ?? GALLERY_LOOK.material;
}
/** The world a location (pathname + fallback hash) is in, handling root paths, /systems/* mount paths, and legacy hashes. */
export function worldOfPath(pathname: string, hash = ""): Material {
  const fromPath = firstSegment(pathname);
  const hit = (["press", "flat", "device", "plain", "rack", "heat", "quiet", "calm"] as const).find((m) => m === fromPath);
  if (hit) return hit;
  return worldOfHash(hash);
}
/** The world a page's address is in (/device/button or #device/button is Device's), or null for a page of the gallery's own. */
export function worldPageOf(pathOrHash: string, hash = ""): MaterialInfo | null {
  const fromPrimary = firstSegment(pathOrHash);
  return MATERIALS.find((m) => m.id === fromPrimary) ?? (hash ? MATERIALS.find((m) => m.id === firstSegment(hash)) ?? null : null);
}
/** What the registry installs: tokens.css with no attribute (Press, Blue 4), and no <FunMode>. */
export const REGISTRY_LOOK: Look = { accent: "world", material: "press", fun: false };
/** Every look, in picker order: material, then its accents (its own first), then motion. */
export const LOOKS: readonly Look[] = MATERIALS.flatMap((m) =>
  accentsIn(m.id).flatMap((a) => [
    { accent: a.id, material: m.id, fun: false },
    { accent: a.id, material: m.id, fun: true },
  ]),
);
/** The link's query parameter. Never one of the Table page's (status, q, sort, site, time). */
export const LOOK_PARAM = "look";

/** The same look on screen: Monochrome asked for on Flat is Flat's own. */
export const sameLook = (a: Look, b: Look) =>
  a.material === b.material && a.fun === b.fun && canonicalAccent(a.accent, a.material) === canonicalAccent(b.accent, b.material);
export const encodeLook = (look: Look): LookSlug => {
  const accent = canonicalAccent(look.accent, look.material);
  const head = accent === "world" ? look.material : `${accent}${look.material === "press" ? "" : `-${look.material}`}`;
  return `${head}${look.fun ? "-fun" : ""}` as LookSlug;
};
/** The link's grammar. index.html keeps a hand copy for the first paint, and test-look runs it against this one. */
const SLUG = /^(?:(press|flat|device|plain|rack|heat|quiet|calm)|(blue4|mono|pink)(?:-(flat|device|plain|rack|heat|quiet|calm))?)(-fun)?$/;
/** Strict, because it reads the address: anything but the grammar is null, and the caller ignores it. A link from before
    decision 14 still reads: blue4 is press, mono-flat is flat, each the world's own. */
export const decodeLook = (raw: string | null | undefined): Look | null => {
  const m = SLUG.exec(raw ?? "");
  if (!m) return null;
  const material = (m[1] ?? m[3] ?? "press") as Material;
  return { accent: canonicalAccent((m[2] ?? "world") as Accent, material), material, fun: !!m[4] };
};
export const lookFromSearch = (search: string) => decodeLook(new URLSearchParams(search).get(LOOK_PARAM));

/** The query a new page entry keeps (route.ts): the look, and nothing else. */
export function lookSearch(search: string): "" | `?look=${LookSlug}` {
  const look = lookFromSearch(search);
  return look ? (`?${LOOK_PARAM}=${encodeLook(look)}` as const) : "";
}

/** An absolute href with the look set, or removed for null. Every other parameter and the hash stay. */
export function withLook(href: string, look: Look | null): string {
  const url = new URL(href);
  if (look) url.searchParams.set(LOOK_PARAM, encodeLook(look));
  else if (url.searchParams.has(LOOK_PARAM)) url.searchParams.delete(LOOK_PARAM);
  else return href;
  return url.href;
}

/**
 * The attributes that draw a part of the page in one look, whatever <html> and <body> run: the theme the part is in (a
 * [data-theme] root declares Blue 4 and the press material again), its accent and its material. A preview, a chip and
 * anything else that sets its own theme spreads these.
 */
export function lookAttributes(look: Pick<Look, "accent" | "material">, dark: boolean) {
  const out: { "data-theme": "light" | "dark"; "data-accent"?: "blue" | "mono" | "pink"; "data-material"?: "flat" | "device" | "plain" | "rack" | "heat" | "quiet" | "calm" } = { "data-theme": dark ? "dark" : "light" };
  const accent = accentAttribute(look.accent, look.material), material = materialOf(look.material).attribute;
  if (accent) out["data-accent"] = accent;
  if (material) out["data-material"] = material;
  return out;
}

const motionWords = (fun: boolean) => (fun ? "fun motion" : "calm motion");
const materialWords = (material: Material) => `${publicRoute(material)} material`;
/** In words (R5): "Pink, flat material, fun motion", "Monochrome, press material, calm motion". */
export const lookWords = (look: Look) => `${accentName(look.accent, look.material)}, ${materialWords(look.material)}, ${motionWords(look.fun)}`;

const REGISTRY_WORDS = `${accentName(REGISTRY_LOOK.accent, REGISTRY_LOOK.material)} in ${materialOf(REGISTRY_LOOK.material).face}, ${materialWords(REGISTRY_LOOK.material)} and ${motionWords(REGISTRY_LOOK.fun)}`;
const COUNT = ["no things", "one thing", "two things", "three things"];

/** The edits a look asks for, one per choice that differs from the registry's, as numbered setup steps. */
function edits(look: Look): string[] {
  const out: string[] = [];
  const attribute = accentAttribute(look.accent, look.material);
  if (attribute) {
    const attr = `data-accent="${attribute}"`;
    out.push(
      [
        `The accent: ${attr} on <html>.`,
        `   Next.js, app/layout.tsx: <html lang="en" ${attr}>    Vite, index.html: <html lang="en" ${attr}>`,
        `   On <html> it reaches every portal and paints before any script, in light, dark and the system setting. Never set it from an effect, and never restate --matter-accent in CSS.`,
        `   An element that sets its own theme (class="dark", class="light" or data-theme) needs ${attr} too.`,
      ].join("\n"),
    );
  }
  const material = materialOf(look.material).attribute;
  if (material) {
    const attr = `data-material="${material}"`;
    out.push(
      [
        `The material: ${attr} on <html>.`,
        `   Next.js, app/layout.tsx: <html lang="en" ${attr}>    Vite, index.html: <html lang="en" ${attr}>`,
        material === "flat"
          ? `   Depth uses neutral surfaces, softly lit buttons and blue primary actions. Its face is Geist (load it at 400, 500 and 600). Never set it from an effect.`
          : material === "plain"
          ? `   Plain draws the page the way HTML does: white paper, black words in the system's own face (nothing to load), link blue for links in running text, which are underlined, controls as words (grey, the main action and the current choice in the ink inside four corner marks), a field as one line under the text, square corners, and no shadow, glass or motion. Never set it from an effect.`
          : material === "rack"
          ? `   Rack says the depth ladder as a software instrument: grey panels on a darker grey body, keys and wells in 1px outlines, square corners, five clip colours for what you make (each a fill you see: a pastel clip with a dark mark in light, a deep clip with a bright mark in dark), yellow as its own accent (only ever a fill, the light of a switch that is on), and Inter (load it at 400, 500 and 600). Never set it from an effect.`
          : material === "calm"
          ? `   ${materialOf(look.material).name} says the depth ladder in ink and white: the ground #f2f2f2 (#0b0b0b at night), paper white (#171717), a 0.5px shadow ring and a top glow where Depth has borders, ink as the primary key and blue only for focus and links, Geist at 380, 450 and 300, corners of 14 (controls) and 22 (cards), a press at 0.97. It lays --calm-accent over the primary key: asking for blue or pink recolours that one key and nothing else. A shadcn project's own --background, --foreground, --card, --muted-foreground, --border, --primary, --primary-foreground, --ring and --radius win when they are set. Load Geist as a variable font.`
          : material === "quiet"
          ? `   Quiet says the depth ladder as frosted glass over a painted ground: translucent paper with a white rim and a soft fall of shadow (draw the ground yourself with .quiet-ground, set by --quiet-ground-a and --quiet-ground-b), rounded rectangles (28px cards, 16px controls), a heavy tabular figure, hairline rows, sky blue as its own accent, lit ink and white buttons, and Geist (load it at 400, 500 and 600). Never set it from an effect.`
          : material === "heat"
          ? `   Heat says the depth ladder as a street-racing front end: black slabs at night and bleached sepia paper by day, keys as flat dark cells in 1px outlines, nothing cast or sunk, square corners, amber as its own accent (the light of what is selected: its words at night, only a fill by day with links in the ink), motion that whips in from the side, and Saira (load it at 400, 500 and 600). Never set it from an effect.`
          : `   Device says the depth ladder in hardware on crisp light and dark grounds: brushed-aluminium plates, recessed wells, keys on a 2px skirt that sink the whole 2px, smoked LCD glass behind a bezel, Device's own em radii (plate 1.25, well 1.05, key 0.7, chip 0.4), Geist for copy and controls, and Geist Mono for LCD glass and figures (load both at 400, 500 and 600). It is monochrome: the primary key is the ink key. Red is REC and a fault; orange is only a lamp beside its word and the focus ring, never a key's fill, a link or any text; one blue marks a selection on the glass; a chart is the ink at three levels, with no data hues. Never set it from an effect.`,
        `   An element that sets its own theme (class="dark", class="light" or data-theme) needs ${attr} too.`,
      ].join("\n"),
    );
  }
  if (look.fun) {
    out.push(
      [
        `The motion: fun mode, a trial. import { FunMode } from "@/lib/matter/motion"`,
        `   Next.js, app/layout.tsx: <body><FunMode>{children}</FunMode></body>    Vite, src/main.tsx: <FunMode><App /></FunMode>`,
        `   It changes how Matter UI's parts move, never how they look at rest, and reduced motion turns it off. If the trial ends, the changelog says so, and removing the wrapper is the whole change.`,
      ].join("\n"),
    );
  }
  return out;
}

const seeIt = (look: Look, site: string) => `See it: ${site}/?${LOOK_PARAM}=${encodeLook(look)}`;
const installLine = (items: string[], site: string) => `npx shadcn@latest add ${items.map((i) => `${site}/r/${i}.json`).join(" ")}`;

/** The Customize panel's one line: what a project changes for this look. */
export function lookInApp(look: Look): string {
  const attributes = [accentAttribute(look.accent, look.material), materialOf(look.material).attribute]
    .map((value, i) => value && `data-${i ? "material" : "accent"}="${value}"`)
    .filter(Boolean);
  const changes = [attributes.length && `${attributes.join(" and ")} on <html>`, look.fun && "<FunMode> around the app"].filter(Boolean);
  return changes.length ? `In your app: ${changes.join(", and ")}.` : "This is what the registry installs. Nothing to change.";
}

/** The Install section's line, or null for the look the registry installs: "This page shows Monochrome, calm motion. The registry installs Blue 4." */
export function lookNote(look: Look): string | null {
  if (sameLook(look, REGISTRY_LOOK)) return null;
  const instead = [
    accentName(look.accent, look.material) !== accentName(REGISTRY_LOOK.accent, REGISTRY_LOOK.material) && accentName(REGISTRY_LOOK.accent, REGISTRY_LOOK.material),
    look.material !== REGISTRY_LOOK.material && materialWords(REGISTRY_LOOK.material),
    look.fun !== REGISTRY_LOOK.fun && motionWords(REGISTRY_LOOK.fun),
  ].filter(Boolean);
  return `This page shows ${lookWords(look)}. The registry installs ${instead.join(" and ")}.`;
}

/** Copy setup: what a person pastes into their coding agent, or follows by hand. `site` is where the gallery is served. */
export function lookSetup(look: Look, site: string): string {
  const steps = edits(look);
  const head = `Set up the Matter UI look "${lookWords(look)}" in this project.`;
  return [
    steps.length
      ? `${head} The registry installs ${REGISTRY_WORDS}; this changes ${COUNT[steps.length]} and nothing else.`
      : `${head} It is what the registry installs.`,
    `1. ${installLine(look.fun ? ["matter", "motion"] : ["matter"], site)}   (skip what is installed)`,
    ...steps.map((s, i) => `${i + 2}. ${s}`),
    ...(steps.length ? [] : ["That is the whole look."]),
    seeIt(look, site),
  ].join("\n");
}

/** The Copy prompt's "Match the look" step, after the install; null for the look the registry installs. */
export function lookStep(look: Look, site: string): string | null {
  if (sameLook(look, REGISTRY_LOOK)) return null;
  return [
    `The page showed ${lookWords(look)}. The registry installs ${REGISTRY_WORDS}, so make these edits too.`,
    ...(look.fun ? [`Fun mode needs Matter UI's motion engine: ${installLine(["motion"], site)}   (skip it if it is installed)`] : []),
    ...edits(look).map((s) => `- ${s}`),
    seeIt(look, site),
  ].join("\n");
}

/** llms.txt's "## Looks" section, for an agent handed a gallery link. */
export function looksDoc(site: string): string {
  return [
    `A look is the gallery's material (its world, chosen in the nav or on the deck), accent and motion feel (the Customize panel), and a link carries all three: ${site}/?${LOOK_PARAM}=${encodeLook({ accent: "pink", material: "flat", fun: true })}#button. ` +
      `Read the look from the link's text and make its edits. The gallery is a single-page app, so fetching the link returns no look. ` +
      `The registry installs \`${encodeLook(REGISTRY_LOOK)}\`, ${materialWords(REGISTRY_LOOK.material)}, ${motionWords(REGISTRY_LOOK.fun)}. The gallery opens in \`${encodeLook(GALLERY_LOOK)}\`.`,
    [
      `- The link: the world alone for its own accent (\`flat\`, \`device-fun\`), or \`${LOOK_PARAM}=<accent>\`, then \`-flat\`, \`-device\`, \`-plain\`, \`-rack\` or \`-heat\` for the material, then \`-fun\` for fun mode, in that order (\`pink-flat-fun\`, \`mono-device\`). Anything else is not a look, and an accent without a material is press.`,
      `- Each world has its own accent and face, with no attribute: ${MATERIALS.map((m) => `${m.name} is ${m.accentName} in ${m.face}`).join(", ")}. An accent asked for wins in every world.`,
      ...ACCENTS.filter((a) => a.attribute).map(
        (a) => `- \`${a.id}\`, ${a.name} (${a.note[0]!.toLowerCase() + a.note.slice(1)}): \`data-accent="${a.attribute}"\` on \`<html>\`, except in the world whose own it is, which needs nothing.`,
      ),
      ...MATERIALS.map(
        (m) =>
          `- ${m.attribute ? `\`-${m.attribute}\`` : "No material"}, ${m.name} (${m.note[0]!.toLowerCase() + m.note.slice(1)}): ` +
          (m.attribute ? `\`data-material="${m.attribute}"\` on \`<html>\`.` : "no attribute. It is what tokens.css ships."),
      ),
      `- \`-fun\`: wrap the app in \`<FunMode>\` from \`@/lib/matter/motion\` (the motion item). Fun mode is a trial: it changes how Matter UI's parts move, never how they look at rest, and reduced motion turns it off.`,
      `- Put each attribute on \`<html>\` (Next.js app/layout.tsx, Vite index.html), never on a wrapper and never from an effect: there it reaches every portal and paints before any script, in light, dark and the system setting. An element that sets its own theme (\`class="dark"\`, \`class="light"\` or \`data-theme\`) needs them too. Never restate \`--matter-accent\` or the neutrals in CSS.`,
    ].join("\n"),
    `The ${LOOKS.length} looks: ${LOOKS.map((l) => `\`${encodeLook(l)}\` (${lookWords(l)})`).join(", ")}.`,
  ].join("\n\n");
}
