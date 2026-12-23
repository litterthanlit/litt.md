# matter principles

Design judgment in two layers: a shared floor every world keeps, and each world's specific visual grammar, material vocabulary, and voice. Read before creating a new world-specific component or implementing a world body. Values live strictly in `assets/tokens.css`.

## Shared floor

1. **Worlds own materials, interactions are shared.** Build strictly from that world's materials, copy, and proportions; never import another world's metaphors or second frames. An interaction (a dial, a ruler, a throw, a drag) belongs to every world and is drawn in the world's own materials.
2. **A hand always wins (R4).** Any drag/press follows 1:1 and cancels ambient demos permanently. Reduced motion resolves at rest immediately.
3. **Subtraction (R6, R7).** Before adding an element, ask whether a surface already on screen can carry it (SKILL.md, Before you add anything). One accent fill per view; accent and data hues paint 8% of the view or less; no redundant badges, repeated labels or extra boxes.
4. **Say states in words (R5).** Labels and statuses use clear sentence-case words paired with accessible hidden qualifiers when tone matters (`", good news"`, `", bad news"`).
5. **Native accessibility.** Real button/link/listbox/dl roles, single tab stop per composite widget, visible focus rings in the world's own width and gap, polite live announcements on state transitions, 24px minimum targets and 44px on a coarse pointer (`matter-target relative`), 320px reflow, and 200% text-zoom safety.
6. **Craft without explanation.** Ship clean product patterns with real domain data and units (`s`, `%`, `dB`, `kHz`), never placeholder copy or callout badges telling people what to admire.
7. **Easy, then felt (R10).** Two-second clarity first; emotional resonance comes from the world's material precision.
8. **Legible first (R11, R12).** One `text-figure` anchor per part, 13–14px rows, before → after wording, and dimmed text in `--fg-muted` (never opacity), struck through when superseded.
9. **One answer, one well (R13).** A single quiet tint marks the answer row, never an error; a single borderless well may hold the result. No nested bordered boxes in any world.
10. **Calm at rest, alive in the hand (R14).** Structural motion (FLIP, disclosure morphs outside held elements, blur on swaps, cascades within 180ms total) and live time motion that stops with its data. Zero flourishes by default; add one only when a state change has no other cue.
11. **Deleting.** A permanent delete asks for the name; a small one happens at once and offers Undo.

## Single contract & body architecture

Shared components live in `gallery/src/components/<part>.tsx` (holding state, ARIA semantics, keyboard handling, and Press or shared logic). World bodies live in `gallery/src/worlds/<world>/<part>.tsx`, wired through `byWorld(useMaterial(), ...)` so `gen-registry.mjs` strips unrelated world bodies and tokens from `r/<world>/<part>.json`. Never leak another world's imports or `--<other>-*` tokens into a body. Always tag the body root with `data-body="<world>"`.

## Reference pair

`gallery/src/components/audio-player.tsx` (the card fills as it plays, a blue line on its bottom edge) and `gallery/src/components/gauge.tsx` (one arc of fine ticks, the figure in the opening). Each lets the surface carry the state. Copy that move, not their markup.

## Each world's own grammar

### Press (product UI, settings, dashboards)
- **Material & depth:** A mist blue body with white keys, so a key reads as something you push; never the old warm brown-grey. Subtle 1px hairlines, `.matter-raised` blocks with top edge `--highlight` and ≤ 3px vertical cast; sunken `--tray`/`--cut`/`--slot` recesses for choices and inputs; frosted `--matter-glass` reserved strictly for floating overlays.
- **Type & accent:** Helvetica Neue via `--font-sans`, Blue 4 accent (`--accent`), sizes capped at 18px h1.
- **Motion:** Weighted responsive settle (`bounce: 0`), a key sinks 3px at once and rises over 260ms. A key that is working stays down, with no spinner, until the work ends. Travel over 8px needs a reason a user would state.

