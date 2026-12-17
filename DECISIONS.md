# DECISIONS.md — append-only decision log

Format: `D### — title` then decision, reason, status.

## D001 — Stack

Electron + electron-vite + React + TypeScript + MUI (RTL) + Zustand +
d3-zoom + lucide-react + Heebo. Status: accepted.

## D002 — Persistence

Single JSON file, atomic writes (temp → rename), `.bak` rotation, one writer.
SQLite deferred until multi-writer or >50k records is a real need.
Status: accepted.

## D003 — Assignment is manual only

No auto-assign, no nearest-shelter magic. Removed from scope to avoid
plausible-but-wrong placements. Status: accepted.

## D004 — Coverage is straight-line only

Circle radius in meters. No routing, no isochrones. Status: accepted.

## D005 — Radius formula

`defaultRadius = alertSeconds * 1.3 * 0.8`. Override clamped to default;
larger input rejected with warning. Status: accepted.

## D006 — Capacity formula

`capacityPeople = floor(areaM2 / m2PerPerson)`; default 0.25 m²/person.
Source may be area or people; the other is derived. Status: accepted.

## D007 — Overcapacity

Warning icon only. Never blocks saving. Status: accepted.

## D008 — Time windows

Minute intervals, per assignment, multiple allowed, wrap-around supported.
Peak via sweep-line; display via 15/30/60-minute buckets. Status: accepted.

## D009 — Maps

Offline image + `pixelsPerMeter`; tree depth ≤ 3 (place → area → building →
detail); unlimited breadth; no rotation. Status: accepted.

## D010 — Independent toggles

Map source (offline/online) and data source (local JSON/remote) are
independent. All 4 combinations supported. Status: accepted.

## D011 — Two modes

`edit` and `use/kiosk`. Status: accepted.

## D012 — Reports

JSON + PDF (`webContents.printToPDF`), per selection, print preview.
Status: accepted.

## D013 — UI language

Hebrew only, RTL, Heebo. Strings externalized so i18n is addable later.
Status: accepted.

## D014 — Import

User chooses merge or replace. Status: accepted.

## D015 — Data location

Next to the original portable exe; fallback to `%APPDATA%` with notice.
Status: accepted.

## D016 — Packaging

electron-builder: Windows `portable`, Linux `AppImage`. `.deb` optional later.
Status: accepted.

## D017 — Agent platform

Reasonix for v1. DSH is the future upgrade path if a custom agent or web UI
is needed. Skill: `electron-best-practices`. Status: accepted.

## D018 — Dependencies

No new dependency without asking. Status: accepted.

## D019 — `types.ts` frozen

Contract file. Changes require a decision here. Status: accepted.

## D020 — Alert time source

Offline: root map node `defaultAlertSeconds`, per-shelter manual override.
Online: `AlertZone` polygons, fallback `settings.fallbackAlertSeconds`.
Status: accepted.

## D021 — M1 dependency additions

Added the approved stack: MUI (`@mui/material`), Zustand, `d3-zoom`,
`lucide-react`, and Heebo via `@fontsource/heebo`. Supporting packages
required by that stack: `@emotion/react`, `@emotion/styled`,
`@emotion/cache`, `stylis`, `stylis-plugin-rtl`, and dev `@types/d3-zoom`.
No i18n framework, no icon package beyond `lucide-react`. Status: accepted.

## D022 — RTL and Heebo wiring

Heebo is bundled offline from `@fontsource/heebo` (weights 400/500/700), not
loaded from a CDN. MUI theme uses `direction: 'rtl'` with an Emotion cache
using `stylis-plugin-rtl`. UI strings are externalized in
`src/renderer/src/i18n/he.ts` without adding an i18n framework.
Status: accepted.

## D023 — App name

User-facing and packaged product name is Mikumit (מיקומית). Packaging uses
`productName: Mikumit`, `executableName: mikumit`, and artifact names
`mikumit-${version}.AppImage` and `mikumit-${version}-portable.exe`.
Status: accepted.

## D024 — Packaging targets

`electron-builder.yml` targets only Linux `AppImage` and Windows `portable`.
Removed unused `snap`, `deb`, mac/`dmg`, NSIS, and placeholder `publish`
sections. `build:linux` runs `npm run build` first so typecheck applies to
both packaging scripts. Windows `.exe` verification is deferred to a real
Windows machine. `appId` remains `com.electron.app` and the main process
`AppUserModelId` was aligned to it. Status: accepted.

## D025 — M1 verification scope

Vitest is introduced in M2 per SPEC build order, so M1 has no `npm test`
script. M1 is proven by `typecheck`, `lint`, `build`, `npm run dev`, and a
running Linux AppImage. Status: accepted.

## D026 — Full-day equal-end time window

`TimeWindow` with `endMinute === startMinute` means a full 24-hour day,
normalized as `[0, 1440)`. Wrap-around applies only when
`endMinute < startMinute`, splitting into `[startMinute, 1440)` and
`[0, endMinute)`. Normalized domain output may use `endMinute: 1440` as the
exclusive midnight boundary; persisted input windows remain `0..1439`.
Status: accepted.

## D027 — Bucket profile uses maximum concurrency

Each 15/30/60-minute bucket in `bucketProfile` stores the maximum active
count at any minute in that half-open bucket, not the average. This keeps
overcapacity visible in the display bar and aligned with the warning
threshold. Status: accepted.

## D028 — Radius override warning and rejection

`resolveRadius` returns the stable warning key `radius.overrideClamped` when
a positive override exceeds the default radius and is clamped. Non-positive,
NaN, or non-finite overrides throw `RangeError` with message
`radius.invalidOverride`. These are keys/errors rather than English UI
strings, so the renderer owns localized warning text. Status: accepted.

## D029 — Capacity resolution edge cases

For `capacitySource: 'area'`, `resolveShelterCapacity` uses
`shelter.areaM2`, then `type.defaultAreaM2`, then `0`; invalid numeric values
normalize to `0`. For `capacitySource: 'people'`, the input
`capacityPeople` is preserved (unless invalid/negative, which normalizes to
`0`) and area is derived for display. Status: accepted.

## D030 — Coverage boundary and uncovered-group semantics

Polygon edges and vertices count as inside (`pointInPolygon` uses a small
boundary tolerance), and radius coverage is inclusive (`distance <=
radiusMeters`). `zoneMetrics` sums assignment counts without capping at
demand, matching SPEC §8. In `uncoveredGroups`, `assignedCovered` is capped
at `headcount`, `unassigned` is the remainder not assigned to any shelter
ID, and `uncoveredHeadcount` is the remainder not assigned to a covering
shelter; only groups with `uncoveredHeadcount > 0` are returned.
Status: accepted.

## D031 — Geometry calibration errors

`pixelsPerMeterFromCalibration` throws `RangeError` with message
`geometry.invalidCalibration` for zero pixel distance, invalid points, or
non-positive/non-finite real distances. `pxToMeters` and `metersToPx` throw
`RangeError` with message `geometry.invalidPixelsPerMeter` for invalid
scales. All px↔m conversion stays solely in `geometry.ts`.
Status: accepted.

## D032 — M2 test runner and typecheck coverage

M2 adds `vitest` as the sole new devDependency, with `"test": "vitest run"`.
`src/shared/**/*` is included in `tsconfig.web.json` so domain code and
tests are covered by `npm run typecheck`. Status: accepted.

## D033 — Adapter interface

`RepositoryAdapter` exposes only `loadAll()`, `saveAll(data)`, and
`getLocation()`. No per-entity save methods; entity operations belong in
the Zustand store (M6) because the single JSON file is rewritten whole.
Status: accepted.

## D034 — Adapter stays Electron-free; data dirs in main

