---
name: matter-ui
description: Nick's design language and taste for web and product UI, motion, and interaction across seven worlds (Press, Flat, Device, Plain, Rack, Heat, Matte). Use when designing, building, restyling, or reviewing components, pages, screenshots, or design tokens.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/extract-styles.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/check.mjs*)
---

# Matter UI

Matter is simplistic and visually gorgeous. Design with restraint and simplicity. Motion excites without overwhelming. Visuals speak for themselves. The best UI is no UI.

## Before you add anything

Before adding an element (bar, meter, badge, icon, border, shadow, colour, animation), ask: can a surface already on screen carry it? The card, the track, the figure, the ink. If one can, do that and do not add the element.

Worked pair, read both before you build:
- `gallery/src/components/audio-player.tsx`: no bar, no waveform. The card fills as it plays, with a blue line on its bottom edge. Drag the card to scrub.
- `gallery/src/components/gauge.tsx`: no needle, no glow. One arc of fine ticks holds the value, with the figure in the opening.

Technical precision, lit from above. Token values live only in `assets/tokens.css`. Skill directory: `${CLAUDE_SKILL_DIR}`; paths below are relative to it.

## Precedence

1. Nick's explicit words in this session.
2. An existing project design system (map rules onto it).
3. This skill and its world grammar (`taste/matter-principles.md`).

## Modes: read only what the task needs

| Task | Mode | Read / run |
|---|---|---|
| Build or restyle UI / world body | **build** | `taste/matter-principles.md`, `workflows/build.md`, `assets/tokens.css` |
| Review screenshot, URL, or code | **critique** | `taste/matter-principles.md`, Restraint below |
| Score app code with script | **check** | `scripts/matter-check.mjs` |

## Restraint

**Budgets** (count them, do not feel them)
- One accent per view: the primary action. A Rack switch that is on is a state, not an action, and does not count. Accent and data hues together paint 8% of the view area or less.
- At most 8 identical repeated marks in a row. More than that is a track or a fill.
- One large figure per object.
- A hue only on thin marks (2 to 4px lines, a figure, one segmented track). No hue floods a card.
- No card inside a card. A tinted row or well inside paper is allowed only as the one answer (R13).

**Motion** (tiers are in `assets/tokens.css`)
- Press: down at once, back slowly (`--dur-down` 0 to 70ms, `--dur-back` up to 420ms). Each world has one answer of its own: Press sinks 3px and rises slowly, and a key that is working stays down until the work ends; Depth gives to 0.94 and springs home once; Device drops 2px in a step; Rack turns to ink with yellow words; Plain's underline thickens to 3px; Heat sweeps an amber slab in from the left and out by the right; Matte's shadow closes onto the paper. Every button or tab with `matter-target` gets it from `tokens.css`. Put `matter-press` on a larger control, on a moving piece inside one, or on a link that acts as one, and never write a scale or a `transition-transform` for a press by hand. Selections and menus: responsive spring, 200ms visual time, bounce 0. Arrivals: expressive spring, 350ms, bounce 0.12 (Flat 0.28). Exits: 150ms, no bounce. Cascade gap 40ms. Matte has one curve instead, below.
- Focus, selection, cursor: each world sets its own in `tokens.css`. Draw a ring with `focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus`, or `-outline-offset-(--focus-width)` where a clipped edge would cut it off. On an ink or accent fill use `outline-current` inset, so it never meets its own colour. Never put `outline-none` in the same class list: it hides the ring. The ring is for the keyboard: a click into a field only firms its edge. Put `matter-edge` on a boxed field, or `matter-rule` on one drawn as a line, and `tokens.css` does the rest. Colour that is not a ring takes `--focus-tone`, never `--focus`, which a click clears. Selected words and the cursor take the world's colours by themselves.
- Animate only what a hand did or what live data is doing. One moving thing at a time. Static at rest.
- Overshoot only when an object the user made arrives, once per view. Never on hover, loops, or data refresh.
- Never animate keyboard actions, anything repeated more than a few times a minute, or mount and refresh.
- Matte gives each part one moment, and it comes from what the part does: a month's blocks land one by one, a build passes the last one, a yes turns into a check, a run that needs you climbs to the top. It reads without sound or a caption in a few seconds, and then the part is still. `Roll` (`motion/change.tsx`) changes words in place.
- Matte has one curve for what stays on screen: `cubic-bezier(0.2, 0.8, 0, 1)` over 400ms, away at once with a long soft landing. A thing that changes place takes it as `move` (`useMatteMotion`). A number changes where it stands: every digit is one line. The first that differs bends into the next, and the line goes on to write the ones after it (`QuietNumber`, which `RollingNumber` is in Matte). One digit takes 520ms and several up to 820ms, with a slow start, or nobody sees it. Two things that change at the same moment change the same way, so the copy button's key moves up with its command (`Roll`). A copy key on its own says so in the same line: the copy mark opens into a green check (`CopyMark`) and the word becomes Copied (`CopyWord`, `motion/copied.tsx`). That is for a number that changed by itself. One that answers a hand (a press, a drag, pointing along a chart) is there at once: its new digits settle over 180ms from a fifth of an em away, from below when it grew, and in a drag they only change. `QuietNumber` tells the two apart by itself. The copy button's command moves up for Ready to paste, then comes back (`Roll`). A number never rolls or counts up in Matte.
- A loop runs only while the app says work is running, and stops the moment it ends.
- Travel over 8px needs a reason a user would state. Reduced motion shows each state at once.

