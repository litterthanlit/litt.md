# Workflow: build

Follow **plan -> generic-default check -> build -> self-critique**.

1. **Precedence:** Nick's session instructions win, then an existing project's system (mapped onto matter rules), then `taste/matter-principles.md`.
2. **Choose the right target:**
   - **External React + Tailwind v4 app on disk:** install components from `@matter/<item>` (`npx shadcn@latest add @matter/<item>` or `https://matterui.dev/r/<item>.json`) before writing custom markup; use `matter-` prefixed utilities (`bg-matter-surface-1`, `rounded-matter-control`, `--matter-dur-instant`).
   - **This gallery (`gallery/src/`):** read `assets/tokens.css`, compose existing `@/components/*` where applicable, use plain utilities (`bg-surface-1`, `border-line`, `rounded-control`, `rounded-surface`), and isolate per-world bodies in `gallery/src/worlds/<world>/<part>.tsx` via `byWorld(useMaterial(), ...)`.
   - **Standalone code/CSS:** use variables from `assets/tokens.css` and primitives (`.matter-glass`, `.matter-raised`, `.matter-paper`).
3. **Pre-build plan (5 lines):** World (`matte|press|flat|device|plain|rack|heat`), layout and depth structure, the one accent action, the motion tier (or stillness in Plain), and the one surface that carries the state (the card, the track or the figure). Name it. Add no second detail.
4. **Reject generic AI defaults:** no gradient washes behind content, emoji bullets, card accent rails, repeated uppercase mono eyebrows, arrow-on-every-link, off-scale weights, radii or hex, borrowed world idioms. Apply the Restraint budgets in `SKILL.md`.
5. **Self-critique and verify:** list every element. For each, write what breaks if it goes. Delete every one that breaks nothing. Then run the shipping check in `SKILL.md`: squint, hue count, muted colour, still at rest. Verify keyboard and ARIA, 320px and 390px, light and dark, reduced motion. In repo builds run `npm run verify --prefix gallery && npm run build --prefix gallery`.