`LocalJsonAdapter` receives `primaryDir` and `fallbackDir` via constructor
and never imports `electron` or calls `app.getPath()`. Main computes dirs
once via `computeDataDirs`: `PORTABLE_EXECUTABLE_DIR` → `dirname(APPIMAGE)`
→ `app.getPath('userData')`; fallback is always `userData`. Status:
accepted.

## D035 — Writable probe and fallback diagnostics

The adapter probes writability of the primary directory by creating and
deleting a temp file. On failure it uses the fallback directory and sets
`DataLocation.isFallback = true` with a technical `reason` (OS error, no
Hebrew). The visible notice UI is deferred. Status: accepted.

## D036 — Save sequence, queue, and backups

`saveAll` runs through an internal promise chain that survives rejected
tasks. Each save writes `<data>.tmp` + fsync, copies the old file to a
backup, renames `.tmp` over `<data>`, then prunes backups to `keepBackups`.
Backup names are `<data>.YYYYMMDD-HHmmss.bak` with `-1`, `-2`, … suffixes
for same-second collisions; pruning sorts by parsed timestamp then numeric
suffix. Status: accepted.

## D037 — Schema version load policy

Missing file → `data: null`. `schemaVersion < SCHEMA_VERSION` → run the
migrations array (empty stub) and set `migrated` only when an entry ran.
`schemaVersion > SCHEMA_VERSION` → refuse to load with an error naming both
the file and supported versions. Status: accepted.

## D038 — Empty project and debounce utility

`createEmptyProject` lives in `src/shared/data` and seeds the 5 built-in
shelter types from SPEC §12; `meta.name` defaults to `'פרויקט חדש'`.
`createDebouncedSave` lives in shared with `schedule`, `flush`, `pending`,
and `dispose`; store integration is deferred to M6. Status: accepted.

## D039 — Sandbox stays false

`BrowserWindow` keeps `sandbox: false` from the electron-vite template.
Context isolation stays on and nodeIntegration stays off. Status: accepted.

## D040 — Backups use copyFile, never rename

Backups are created with `copyFile` rather than renaming the old data file
away, so `<data>` remains valid if the process dies before
`rename(<data>.tmp, <data>)`. Status: accepted.

## D041 — Both data locations unwritable = hard fail on startup

Main catches adapter init / getLocation rejection and shows a native
`dialog.showErrorBox` with a Hebrew title + technical body, then quits.
No toast, no banner, no retry — the full fallback-notice UI is deferred.
Reason: silent unhandled rejection on a broken machine is the worst
possible failure mode; 15-line fix, done now. Status: accepted.
(Numbered D041 because D028 is already used by M2's radius-override entry;
the log is append-only.)

## D042 — M4 shared map/viewport helpers

`fitViewport` computes the image extent through `pxToMeters` from `geometry.ts`;
`scale` is screen pixels per local unit (meters when calibrated) and is clamped
to `[1e-6, 1e6]`. Callers must supply a positive `pixelsPerMeter`; the M4 map
pane will use a display-only `ppxForDisplay = 1` for uncalibrated images.
`localToScreen` / `screenToLocal` use `screen = local * scale + (tx, ty)`; pane
size is validated but does not alter the affine mapping. Tree helpers are
defensive: `buildBreadcrumb` returns `[]` for an unknown node and stops at a
missing parent; `rootOf` throws `map.nodeNotFound` for an unknown id and returns
the topmost reachable node on a missing parent link; cycles are cut via visited
sets. `canAddChild` reports `map.depthLimit` before `map.parentUncalibrated`.
`MapImage.src` validation is strict `maps/<uuid>.<ext>` (`png`/`jpg`/`jpeg`/
`webp`), rejects traversal/absolute paths, and image type detection uses magic
bytes. Status: accepted.

## D043 — Explicit d3-selection dependencies

Added `d3-selection@^3.0.1` and `@types/d3-selection@^3.0.14` as explicit direct
dependencies, matching the versions already installed transitively by
`d3-zoom`. Pre-approved exception to D018. Status: accepted.

## D044 — M4 image storage and renderer delivery

Uploaded images live in `<dataFileDir>/maps/<uuid>.<ext>`; `MapImage.src`
stores the relative path `maps/<uuid>.<ext>` and is resolved against
`dirname(dataFilePath)` at call time. The picked source file is copied in main
and is never modified. Stored extension is derived from magic bytes (PNG,
JPEG → `.jpg`, WebP). IPC map channels are exactly `maps:pickImage`,
`maps:importImage`, and `maps:readImageBytes`; `maps:resolveImagePath` is not an
IPC channel. `maps:readImageBytes` returns a real `Uint8Array` (never base64 or
`file://`); the renderer wraps it in `new Blob([bytes], { type })` +
`URL.createObjectURL`. Main validates string arguments, absolute paths, image
extensions, source file type, and strict relative `src` against traversal.
`deleteImage` exists in main and is unit-tested but is not exposed via IPC and
not called on node deletion; orphan images are a known M4 limitation. M4
mutations (calibration, node create/delete, alert seconds) are not undoable
until M6. Status: accepted.

## D045 — Zustand stores enter at M4

`projectStore` owns `ProjectData` (plus load state, dirty flag, location, save
diagnostics) and is created through `createProjectStore(api, options)` for
DOM-free tests; the singleton uses `window.shelterApi`. `load()` seeds
`createEmptyProject()` in memory when `loadAll()` returns `null` without
dirtying the project. `replaceProject` updates `meta.updatedAt`, bumps a
revision, and schedules the existing 500 ms debounced save; save success clears
`dirty` only if no newer revision arrived in flight, and failures keep `dirty`
with `lastSaveError` so `saveNow()` can retry. `mapStore` holds UI-only state
(`activeNodeId`, `viewport`, in-memory `viewportCache`, discriminated-union
`Tool`, `measurePoints`, `calibratePoints`). `setActiveNode` caches the outgoing
viewport and clears tool/points; same-node set is a no-op. `measure` keeps at
most two points and a third click starts a new measurement; `calibrate` caps at
two points; tool changes/`resetTool` clear point arrays. Status: accepted.

## D046 — Map pane viewport and image rendering

The SVG viewport maps node-local units to screen pixels via
`translate(tx, ty) scale(scale)` and d3-zoom on the `<svg>`. `scale` is screen
px per meter when calibrated; uncalibrated nodes render with a display-only
`ppxForDisplay = 1` (image pixels as local units) without changing
`geometry.ts`. Wheel zoom is always active; drag-pan is allowed when the pan
tool is active or Space is held (Space is ignored in inputs/buttons/links), and
tool clicks after a pan drag are suppressed. MapPane fits new/forward nodes and
calibration changes, and restores `viewportCache[target]` only when navigating
back/up to an ancestor whose previous node still exists; deleted-node/root
changes fall through to fit. Pane size comes from `ResizeObserver`; Fit forces a
re-fit with 24 px padding when the pane is large enough. Blob URLs are created
from `Uint8Array` bytes and revoked through a ref-counted cache; the renderer
CSP was extended to `img-src 'self' data: blob:`. Status: accepted.

## D047 — Calibration flow

The calibrate tool stores its two clicked points in `mapStore.calibratePoints`
and renders a line plus screen-stable markers. For an uncalibrated node those
points are already image pixels (`ppxForDisplay = 1`); for recalibration of a
calibrated node, MapPane converts local meters to image pixels with
`metersToPx` before opening `CalibrationDialog`. The dialog accepts a finite
real distance in meters with minimum `0.01` (`MIN_CALIBRATION_METERS`), previews
`X px = Y m → Z mm/px` using `pixelsPerMeterFromCalibration` and `pxToMeters`,
and computes `pixelsPerMeter` only in shared geometry helpers. Confirm writes
`calibration.pixelsPerMeter` via `projectStore.replaceProject`, clears points,
stays in calibrate mode, and refits because the local frame changed; cancel and
Escape clear points without mutating the project. Re-calibration overwrites.
Status: accepted.

