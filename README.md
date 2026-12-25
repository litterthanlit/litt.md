# <img src="gallery/public/matter-ui-mark.svg" width="32" height="32" alt=""> Matter UI

**Technical precision, lit from above.** A design language and shadcn component registry for React and Tailwind CSS v4 across seven worlds: **Press**, **Flat**, **Device**, **Plain**, **Rack**, **Heat**, and **Matte** (the default).

- **Live gallery:** https://matterui.dev
- **Registry index:** https://matterui.dev/r/registry.json
- **Agent docs:** https://matterui.dev/llms.txt
- **Changelog:** https://matterui.dev/changelog.md

## Components vs. the skill

This repository ships two separate things:

1. **Installable components (shadcn registry)** — React + Tailwind CSS v4 components installed into your project under `components/matter` and `lib/matter` with `matter-` prefixed tokens so nothing collides with your existing styles.
2. **The design language skill (`skills/matter-ui`)** — Design rules, taste principles, tokens (`skills/matter-ui/assets/tokens.css`), and design linter (`skills/matter-ui/scripts/lint-matter.mjs`) for coding agents.

## Quick start: install a component

In any React + Tailwind CSS v4 project with `components.json` configured:

```bash
npx shadcn@latest add https://matterui.dev/r/matte/setup.json    # once per app
npx shadcn@latest add https://matterui.dev/r/matte/button.json   # each part, screen or block
```

Then put `data-material="matte"` on `<html>` (`app/layout.tsx` in Next.js). The setup gives the page Geist, the pale grey ground and dark mode.

An app has one world, and Matte is the one the gallery opens in. Another world's parts are at `r/<world>/`, such as `r/device/button.json`. The items at `r/` itself, such as `r/button.json`, bring every world's body: use those, and only those, in an app that draws more than one world.

Or add the `@matter` registry to `components.json` once:

```json
{
  "registries": {
    "@matter": "https://matterui.dev/r/{name}.json"
  }
}
```

Then install by short name (`@matter/button` is the item with every world's body):

```bash
npx shadcn@latest add @matter/matte/setup @matter/matte/button
```

```tsx
import { Button } from "@/components/matter/button";

export function Example() {
  return (
    <Button variant="primary" onClick={() => console.log("Saved")}>
      Save changes
    </Button>
  );
}
```

## Upgrading an existing install

This rename changes the registry namespace, imports, utility classes and CSS variables. Back up any edited components first.

1. Configure `@matter` as shown above. Reinstall the items you use together, including the corresponding world variants.
2. Update imports to `@/components/matter`, `@/components/matter-blocks` and `@/lib/matter`. Check the generated targets for world-specific files.
3. Update custom styles to match the new names, for example `--matter-fg`, `bg-matter-surface-1` and `rounded-matter-control`. Remove obsolete styles and files after checking for remaining imports.
4. Reinstall the renamed plugin if you use it. Gallery preferences start fresh under the new storage keys.

## Install the design language skill

For Claude Code:

```bash
claude plugin marketplace add litterthanlit/matter-ui
claude plugin install matter-ui@matter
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

To verify fresh Vite and Next.js consumer installs end to end, as CI does (requires Playwright + Chromium; set `PLAYWRIGHT_MODULE` to the playwright package if it isn't found):

```bash
npm run test:registry --prefix gallery -- --app both --scenarios all
```

Add `--items button,form` to install only those parts, and `--help` for the other scenarios. Each part's example and its browser check are in `gallery/scripts/test-registry.smoke.mjs`: change them in the same PR as the part's props.

## Gallery CI

Code PRs generate the gallery once, then run registry checks, source verification and the production build in parallel on a single runner. Every code run checks runtime regressions and the homepage.

- **Focused changes** get accessibility, reduced motion, phone reflow and touch checks across all seven worlds and on affected pages. Selection follows TypeScript imports back to consuming components, blocks and pages. It also reads the components documented on each page.
- **Shared or uncertain changes** get the full suite. This includes tokens, CSS, routing, scripts, dependencies, workflow changes, deleted or unmapped sources, unavailable diffs and selections over 48 routes. The changelog and registry lock can accompany a focused change.
- **Documentation only** runs skill checks and repository invariants on PRs. Changes confined to the root README, LICENSE, proposals, evals or the skill’s taste directory skip the push workflow.

Every code run also has a `Registry install` job. It adds every part to a fresh Vite app and a fresh Next.js app with one `shadcn add`, then type-checks, builds and uses them in Chromium, light and dark. It fails when a part's props or look move and its example does not. On a failure, the screenshots and logs are in the run's `registry-install` artifact.

### Before merging

Marking a draft ready for review triggers a full run for that revision. To keep full checks on subsequent commits, apply the `full-ci` label. You can also select a branch under **Actions → Gallery → Run workflow**. The workflow handles merge queue events and runs in full on code pushes to `main`.

A targeted result covers the selected pages only. Dynamic dependencies can escape static selection. Check that the latest revision passed the full run before merging. The workflow itself cannot enforce a merge rule. On a protected branch require `check`, `Registry install` and `Gallery coverage` and use a merge queue where available. GitHub treats skipped jobs as passing, so those checks alone cannot force a targeted PR through the full suite.

### Timing and coverage

All 25 browser jobs share one build and one snapshot of page weights. The coverage job verifies that the accessibility and reduced-motion shards each reported every route exactly once. `test:shards` checks that the accessibility, reduced-motion and target jobs in the workflow deal every route to exactly one shard. Successful full pushes to `main` cache the average of each old and new duration for the next run. New pages start at the median. Cache misses use the checked-in `gallery/scripts/page-costs.json`. Artifacts expire after one day, so rerun the whole workflow if they have expired.

From the repo root, run `npm run test:ci --prefix gallery` to exercise selection, coverage and timing checks locally. With an authenticated GitHub CLI, `node gallery/scripts/ci-audit.mjs 150` reports median and 95th percentile timings for successful first attempts, separating legacy runs from the current workflow. It also counts failures and cancellations. Runner-minutes round each job up and estimate usage only. After five comparable runs the report warns if the median exceeds 20 seconds for docs, three minutes for targeted PRs or seven minutes for full runs.
