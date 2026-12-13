# Workflow: build

Follow **plan -> generic-default check -> build -> self-critique**.

1. **Precedence:** Nick's session instructions win, then an existing project's system (mapped onto matter rules), then `taste/matter-principles.md`.
2. **Choose the right target:**
   - **External React + Tailwind v4 app on disk:** install components from `@matter/<item>` (`npx shadcn@latest add @matter/<item>` or `https://matterui.dev/r/<item>.json`) before writing custom markup; use `matter-` prefixed utilities (`bg-matter-surface-1`, `rounded-matter-control`, `--matter-dur-instant`).
   - **This gallery (`gallery/src/`):** read `assets/tokens.css`, compose existing `@/components/*` where applicable, use plain utilities (`bg-surface-1`, `border-line`, `rounded-control`, `rounded-surface`), and isolate per-world bodies in `gallery/src/worlds/<world>/<part>.tsx` via `byWorld(useMaterial(), ...)`.
   - **Standalone code/CSS:** use variables from `assets/tokens.css` and primitives (`.matter-glass`, `.matter-raised`, `.matter-paper`).
3. **Pre-build plan (5 lines):** World (`press|flat|device|plain|rack|heat`), layout/depth structure, single accent action, motion tier (or stillness in Plain), and one subject-specific craft detail.
4. **Reject generic AI defaults:** no decorative gradients, no emoji bullets, no card accent rails, no repeated uppercase mono eyebrows, no arrow-on-every-link, no off-scale weights/radii/hex, and zero borrowed world idioms.
5. **Self-critique & verify:** remove at least one unnecessary element; verify keyboard/ARIA, mobile (320px/390px), light/dark, and reduced motion; run `npm run verify --prefix gallery && npm run build --prefix gallery` in repo builds.
