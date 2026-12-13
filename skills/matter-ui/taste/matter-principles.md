# matter principles

Design judgment in two layers: a shared floor every world keeps, and each world's specific visual grammar, material vocabulary, and voice. Read before creating a new world-specific component or implementing a world body. Values live strictly in `assets/tokens.css`.

## Shared floor

1. **Worlds own materials, interactions are shared.** Build strictly from that world's materials, copy, and proportions; never import another world's metaphors or second frames. An interaction (a dial, a ruler, a throw, a drag) belongs to every world and is drawn in the world's own materials.
2. **A hand always wins (R4).** Any drag/press follows 1:1 and cancels ambient demos permanently. Reduced motion resolves at rest immediately.
3. **Subtraction (R6, R7).** One accent fill per view; remove redundant badges, repeated labels, or extra boxes.
4. **Say states in words (R5).** Labels and statuses use clear sentence-case words paired with accessible hidden qualifiers when tone matters (`", good news"`, `", bad news"`).
5. **Native accessibility.** Real button/link/listbox/dl roles, single tab stop per composite widget, visible focus rings, polite live announcements on state transitions, 44px coarse touch targets (`matter-target relative`), 320px reflow, and 200% text-zoom safety.
6. **Craft without explanation.** Ship clean product patterns with real domain data and units (`s`, `%`, `dB`, `kHz`), never placeholder copy or callout badges telling people what to admire.
7. **Easy, then felt (R10).** Two-second clarity first; emotional resonance comes from the world's material precision.
8. **Legible first (R11, R12).** One `text-figure` anchor per part, 13–14px rows, before → after wording, and dimmed text in `--fg-muted` (never opacity), struck through when superseded.
9. **One answer, one well (R13).** A single quiet tint marks the answer row, never an error; a single borderless well may hold the result. No nested bordered boxes in any world.
10. **Calm at rest, alive in the hand (R14).** Structural motion (FLIP, disclosure morphs outside held elements, blur on swaps, cascades ≤ ~180ms total) and live time motion that stops with its data; one spark per flagship part.

## Single contract & body architecture

Shared components live in `gallery/src/components/<part>.tsx` (holding state, ARIA semantics, keyboard handling, and Press or shared logic). World bodies live in `gallery/src/worlds/<world>/<part>.tsx`, wired through `byWorld(useMaterial(), ...)` so `gen-registry.mjs` strips unrelated world bodies and tokens from `r/<world>/<part>.json`. Never leak another world's imports or `--<other>-*` tokens into a body. Always tag the body root with `data-body="<world>"`.

## Each world's own grammar

### Press (default — product UI, settings, dashboards)
- **Material & depth:** Warm stone neutrals, subtle 1px hairlines, `.matter-raised` blocks with top edge `--highlight` and ≤ 3px vertical cast; sunken `--tray`/`--cut`/`--slot` recesses for choices and inputs; frosted `--matter-glass` reserved strictly for floating overlays.
- **Type & accent:** Helvetica Neue via `--font-sans`, Blue 4 accent (`--accent`), sizes capped at 18px h1.
- **Motion:** Weighted responsive settle (`bounce: 0`), subtle 0.5px press sink, zero gratuitous travel.

### Flat (universal: agents, shopping, phone apps, sign-up, sites)
- **What it is:** The calm, Apple-like world for any product. Expressive but quiet, simple, high contrast, and color only where it serves. It is the world a team picks when it has no reason to pick another.
- **Material & depth:** A light grey `--flat-ground` with white `--flat-paper` (lifted grey in dark). Paper in the flow lifts on `--flat-lift-1`, a soft shadow from above with no ring, so the shadow is its edge; what a hand holds (a switch knob, a dragged card) lifts `2`; what floats (a popover, a sheet, a bar) lifts `3` and may be frosted `--flat-material`. In-flow controls cast nothing and nothing sinks. Depth never stacks: paper inside paper stays flat. Hairlines (`--line`) separate rows in a grouped list and nothing else. A part needs no card when it already sits in one, and an inverse ink surface (`.matter-ink`) may hold one live thing. Pictures are content: a cover, a product shot or album art is a real image, not a grey box.
- **Color:** One pop per view, Blue 4 (`--accent`), on the primary action or the main switch (R6); `data-accent="mono"` gives the old ink-only Flat. Status takes its color (`--success`, `--warning`, `--danger`) only with its word, and a small dot may sit beside that word (R5). The data hues carry data (R7), and an agent is data: in a crew each agent keeps one hue, sky, violet, bubblegum then amber, on its avatar, its bar, its files and its share of the context, so you can follow who did what across every part. Never on chrome, a button or the pop. Colour is light: at rest Flat is paper and ink, and the paper of an agent at work glows in its hue (a 1px rim and a soft bloom, `data-lit` on `.matter-paper`), amber while it waits on you, and the glow goes when the work stops.
- **Type:** Geist at product scale: 14px body, 13px secondary, 12px the floor (labels only), 16px section titles, a 28px large title at 600. Body ink reaches 7:1 and muted words 4.5:1. One figure per object stands up (28px in a card, 40px `text-figure-lg` on its own card), and only when it is the answer.
- **Shape:** Shapes fit the hand: pill buttons and segmented controls, a round switch, 16px cards, a field or a key the size a thumb wants. Concentric corners.
- **Instruments:** A dial, a ruler, a meter or a fader is drawn flat in Flat's materials (paper, ink, the pop), never as hardware (R11, shared floor 1).
- **Motion:** Playful expressive bounce (`0.28`) for arrivals from the interaction origin; `0` bounce on exits and small moves; `0.96` press scale. Work you can watch: while an agent runs, a small wave of three squares in its hue sits beside its word ("Working"), and it stops the moment the work does. The one figure in a part rolls in on the expressive spring when it changes; rows that arrive rise on the responsive spring, with no bounce. A glow comes and goes on the instant tier and never breathes.
- **Voice:** The product's own: an agent's run, a cart, a setting, a sign-in code, a balance. Real nouns and units, sentence case.
- **Home:** Flat's gallery shelves its parts as Interfaces (real product slices) and Studies (single expressive parts).

