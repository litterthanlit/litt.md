# litt.md

**Technical precision, lit from above.** A design language and shadcn component registry for React and Tailwind CSS v4 across six worlds: **Press**, **Flat**, **Device**, **Plain**, **Rack**, and **Heat**.

- **Live gallery:** https://littmd.vercel.app
- **Registry index:** https://littmd.vercel.app/r/registry.json
- **Agent docs:** https://littmd.vercel.app/llms.txt
- **Changelog:** https://littmd.vercel.app/changelog.md

## Components vs. the skill

This repository ships two separate things:

1. **Installable components (shadcn registry)** — React + Tailwind CSS v4 components installed into your project under `components/litt` and `lib/litt` with `litt-` prefixed tokens so nothing collides with your existing styles.
2. **The design language skill (`skills/litt-md`)** — Design rules, taste principles, tokens (`skills/litt-md/assets/tokens.css`), and design linter (`skills/litt-md/scripts/lint-litt.mjs`) for coding agents.

## Quick start: install a component

In any React + Tailwind CSS v4 project with `components.json` configured:

```bash
npx shadcn@latest add https://littmd.vercel.app/r/button.json
```

Or add the `@litt` registry to `components.json` once:

```json
{
  "registries": {
    "@litt": "https://littmd.vercel.app/r/{name}.json"
  }
}
```

Then install by short name (or install a single world's body, e.g. `r/flat/button.json` or `r/device/button.json`):

```bash
npx shadcn@latest add @litt/button
```

```tsx
import { Button } from "@/components/litt/button";

export function Example() {
  return (
    <Button variant="primary" onClick={() => console.log("Saved")}>
      Save changes
    </Button>
  );
}
```

## Install the design language skill

For Claude Code:

```bash
claude plugin marketplace add litterthanlit/litt.md
claude plugin install litt-md@litt
```

## Local development

Requires Node.js `>= 20`.

```bash
# Install gallery dependencies
npm ci --prefix gallery

# Run the local gallery
npm run dev --prefix gallery

# Run full verification (tokens, docs, registry, consumer TS & import checks, lint, invariants)
npm run verify --prefix gallery

# Build production bundle
npm run build --prefix gallery
```

Run `npm run test:runtime --prefix gallery` to check rewind, merge cancellation and cart updates against a simulated store. This uses Playwright and Chromium. Set `A11Y_TOOLS` to the project containing Playwright if installed separately, and `CHROMIUM_PATH` to use a system browser.

To verify fresh Vite and Next.js consumer installs end to end (requires Playwright + Chromium):

```bash
npm run test:registry --prefix gallery -- --app both --items button,form,inspector-demo --scenarios each
```

## Gallery CI

Code PRs generate the gallery once, then run registry checks, source verification and the production build in parallel on a single runner. Every code run checks runtime regressions and the homepage.

- **Focused changes** get accessibility, reduced motion, phone reflow and touch checks across all six worlds and on affected pages. Selection follows TypeScript imports back to consuming components, blocks and pages. It also reads the components documented on each page.
- **Shared or uncertain changes** get the full suite. This includes tokens, CSS, routing, scripts, dependencies, workflow changes, deleted or unmapped sources, unavailable diffs and selections over 48 routes. The changelog and registry lock can accompany a focused change.
- **Documentation only** runs skill checks and repository invariants on PRs. Changes confined to the root README, LICENSE, proposals, evals or the skill’s taste directory skip the push workflow.

### Before merging

Marking a draft ready for review triggers a full run for that revision. To keep full checks on subsequent commits, apply the `full-ci` label. You can also select a branch under **Actions → Gallery → Run workflow**. The workflow handles merge queue events and runs in full on code pushes to `main`.

A targeted result covers the selected pages only. Dynamic dependencies can escape static selection. Check that the latest revision passed the full run before merging. The workflow itself cannot enforce a merge rule. On a protected branch require both `check` and `Gallery coverage` and use a merge queue where available. GitHub treats skipped jobs as passing, so those checks alone cannot force a targeted PR through the full suite.

### Timing and coverage

All 19 browser jobs share one build and one snapshot of page weights. The coverage job verifies that the accessibility and reduced-motion shards each reported every route exactly once. Successful full pushes to `main` cache the average of each old and new duration for the next run. New pages start at the median. Cache misses use the checked-in `gallery/scripts/page-costs.json`. Artifacts expire after one day, so rerun the whole workflow if they have expired.

From the repo root, run `npm run test:ci --prefix gallery` to exercise selection, coverage and timing checks locally. With an authenticated GitHub CLI, `node gallery/scripts/ci-audit.mjs 150` reports median and 95th percentile timings for successful first attempts, separating legacy runs from the current workflow. It also counts failures and cancellations. Runner-minutes round each job up and estimate usage only. After five comparable runs the report warns if the median exceeds 20 seconds for docs, three minutes for targeted PRs or seven minutes for full runs.