## D048 — Measurement tool

Measure points live only in `mapStore.measurePoints` (local units: meters when
calibrated, image pixels when uncalibrated); nothing is persisted. A line and
screen-stable markers render in the map, and a screen-space label is positioned
at the midpoint via `localToScreen`. Distance uses
`measureDistanceMeters(pointA, pointB, pixelsPerMeter)`, which converts local
coordinates through `metersToPx` and `pxToMeters` in `geometry.ts` and then
`distance`; the label formats as `NN.NN m`. If the node is uncalibrated
(`pixelsPerMeter` missing/`<= 0`), the label and toolbar show the Hebrew
"calibrate first" hint instead of a distance. Escape clears points while keeping
the current tool; tool/node changes also clear them. Status: accepted.

## D049 — Sub-map tree, child creation, deletion, root alert, and import preview

`MapWorkspace` composes `TreePanel`, `MapBreadcrumb`, `RootAlertEditor`, and
`MapPane`. Navigation calls `mapStore.setActiveNode` and syncs
`ProjectData.activeMapNodeId` through `projectStore.replaceProject` only when
the value changes; same-node navigation is skipped. Deleting a node removes its
whole subtree, preserves entity arrays, sets `activeMapNodeId` to the surviving
parent or first remaining root, drops deleted ids from `viewportCache`, and
fits because the previous node no longer exists. Delete confirmation renders a
Hebrew warning with reference counts (shelters/groups/coverage zones) when any
entity references the subtree; deletion still proceeds on confirm (warning
only, no hard block). Orphan image files remain (no GC pass). Add-child flow:
pick → confirm `ImportImageDialog` (preview, dimensions, editable name) → main
copies image → anchor click in the calibrated parent's meter frame → child with
fresh `pixelsPerMeter: 0`, `kindForDepth(parent.depth + 1)`, and
`anchorOnParent`; depth 3 or an uncalibrated parent blocks the button with a
reason. `PickImageResult` now also includes `previewDataUrl` (a main-generated
nativeImage thumbnail data URL, max 320 px side) so the dialog can preview the
temp image without exposing a `file://` path or adding an IPC channel; cancel
aborts before `importImage`. Root creation uses default alert seconds from
`project.settings.fallbackAlertSeconds`; root-only `RootAlertEditor` validates
finite positive seconds and saves on blur/Enter. Child markers render
thumbnails sized by the child's own dimensions/`pixelsPerMeter`, or a
screen-stable placeholder with the Hebrew uncalibrated label. Status: accepted.

## D050 — App shell, close handshake, and dev diagnostics

`App` loads via `projectStore.load()` on mount, shows Hebrew loading/error
states (with retry), renders `MapEmptyState` when there is no map node, and
`MapWorkspace` otherwise. It subscribes to `shelterApi.onAppClosing` and awaits
`projectStore.saveNow()`, and in dev renders a corner line with the active data
path, `isFallback`, and an invalid `activeMapNodeId` fallback note. Main
intercepts `BrowserWindow` `close`, prevents default (including duplicate close
events), sends `app:closing`, yields a short 50 ms window for the renderer to
enqueue `data:saveAll`, then races `adapter.flush()` against a 3 s timeout and
calls `win.destroy()`. `RepositoryAdapter.flush()` drains `LocalJsonAdapter`'s
save queue until stable; `NullOnlineAdapter.flush()` resolves immediately. No
ack channel is used; atomic rename protects against partial writes if the flush
times out. Status: accepted.

## D051 — M5 entity stacking, placement, rendering, and filtering

Shelter placement is click-to-place only (no drag-drop). `mapStore.tool` extends
the M4 union with `{ kind: 'place-shelter', typeId }`, `{ kind: 'place-group' }`,
and `{ kind: 'draw-zone' }`; `normalizeTool` preserves `typeId`. Placement uses
`shelter.position = footprint center` in the active node's local meter frame,
and all M5 layers render directly in local meter coordinates inside the existing
transformed `<g>` (no `metersToPx` in the render path; `geometry.ts` remains the
sole px↔m owner; `screenToLocal`/`localToScreen` handle click/hover/popover
anchors). `placement.ts` derives `capacitySource: 'area'`, `areaM2` from
`defaultAreaM2` (rect `widthM*heightM` fallback; polygon throws
`RangeError('placement.missingDefaultAreaM2')`), `capacityPeople` and
`radiusMeters` through existing domain helpers, `alertSeconds` from
`rootOf(nodes, activeNodeId).defaultAlertSeconds ?? settings.fallbackAlertSeconds`,
`alertSource: 'mapDefault'`, `radiusIsOverride: false`, `label = type.name`. Root
alert changes after placement do not cascade to existing shelters in M5; the
snapshot behavior is deferred to M6. Group and zone default labels use
gap-filling numbers (`קבוצה N` / `אזור N`, smallest unused positive integer).
`stacking.ts` computes footprint-centered bboxes, scores overlap relative to the
smaller bbox, treats `ratio > 0.5` as stacked within the same `mapNodeId`, and
forms transitive clusters with union-find (chained overlaps merge in one pass);
singleton clusters are returned and unknown `typeId` shelters are skipped by
stacking and rendering. Search filters visibility (shelter label/type name;
group label; zones unaffected) and intersects with layer toggles; search and
layer toggles are in-memory only. Stack popovers use MUI `Popover`; map tooltips
use SVG `<title>`; toggles use MUI `Switch`; search uses MUI `TextField`.
Sidebar sections live in `src/renderer/src/sidebar/` and are wired in
`MapWorkspace` in order `SearchBox → TypesPalette → LayerToggles → TreePanel`.
New tools keep their tool active after placement; Escape resets them to `pan`
and discards draft zone vertices, while measure/calibrate keep D048 behavior.
`types.ts`, IPC, dependencies, and domain formulas are untouched. Status:
accepted.

## D052 — Entity layers skip uncalibrated nodes

All four entity layers (`ZoneLayer`, `RadiusLayer`, `ShelterLayer`,
`GroupLayer`) render nothing when the active node's
`calibration.pixelsPerMeter` is non-finite or `<= 0`. Placement tools are
disabled with a Hebrew calibrate-first hint on uncalibrated nodes and `MapPane`
no-ops placement clicks if invoked, because placement coordinates are defined in
local meters and an uncalibrated node's local frame is image pixels. Status:
accepted.

## D053 — Stack badge visibility follows visible count; no auto-popover

Stack clustering is recomputed over the currently visible shelters (shelters
layer toggle ON, active node, and search match), not all shelters on the node.
A badge renders only for clusters with ≥2 visible shelters: if search reduces a
2-stack to one visible shelter, the badge disappears and the single footprint
renders without a badge. Placing a shelter that creates or joins a stack updates
the badge but never auto-opens the stack popover; placing a group never
auto-selects or opens anything. Clicking a popover entry sets
`highlightedShelterId` and closes the popover; highlight is cleared on node
change or `resetTool()`. Radius circles follow the radius-circles toggle, search
match, active node, and calibration, independent of the shelters toggle. Status:
accepted.

## D054 — Undo/redo snapshot history

`projectStore` keeps `past`/`future` reference stacks of `ProjectData`
(max 50, oldest dropped). `replaceProject` pushes the previous project and
clears `future` only when the updater returns a new reference; returning the
same reference is a no-op (no dirty, no save). `undo`/`redo` restore snapshot
references, mark dirty, and schedule the existing debounced save. History is
session-only and cleared by `load()`; `_clearHistory()` is reserved for M8
import. `replaceProjectNoHistory` updates/saves without touching history and
is the path for standalone navigation. Status: accepted.