### Flat, shown as Depth (apps and tools with agents)
- **Identity:** glass you touch, paper you read. Glassy, colourful and friendly, for apps with agents in them.
- **Glassy controls:** glass is anything you touch. Press, type or slide. Buttons, switches and checked boxes catch light from above. Fields and slider tubes are recessed glass with light along the lower edge. Disabled fields are frosted. Primary is blue glass with white words at 4.5:1 or better. The rim of a primary or secondary button, and of a paper card, catches light that follows the finger, only on the nearest of them, and a slider's bead stretches the way a hand moves it; touch and reduced motion get neither. Content sits on white paper (`--flat-study-paper`) on a plain neutral ground with no gradient washes. Anything that floats (menus, popovers, tooltips, toasts, dialogs, select/combobox lists, command menu, hover card, date/color pickers, action bar, lightbox controls) is frosted.
- **Depth blue & agent colour:** Depth blue marks the one action that moves work forward. Each of the eight agents (`Vesper`, `Oriel`, `Rill`, `Admiral`, `Crocus`, `Moss`, `Dawn`, `Equinox`) has its own glyph and colour from a traditional Japanese palette (`--agent-*`), and that colour only ever marks that agent — never buttons or status. Beni (`oklch(.58 .20 22)`) is reserved for errors (`sorry`). Status always has a word; in a crew row whose icon says the state, the word may leave the screen but stays as accessible text (R5).
- **Fun agents:** each agent has its own playful glyph in its own colour (`AgentMark`, 16–112px). Motion follows state (thinking breathes, working pulses parts in order, waiting bobs inside a blue ring, done pops to a check, sorry turns Beni and shakes once) and goes static under reduced motion.
- **Material & depth:** Neutral `--flat-ground` canvas with flat white/dark `--flat-study-paper` cards (a standalone card takes `--flat-card-lift` or a 1px `--flat-edge` hairline, never both; nested groups take hairlines), pill controls, and `--flat-float-*` frosted glass reserved strictly for overlays. No standalone status dots or hardware metaphors (R5 lets a dot sit beside its word).
- **Type & accent:** Geist (`15px` reading body, `14px` supporting detail, `21px` decision, `34px` weight-600 h1), Depth blue primary by default, one large 600-weight figure per object (`28px` grouped, `44px` standalone `text-figure-lg`).
- **Motion:** Expressive spring (bounce `0.28`) only for arrivals of something the user made and a rolling figure, from the interaction origin; `0` bounce on exits, hover and small moves; a press gives to `0.94` and springs home once. Calm by default.
- **Voice:** Apps and tools where people work alongside agents.

### Device (agents, terminals, hardware tools)
- **Order of parts:** Machined aluminium `plate` (`--plate-face`, `--canvas`), recessed dark `well` (`--tray`/`--tray-shade`), tactile `key` on a 2px `--key-lift` skirt (drops `--press-depth`, 2px, in one step; `--fg` ink key for primary confirm, never orange), black smoked `lcd` glass (`--field`, `--field-ink`, `--lcd` sheen, `--chip`), round `cap`/`collar`, `bezel`, and tiny recessed `light` lamps (`data-part="light"`). Always tag structural sub-elements with valid `data-part` kinds (`frame`, `plate`, `well`, `slot`, `collar`, `key`, `cap`, `lcd`, `chip`, `bezel`, `glass`, `window`, `light`, `lettering`, `screen`, `matrix`, `reel`, `tape`, `face`) and the component root with `data-body="device"`.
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
- **Material & aesthetic:** Ableton-inspired dense studio panels with zero-offset `1px` outlines (`0px` cast), high-information density, dark/light calibrated grey surfaces, track-colored data clips (`--data-*-tint`), and yellow leads: `--accent` (`#ffc933`) fills the one primary action on a screen and a switch that is on. Never text, never a link (outlines carry contrast by day), never data: a single series is drawn in ink, and track clips keep their `--data-*-tint`.
- **Type & motion:** Inter (`--font-sans`), frame-instant cuts (`0` travel).
- **Lined up:** when an edge you drag or move by key meets another, one ink hairline runs the panel's height at that edge, and the value says "lined up". It cuts in and out, never fades, shows only after you have moved something, and only where knowing it helps. Only Rack has it.

### Heat (night racing menus, live events, HUD telemetry)
- **Material & aesthetic:** Sharp `0px` square dark slabs (`--heat-*`), cream typography, corner bracket accents, diagonal stripe bands on headers, and amber selection fill/outline (`--accent`, ink on amber by day, amber words/rings by night). Zero cast or glow; fast directional entrance and instant exit.
- **Black by day:** Paper by day is the default. An app that wants black all day sets `data-theme="dark"` beside `data-material="heat"` on `<html>`.
- **The figure climbs:** Saira loads with its width axis (`wdth` 75 to 125). The one big figure of a part whose job is one number with a known range (Gauge's `figure`) is as wide as its value, with room for the widest kept (`.matter-climb`). A hand and reduced motion get the width at once; a value that changes by itself eases. Never in a Stat, a Slider, a table or a list.

### Matte (default; everyday product parts, shadcn projects)
- **Material & depth:** White paper on a pale ground, held by a 0.5px ring (1px on a low-resolution screen). Corners: panels 22, wells 14, controls 10. No borders, no glass. Ink primary, blue only for focus and links.
- **Motion:** A press closes the shadow in 60ms and it opens again over 420ms; the block does not shrink. Menus 180ms, panels 300ms. Expressive bounce 0.12. Details in `assets/tokens.css`.
- **White is what you touch:** By day a field is white with a fine edge (`--matte-field`, `.matter-field`); grey is the table it sits on, and a disabled field is grey. Night keeps its wells, with an edge at 1.5:1. A read-only field is grey, its words at full strength.
- **The slab:** A slider is a white slab in a tray, the handle and the reading in one, with a thin grip near its leading edge. Slide to confirm slides the same slab. No bead, no line, no colour.
- **Paper when there is a Save:** A form with something to save sits on one white sheet (`.matter-sheet`) with a quiet footer under a hairline, Cancel then the one ink key. A page with nothing to save stays on the plain ground. Never a card inside a card.
