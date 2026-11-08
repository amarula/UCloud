# Material Symbols icon set

Generated, flag-scoped icon namespace used by `Icon` when the M3 theme is active (the default).

## Adding or changing an icon

1. Add an entry to `mapping.json` (`"<legacy IconName>": "<material stem>"`). Stems are file names from
   `@material-symbols/svg-400/outlined` (without `.svg`).
2. Run `npm run refresh-icons-m3` from `frontend-web/webclient`.
3. Commit `mapping.json`, `svg/`, `symbols.json` and `index.tsx`.

`refresh-icons-m3` vendors only the mapped SVGs, regenerates the module with the `m3` prefix and runs
`scripts/check-icon-map.js`.

## Contract

- `IconName` and server/persisted icon names remain the legacy names. This module is an internal rendering
  variant; never send `m3*` names to the backend.
- `Icon` falls back to the legacy SVG for unmapped names, excluded names, icons that request `color2`, and
  `noDefaultFill`/stroke icons.
- Excluded icons are artwork, file/folder icons and stroke-only glyphs (`mapping.json.exclude`).

## Licensing

Material Symbols are licensed under Apache-2.0; see `LICENSE` and `NOTICE.md`.