## D055 — Group over-assignment hard block

A group's peak concurrency, computed with M2 `peakConcurrency` over its
assignments, must not exceed `group.headcount`. Assignment save blocks when
the proposed assignments exceed headcount, naming the peak minute. Reducing
group headcount through `GroupFormDialog` runs the same peak check and blocks
with the same Hebrew message. Sum of assignment counts is not the check.
Status: accepted.

## D056 — Root alert cascade

Changing a root map node's `defaultAlertSeconds` runs one
`replaceProject` updater via `applyRootAlertCascade`. Shelters in the root's
subtree with `alertSource: 'mapDefault'` get the new alert seconds; their
radius recomputes when not overridden, and an override larger than the new
default is clamped with `radiusIsOverride = false`. Smaller overrides stay.
Manual and alertZone shelters are never touched. The cascade returns the same
project reference when nothing changes. Status: accepted.

## D057 — Deletion semantics and cascades

Deleting a group cascades its assignments and confirms the count. Deleting a
shelter cascades its assignments and confirms the count. Deleting a shelter
type is blocked while any shelter references it, with the Hebrew count
message `N מקלטים משתמשים בסוג זה`. Deleting a coverage zone confirms and
removes only the zone. Deleting a map node cascades the node subtree plus
shelters, groups, coverage zones, and assignments referencing deleted groups
or shelters; confirmation lists all five counts. Root map node deletion is
blocked. Each delete is one `replaceProject`. Status: accepted.

## D058 — Edit/use modes

`mapStore.appMode` is session-only, defaults to `edit`, and is not persisted.
Mode gating is store-driven. Use mode hides edit tools, CRUD actions, type
palette/manager, root alert editor, tree edit actions, undo/redo, Save, drag,
and edit shortcuts; layers, search, filters, measure, fit, read-only detail
panels, and stacked markers remain available. Mode switching resets
edit-only tool drafts, preserves filters/search/selection, does not touch
project history, and does not call `projectStore`. Status: accepted.

## D059 — Modal edit forms

All entity edits use buffered MUI dialogs. Cancel discards; Save performs one
`replaceProject` (one undo step). Field errors render as Hebrew `helperText`
with Save disabled until valid. Domain warnings render as MUI Alerts and do
not block; domain hard blocks render as dialog-level Hebrew alerts. No inline
edit forms were added; map node rename uses a modal `NameDialog`. Status:
accepted.

## D060 — Drag-to-move selected entities

Only the currently selected shelter or group can be dragged, only in edit
mode on a calibrated active node with the pan tool active. Visual position
lives in local drag state; pointer-up commits one `replaceProject`, Escape
cancels without a store call. d3-zoom ignores targets marked
`[data-entity-drag="true"]`, so dragging the selected entity wins while
dragging elsewhere still pans. Status: accepted.

## D061 — Filters, coverage heat, zone metrics, uncovered list

`filterShelters(shelters, utilizations, { searchQuery, full, available,
activeNodeId, typesById })` is shared by layers, stack visibility, and the
search count line. Full and available filters are independent; both on is a
union; layer toggle checks happen before calling. `layerVisibility.coverageHeat`
defaults true and heat colors apply only when `coverageZones && coverageHeat`
without mutating `coverageZones`. Zone metrics pass only same-node groups and
shelters to M2 `zoneMetrics` at the call site. The uncovered list loops M2
`uncoveredGroups` per node and unions it with a temporal predicate built on
M2 `activeCountAtMinute`; M2 signatures and formulas are unchanged. Status:
accepted.

## D062 — Detail panels and assignment editor

Right-side detail panels show shelter/group/zone data with edit/delete and
read-only assignment lists. Group detail and shelter detail open the modal
`AssignmentDialog`; assignment rows in group detail can be edited or deleted,
and shelter detail can add an assignment with the shelter fixed. Time windows
are edited with start/end pickers, day checkboxes, wrap/full-day hints, and
canonical persistence rules. Save checks group peak concurrency as a hard
block, shows shelter over-capacity as a warning, and shows live
distance-vs-radius with an outside-radius warning. Each save/delete is one
`replaceProject`. Status: accepted.

## D063 — Navigation uses replaceProjectNoHistory

Standalone tree/breadcrumb navigation updates `activeMapNodeId` through
`replaceProjectNoHistory`: it still marks dirty and schedules persistence so
the node survives reload, but it does not push or clear undo history. Compound
navigation (node add, node delete) stays in the same single `replaceProject`
as the mutation. This amends D039. Status: accepted.

## D064 — Stored defaultMode not consulted in M6

`ProjectSettings.defaultMode` is not consulted at M6 startup; the session
starts in `edit` mode. Mode remains session-only and is not persisted. Status:
accepted.

## D065 — Group remainder is time-aware

Group remainder is `max(0, headcount - peakConcurrency(groupAssignments).peakPeople)`.
Group detail primary label is `שיא משויכים בו-זמנית` with peak/headcount,
remainder is `לא משויכים בשיא`, and sum is shown only secondarily as
`סה״כ הקצאות`; sum is never labeled as assigned. The uncovered-groups list
unions M2's spatial predicate with the temporal predicate
`∃ minute: activeCountAtMinute < headcount`. Status: accepted.

## D066 — Radius override independent of alertSource

The radius override checkbox is shown for both `mapDefault` and `manual`
alert sources. When `resolveRadius` clamps an oversized entered override, the
saved value persists `radiusIsOverride = false`. Root alert changes update
`alertSeconds` for mapDefault shelters and only change an overridden radius
when the new default becomes smaller, in which case it clamps and clears the
override flag. Status: accepted.

## D067 — Assignment window requirements and canonicalization

Every assignment requires at least one window and at least one selected day;
start/end must be integer minutes in `0..1439`. All 7 selected days
canonicalize to omitted `days`; partial day arrays are stored sorted
ascending; empty, duplicate, or invalid day arrays are rejected. Status:
accepted.

## D068 — Cross-node assignment block

Assignment pickers are scoped to the reference entity's map node (group's node
from group detail, shelter's node from shelter detail), not the active node.
A cross-node group/shelter assignment is blocked at save with a Hebrew error
and a console error log; a cross-node fixture test proves the block. Status:
accepted.

## D069 — Node add/delete single undoable step with navigation

Node add creates the node and sets `activeMapNodeId` in one `replaceProject`;
undo restores the node list and previous active node. Node delete cascades the
subtree and referenced entities and fixes `activeMapNodeId` in one
`replaceProject`; undo restores the subtree and previous active node. Status:
accepted.


## D070 — M7 PDF via hidden BrowserWindow

PDF is generated in main with no PDF library and no templating engine:
the renderer builds an HTML string, main writes it to a temp `.html`
file (`app.getPath('temp')` + uuid), loads it via `loadFile` in a hidden
`BrowserWindow` (`show: false`, `contextIsolation: true`,
`nodeIntegration: false`, `sandbox: true`, no preload), waits for
`did-finish-load` (10 s timeout), awaits `document.fonts.ready`, then
calls `webContents.printToPDF({ printBackground: true,
preferCSSPageSize: true })` so the template's `@page { size: A4;
margin: 15mm; }` governs the MediaBox. Main shows `showSaveDialog` and
writes the buffer. The hidden window is destroyed and the temp file
removed in `finally` on success, cancel, timeout, and failure paths.
`reports:exportPdf` returns `{ saved, path?, bytesWritten? }`;
cancel/resume path does not throw. Status: accepted.

## D071 — Heebo font embedded in report HTML

The bundled Heebo 400 woff2 subsets (Hebrew, Latin, symbols) are
generated once into `src/shared/reports/assets/heeboFont.ts` as base64
constants with their `unicode-range` declarations. Report CSS embeds
`@font-face` rules and `body { font-family: 'Heebo', sans-serif; }`.
The exact same HTML string (same embedded font) is used for the preview
iframe and the hidden-window PDF, keeping the single pipeline. Status:
accepted.

## D072 — HTML escaping and preview sandbox

Every user-supplied string interpolated into report templates goes
through `escapeHtml` (`& < > " '` escaped; non-strings coerced to `''`),
including labels, notes, addresses, type names, zone/project names and
dates. The preview iframe is `sandbox="allow-same-origin"` (no
`allow-scripts`), which inherits the origin for font/style rendering
while preventing script execution from any missed escape. Status:
accepted.

