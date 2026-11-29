# 026. Flat is the Flat studies

Status: IN PROGRESS (phases 1–3 landed; waiting on Nick's pick for Flat's 7 older non-study parts, 2026-11-28).

## Nick's words

2026-11-23, on the Flat studies page (a claude.ai artifact, 23 studies after the components repo, redesigned in Flat):
"the flat studies should be the new flat, and rebuild everything from there". Asked which of the studies' rules replace
Flat's, Nick picked all four: bigger type, self-running demos, a snappier press, and the studies' gallery. Asked how far
the parts go: "add new ones, remove old. we're going to rebuild over next PR's". One PR per phase, off `main`.

## What already agrees

The studies' values were Flat's already: the ground and paper in both themes, the ink as the one accent, the Candy hues
on data only, the sunset ramp, the radii (16, 28, pill), Geist, the expressive spring (350ms, bounce 0.28), paper with
no edge and nothing cast, and paper turning to the bubble when set on paper. PR #171 put the wall's tiles on the ground.

## Phase 1. The rules and the tokens (this PR)

- [x] Journal: four entries dated 2026-11-23. Profile v1.22: the Type and Motion decisions, R4, R8 and the changelog;
      `litt-principles.md`, `material.md`, SKILL.md and `gen-llms.mjs` follow.
- [x] Flat's block in `tokens.css`: body and reading 15px, small 14, h2 to h4 16, display and h1 34px, the in-card
      figure 28px (`--type-figure-size`) and the large standalone figure 48px (`--type-figure-lg-size`);
      the page title and figures at the label weight through `--type-display-weight`, `--type-h1-weight` and
      `--type-figure-weight` (the title weight in `:root`); `--press-scale` 0.96.
- [x] `check.mjs` check 6: the three weight tokens are the title weight in `:root` and may be the label weight only in
      Flat's block.
- [x] Flat's button shrinks to `--press-scale` when pressed.
- [x] `gallery/CHANGELOG.md`: `litt` and every world's `litt`, `base-styles`, `button`, `flat-button`.

Not taken: the studies' 75ms press and 250ms glide. A press rides the instant tier (100ms), the smallest litt has, and
the responsive spring (200ms visual) reads as the studies' 250ms ease-out glide.

## Phase 2. The studies' gallery

- [x] A Flat tile: its stage on the ground (#171), its name and its line under it, left-aligned. The line is the page's
      lede in Flat's words (`lineIn`), cut to one line, so no new field was needed; a page can still get a shorter one
      with `ledeByWorld.flat`. The List's shared lede said "raised"; it is now true of every body.
- [x] A Flat tile is never held still (`StillMotion` is off for it), so a demo that runs by itself runs. The demos that
      run themselves until a hand arrives come with the parts, in phase 3 (a gallery hook, never in a shipped part).
- [x] The viewer (`flat-viewer.tsx`): a Flat tile's ground or its expand button opens the component alone on the ground,
      growing out of the tile from 0.9 on the expressive spring; Close on the left, the name centred, Previous and Next
      on the right stepping through the whole view; its line and Open page under it; Esc and Close return focus to the
      tile. Only `#flat/components` has it; the overview keeps its mosaic.
- [ ] Deep links to an open component (`#flat/components/<id>`) are left out: the hash is the route, and a third part
      would touch `worldOfHash`, `canonical`, `routes.mjs` and `index.html`'s copy. Worth its own small PR if wanted.
- [x] `test:a11y`, `test:motion`, `test:targets`, `test:reflow`, `test:text-zoom`, `test:gaps`, `test:corners`,
      `test:wall` and `test:words` (Flat) on `#flat/components`.

## Phase 3. The 23 studies, the cut and the wall (2026-11-27 – 2026-11-28)

- [x] `gallery/src/gallery/self-run.tsx`: `useSelfRun(step, { every, first })`, `SelfRunProvider`, `ghostMove` and
      `ghostLeave`. Only Flat's wall tiles (`wall-tile.tsx`, paused while `flat-viewer.tsx` is open) and Flat's viewer
      mount the provider, so the overview, a part's own page and every other world never run. Timers start on viewport
      entry and stop off-screen, in a hidden tab, under reduced motion, or on `data-hold-self-run`; the first trusted
      pointer press, key or focus inside the demo stops it for good, and live regions stay quiet while it runs.
- [x] **All 23 studies in `SET.flat` in the studies page's order**, each running itself on Flat's wall until a hand
      arrives:
      - **7 new Flat components**: `GradientKeys` (WebGL long exposure), `DitherCards` (WebGL 3-tone dithered creatures),
        `AgentShapes` (8 animated phases), `Ticker`, `Fader` (motorized mix automation + 0 dB catch), `Knob` (detented
        presets that glide), `VuMeter` (VU ballistics + peak hold).
      - **3 Flat bodies aligned to their studies**: `CopyButton` (pill + ink circle + drawing check, no scramble),
        `StepSequencer` (soft squares on paper, 4 lanes, lane data hues on fire), `TapeProgress` (Flat archive export
        after `Tape Reels`).
      - **13 existing studies wired with self-running tiles & study alignment**: `Switch`, `CodeInput` (centered
        Check your email layout), `Segmented`, `Stat` (with `Today / This week / All time` switcher), `CommandMenu`
        (types searches with Flat's bubble highlight), `AgentStatus`, `AssistantStatus`, `WorkingLoader`, `AgentRun`,
        `SpotlightCard` and `MagneticButton` (ghost pointer), `ToastStack` (`arrive`), `HoldConfirm` (`rehearse`).
- [x] **The wall is the landing page and Flat's home** (`studies-wall.tsx`, Nick 2026-11-28): `#systems` opens with the
      `Flat` header and the 23-study wall (`340px+` 3-col grid, `280px`/`260px` stages with `FitRoom`, opening into
      `flat-viewer.tsx`), followed by *"Six worlds, one set of parts"*. `#flat` renders `FlatStudiesHome` (player hidden
      for now).
- [x] **The cut** (2026-11-27, Nick: "Studies + a small base"): 70 shared parts left Flat (`worlds` without `"flat"` in
      each page's meta) and stay in the other five worlds; the 2026-11-27 release removes their `flat-<part>` items.
      Kept: the 23 studies, the 12-part base kit (Button, Input, Checkbox, Select, Tabs, Card, Dialog, Menu, Toast,
      Tooltip, Icons, Kbd), and, for a later pass, Flat's own seven (Poll, Streak, Kudos, Reaction bar, Goal ring,
      Reading progress, Context budget; Nick: keep them for now). A bare address opens a part in its first world when
      Flat does not hold it (`canonical` in `route.ts`: `#slider` opens `#press/slider`).

### Left open for later

- [ ] **STOP before removing anything**: Nick's pick on which of Flat's 7 older non-study parts (`Poll`, `Streak`,
      `Kudos`, `Reaction bar`, `Goal ring`, `Reading progress`, `Context budget`) stay or leave `#flat/components`.
- [ ] Cleanup of unused `src/worlds/flat/` bodies from the 70 cut parts once their `byWorld` wiring is retired.
- [ ] Deep links to an open component in `flat-viewer.tsx` (`#flat/components/<id>`), if wanted.
