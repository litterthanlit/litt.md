# Handoff to Neon: Press agentic screens

## What we're trying to do

Build **agentic components** for litt.md's **Press** world. These are whole working screens for agent products, where people, agents and tools pass work between them and a person steps in where it matters. The direction comes from affectUI's Agent Run / Handoffs screen (https://www.affectui.com/screens/agent-handoffs). Nick, 2026-11-30: "I dont want to copy it but just go in that direction overall."

They have to feel native to Press, not like a generic admin app with agents in it.

## Where it stands

- **PR:** https://github.com/litterthanlit/litt.md/pull/188 (draft, CI green, not merged). It holds `proposals/press-studies.md`, an evolve proposal with questions Q-A to Q-F, and `proposals/press-studies/`, the wall of 40 studies. `python3 build.py` writes `studies.html`, with one JS file per study in `studies/`. Nick's reactions are in `skills/litt-md/taste/journal.md` (2026-11-29 and 2026-11-30).
- **Live preview:** the "Press Studies v2" artifact on claude.ai.
- **The six screens:** `studies/screen-*.js`, namely handoffs, orchestration, inbox, memory, permissions and schedules. Each is about 1200×680 open, has every state (loading, empty, working, waiting, failed, done), keyboard paths and a phone layout.

## The current problem

Nick's latest note on the six screens: **"feels basic, why?"** The diagnosis Nick hasn't confirmed yet:

1. Every screen uses the same SaaS layout: stats header, list, detail, inspector. Press only shows in small details.
2. There's no hero. The agent glyphs, the most expressive thing we have, shrank to 14px icons.
3. Press has no loud register (14px body, nothing above 18px, monochrome, one Blue 4), so a whole screen reads as grey text.
4. The brief asked for completeness, not a point of view.
5. The material (light, raised blocks, glass) shows in only one or two places per screen.

Proposed fix: fewer columns, and one big idea per screen drawn large. For example, Handoffs as the work passing visibly between large raised agent glyphs, with the ledger secondary. Possibly also a figure size for Press above 18px, as Flat has.

Two questions are still open for Nick:
- Is "basic" about the look, or about the idea?
- May Press get a figure size above 18px?

## What Nick has already taught us (keep all of it)

- Agents are told apart by **shape, never colour**: Planner is stacked bars, Researcher one cap, Coder offset bricks, Reviewer a 3×3 grid (see `studies/agent-team.js`). No coloured initials.
- **Depth means one thing per part**, and the part says what. Context window: age. Run timeline: tense. Review changes: your decision.
- **A tray only for a choice, a slot only for a limit.** Lists, rows and charts sit flat on the card. In light mode, trays are cool and light with no outline (v2).
- Easy to read, every name whole, real content, **not predictable**.
- One Blue 4 fill per view, Helvetica Neue, motion that settles with weight. A demo runs itself until a hand arrives, then the person can keep it going.
- Loved: Agent shapes, Agent run, the "depth is age" context window, Hold to deploy, Type to confirm. Disliked: colour for identity, grey outlines, anything predictable or cramped.

## Rules of the repo

Read `.claude/CLAUDE.md` first. In particular:
- `taste/` changes only through `skills/litt-md/workflows/evolve.md`, in commits prefixed `taste:`.
- Hex values live only in `skills/litt-md/assets/tokens.css`.
- Never push to `main` or merge without Nick.
- Refer to Nick by name or as "you".

Before committing, run `claude plugin validate .` and `node skills/litt-md/scripts/check.mjs`.

## Suggested next step

Ask Nick the two questions above. Then redo one screen, Run handoffs, around a single large Press idea, and show it next to the current version before touching the other five.