## D073 — Report JSON format version and project export shape

Report JSON carries `{ kind, exportedAt, schemaVersion: 1 }`; this
`schemaVersion` is the report format version, distinct from
`ProjectData.schemaVersion` (persistence schema version). The
full-project export is bare `ProjectData` as-is with no
`{ kind: 'project' }` wrapper so M8 import can consume it without
translation. Status: accepted.

## D074 — Report IPC channels

Exactly two new IPC channels: `reports:exportPdf` and
`reports:exportJson`. No `reports:printPreview` channel — the preview
is the report iframe inside `ReportPreviewDialog`. No
`reports:openFile` channel. Existing `data:saveAll` is unchanged.
Status: accepted.

## D075 — Report filename derivation

`slugForFilename` lowercases, replaces whitespace and filesystem-hostile
characters (`\/:*?"<>|`) with `-`, collapses/trims hyphens, caps at 50
characters, preserves Hebrew letters, and falls back to `"report"` when
nothing remains. Default basenames:
`{shelter|group|zone}-{slug}-{YYYY-MM-DD}` and
`project-{slug(meta.name)}-{YYYY-MM-DD}`, using the local calendar date.
Status: accepted.

## D076 — Report builders reuse M2 domain functions

Report JSON/HTML builders call existing M2 domain functions directly
(`shelterUtilization`, `zoneMetrics`/`zoneMetricsForNode`,
`peakConcurrency`, `uncoveredGroups` via M6 union helpers) rather than
re-implementing formulas, so report numbers match the UI detail panels
exactly. `types.ts` is untouched. Status: accepted.

## D077 — Report CSS lives only inside report HTML

All report styles (layout, print CSS, `@page`, `@font-face`, tables,
utilization bar) are embedded in the report HTML string returned by the
shared builders. Dialog/app styles are not loaded into the report, and
the dialog does not rely on report CSS, keeping the preview iframe and
the exported PDF identical. Status: accepted.

## D078 — Zone report uncoveredGroups extended with temporal dimension

`ZoneReportJson.uncoveredGroups` entries are
`{ groupId, label, headcount, uncoveredHeadcount,
temporalUncoveredHeadcount }`. `uncoveredHeadcount` is M2's spatial
value (may be 0); `temporalUncoveredHeadcount` is the worst-case
temporal gap over the week (max of `max(0, headcount -
activeCountAtMinute)` using M2 `activeCountAtMinute`; may be 0).
Rows come from the M6 union helpers (`collectUncoveredGroups` +
`filterUncoveredGroupsInZone`) and are included iff either value > 0,
so the report matches the M6/zone-detail union. Sorted by
`max(uncoveredHeadcount, temporalUncoveredHeadcount)` desc then
`label` asc. The zone PDF table shows both columns: `לא מכוסה
(מרחב)` and `לא מכוסה (זמן)`. Status: accepted.

## D079 — M7 report bidi and secondary total

Time ranges in report tables are wrapped in Unicode LTR isolates
(U+2066 … U+2069) by `formatReportTimeWindow` so `08:00–14:00`
renders left-to-right inside RTL cells and alongside Hebrew day
letters (`א-ה 08:00–14:00`), matching the preview and PDF. Group report
`totalAllocation` is rendered as a muted secondary note beneath the
primary peak/remainder rows. A project-report round-trip test writes
the exported JSON and loads it through `LocalJsonAdapter.loadAll`.
Status: accepted.

## D080 — M8 import sources and folder bundle filename

Import has two toolbar entry points (edit mode): JSON file import
(metadata-only) and folder import (self-contained). The folder bundle
uses `shelter-data.json` (unified with runtime persistence) plus
`maps/`; folder export writes the same names and filters `.bak.*`;
folder import ignores `.bak.*` and stray files, requires
`shelter-data.json`, and rejects with `תיקייה לא שלמה` when any
referenced `MapImage.src` is missing. The exported folder doubles as a
valid data directory and can be copied beside the portable exe without
rename or import. Bare JSON file import validates content only and
never copies images. Status: accepted.

## D081 — M8 strict import validation

`validateImportShape` validates before any state change: top-level
object, `schemaVersion` equal to `SCHEMA_VERSION` (newer rejects with
`קובץ מגרסה חדשה יותר`, older with `אין מסלול המרה מגרסה קודמת`; no
import migration path), `meta` object with string fields, `settings`
object, all entity arrays present, each entity has a non-empty string
`id` unique within its array, `activeMapNodeId` is string or null, and
every `mapNodes[i].image.src` passes `isValidImageSrc`
(`maps/<uuid>.<ext>`, rejecting traversal/absolute paths). All errors
are collected and returned; no partial apply. Status: accepted.

## D082 — M8 merge/replace semantics, history, and images

Merge compares entities per kind by id using recursive key-sorted
canonical JSON (arrays keep order). Missing ids are added; exact
duplicates are no-ops; same-id differing content is a conflict where
local wins and the incoming entity is skipped with labels reported.
Merge keeps local `meta` and `settings`, keeps local
`activeMapNodeId` if it exists in merged nodes else falls back to root,
and applies as one `replaceProject` undo step. Replace applies via
`loadFrom`, which clears history (non-undoable) and resolves incoming
`activeMapNodeId` to root fallback. Folder replace replaces local
`maps/` with incoming maps; folder merge copies only missing map files;
file import never copies images. `alertZones` are handled uniformly
and included in counts/conflicts only when nonzero. Both paths trigger
normal save and `.bak` rotation. Status: accepted.

## D083 — M8 missing-image placeholder and warnings

When a map node image fails to load, `MapCanvas` renders a neutral gray
meter-sized placeholder in the node bounds with centered text
`תמונה חסרה: <src>`. JSON file import warns about missing local images
(`N תמונות חסרות`) in preview and snackbar but proceeds; folder import
still rejects incomplete folders. Status: accepted.

## D084 — M8 transfer IPC channels

New channels: `import:openJsonFile`, `import:openFolder`,
`import:readJsonFile`, `import:listFolderFiles`, `import:listLocalMaps`,
`import:applyImages`, and `reports:exportProjectFolder`. Path args must
be non-empty absolute paths without NUL; copy-plan entries must be bare
image filenames (no separators, `.`/`..`, NUL; image extension
required). `listLocalMaps` is a read-only listing of local maps/.
Existing M3 and M7 channels remain unchanged. Status: accepted.

## D085 — M8 import/export UI wiring

Import menu (`ייבוא מקובץ` / `ייבוא מתיקייה`) is shown in edit mode
only; JSON export and export-to-folder remain available in both modes.
Parse/validation/read errors are always shown in a visible Hebrew error
dialog; apply errors keep the preview dialog open. Merge/replace radio
defaults to merge with the replace warning in red; conflict groups are
sorted by kind and id. Success snackbar reports added counts (zero
omitted, `alertZones` only when nonzero) plus skipped-conflict and
missing-image counts. Status: accepted.

## D086 — M8 product identity stays Mikumit

