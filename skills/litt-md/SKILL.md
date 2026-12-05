---
name: litt-md
description: Nick's design language and taste for web and product UI, motion, and interaction across six worlds (Press, Flat, Device, Plain, Rack, Heat). Use when designing, building, restyling, or reviewing components, pages, screenshots, or design tokens.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/extract-styles.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/check.mjs*)
---

# litt.md

**Technical precision, lit from above.** Calm structure (8px grid, 1px hairlines, one world typeface in three weights by role, monochrome chrome) where material, light, and restrained motion carry the identity. Token values live only in `assets/tokens.css`.

Skill directory: `${CLAUDE_SKILL_DIR}`. Paths below are relative to it.

## Precedence

1. Nick's explicit words in this session.
2. An existing project design system (map rules onto it).
3. This skill and its world grammar (`taste/litt-principles.md`).

## Modes — read only what the task needs

| Task | Mode | Read / run |
|---|---|---|
| Build or restyle UI / world body | **build** | `taste/litt-principles.md`, `workflows/build.md`, `assets/tokens.css` |
| Review screenshot, URL, or code | **critique** | `taste/litt-principles.md` |
| Score app code with script | **check** | `scripts/litt-check.mjs` |

## Judgment summary (R1–R10)

- **R1 Precise instruments:** Zero ornament. Every state (default, hover, pressed, focus, disabled, empty, loading, error) is intentional. Native semantics and ARIA always beat clickable divs.
- **R2 Top light:** Highlights catch top edges (`--highlight`) on raised parts and lower lips on cut trays; glow/grain/gradients never animate. Light and dark are both first-class.
- **R3 Depth ladder:** Four tiers — sunken (`--tray`/`--cut`/`--slot`), flat (hairline), raised (`--block`/`--key`/`--plate`), floating (glass + zero-offset glow). Worlds reinterpret depths authentically.
- **R4 Hand wins:** Instant (100ms `--ease-out`), responsive spring (200ms bounce 0), expressive spring (350ms bounce 0.12; Flat 0.28, at most one per view), exits 0.75× no bounce. Animate transform/opacity (and instant color). Reduced motion stills movement at once.
- **R5 Words, not dots:** States are explicit words (`Healthy`/`Stalled`/`Ready`/`Failed`), sentence case, never color, dot, or position alone.
- **R6 One accent as light:** At most one accent fill per view (primary action or main switch). Elsewhere accent is only light (focus ring / links), OKLab ≥ 0.12 from data hues.
- **R7 Data hues:** Five ordered hues (`blue`, `amber`, `teal`, `violet`, `rose`) with `-text` and `-tint` carry data only, never chrome.
- **R8 Weight & type rank:** Text 400 (`--weight`), titles/controls 500 (`--weight-title`), 12px labels 600 (`--weight-label`). Tabular figures for numbers; `--font-mono` only for code/terminal/diff lines.
- **R9 Scale discipline:** 8px grid (4px inside controls), controls 32/44/56, 44px touch targets (`litt-target relative`), radii strict to world scale.
- **R10 Easy, then felt:** Task succeeds in a 2-second scan with zero explanatory copy; feeling comes purely from the world's own materials and restraint.

## Never, unless Nick asks

- Purple/decorative gradients, gradient text, emoji markers, accent rails on cards, repeated uppercase mono eyebrows, arrow suffixes on every link, off-scale sizes/radii/weights, unprompted idle motion, or borrowing another world's buzzwords or materials.
