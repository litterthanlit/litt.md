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
12. **No side stripes.** Never a coloured stripe down the side of a row or card. Say it with the sign, the word or the ink. `lint:matter` fails a side border over 1px (left, right, start or end), a thin `::before` bar, a sideways inset shadow and an inline side border, in parts, bodies and blocks.

## Single contract & body architecture

Shared components live in `gallery/src/components/<part>.tsx` (holding state, ARIA semantics, keyboard handling, and Press or shared logic). World bodies live in `gallery/src/worlds/<world>/<part>.tsx`, wired through `byWorld(useMaterial(), ...)` so `gen-registry.mjs` strips unrelated world bodies and tokens from `r/<world>/<part>.json`. Never leak another world's imports or `--<other>-*` tokens into a body. Always tag the body root with `data-body="<world>"`.

## Reference pair

`gallery/src/components/audio-player.tsx` (the card fills as it plays, a blue line on its bottom edge) and `gallery/src/components/gauge.tsx` (one arc of fine ticks, the figure in the opening). Each lets the surface carry the state. Copy that move, not their markup.

## Each world's own grammar

### Press (product UI, settings, dashboards)
- **Material & depth:** A mist blue body with white keys, so a key reads as something you push; never the old warm brown-grey. Subtle 1px hairlines, `.matter-raised` blocks with top edge `--highlight` and ≤ 3px vertical cast; sunken `--tray`/`--cut`/`--slot` recesses for choices and inputs; frosted `--matter-glass` reserved strictly for floating overlays.
- **Skirts:** A row or a tray stands on its own low edge (`--row-skirt`, `--tray-skirt`). Cards do not catch light under the hand. The chosen row is a white key; every other menu row is plain ink.
- **Charts and figures:** No well or frame round a chart: the marks stand on the ground. Several figures that share one chart are a `StatSwitch`: one tray, the pressed one a white key, its line under it.
- **Slide to confirm:** A slot that gets deeper toward its end, with a low key that comes down as it goes.
- **State:** Done is a green mark, working a blue one, waiting an orange amber one. A field error and a failed toast carry the red mark beside their words.
- **Type & accent:** Helvetica Neue via `--font-sans`, Blue 4 accent (`--accent`), sizes capped at 18px h1.
- **Motion:** Weighted responsive settle (`bounce: 0`), a key sinks 3px at once and rises over 260ms. A key that is working stays down, with no spinner, until the work ends. Travel over 8px needs a reason a user would state.

### Flat, shown as Depth (apps and tools with agents)
- **Identity:** glass you touch, paper you read. Glassy, colourful and friendly, for apps with agents in them.
- **Glassy controls:** glass is anything you touch. Press, type or slide. Buttons, switches and checked boxes catch light from above. Fields and slider tubes are recessed glass with light along the lower edge. Disabled fields are frosted. Primary is blue glass with white words at 4.5:1 or better. The rim of a primary or secondary button, and of a paper card, catches light that follows the finger, only on the nearest of them, and a slider's bead stretches the way a hand moves it; touch and reduced motion get neither. Content sits on white paper (`--flat-study-paper`) on a plain neutral ground with no gradient washes. Anything that floats (menus, popovers, tooltips, toasts, dialogs, select/combobox lists, command menu, hover card, date/color pickers, action bar, lightbox controls) is frosted.
- **Agents:** What a person writes to an agent is a soft bubble, and the answer is ink. A crew shows each agent's own mark, and folds only when more than five others are there. A run names its agent.
- **The final yes:** A dialog's or cart's final yes is the blue glass. Delete is red words.
- **Data:** A gauge is one big number under a glass arc. The context meter is a glass ring with a list. A cohort grid is a ramp of pale to deep blue squares.
- **Depth blue & agent colour:** Depth blue marks the one action that moves work forward. Each of the eight agents (`Vesper`, `Oriel`, `Rill`, `Admiral`, `Crocus`, `Moss`, `Dawn`, `Equinox`) has its own glyph and colour from a traditional Japanese palette (`--agent-*`), and that colour only ever marks that agent — never buttons or status. Beni (`oklch(.58 .20 22)`) is reserved for errors (`sorry`). Status always has a word; in a crew row whose icon says the state, the word may leave the screen but stays as accessible text (R5).
- **Fun agents:** each agent has its own playful glyph in its own colour (`AgentMark`, 16–112px). Motion follows state (thinking breathes, working pulses parts in order, waiting bobs inside a blue ring, done pops to a check, sorry turns Beni and shakes once) and goes static under reduced motion.
- **Material & depth:** Neutral `--flat-ground` canvas with flat white/dark `--flat-study-paper` cards (a standalone card takes `--flat-card-lift` or a 1px `--flat-edge` hairline, never both; nested groups take hairlines), pill controls, and `--flat-float-*` frosted glass reserved strictly for overlays. No standalone status dots or hardware metaphors (R5 lets a dot sit beside its word).
- **Type & accent:** Geist (`15px` reading body, `14px` supporting detail, `21px` decision, `34px` weight-600 h1), Depth blue primary by default, one large 600-weight figure per object (`28px` grouped, `44px` standalone `text-figure-lg`).
- **Motion:** Expressive spring (bounce `0.28`) only for arrivals of something the user made and a rolling figure, from the interaction origin; `0` bounce on exits, hover and small moves; a press gives to `0.94` and springs home once. Calm by default.
- **Voice:** Apps and tools where people work alongside agents.