Per D023/D024 product identity stays `productName: Mikumit`,
`executableName: mikumit`, artifacts `mikumit-${version}.AppImage` and
`mikumit-${version}-portable.exe`, and the Hebrew UI title `מיקומית`.
Only the electron-vite default appId is corrected:
`appId: com.mikumit.app` (and `electronApp.setAppUserModelId` aligned).
Packaging targets Linux AppImage x64 and Windows portable x64,
`directories.output: dist`, `!maps/**` files exclusion; existing
`build/` icons are used (no icon generation). Status: accepted.

## D087 — M8 export-to-folder clean snapshot

Export-to-folder confirms overwrite when `<chosen>/shelter-data.json`
exists. On confirm it performs a clean snapshot in order: remove
`<chosen>/maps/` recursively, remove `<chosen>/shelter-data.json`,
write the bare `ProjectData` JSON, then copy the current maps directory
recursively excluding `.bak.*`. Any failure returns
`{ saved: false, error }` and leaves the folder in whatever state it
reached; the user can re-run. No temp-then-rename is used for export;
M3 atomic writes continue to protect the active data file. Status:
accepted.

## D088 — Multiple root maps and root deletion (M9 F1)

Removes the M4 single-root invariant: any number of `MapNode`s with
`parentId === null` are roots, each displayed at the top level of the tree
with its own subtree. `TreePanel` collapse state is session-only in
`mapStore.collapsedNodeIds` (never persisted in `ProjectData`). `rootOf`
still returns the topmost reachable ancestor, so each root owns its own
`defaultAlertSeconds` cascade and shelters placed inside a root inherit
that root's alert seconds. All roots are deletable via the standard M6
cascade confirmation; deleting the last root sets `activeMapNodeId = null`
and returns to `MapEmptyState`. Last-root deletion removes node-tied
entities and assignments but preserves project-level `shelterTypes`.
Amends D049, D057, and D069; clarifies D020/D056 per root subtree.
Status: accepted.

## D089 — Ancestor aggregation (M9 F3)

Every map node renders entities whose `mapNodeId` is the node itself or a
descendant, transformed into the active node's meter frame via
`positionInFrame` / `positionForAggregation` (anchor-chain translation
only, no rotation). Sizes and radius circles are in meters and unchanged.
Descendants whose chain contains an uncalibrated node or missing anchor
are skipped when aggregating on an ancestor; uncalibrated active nodes
still render nothing (D052). Layer visibility and search/filter counts
aggregate the same way. Stacking clusters the transformed visible shelter
set in the active frame, so overlapping shelters from different nodes can
stack. Drag-to-move uses the pure-translation property: the pointer delta
is identical in both frames and is added directly to the entity's stored
position; no inverse transform matrix is used. `UncoveredGroupsPanel` /
`collectUncoveredGroups` stays project-wide per-node (D068).
Amends D051, D052, D053, and D061. Status: accepted.

## D090 — Zone metrics aggregate descendants (M9 F3)

`zoneMetricsForNode` keeps its signature and calls M2 `zoneMetrics`
unchanged after transforming copied groups and shelters from the zone's
own node and its descendants into the zone node's frame. All consumers
— `ZoneDetailPanel`, zone report, map coverage heat, and the M9 situation
report — call `zoneMetricsForNode` so metrics agree. If the zone node is
absent from `mapNodes` (legacy fixtures), it falls back to same-node
entities unchanged. Behavior change: existing zones on root/ancestor nodes
with sub-map entities now include those descendant entities in demand and
coverage; projects with all entities on the root are unaffected.
Status: accepted.

## D091 — Per-node situation report (M9 F5)

New report kind `situation` exported through the M7 pipeline (shared
JSON/HTML builders, `ReportPreviewDialog`, hidden-window PDF, embedded
Heebo, report CSS only in HTML, filename `situation-{slug(node.name)}-
{YYYY-MM-DD}`). The report aggregates the current node plus descendants
per F3, transforms entities into the current node frame, and calls M2
domain functions (`shelterUtilization`, `peakConcurrency`, `zoneMetrics`
via `zoneMetricsForNode`, `uncoveredGroups`, `distance`, `pointInRadius`,
`activeCountAtMinute` via `worstTemporalGapHeadcount`). JSON includes
`nodeCalibrated`; when false the HTML/PDF shows the warning banner
`המפה הנוכחית אינה מכוילת — מיקומים בקובץ זה אינם במטרים`.
`outsideRadiusAssignments` carries `groupLabel` and `shelterLabel` and is
sorted by group label then shelter label; all lists follow the specified
label-ascending sort rules. `shelters[].utilization` is the M2 percentage
number plus `isOverCapacity`. Current-node entities are included even on
an uncalibrated node because they need no transform; descendants whose
chain contains an uncalibrated node are skipped because anchor-summing
would produce pixel-frame coordinates. A temporary "דוח מצב" button in
`MapToolbar` opens the dialog in both modes until F7 moves node operations
to the left toolbar. Extends D012/D073/D074/D075/D076/D078.
Status: accepted.

## D092 — Child-map placement hint and drag-to-reposition (M9 F2/F6)

F2 keeps the M4 pick → confirm → click-parent flow and adds the explicit
Hebrew hint `לחץ על המיקום במפה שבו תרצה למקם את תת-המפה` in the toolbar
and existing pending banner; no ghost preview is drawn because an
uncalibrated child has no reliable meter size yet. F6 makes child map
thumbnails in the parent view draggable via the existing `useEntityDrag`
pattern (local visual position only, no store/history writes during move;
Escape cancels; pointer-up commits one `replaceProject` updating only
`anchorOnParent`). Dragging requires edit mode and a calibrated parent;
an uncalibrated parent shows the calibrate-first hint in the toolbar.
The child itself need not be calibrated (its uncalibrated placeholder is
also draggable). Drag distance uses screen delta / viewport.scale, which
is equivalent to `screenToLocal` delta under pure translation. Child
markers are marked `[data-entity-drag="true"]` so d3-zoom ignores them
during a drag. Amends D049 and D060. Status: accepted.

## D093 — Unique default shelter labels (M9 F8)

Placed shelters get default label `${type.name} ${n}` where `n` is the
smallest positive integer whose label is unused by any shelter in the
project (global, not per node). `nextFreeNumber(prefix, existingLabels)`
escapes regex metacharacters in the prefix before building its pattern
and gap-fills over existing labels; changing a label frees its number.
Existing shelters with legacy labels are unchanged; uniqueness is not
validated on user rename. `createShelterAt` accepts an optional `label`
and falls back to `type.name` for direct non-UI callers. Amends D051.
Status: accepted.

## D094 — Assignment live preview and group marker separation (M9 F9/F10)

`AssignmentDialog` shows live lines `יישארו לא משויכים בשיא: N` (from
M6 `checkProposedGroupPeak`, excluding the edited assignment id) and
`מקום פנוי במקלט: N` (from M2 `shelterUtilization` via
`checkProposedShelterUtilization`) that update on count changes; the
existing overcapacity warning still appears for negative free space.
`GroupDetailPanel` already shows `לא משויכים בשיא` from D065. Group map
markers render as three separate SVG elements: a dot at the position
(r 4 screen px), a headcount badge offset above (r 10 px, offset -14 px,
white text), and the label below (12 px dark text). Radii, offsets, and
font sizes divide by `viewport.scale` so screen size is constant;
tooltip, selection, and drag behavior are unchanged. Amends D051, D061,
and D062. Status: accepted.

## D095 — Sidebar reorganisation and groups panel (M9 F4)

