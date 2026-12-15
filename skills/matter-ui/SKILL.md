---
name: matter-ui
description: Nick's design language and taste for web and product UI, motion, and interaction across eight worlds (Press, Flat, Device, Plain, Rack, Heat, Quiet, Matte). Use when designing, building, restyling, or reviewing components, pages, screenshots, or design tokens.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/extract-styles.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/check.mjs*)
---

# Matter UI

**Technical precision, lit from above.** Calm structure (8px grid, 1px hairlines, one world typeface in three weights by role, monochrome chrome) where material, light, and restrained motion carry the identity. Token values live only in `assets/tokens.css`.

Skill directory: `${CLAUDE_SKILL_DIR}`. Paths below are relative to it.

## Precedence

1. Nick's explicit words in this session.
2. An existing project design system (map rules onto it).
3. This skill and its world grammar (`taste/matter-principles.md`).

## Modes — read only what the task needs

| Task | Mode | Read / run |
|---|---|---|
| Build or restyle UI / world body | **build** | `taste/matter-principles.md`, `workflows/build.md`, `assets/tokens.css` |
| Review screenshot, URL, or code | **critique** | `taste/matter-principles.md` |
| Score app code with script | **check** | `scripts/matter-check.mjs` |

## Flat decisions

Matter is simplistic and visually gorgeous. Let the surface carry the state: a card that fills as it plays, one track that holds the weeks. Never add a bar, a bubble or a meter just to show it.

Keep the ground neutral. Give standalone cards one soft shadow. Nested groups and ink cards stay matte. Light only the primary and secondary button faces. Use blue by default for a primary button and honor explicit accent choices. Keep dense cards at 16px, allow up to 26px on decision panels, and set decision titles at 21px over a 15px body.

Flat controls compress to 96% in 100ms. Selections glide in about 200ms and can reverse immediately. Centered dialogs open from 98% in about 350ms with zero bounce and close in 150ms. Reserve the expressive overshoot below for occasional celebrations. Reduced motion shows each state immediately.

## Judgment summary (R1–R14)

- **R1 Precise instruments:** Zero ornament. Every state (default, hover, pressed, focus, disabled, empty, loading, error) is intentional. Native semantics and ARIA always beat clickable divs.
- **R2 Top light:** Highlights catch top edges (`--highlight`) on raised parts and lower lips on cut trays; glow/grain/gradients never animate. Under Flat only the primary and secondary buttons catch a shallow top light; under Matte a filled button holds light, an ink or white face lit from above with a hairline ring (`.matter-lit`, `.matter-lit-soft`). Light and dark are both first-class.
- **R3 Depth ladder:** Four tiers — sunken (`--tray`/`--cut`/`--slot`), flat (hairline), raised (`--block`/`--key`/`--plate`), floating (glass + zero-offset glow). Worlds reinterpret depths authentically; Flat lifts a standalone card on one soft shadow and leaves nested surfaces matte; Matte's paper is white on a grey ground, edged by a 0.5px ring of shadow.
- **R4 Hand wins:** Instant (100ms `--ease-out`), responsive spring (200ms bounce 0), expressive spring (350ms bounce 0.12; Flat 0.28, at most one per view), exits 0.75× no bounce. Animate transform/opacity (and instant color). Reduced motion stills movement at once.
- **R5 Words, not dots:** States are explicit words (`Healthy`/`Stalled`/`Ready`/`Failed`), sentence case, never color, dot, or position alone. A dot or a status color may sit beside its word.
- **R6 One accent as light:** At most one accent fill per view (primary action or main switch). Elsewhere accent is only light (focus ring / links), OKLab ≥ 0.12 from data hues.
- **R7 Data hues:** Five ordered hues (`blue`, `amber`, `teal`, `violet`, `rose`) with `-text` and `-tint` carry data only, never chrome. An agent is data: in Flat each agent of a crew keeps one hue (sky, violet, bubblegum, amber) on its avatar, bar, files and context, never on an action, and its paper glows in that hue only while it works (amber while it waits on you).
- **R8 Weight & type rank:** Text 400 (`--weight`), titles/controls 500 (`--weight-title`), 12px labels 600 (`--weight-label`). Tabular figures for numbers; `--font-mono` only for code/terminal/diff lines.
- **R9 Scale discipline:** 8px grid (4px inside controls), controls 32/44/56, 44px touch targets (`matter-target relative`), radii strict to world scale.
- **R10 Easy, then felt:** Task succeeds in a 2-second scan with zero explanatory copy; feeling comes purely from the world's own materials and restraint.
- **R11 One anchor, readable rest:** One figure per part (`text-figure`, 28–32px; whole number in ink, decimal or unit muted) is where a 2-second scan lands. Rows and body stay 13–14px; 12px is for labels and units only. Changes read before → after (`412 → 356 lines`, `Saves $27.75`), never as bare symbols (`+66 −22`, `×2`). Code diffs keep their `+12 −3` counts, the convention every reader of a diff knows.
- **R12 Dim with ink, not opacity:** Dimmed or superseded text switches to `--fg-muted` (≥ 4.5:1) and replaced values strike through. Never fade text at rest below 70% opacity; deeper fades are for disabled controls and enter/exit.
- **R13 Mark the answer once:** At most one tinted row per part, the answer, marked `data-answer` (`--surface-3` in Flat and Press, `--select` in Device, inverted ink in Plain), never behind an error. To group a result, one borderless well per part; hairlines only in worlds that already draw them; never nested bordered boxes.
- **R14 Calm at rest, alive in the hand:** Hand motion is springs, FLIP reorders (transform only), `0fr → 1fr` disclosure morphs (never inside a dragged or held element), blur only on content swaps, and cascades within ~180ms in total. Time motion (a countdown sweep, rolling digits) runs only while data is live and stops when it stops. Plain and reduced motion snap to 0ms. One spark per flagship part, made from its world's material.

## Matte (`matte`) and shadcn projects

Matte is the default world: ink for the primary, blue only for focus and links, white paper on a pale ground held by a 0.5px ring (1px on a low-resolution screen) rather than borders. `--matte-accent` is the ink until `data-accent="blue"` or `"pink"` swaps it, and only the primary key follows. In a shadcn project its block reads `--background`, `--foreground`, `--card`, `--muted-foreground`, `--border`, `--primary`, `--primary-foreground`, `--ring` and `--radius` first and falls back to its own values, so the host's variables win with no extra mapping, and nothing outside the calm block reads them.

## Never, unless Nick asks

- Purple/decorative gradients, gradient text, emoji markers, accent rails on cards, repeated uppercase mono eyebrows, arrow suffixes on every link, off-scale sizes/radii/weights, unprompted idle motion (R14's live time motion is not idle), opacity-faded text at rest, or borrowing another world's buzzwords or materials. Interactions are not materials: any world may use a dial, a ruler or a throw, drawn in its own materials.