### Device (agents, terminals, hardware tools)
- **One body:** Only the body is metal, never the page. Device is one material, light by day and dark at night, lit from the top (`--plate-face`, `--plate-edge`), standing on a near-white or near-black page (`--canvas`). By day the body is a light silver (Nick, 2026-12: a light page, a silver body and white keys are three clear steps). The Silver finish is one step darker. A panel is a plate of the body. What floats (menus, dialogs, popovers, toasts) is a plate of the same body with a lift. Wells are cut into it (`--tray`/`--tray-shade`), a field is an outlined box you type in (`--field`, `--field-shade`), lighter than the body by day and cut into it at night, and keys stand on a 2px `--key-lift` skirt (they drop `--press-depth`, 2px, in one step; an `--fg` ink key confirms, never orange).
- **No inner screens:** never a dark panel inside the body, and never a box inside a box. A value is plain text on the body at the size its job needs. A chip, lamp or key sits straight on the body or in one well. `test:materials` fails a dark panel in a Device body.
- **One display:** only a part with one number shows one large figure, on the body. If a control on the part sets that number, the figure reads the control while it is held. A part with several values keeps each value beside its control. A screen reader hears each control's own name and value, and the figure is not announced on every tick.
- **Corners:** one corner for every control, `--radius-control`, 10px: button, field, segmented, slide to confirm. What sits inside a control takes the corner less its gap; a small key such as a `Kbd` takes 4px less. Panels take `--radius-surface`, 14px, and up.
- **The light is under the key:** an orange light sits in the floor of a groove and shows when the key slides off it (switch, slide to confirm). A key with work to do stays down with a short light breathing at its lower edge, and never a spinner. A held fader's line lights. The chosen key in a row stays down with an ink bar under its word.
- **Things may slide in a groove:** a tab's pointer, a switch's key and a fader's cap travel along the groove cut for them, on the responsive tier. Nothing travels without a groove, and nothing bounces.
- **Part kinds:** always tag structural sub-elements with a valid `data-part` (`plate`, `well`, `slot`, `collar`, `key`, `cap`, `chip`, `window`, `light`, `lettering`, `matrix`, `reel`, `tape`, `face`) and the component root with `data-body="device"`.
- **Strict color discipline:** monochrome body.
  - **Orange (`--accent`):** Strictly hardware waiting/hold lamps inside `data-part="light"` and keyboard `--focus` rings. **Never** on buttons, fills, links, or prose text.
  - **Red (`--signal` / `--danger`):** REC/tripped lamps and fault text/indicators.
  - **Cobalt (`--select` / `--select-ink`):** Active selection highlight inside listbox rows. It is also the one answer row's tint (R13); the ink confirm key is not an accent fill, so the two coexist under R6.
  - **State marks:** a small status mark (`data-status-mark`, 24px at most, no words in it; a presence dot and an agent's done check up to 48px also count) takes its state's token and nothing else does: yellow waits on you, blue works, green is done, red failed. Never a word, a fill or a trend. The words beside a mark are ink. A status `Tag` is that mark and its word, with no plate; only a plain or removable tag has one.
  - **Zero data hues** (no green/teal/violet/amber bars outside standard lamp red/orange).
- **Typography & sound:** All Geist (`--font-sans`) across UI, labels, and readouts; `--font-mono` reserved strictly for code/diffs/paths. Words are written in normal letters with no letter spacing; `.matter-legend` only engraves them. Seven-segment digits belong to the segment display part alone. `useSound()` fires synthesized key/notch/switch clicks only inside Device and strictly within 300ms of a trusted pointer/key event.
- **Agents:** each agent prints its own shape in black dots (`AgentMark`), which move only while it works; a coloured mark beside it says waiting, done or failed. The thinking level is a slider inside the model menu, not a submenu.
- **Progress:** a thin tape with a red head. The two reels are for `large`, the one piece of work a screen is about.
- **Keys:** Copy is a white key like the rest. In the dark, a key and a switch cap take the raised tokens (`--block`, `--cap`), so they stand up from the body.
- **Voice:** Concise desk-level precision; avoid Press/Flat hardware buzzwords (`cast`, `raised`, `tray`, `pill`, `stone`, `thrown`, `glide`, `lean`, `half a pixel`, or naming other worlds).

### Plain (documents, admin, forms, dense clarity)
- **Material & aesthetic:** Only words. Near-white paper (`--canvas`), ink and one grey, square corners (never `rounded-*`). No boxes, no fills, no corner brackets, no shadow, glass or gradient. A line (`--line`, `--line-control`) goes only under a form field, between table rows and round an overlay.
- **Choice and state:** What is chosen is ink and a heavier weight; the rest is grey. The main action stands over a heavier line. Done is a green mark and working a blue one, beside ink words. Data is four strengths of ink, each 3:1 on the page and named in words; a single series, and the first of several, is the ink. A person is grey initials with no disc; a photo and a swatch are square.
- **Typography & accent:** Native system sans (`--font-sans`), understated document spacing. The accent is the ink: a link is ink over a thin grey underline. Tabular numbers for metrics, and clear `4.5:1` / `3:1` contrast in both light and dark themes.
- **Motion:** Completely still (`0ms` transitions, zero CSS/JS animations). State updates take effect immediately on render. A press thickens the underline to 3px.
- **Structure:** Semantic HTML first (`<dl>`/`<dt>`/`<dd>` for labeled stats, native controls where fitting, concise labels, zero clutter). Standalone and grouped layouts must read cleanly at 200% text zoom and down to 320px width.

### Rack (pro audio, live instruments, multi-parameter control)
- **Material & aesthetic:** Bright tiles on quiet ground. Light panels on a grey page, darker grey keys, and a plain black panel for what the machine says or plays. The fill alone says what a thing is: no outlines, no shades, no shadows. Yellow leads: `--accent` (`#ffc933`) fills the one primary action on a screen and a switch that is on. Never text, never a link, never data.
- **Tiles:** a whole made of several things, a list of steps, and agents are plain full-strength square tiles (`--tile-*`), with no line around them. Size says how much, a tile at work comes apart into four that change places, and only an agent's tiles carry shapes. Words beside them say the same. A well the tiles pile up in is black (`--tile-screen`).
- **Edges:** 2px corners on keys, fields and panels, square tiles. Only a box you type in keeps its line. What floats takes one 2px edge, never a soft shadow.
- **Data:** Everything counted is tiles. A share of a whole is squares by area, a bar is a run of square tiles, a trend of days is a column a day, and a cohort's cell fills by its share. A single series is blue; a line is ink. Done is green, working is blue, failed is red.
- **Choices:** the chosen place in a row of choices is a bright tile, a hue for each place, never yellow or red. A value you set uncovers tiles that stand still.
- **Type & motion:** Inter (`--font-sans`), frame-instant cuts (`0` travel). Tiles alone travel, in hard steps, never a glide.
- **Lined up:** when an edge you drag or move by key meets another, one ink hairline runs the panel's height at that edge, and the value says "lined up". It cuts in and out, never fades, shows only after you have moved something, and only where knowing it helps. Only Rack has it.

### Heat (night racing menus, live events, HUD telemetry)
- **Material & aesthetic:** Sharp `0px` square dark slabs (`--heat-*`), cream typography, corner bracket accents, diagonal stripe bands on headers, and amber for the main action and the open item (`--accent`, ink on amber by day, amber words and rings by night). Zero cast or glow; fast directional entrance and instant exit.
- **Overlays:** One frame for all of them: the stripe, a 1px edge, no shadow. The chosen row is a lit cell in corner brackets. Key hints are left out on touch.
- **State:** Marks are blue for working, green for done and red for failed, with the words in ink and a square status dot. The row that needs you is filled yellow and answered where it stands.
- **Data:** Charts have no blue. One series is the ink, cream at night, and only the reading in hand (today until the pointer moves) is amber in its brackets; a second series is grey or another hue, and a stacked day keeps its hues and wears the brackets alone. Ramps are neutral ink and cells are square. Red on a gauge means the redline only.
- **Black by day:** Paper by day is the default. An app that wants black all day sets `data-theme="dark"` beside `data-material="heat"` on `<html>`.
- **The figure climbs:** Figures are in Saira. It loads with its width axis (`wdth` 75 to 125). The one big figure of a part whose job is one number with a known range (Gauge's `figure`) is as wide as its value, with room for the widest kept (`.matter-climb`). A hand and reduced motion get the width at once; a value that changes by itself eases. Never in a Stat, a Slider, a table or a list.

### Matte (default; everyday product parts, shadcn projects)
- **Material & depth:** White paper on a pale ground, held by a 0.5px ring (1px on a low-resolution screen). Corners: panels 22, wells 14, controls 10. No borders, no glass. Ink primary, blue only for focus and links.
- **Motion:** A press closes the shadow in 60ms and it opens again over 400ms; the block does not shrink. Menus, panels and what changes place take one curve, cubic-bezier(0.2, 0.8, 0, 1) over 400ms, with no bounce. Details in `assets/tokens.css`.
- **White is what you touch:** By day a field is white with a fine edge (`--matte-field`, `.matter-field`); grey is the table it sits on, and a disabled field is grey. Night keeps its wells, with an edge at 1.5:1. A read-only field is grey, its words at full strength.
- **The slab:** A slider is a white slab in a tray, the handle and the reading in one, with a thin grip near its leading edge. Slide to confirm slides the same slab. No bead, no line, no colour.
- **Paper when there is a Save:** A form with something to save sits on one white sheet (`.matter-sheet`) with a quiet footer under a hairline, Cancel then the one ink key. A page with nothing to save stays on the plain ground. Never a card inside a card.