The right sidebar is a single column with six sections in fixed order:
map tree (`TreePanel`, unchanged behavior plus multi-root/collapse),
layers (`LayerToggles`), shelter filter (`SearchBox` merged with the
full/available switches and aggregated count), shelter types
(`TypesPalette`), groups (`GroupsPanel`), and uncovered groups
(`UncoveredGroupsPanel`). `GroupsPanel` lists all project groups with
label + headcount; clicking selects the group and opens the detail panel.
In edit mode its "הוסף קבוצה" button opens `GroupFormDialog` in create
mode with label `קבוצה N`, headcount 1, and position defaulted to the
current view centre via `screenToLocal` (using the new UI-only
`mapStore.paneSize` updated by `MapPane`); the M5 place-group map tool
remains as an alternative. The add button is hidden in use mode and
disabled with the calibrate-first hint on an uncalibrated node. The
detail panel docks on the left below the map-node toolbar (Option B) in
`map-left-dock`; the right sidebar is already on the right in RTL.
Amends D051, D058, D062. Status: accepted.

## D096 — Left map-node toolbar (M9 F7)

A vertical toolbar docks on the left edge of the map canvas inside
`map-left-dock`, above the detail panel. It holds map-node operations:
`+ מפה ראשית`, `+ תת-מפה`, `שנה שם`, `מחק`, divider, and `דוח מצב`.
Edit actions are hidden in use mode; `דוח מצב` stays visible in both
modes. Add-child respects `canAddChild` (disabled with the depth-limit
or calibrate-first reason), rename uses `NameDialog` and one
`replaceProject`, delete uses `planDeleteMapNode` + the existing
cascade `DeleteNodeDialog` (roots are deletable per D088), and the
situation report opens `ReportPreviewDialog`. The temporary report
button in `MapToolbar` and the old add-root/add-child/rename/delete
controls in `TreePanel` were removed; placement tools remain in the top
toolbar. Amends D051, D058, D088, and D091. Status: accepted.

## D097 — M10 mode toggle and default view mode (amends D058)

Internal `appMode` values remain `'edit' | 'use'`. Visible strings are
renamed so “use” mode is `מצב צפיה` (view mode); the toggle label now
shows the CURRENT mode rather than the target: view mode shows `מצב צפיה`
with a `Glasses` icon, edit mode shows `מצב עריכה` with a `Pencil` icon.
The default session startup mode is now `'use'` (view mode), still
session-only and not persisted; D064 remains true (stored
`settings.defaultMode` is not consulted). The mode toggle is positioned
at the far right of the map-name row in `MapToolbar`. All D058 mode
restrictions remain unchanged; edit controls are hidden in view mode.
Status: accepted.

## D098 — M10 layout polish (amends D095/F4 and D096/F7)

The right sidebar is now a fixed 390px (was 260px, +50% rounded) rather
than a flexible width; the left detail panel is a fixed 450px (was
300px, +50%) when an entity is selected. No sidebar resize handle is
added. The excessive tree-to-layers gap was caused by `.tree-panel
{ min-height: 100% }`; it is removed, the tree section uses the same
padding/border rhythm as other sidebar sections, and `.tree-list` keeps
internal scrolling with a bounded max-height. The right sidebar uses a
flex column with a scrollable upper section container and the actions
section fixed at the bottom. The M9/F7 left-edge toolbar and
`map-left-dock` wrapper are removed; node operations move into the
right-sidebar bottom section (D099). Status: accepted.

## D099 — M10 actions section: save, export menu, node ops (amends D091/D096)

The former left-edge map-node toolbar moves into the right sidebar as a
sticky-bottom `פעולות` section (flex column: scrollable upper sections +
fixed actions section), retaining all F7 node actions with the same
Hebrew tooltips and edit/view gating. Save moves here as a `Save`
(floppy) icon, edit-only, tooltip `שמור`, calling the same `saveNow()`
behavior as before (no new busy/disabled state). Project JSON and folder
exports leave the top toolbar and become one `FolderOpen` button
(tooltip `ייצוא פרויקט`) visible in both modes; clicking opens an MUI
`Menu` anchored to the button with `ייצוא פרויקט (JSON)` (existing M7
`ReportPreviewDialog`) and `ייצוא פרויקט לתיקייה` (existing M8 folder
export). Both keep their prior behavior. Status: accepted.

## D100 — M10 zone whole-polygon drag (extends D060)

A selected coverage zone is draggable in edit mode on a calibrated active
node while the pan tool is active, matching the selected-only drag rule
for shelters/groups (pointer-down on an unselected zone selects it but
does not drag). The zone polygon renders with a local visual translation
during the drag via `useEntityDrag` without store/history writes;
pointer-up commits one `replaceProject` translating every vertex by the
same delta (single undo step), and Escape cancels. When viewed on an
ancestor node under F3 aggregation, the active-frame delta is applied
directly to the zone's own-frame vertices because frames differ by pure
translation (D007/D089); `MapPane` derives the delta from the
transformed first vertex. `data-entity-drag="true"` keeps d3-zoom from
panning during a zone drag. No vertex editing, resizing, rotation, or
resize handles were added. Status: accepted.

## D101 — M10 redundant add-group toolbar button removed (amends D095)

The `MapToolbar` place-group button (`הוספת קבוצה`) and its placement
hint are removed so the right-sidebar `GroupsPanel` “הוסף קבוצה” button
(with `GroupFormDialog` and view-centre default) is the single entry
point for adding a group. The `GroupFormDialog` create title
`הוספת קבוצה` remains as a dialog title, not a duplicate action. The
internal `Tool` union/`place-group` handler is left intact to avoid
unrelated store/test churn; no visible UI can activate it. Status:
accepted.

## D102 — M11 actions section top/horizontal, export/import icons (amends D099)

The right-sidebar `פעולות` section moves to the top of
`.map-side-panel` above `עץ מפות` and becomes a normal vertical sidebar
scroll (no sticky-bottom split). `.actions-buttons` is a horizontal
wrapping row; buttons keep at least a `32px × 32px` target. Export uses
the `FolderUp` icon (tooltip `ייצוא פרויקט`, both modes, existing JSON
and folder menu flows unchanged). Import moves into `פעולות` as a
`FolderDown` icon (edit mode only, tooltip `ייבוא פרויקט`) opening an
MUI `Menu` with `ייבוא מקובץ` / `ייבוא מתיקייה` that call the existing
`importFromFile` / `importFromFolder` flows and forward
`onImportReady` / `onImportError`. The old `ImportMenuButton` in
`MapToolbar` and its props are removed (file deleted); no new IPC and
import preview/merge/replace/snackbar behavior is unchanged. Status:
accepted.

## D103 — M11 global text scale +50% and SVG label scale (amends D098)

`:root { font-size: 150%; }` in `main.css` is the single global UI text
toggle (MUI typography variants are rem-based via `pxToRem`, so dialogs
and panels inherit it). All map SVG labels/badges scale via a shared
`MAP_TEXT_SCALE = 1.5` in `src/renderer/src/map/mapText.ts`
(`MAP_FONT_PX`), with containing badge radii enlarged accordingly.
Report typography (`src/shared/reports/styles.ts` and report HTML) is
deliberately untouched so PDF/preview page breaks do not change. Status:
accepted.

## D104 — M11 types.ts unfreeze for additive optional fields (amends D019)

Only additive optional fields are added: `Shelter.customFootprint?:
Footprint` (intrinsic footprint override for custom-polygon shelters,
points relative to `position`), `Shelter.rotationDeg?: number`
(clockwise degrees around `position`; undefined or 0 = no rotation), and
`ShelterType.hidden?: boolean` (internal placeholder types hidden from
palette/type manager/pickers). `schemaVersion` remains 1 and existing
project JSON loads unchanged. Status: accepted.

## D105 — M11 shelter rotation 360° (extends D060/D094)

