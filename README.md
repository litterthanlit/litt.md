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

Code PRs run verification, a production build, runtime regressions and homepage checks. Accessibility, reduced motion, phone reflow and touch targets run on a sample across all six worlds plus routes matched by changed page files, components, blocks and world overrides. Shared styles and indirect dependencies can affect other pages.

For a broad change, choose **Actions → Gallery → Run workflow** and select the branch to check every page before merging. The full suite also runs on code pushes to `main`, when a PR selects more than 48 routes, or when CI cannot determine the diff. All 19 browser jobs use the same build. GitHub retains it for one day, so rerun all jobs if the artifact has expired.

Changes confined to the root README, LICENSE, proposals, evals or the skill’s taste directory run the skill and invariant checks on PRs and skip the push workflow.
