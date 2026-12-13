# Matter UI repo notes

`Matter UI` holds Nick's design language (`skills/matter-ui/`) and its React/Tailwind v4 gallery (`gallery/`). Note there is no root `package.json`: always pass `--prefix gallery`.

## Source of truth & invariants

- `skills/matter-ui/assets/tokens.css` and `tailwind.css` are the sole token sources (`predev`, `prebuild`, `verify` sync them into `gallery/src/styles/`). Never edit synced/generated copies under `gallery/src/styles/`, `gallery/src/generated/`, or `gallery/public/r/`.
- Document component props with JSDoc inside `gallery/src/components/<part>.tsx`.
- Shared components use a single contract (`gallery/src/components/<part>.tsx`) wired to per-world bodies (`gallery/src/worlds/<world>/<part>.tsx`) via `byWorld(useMaterial(), ...)`. World-only components declare `meta.worlds`. Every world body root carries `data-body="<world>"`.
- Whenever you add a component or modify a registry item / world body, add a dated bullet in `gallery/CHANGELOG.md` (newer than existing dates) naming every affected item (including `<world>-<part>`), then run `npm run verify --prefix gallery` to update `gallery/registry.lock.json`.
- When adding a new component, prepend its `id` to `SET.<world>` in `gallery/src/gallery/play-object/takes.ts` (under Flat, insert at its studies order) and give its `meta` a low `order` so Nick can inspect it at the top.

## Rules & checks

- Read `skills/matter-ui/SKILL.md` before building, restyling, or reviewing visual components.
- Refer to Nick by name or "you"; never use gendered pronouns.
- Never push directly to `main` or modify plugin root layout (verified by `test:invariants`).
- Run before finishing:
  `npm run verify --prefix gallery && npm run build --prefix gallery`
  (`node skills/matter-ui/scripts/check.mjs` whenever `skills/` or `assets/tokens.css` changes).
