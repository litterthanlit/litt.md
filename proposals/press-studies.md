# Press is the studies

Written 2026-11-30 for Nick, as an evolve proposal (`skills/litt-md/workflows/evolve.md`), the way `proposals/flat-studies.md` was for Flat. Nothing in the rules, the tokens or the components changes until you say yes. This page says what the Press studies showed, which rules would change and why, what stays open for you, and how the work would run.

## Where this came from

On 2026-11-29 the 23 studies of `litterthanlit/components` were redesigned in Press, the same way Flat's were: from the product pattern under each one, with the hardware and the music thrown away, for the app a team works in (a workspace, its projects, deploys, keys and agents). You asked for more agentic parts, then a lighter sunken material, and the wall grew to 40: 34 studies and six agentic screens.

The evidence, in this folder:

- `press-studies/studies.html`, the whole wall in one file (Press v2), the six screens first. Open it in a browser. It is also the private artifact "Press Studies v2" on claude.ai; v1, before the tray change, is "Press Studies".
- `press-studies/wall-light.jpg` and `press-studies/wall-dark.jpg`, the wall at rest.
- `press-studies/studies/*.js`, one file per study, and `press-studies/shell.html` and `build.py`, which put them together (`python3 build.py` writes `studies.html`). These are the working spec.
- `press-studies/tray-options.html`, the sheet where you picked the sunken material (option D).
- `taste/journal.md`, the entries of 2026-11-29 and 2026-11-30.

The steps on the way:

1. The first wall landed: "that's very good!" You asked for Hold to confirm to deploy ("hold to deploy it should be"), for delete to be typed ("delete should be type"), for the knob to be an agent's settings ("knobs should be agentic too"), and for more agent parts built on Agent shapes ("agent shapes is interesting, build on that and do more agentic stuff"; "agent run is also dope").
2. The four agents of Agent team were told apart by hue. You said "no not with color, with shapes or a different way", and each became its own object: Planner stacked bars, Researcher one cap gliding, Coder offset bricks, Reviewer a grid that presses flush as it checks.
3. Context window was a grid filling up. You said "nah not good, more detail and feels too predictable", then "let's make context easier to read". It became a relief map where depth is age, in three labelled bands (Now raised, Earlier flush, Fading cut in), every name whole.
4. The inbox's coloured initials: "something feels off". They became each agent's small shape.
5. The light-mode trays: "is it me or this grayish outline dont looke that good … it looks a bit draining … on darkmode looks fine". Then "cool gray is good, but what if it was less opacity? … idk if it breaks rules. or it doesnt make sense to have a tray everywhere", and "let's do D".
6. v2 landed ("ok that's better!"), and six more agent studies followed: Run timeline, Agent states, Subagents, Checkpoints, Review changes and Run budget.
7. You showed affectUI's Agent Run / Handoffs screen: "this is what I mean by agentic components. I dont want to copy it but just go in that direction overall", then "yes add those 6 in press please". Six screens followed, each a whole working view for one job, with every state designed: Run handoffs (depth is possession), Orchestration (depth is now), Inbox (whose move it is), Memory (who said so), Permissions (the decision) and Schedules (tense).

## Press, in one paragraph

Press is the app a team works in, lit from above. Depth says what a thing does before you touch it: what you press stands up and catches the light with no outline round it, what you type into is cut in, what floats is glass, and a dip appears only where you choose one of several or where something fills toward a limit. Everything else sits flat on the card. One Blue 4 fill per view, on the primary action. Helvetica Neue, nothing above 18px. Things have weight: a set settles from above with one small landing, everything else moves without bounce, a press shrinks to 0.98 and its cast tightens. In the agent parts, depth carries meaning: age in Context window, tense in Run timeline, your decision in Review changes, the size of a change in Checkpoints.

## What changes in the rules

### R3, the depth ladder: a dip only where it means something

Add one sentence to R3 (`SKILL.md`, `taste/profile.md`) and the tray and slot entries of `system/material.md`:

> A tray is for a choice (pick one of several) and a slot is for something that fills toward a limit. Never put data, a list, a row of items or a chart in a tray or a slot: they sit on the surface, a picked one raised, rows parted by hairlines, a chart's bars on a baseline.