`ShelterFormDialog` gains a numeric `סיבוב (מעלות)` field (0–360,
default 0); nonzero normalized values are stored as `rotationDeg`, 0 is
stored as `undefined`. Rendering rotates rect footprints via SVG
`rotate(deg cx cy)` and polygon/custom-polygon vertices around position
at render time without baking stored vertices. `pointInShelterFootprint`
inverse-rotates the query before testing the unrotated effective
footprint; `bboxOf(footprint, rotationDeg)` provides the rotated AABB
used by stacking and badge placement. Radius circles, coverage, and
drag-to-move are unchanged. Rotation drag handles and in-placement
rotation are explicitly deferred to a later milestone. Status: accepted.

## D106 — M11 custom polygon shelter flow and capacity exception (Q7)

A hidden sixth built-in placeholder type `customPolygon`
(`פוליגון מותאם`, `builtIn: true`, `hidden: true`, 0.25 m²/person) is
seeded by `createEmptyProject` (SPEC §12 seed list becomes five visible
types + one hidden placeholder) and lazily ensured via
`ensureCustomPolygonType` inside the same `replaceProject` that creates
the first custom-polygon shelter in older projects (no migration).
`TypeManagerPanel` adds the `סמן מרחב מוגן על פי פוליגון` button (disabled
with calibrate-first hint when uncalibrated), which closes the dialog
and activates the `draw-shelter-polygon` tool. Drawing reuses the M5
`zonePoints` mechanics (click, double-click, click-first-vertex, ≥3
vertices, Escape) with `PlacementGhost` preview. On close the area
(shoelace), centroid, and derived capacity are computed; too-small
polygons show `השטח קטן מדי` and create nothing; otherwise
`CustomPolygonShelterDialog` shows area/derived capacity and an editable
capacity clamped to `[1, derived]`. Confirm performs one
`replaceProject` creating a shelter with `typeId: 'customPolygon'`,
`position: centroid`, `customFootprint` points relative to the centroid,
`areaM2`, `capacitySource: 'area'`, chosen `capacityPeople`, root alert
seconds, default radius, and a unique `nextShelterNumber` label. Cancel
leaves the project unchanged. Editing detects
`customFootprint !== undefined`, hides type/capacitySource/area fields,
shows width/height/capacity plus derived hints, scales the stored
unrotated vertices around the centroid, recomputes area/derived
capacity, and applies Q3(b): preserve previous capacity when ≤ new
derived, otherwise clamp down. **Q7 exception:** `resolveShelterCapacity`
is extended narrowly — when `customFootprint` is present and
`capacitySource === 'area'`, stored `capacityPeople` is authoritative
clamped to `floor(areaM2 / m2PerPerson)`; standard shelters remain
unchanged. This is the only capacity-formula touch in M11. Status:
accepted.

## D107 — M11 full shelter badge (item 6)

A shelter is shown as full when its existing M2 utilization reports
`isOverCapacity || fullAtAllTimes`; `MapPane` builds `fullShelterIds`
from the already-computed `shelterUtilizations` (no extra computation)
and `ShelterLayer` renders the existing inverse-scaled red circle `!`
badge only for visible full shelters, positioned at the top-right corner
of the rotated effective-footprint AABB (`bboxOf(effectiveFootprint,
rotationDeg)`), with tooltip `מלא` and `pointerEvents="none"`. This
subsumes the previous overcapacity-only badge; non-full shelters show no
badge. The old `overCapacityIds` prop is renamed to `fullShelterIds`.
Status: accepted.

## D108 — M12 map-source.json storage and shape

`map-source.json` stores `{ schemaVersion: 1, serverUrl, layer, token }`
beside the active data file, in the same adapter-resolved (fallback-aware)
data directory as `shelter-data.json`; it is a separate file (basemap
config, not project data). It is read/written only by the settings dialog
through main IPC, never at startup. Writes are atomic (temp + fsync →
rename) with best-effort mode `0o600` (Windows ignores POSIX modes).
Missing file → `null`; corrupt JSON or invalid shape → throw an error
naming the path and validation keys, never file content or the token.
Shared helpers take an explicit `dir` so the shared layer stays
Electron-free (per D034). Status: accepted.

## D109 — WMTS tile loading via `<img>` only

All WMTS tiles are loaded through `<img>` elements. `fetch`,
`XMLHttpRequest`, and `<canvas>` tile loading are forbidden in WMTS code
because the server sends no CORS headers; `<img>` needs none. The token
is carried in the tile URL query string because `<img>` cannot send an
`Authorization` header. The renderer CSP keeps `default-src 'self'` and
`connect-src` unchanged while extending `img-src` to
`'self' data: blob: https: http:` for remote tiles. Hard rule for all
future WMTS work. Status: accepted.

## D110 — M12 CRS84 tile math and preview

M12 renders tiles with a custom `<img>` grid (one centered 256×256 tile
in a fixed 480×360 pane), not Leaflet. The CRS84 (EPSG:4326) grid uses
`cols = 2^(z+1)`, `rows = 2^z`, `size = 360 / 2^(z+1)`,
`x = floor((lon + 180) / size)` with longitude wrapped to `[-180, 180)`,
and `y = floor((90 - lat) / size)` with latitude clamped to `[-90, 90]`
and `y` clamped to the grid. Zoom range is 0–22; pan steps by half the
visible preview span at the current zoom. Tel Aviv (32.0853, 34.7818) at
z=9 maps to tile `610/164`; the doc's `614/161` tile has bounds
35.859–36.211°E, 33.047–33.398°N. Leaflet remains an open choice for
Phase B. Status: accepted.

## D111 — Token masking and copy behavior

`displayUrl` replaces only the token with `***`; every displayed URL is
masked. The token never appears in logs, error messages, validation
errors, or IPC error strings. The token field uses a password input with
an explicit show toggle and the warning
`האסימון נשמר בקובץ מקומי. אינו מוצפן.`. The copy button copies the real
tile URL to the clipboard (user-initiated, never displayed) so external
browser verification actually loads the tile; the read-only URL field
continues to show the masked URL. Status: accepted.

## D112 — M12 WMTS SettingsDialog integration

No pre-existing SettingsDialog or `source.json` existed in this workspace
at M12 start, so M12 adds a new `SettingsDialog` opened from a gear button
in `ActionsSection`, visible in both edit and view modes. The WMTS
section is configuration, not project-data mutation, so it has no mode
gating. The dialog renders a single `מפה מקוונת (WMTS)` section; tabs can
be introduced later when general settings exist. Status: accepted.

## D113 — M12 settings read, save, and error handling

`WmtsSection` mounts fresh per dialog open and reads `map-source.json`
through `mapSource:read`. Missing file → empty connection fields with
lat/lng/zoom defaults (32.0853, 34.7818, 9), neutral status, no error.
Corrupt read → same empty fields, technical error logged via
`console.error` plus a dev-only line in the section (no file content or
token). `בדוק חיבור` loads the centered tile via `<img>` and shows
`החיבור העובד — אריח נטען` with natural dimensions, or
`האריח לא נטען` plus `בדוק שהכתובת, השכבה והאסימון נכונים` and the masked
URL. While tested, pan/zoom/lat/lng changes reload the tile; editing
connection fields resets the test. `שמור` writes through
`mapSource:write` and shows `ההגדרות נשמרו` or a Hebrew failure message.
Status: accepted.

## D114 — M12 IPC channels

Exactly two channels are added: `mapSource:read` → `{ config:
MapSourceConfig | null }`, and `mapSource:write` with payload
`{ config }` → `{ saved: true }` or `{ saved: false, error }` using the
technical keys `mapSource.invalidConfig` / `mapSource.writeFailed`.
Main resolves the config directory from `adapter.getLocation().path` on
each call and validates the payload with the shared validator (http/https
server URL, non-empty layer and token). Existing M3/M4/M7/M8 channels are
unchanged. Status: accepted.