### Device (agents, terminals, hardware tools)
- **Order of parts:** Machined aluminium `plate` (`--plate-face`, `--canvas`), recessed dark `well` (`--tray`/`--tray-shade`), tactile `key` on a 2px `--key-lift` skirt (`--press-depth` sink; `--fg` ink key for primary confirm, never orange), black smoked `lcd` glass (`--field`, `--field-ink`, `--lcd` sheen, `--chip`), round `cap`/`collar`, `bezel`, and tiny recessed `light` lamps (`data-part="light"`). Always tag structural sub-elements with valid `data-part` kinds (`frame`, `plate`, `well`, `slot`, `collar`, `key`, `cap`, `lcd`, `chip`, `bezel`, `glass`, `window`, `light`, `lettering`, `screen`, `matrix`, `reel`, `tape`, `face`) and the component root with `data-body="device"`.
- **Strict color discipline:** Monochrome metal and smoked glass.
  - **Orange (`--accent`):** Strictly hardware waiting/hold lamps inside `data-part="light"` and keyboard `--focus` rings. **Never** on buttons, fills, links, or prose text.
  - **Red (`--signal` / `--danger`):** REC/tripped lamps and fault text/indicators.
  - **Cobalt (`--select` / `--select-ink`):** Active selection highlight inside screen/listbox rows. It is also the one answer row's tint (R13); the ink confirm key is not an accent fill, so the two coexist under R6.
  - **Zero data hues** (no green/teal/violet/amber bars outside standard lamp red/orange).
- **Typography & sound:** All Geist (`--font-sans`) across UI, labels, and readouts; `--font-mono` reserved strictly for code/diffs/paths. `.matter-legend` sets engraved tracked capitals via CSS while keeping sentence-case DOM strings. `useSound()` fires synthesized key/notch/switch clicks only inside Device and strictly within 300ms of a trusted pointer/key event.
- **Voice:** Concise desk-level precision; avoid Press/Flat hardware buzzwords (`cast`, `raised`, `tray`, `pill`, `stone`, `thrown`, `glide`, `lean`, `half a pixel`, or naming other worlds).

### Plain (documents, admin, forms, dense clarity)
- **Material & aesthetic:** Crisp square corners (`0px` radius — never `rounded-*`), flat paper canvas (`--canvas`) with crisp `1px` borders (`--line`, `--line-control`) only where structure needs separation, zero `box-shadow`, zero `backdrop-filter`, zero glass, zero gradients, and zero ornament.
- **Typography & accent:** Native system sans (`--font-sans`), understated document spacing, underlined `--accent` links where navigational, strict tabular numbers for metrics (`tabular-nums`), and clear `4.5:1` / `3:1` contrast in both light and dark themes.
- **Motion:** Completely still (`0ms` transitions, zero CSS/JS animations). State updates take effect immediately on render. The answer row (R13) is inverted ink (`--fg` fill, `--canvas` words).
- **Structure:** Semantic HTML first (`<dl>`/`<dt>`/`<dd>` for labeled stats, native controls where fitting, concise labels, zero clutter). Standalone and grouped layouts must read cleanly at 200% text zoom and down to 320px width.

### Rack (pro audio, live instruments, multi-parameter control)
- **Material & aesthetic:** Ableton-inspired dense studio panels with zero-offset `1px` outlines (`0px` cast), high-information density, dark/light calibrated grey surfaces, track-colored data clips (`--data-*-tint`), and `--accent` yellow strictly as lit key fill (never text/link color; outlines carry contrast by day).
- **Type & motion:** Inter (`--font-sans`), frame-instant cuts (`0` travel).

### Heat (night racing menus, live events, HUD telemetry)
- **Material & aesthetic:** Sharp `0px` square dark slabs (`--heat-*`), cream typography, corner bracket accents, diagonal stripe bands on headers, and amber selection fill/outline (`--accent`, ink on amber by day, amber words/rings by night). Zero cast or glow; fast directional entrance and instant exit.

### Quiet (calm finance, balances, orders, quiet product moments)
- **Material & depth:** A painted ground (`--quiet-ground-a`/`-b`: meadow, sky or lime, two paints with torn edges and grain) under frosted glass paper: white at 76% (`#141416` at 72% in dark), `blur(28px) saturate(1.5)`, a 1px inner rim and one large soft shadow downward. The glass never animates its blur. Rows run full-bleed and are divided by hairlines.
- **Ground:** Painted, never a flat fill: grainy two-colour fields from SVG turbulence. Dark uses deeper, desaturated pairs. Words sit on the glass, not on the ground, and reach 4.5:1 over the palest ground.
- **Type:** Geist. One heavy tabular figure per card at -0.035em, titles at 600, body 17px, secondary grey that keeps the contrast floor.
- **Color:** One sky-blue accent (`--accent`). Green for gains, ink for losses; a normal debit is never red. A status is a pill: its hue at 18% fill with a dot and its word.
- **Buttons:** Primary is ink lit from above (a `#3a3a3a` to `#0b0b0b` gradient, an inset top highlight, a short drop shadow), 52px high, 16px radius. Secondary is white, lit, with a hairline ring. An icon and a word. Radii are 28px for a surface, 16px for a control and 10px for a chip.
- **Motion:** Flat's: expressive bounce for arrivals, `0.97` press scale.