Why: the studies showed the tray drawn round everything (an inbox's waiting rows, a plan's steps, a chart's bars each in its own slot), and the page went grey. A usage chart's bar has no maximum, so a slot under it says something false. Read narrowly, R3 already says this; the sentence makes it checkable.

### The light tray and slot: lit from above, no ring, cool

Change Press's light `--tray`, `--tray-shade`, `--slot`, `--slot-shade`, `--slot-fill` and `--slot-fill-shade` in `assets/tokens.css` to option D's recipe (the values are in `press-studies/shell.html`'s `:root`):

- **No ring.** Today a light tray draws a dark 1px ring all round, so on white it reads as a pencil outline, not a dip. R2 already says a cut thing catches the light on its lower wall: the new shade is on the top wall only, with a white lip on the lower wall.
- **Lighter.** About two thirds of today's strength, so a dip still reads on a phone in daylight without the grey taking over.
- **Cool.** A slate-leaning grey instead of the stone, so a dip sits with the blue of the accent and the data instead of muddying it (warm grey under blue was most of the "draining").
- **Dark is unchanged.** Its ring is a faint light lip, which already reads as light catching an edge.

The forced-colors column of material.md does not change.

### Agents are told apart by shape

Add to "Press, the instrument" in `taste/litt-principles.md`:

> **An agent is its shape.** In Press an agent, or any actor in a product's own UI, is told apart by its glyph (Planner's bars, Researcher's cap, Coder's bricks, Reviewer's grid), drawn in the ink, never by a hue or a coloured initial. Colour stays for data (R7).

R7 allows a data hue for an identity; this narrows it in Press, on your words.

### Depth carries the meaning in an agent part

Add to the same section:

> **Depth means one thing per part, and the part says what.** Context window: age. Run timeline: tense (done pressed flat, now raised, to come an outline). Review changes: your decision (waiting raised, accepted flush, rejected cut in). Checkpoints: lines added raised, lines removed cut in. A new agent part picks the one thing its depth means before anything else.

This is what made the agent studies feel native to Press rather than a chart with shadows.

### Gallery demos keep going after a hand

Flat's v1.22 lets a gallery demo run by itself until a hand arrives. The Press studies add: after a hand, the demo doesn't freeze; the person can keep it going by hand (Next turn, Next step, Run again). A shipped component still never moves on its own (R4).

## What doesn't change

The block and its press, the cut, the glass, the light, Blue 4 once per view, Helvetica Neue and R8's 18px ceiling, the motion tiers and Press's settle, and every dark value.

## Open, for you

| # | Question | Recommendation |
|---|---|---|
| Q-A | Cool grey only in what is sunken, or Press's neutrals cooled a little everywhere? | **Sunken only, for now.** The stone page and the cool dip read as light and shadow. If the page then feels warm beside it, cool the neutrals as a second step. |
| Q-B | Dark: sunk rows (Checkpoints' "would be undone", Context's Fading) are faint at tile size. Deepen dark's cut and slot? | **A step deeper, on the canvas** before tokens change, since dark is the theme you said already works. |
| Q-C | Type to confirm shows a small check beside "Matches". Words only? | **Keep the check.** It sits beside its word, so the state is still said in words (R5). |
| Q-D | Coder's settings has Effort and Budget dials. Autonomy (Ask every step, Ask for risky steps, Run on its own) was dropped because three settings make a thin dial. Bring it back as a three-way tray under the dials? | **Yes, as a tray.** It is a choice of three. |
| Q-E | Which studies become gallery parts first? | **The agent family:** Agent shapes and Agent states (the glyph and its poses), then Context window, Run timeline, Review changes and Agent inbox. Hold to deploy and Type to confirm replace today's Hold confirm demo in Press. |
| Q-F | The six screens: blocks in `gallery/src/blocks/` (whole screens built from parts, installed as `registry:block`), in Press first, then each world in its own grammar? | **Yes, Press first**, starting with Run handoffs and Inbox, then the same screen in Rack, whose tracks and clips already suit agent work. |

## How the work would run, after a yes

1. **Rules and tokens** (a `taste:` commit): the R3 sentence, the light tray and slot tokens with a `litt` changelog line, the two Press principles, the journal statuses moved to the new version. `check.mjs`, `lint:litt`, `test:corners` and `test:forced-colors` must stay green.
2. **Press parts:** a pass over the gallery's Press bodies for trays and slots that hold no choice and no limit (the same pass the studies had), with a screenshot of each page before and after.
3. **The agent family:** Agent shapes as a shared glyph (`worlds: ["press"]` first), then the parts in Q-E, each from its study, its tile on Press's wall and its page in `#press/<id>`, newest first in `SET.press`.
