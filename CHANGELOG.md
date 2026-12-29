# Changelog

## v1.2.0 — 2026-12-29

### Features

- App icon, favicon, and logo assets (D157): application icon from the
  symbol-only source (`build/icon.png`, `build/icon-512.png`,
  `build/icon-256.png`, 6-size `build/icon.ico`, `resources/icon.png` for
  the Linux window icon), 16/32 px favicons, README header lockup
  (`src/renderer/public/logo-header.png`), and a theme-aware logo in the
  About dialog (`logo-light.png` / `logo-dark.png`, Hebrew alt
  "לוגו מיקומית").
- Dark mode (D154, D156): mirrored light/dark palettes with a
  light → dark → system toggle in the action bar, persisted in
  `localStorage` (`mikumit.theme`) and applied before first render with no
  theme flash. Map content, user-chosen colors, and report/PDF output stay
  unthemed deliberately.
- Design tokens (D153): single palette source (`theme/tokens.ts`) exposed
  as `--mk-*` CSS variables and `useAppPalette()`, WCAG-checked contrast
  for both themes (`theme/contrast.test.ts`), no color literals left in
  `main.css`.
- RTL audit (D152): explicit `dir="rtl"` on all portals, logical CSS
  properties, `<bdi>`/Unicode bidi isolation for mixed numbers and paths,
  LTR SVG coordinate math with per-element RTL text, direction-aware tree
  glyphs.

### Accessibility

- WCAG 2.2 AA gates (D155): `eslint-plugin-jsx-a11y` with
  `--max-warnings=0`, `vitest-axe` component tests in both themes (jsdom),
  Electron Playwright axe E2E in real Chromium (14 checks), keyboard
  activation for clickable map entities, `useModalFocus` for custom
  modals, `:focus-visible` rings, reduced-motion support, and
  `MANUAL-A11Y.md`.
- New `test:e2e` script and devDependencies: `@playwright/test`,
  `@axe-core/playwright`, `axe-core`, `vitest-axe`, `jsdom`,
  `eslint-plugin-jsx-a11y`.

### Release assets

- `mikumit-1.2.0-portable.exe`
- `mikumit-1.2.0.AppImage`
- `israel.pmtiles` (~186 MB) — uploaded manually after release creation.

## v1.1.1 — 2026-12-27

### Features

- The empty state can now create a vector map directly ("צור מפה וקטורית"),
  opening the existing vector map dialog (pack → area → confirm), alongside
  the existing "צור מפה ראשית" image upload button.

### Security / hardening

- `packs/index.json` header bounds are now validated with `isValidBounds`
  (finite numbers, latitude ±90, longitude ±180, `north > south`,
  `east > west`) instead of loose `typeof` checks.
- The invalid-map-node remove button in the map tree is edit-gated (hidden
  in use/kiosk mode; the invalid-node row stays visible).
- Main-process external-link handler only opens `http(s)` URLs; all other
  schemes are ignored.
- `isHeaderInfo` is exported and covered by unit tests; `TreePanel` edit
  gating is covered by renderer tests.

### Release assets

- `mikumit-1.1.1-portable.exe`
- `mikumit-1.1.1.AppImage`
- `israel.pmtiles` (~186 MB) — uploaded manually after release creation.

## v1.1.0 — 2026-12-23

### Licensing clarity

- About / Licences dialog (Hebrew) with four sections: MIT application code,
  OpenStreetMap / ODbL 1.0 map attribution, third-party libraries, and the
  local-only user data statement. Reachable from the Info button in the action
  bar in both edit and use modes, and from the empty state.
- "© OpenStreetMap contributors" corner attribution is now a clickable link to
  <https://www.openstreetmap.org/copyright> (opens in the system browser). It
  stays visible in both modes and above vector crop overlays; the same shared
  `AttributionCorner` component is used in the vector map preview dialog.
- README: added "Getting started", "The map", "Adding maps", and "Licensing"
  sections (Hebrew primary + English summary, "The map", and "Licensing").
- Added `LICENSES/ODbL-1.0.txt` (full ODbL 1.0 text) and `LICENSES/README.md`.
- Completed `THIRD_PARTY_NOTICES.md`: MapLibre GL BSD-3, PMTiles BSD-3,
  Protomaps basemaps BSD-3 / CC0 design, Noto Sans OFL 1.1, Heebo OFL 1.1,
  Natural Earth public domain, React/MUI/Electron/Zustand/Emotion/Electron
  Toolkit/stylis MIT, d3-zoom/d3-selection/lucide-react ISC.
- `israel.pmtiles` (~186 MB) is distributed as a separate release asset —
  not bundled inside the exe/AppImage and not committed to git. Users download
  it from the release page and import it via "ייבוא חבילת מפות".

### Features

- Vector map nodes (PMTiles): pack import, bounding-box area picker, vector
  sub-maps, and WebGL2-map fallback notice (M15).
- Map labels using bundled Noto Sans glyph PBFs, with Hebrew label preference
  (M16).

### Release assets

- `mikumit-1.1.0-portable.exe`
- `mikumit-1.1.0.AppImage`
- `israel.pmtiles` (~186 MB) — uploaded manually after release creation.
