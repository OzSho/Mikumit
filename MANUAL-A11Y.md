# Manual accessibility checklist — Mikumit (מיקומית)

Automated gates (eslint-plugin-jsx-a11y, vitest-axe component tests, Playwright +
axe-core Electron WCAG 2.2 AA scans in light + dark themes) catch only part of
accessibility. This checklist covers what they cannot judge: keyboard flow,
meaningful names, focus visibility/order, screen-reader announcements, and the
packaged Windows app.

Run the automated gates first (see [Automated gates](#automated-gates)), then do
this walk with the **mouse unplugged/ignored**.

## 1. Keyboard walk (do in both LTR and RTL)

The app UI is Hebrew RTL (`<html lang="he" dir="rtl">`). For the LTR walk, set
`document.documentElement.dir = 'ltr'` temporarily in DevTools or run the app
under a test harness that flips `dir`; the goal is to confirm focus order and
layout do not depend on direction. Repeat the whole walk for **both themes**
(light and dark).

For every screen:

1. **Tab / Shift+Tab** — every interactive control is reachable in a logical
   DOM order; nothing is skipped; focus never disappears.
2. **Enter / Space** — activates buttons, toggles switches/checkboxes,
   selects map entities (shelter footprints, groups, zone polygons, stack
   badges), and confirms dialogs.
3. **Escape** — closes dialogs/menus/popovers/custom modal cards and returns
   focus to the control that opened them.
4. **Visible focus** — every focused control has a clearly visible ring
   (`:focus-visible`, `--mk-color-focus-ring`) in light and dark themes.
5. **No keyboard trap** — except inside an open modal (where trapping is
   correct); leaving a modal restores focus to its trigger.

### Screens to walk

- [ ] **Empty state** (`אין עדיין מפה בפרויקט`): Tab through "צור מפה וקטורית",
      "צור מפה ראשית", "אודות ורישיונות". Open the Create-vector-map dialog:
      pack select, import button, preview drag surface, coordinate fields
      (LTR), confirm/cancel; Escape closes and returns focus to the opener.
- [ ] **About dialog** (`אודות ורישיונות`): external links open in the system
      browser (`target="_blank"`), close button returns focus; scrollable
      content reachable by keyboard.
- [ ] **Main map view**: mode toggle (view/edit), map toolbar tools, fit,
      undo/redo, search field, layer switches, filter switches, tree panel
      rows and expand/collapse toggles, shelter types, groups list, uncovered
      groups, map entities (SVG `role="button"` shapes; Tab reaches each,
      Enter/Space selects), stack popover entries, detail panel actions.
- [ ] **Edit mode**: add root / add child / rename / delete map actions,
      save, import/export menus, Add group, type manager dialog, delete
      confirmation modal cards (warning text announced, focus trapped,
      Escape cancels and returns focus).
- [ ] **Shelter form dialog**: all fields labelled; number/date inputs
      reachable; validation messages associated with fields; Save disabled
      until valid; Escape closes/returns focus.
- [ ] **Group form dialog** and **custom polygon shelter dialog**: same.
- [ ] **Assignment dialog**: group/shelter selects, count, time-window
      start/end (LTR), day checkboxes, add/delete window buttons, live
      preview lines announced/readable, Save blocked on peak over-assignment
      with a readable Hebrew error; Escape returns focus.
- [ ] **Reports**: situation report preview dialog (scrollable content is
      focusable; PDF/JSON export buttons; close returns focus). Confirm the
      report iframe has a title and its contents are readable in the preview.
- [ ] **Import flow** (edit mode): import menu items, file/folder error
      dialog, preview dialog with merge/replace radio group, conflicts list,
      apply/cancel buttons; focus returns after close.
- [ ] **Map calibration / measure tools**: click-to-calibrate dialog
      (distance field, preview LTR text, confirm/cancel) and vector-crop
      modal card; Escape cancels and restores focus.
- [ ] **Theme toggle**: ActionsSection button cycles
      בהיר → כהה → לפי המערכת; tooltip/aria-label announce the current state;
      focus remains on the button after each click.
- [ ] **Map coordinates / SVG**: confirm map clicks and drag pan still work
      after Tab navigation; map SVG stays LTR internally (coordinates unaffected
      by RTL); Hebrew SVG labels remain readable in both themes.

## 2. Screen reader walk — NVDA on Windows (packaged `.exe`)

Use the packaged `mikumit-<version>-portable.exe` on Windows 10/11 with NVDA
running (browse mode off for the map application; use focus mode for
controls).

- [ ] **Window title** announces `מיקומית`; page language Hebrew is announced.
- [ ] **Landmarks**: sidebar (`פעולות`, `עץ המפות`, `שכבות`, `סינון מקלטים`,
      `סוגי מקלטים`, `קבוצות`, `קבוצות לא מכוסות`), main region, and
      navigation (`נתיב המפה`) are reachable with landmark navigation.
- [ ] **Mode toggle** announces current mode (`מצב צפיה` / `מצב עריכה`) and
      toggles with Enter/Space.
- [ ] **Map entities**: Tab reaches shelter/group/zone SVG buttons; NVDA
      announces their `aria-label` (e.g. group label + headcount, shelter
      tooltip, zone name, stack badge count). Activating with Enter/Space
      selects/opens as with the mouse.
- [ ] **Dialogs**: role/dialog name announced (titles), focus moves inside,
      Tab stays inside, Escape closes, focus returns to trigger; form labels,
      required/error helper text, and validation alerts are announced.
- [ ] **Progress bar** (`ניצול`) announces its accessible name and value.
- [ ] **Live/status messages**: import/export snackbars and validation
      alerts are announced (MUI Alert `role="alert"`), and the invalid-nodes
      notice modal is announced and focus-managed.
- [ ] **Theme toggle** announces `מצב תצוגה: <current mode>` and the selected
      theme persists after restarting the app.
- [ ] **Vector maps**: error/placeholder text (WebGL unavailable, missing
      pack/image) is announced; attribution link is reachable and has an
      accessible name.

## 3. What is intentionally non-themed or fixed

- Map content (uploaded images, PMTiles vector tiles, MapLibre canvas),
  user-chosen shelter type colors, zone colors, and coverage heat colors are
  not recolored by dark mode; SVG entity shapes get a white halo/outline
  underlay (`pointer-events: none`) so they stay visible on dark maps without
  changing the user's color.
- Report HTML/PDF output stays light-paper in both themes.
- The OpenStreetMap/ODbL attribution corner stays fixed white with dark text
  for legibility over any map.
- Theme preference is a device/viewer preference in `localStorage`
  (`mikumit.theme`), not project data; edit/view mode remains session-only.

## 4. Automated gates — how to run and what they cover

```bash
npm run lint          # eslint --cache . --max-warnings=0 (jsx-a11y at error)
npm test              # Vitest + vitest-axe component tests (jsdom) + theme tests
npm run typecheck
npm run build         # required before E2E
npm run test:e2e      # Playwright Electron + axe-core, light + dark themes
```

- **`eslint-plugin-jsx-a11y`** runs recommended rules plus explicit error-level
  rules (`alt-text`, `aria-props`, `aria-proptypes`, `aria-role`,
  `control-has-associated-label`, `label-has-associated-control`,
  `no-noninteractive-element-interactions`, `click-events-have-key-events`,
  `no-static-element-interactions`, `media-has-caption`, `anchor-is-valid`).
  Note: the plugin has no `button-name` / `label` rules; its equivalents are
  `control-has-associated-label` and `label-has-associated-control` (inputs
  labelled externally via `<label htmlFor>` are ignored by
  `control-has-associated-label` and enforced by `label-has-associated-control`).
- **vitest-axe component tests** run in jsdom. jsdom has no layout/canvas, so
  `color-contrast` is disabled there; measured contrast is covered by
  `src/renderer/src/theme/contrast.test.ts` in both themes. Page-level
  best-practice rules (`region`, `landmark-one-main`, `page-has-heading-one`)
  are excluded for isolated component renders and covered by the E2E scan.
- **Playwright Electron axe tests** launch the built app with isolated temp
  data and scan the real Chromium rendering in both themes using axe-core
  WCAG 2.2 AA tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).
  Because Playwright's Electron context does not support
  `browserContext.newPage` (used internally by `@axe-core/playwright`'s
  `AxeBuilder`), the suite injects `axe-core` directly into the Electron page
  and runs `axe.run(document, ...)` — same rules/tags, no browser download.
  Main-process dialogs/notifications, native OS file pickers, and the
  internal-only WMTS settings dialog are not covered by the public E2E suite.
- Automated checks cannot judge whether labels are meaningful, whether focus
  order makes sense, whether error messages are understandable, or whether
  NVDA reads the packaged app correctly. Use the manual walks above and record
  findings with the build/version tested.