**Don't**
- Gradients are allowed when they read as light on a material: a glassy button, a sheen, a lit edge, a picture. Each world decides where (Depth's buttons are glass). No gradient washes behind content: no aurora, blobs or colour fields.
- No illustrative clip-art, stock landscapes or decorative glyph sets. Use layout and type.
- No dense rows of identical capsules or waveform bars to mean audio or progress.
- No candy-saturated colour over large areas. Rack is the one exception: its tiles (below) are full strength, because there the colour is the data.
- Nothing childish: pink pills, red hearts, mint check bubbles, confetti.
- No "fun" glyph where a word or spacing works.

**Before shipping**
1. Squint. One thing reads first.
2. Delete each element in turn. Keep it only if information is lost.
3. Count hues and fills against the budgets.
4. Mute the colour. The state still reads.
5. Nothing moves at rest.
6. Check light, dark, 320px and reduced motion.

## Subtraction (every part)

Every element earns its place. A part passes all five:
1. **One loud thing.** One element in full ink at weight; everything else grey or regular. When nothing is loud, the part is one line or nothing.
2. **No box unless it carries.** A frame, well or card stays only if it holds a header, a footer or an action.
3. **Say it once.** A state appears once, as a mark plus words. Never a pill, a word and a colour for the same fact.
4. **Show it when reached for.** Secondary actions and details appear on hover, focus or open, and stay reachable by keyboard.
5. **Five props or fewer.** A part's API names its job. Looks belong to the world, not to a variant prop.

Each approved part's loud thing and layout is in `taste/anatomies.md`. The hierarchy never changes between worlds; only the material does.

## Worlds

Matte is the default. Flat is the world the gallery calls Depth (id `flat`). Each world's grammar is in `taste/matter-principles.md`. Depth: glass is anything you touch (press, type or slide). Buttons catch light from above. Fields and tracks are recessed glass with light below. Disabled fields are frosted. In Depth, buttons and cards catch light that follows the finger and a slider's bead stretches the way it is moved; both are on by default. Use white paper for content, frosted glass on floating overlays, Depth blue for the one action that moves work forward, and eight agents each marked only by its own glyph and traditional Japanese colour. Heat is paper by day and black at night, and an app may hold it black all day with `data-theme="dark"` on its root. Heat's charts have no blue: inside one the first data hue is drawn in ink, and the reading in hand is amber. In Heat a Gauge's `figure` is as wide as its value (`.matter-climb`): only the one big figure of a part whose job is one number with a known range, never where there are several numbers.

## Judgment summary (R1 to R14)

- **R1 Precise instruments:** Every visible element names the state or action it carries. If deleting it loses no information, delete it. Every state (hover, pressed, focus, disabled, empty, loading, error) is intentional. Native semantics beat clickable divs.
- **R2 Top light:** Highlights catch top edges (`--highlight`) on raised parts and lower lips on cut trays. Light and dark are both first-class.
- **R3 Depth ladder:** Four tiers: sunken, flat (hairline), raised, floating. Each world draws them in its own material.
- **R4 Hand wins:** Use the tiers in Restraint. Animate transform and opacity. A drag follows 1:1.
- **R5 Words, not dots:** States are explicit words (`Healthy`, `Stalled`, `Ready`, `Failed`), sentence case, never colour, dot or position alone. A dot or status colour may sit beside its word. In a list row whose icon already says the state (a crew row's check, spinner or empty ring), the word may leave the screen but stays as accessible text.
- **R6 One accent as light:** At most one accent fill per view: the primary action. A Rack switch that is on is a state and does not count. Elsewhere accent is only light (focus ring, links), OKLab 0.12 or more from data hues. Page ground, paper and chrome are neutrals.
- **R7 Data hues:** Five ordered hues (`blue`, `amber`, `teal`, `violet`, `rose`) with `-text` and `-tint` carry data only, never chrome. In Plain they are four strengths of ink (strongest first in the fixed order, by position where a part knows it; the first series is drawn in the ink itself and a fifth takes `--data-blue`), each 3:1 on the page and every series named in words. An agent is data: in a crew each agent keeps one hue (sky, violet, bubblegum, amber) on a small identity mark only, its 6px dot or avatar, never on a bar fill, a card or an action. Rows stay neutral. Amber means waiting on you.
- **R8 Weight and type rank:** Text 400, titles and controls 500, typed digits and Depth's one figure 600. Matte's one big figure is 380 and nothing else goes under 400. The small words step back: 13px at 400, never heavier than the title above them. Tabular figures. Mono only for code.
- **R9 Scale discipline:** 8px grid, controls 32/44/56, targets of at least 24px under any pointer and 44px on touch (`matter-target relative`), world radii only.
- **R10 Easy, then felt:** A stranger names the answer in 2 seconds with no text. Feeling comes only from spacing, type size and the world's one material.
- **R11 One anchor, readable rest:** One figure per part (`text-figure`, 28 to 32px, unit muted). Rows 13 to 14px; 13px at 400 for labels and units. Changes read before to after (`412 → 356 lines`, `Saves $27.75`), never bare symbols. Code diffs keep `+12 −3`.
- **R12 Dim with ink, not opacity:** Dimmed or superseded text uses `--fg-muted` and replaced values strike through. Never fade resting text.
- **R13 Mark the answer once:** At most one tinted row per part: the answer, marked `data-answer`, or in a crew, what needs you goes first, on the paper itself, with no fill. Matte says it with the yellow triangle and the words, with no tint behind any row. To group a result, one borderless well per part.
- **R14 Calm at rest, alive in the hand:** Hand motion is springs, FLIP reorders (transform only), `0fr → 1fr` disclosure (never inside a dragged or held element), blur only on content swaps, cascades within 180ms total. Default is zero flourishes (Depth's light on buttons and cards and its stretching bead are Nick's two). Add one only when a state change has no other cue, and make it from the world's material. Plain and reduced motion snap to 0ms.

## Rules from Nick's references

1. **The object sits on the canvas.** One object, no stage behind it.
2. **A frame must carry something.** An outer layer with no header, footer or action is deleted. A shell that stays has nested corners.
3. **Corners nest.** Inner radius = outer radius less the gap between them. `rounded-control` is for controls only (buttons, inputs, tabs, kbd, menu rows, tooltips, chips). A well takes `rounded-well` (the panel less 8px, never under 2px), a panel `rounded-panel` (the world's surface). Plain and Heat are 0, Rack's well 2px.
4. **Status is an icon.** A dot, check, triangle, ring or fill carries it, beside words.
5. **Warnings are ink.** An amber mark (a filled triangle) next to words in `--fg`. No brown or amber text anywhere.
6. **Hierarchy inside one line.** Lead-in in grey, value in ink.
7. **One dark or primary action, keys shown.**
8. **Labels, not boxes.** A section is a small grey label over rows, not a bordered card.

## Status

Colour goes in a mark; words stay ink or muted. The mark never carries meaning alone, the words do. Every world owns its own `--warning`, `--success`, `--danger`, `--info` text tokens, `--status-{warning,success,danger,info}-mark` (bright, for a dot, icon or triangle: `fill-warning-mark`, `bg-danger-mark`) and `-fill` (a pale tint in light, a deep tint in dark, for a pill or a lifted row: `bg-warning-fill`). `--warning` text is the world's ink. The done and now marks (`text-done-mark`, `text-now-mark`) are green and blue in every world, each in its own shade, and Matte draws every state from one set: a green check done, a blue half disc working, a yellow triangle needs you, a red cross failed, an empty ring waiting. Matte's triangle is plain yellow with its "!" cut out, no edge. By day that is under 3:1 on white, so it never stands alone: words you can see beside it say what it means. In Matte yellow means something needs you and nothing else: what is under way, a review included, is blue, and a stop the person asked for is grey, never red. In Device a state colour shows only on a mark of 24px or less and, by Nick's pick, on a face's presence dot (green online, yellow away) and on the green check an agent's mark turns into when it is done, up to 48px; `test:materials` knows both by name. Exceptions, and only these: code diff counts (`+276 −23`) keep green and red, a destructive action (Delete, Remove) keeps its danger words because the red names what it does, not a state, and an inline form-field validation error may keep danger text (4.5:1). No world borrows a status or data token from Press or another world unless this file says it is deliberately identical; `npm run test:tokens --prefix gallery` enforces it.

## Rack yellow

Yellow leads in Rack. `#ffc933` fills the one primary action on a screen and a switch that is on. Never text, never a link, never data: a single series of counts is blue tiles, a line stays ink, and a track's clips keep the track's hue. The chosen place in a row of choices takes a tile hue of its own, never yellow or red.

## Rack tiles

Rack shows what you made, and work under way, as plain full-strength square tiles (`motion/tiles.tsx`, `--tile-*`). A bigger tile means more. A tile at work comes apart into four that change places, and a finished one is a single square. They move in hard steps and stand still with reduced motion. Each hue has three shades, so neighbours need no line between them. Shapes belong to agents alone: no other tile carries a mark. The words beside a tile always say the same thing. Every chart, meter, step, status and cover in Rack is drawn this way. Everything else is quiet: light panels on a grey page, darker grey keys, black panels for what the machine says, and no outlines or shadows. Only a box you type in keeps its line, and what floats over the page keeps one 2px edge.

## Avatars (a rule now, built later)

Shape follows the world's radius: round in Depth, Matte and Press; 6px in Device; 0 in Rack and Heat. Fill is the world's data tint picked by a hash of the name, with dark initials; Rack uses a full-strength tile, and a team stands shoulder to shoulder. Matte paints a small swirl in that hue in place of initials: bright, fine grained, with nothing dark in it. A photo comes first. Plain draws a person as grey initials with no disc and no colour, a photo square, and a stack side by side. An agent keeps its glyph. A presence dot only when presence is real.

## Crew family

The full anatomy is in `taste/anatomies.md` (Crew, Approval). Sort by urgency. The one that needs you comes first, with no fill, its question and actions inline. Others are quiet rows with an icon for status. Name in ink, role in grey.

## Matte and shadcn

A card that is one job fills as its work goes on (`CardProgress`), and the words under its name carry the number. A bar stays in a table row, a dialog, a card with two jobs and anything that is not a card.

A Matte list screen (Projects, Settings, Team, Activity) is white in the grey frame, with no box round the list and no lines between its rows. Its title and any large number grow with the space they are in, from three tokens: `--matte-title-size`, `--matte-figure-size` and `--matte-figure-lg-size`. Matte's titles step down in three sizes: 36px for a page, 24px (`text-h2`) for a form's one headline, 18px (`--matte-section-size`) for a dialog and for a section inside a form. A grey line under a headline stays only if it says something the headline and the fields do not; under a page's title it is `--fg-quiet`, one step lighter than `--fg-muted` and only on paper. A Matte table has no lines between rows and its secondary words are grey; a sort made by hand walks the rows to their new places. A condition is one white bar whose fields have no edges. What a person wrote to an agent stands on `--surface-3`, never on ink. The ring on a chosen card is one ring that travels. An agent's steps stand open while it works and fold to one line when it asks, ends or is stopped.

Matte paints its own page, a pale grey ground under the white, and a buyer's `--background` wins over it.

Ink primary, blue only for focus and links. In a shadcn project Matte reads `--background`, `--foreground`, `--card`, `--primary`, `--ring` and `--radius` first.

## Never, unless Nick asks

- Gradient washes behind content (aurora, blobs, colour fields), gradient text, emoji markers, accent rails on cards, repeated uppercase mono eyebrows, arrow suffixes on every link, off-scale sizes, radii or weights, idle motion, opacity-faded text at rest, or borrowing another world's materials. Any world may use a dial or a throw, drawn in its own materials.
