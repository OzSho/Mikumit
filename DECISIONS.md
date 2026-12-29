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

## D115 — M12 fully removed (superseded by M15 vector map nodes)

The M12 WMTS settings surface is removed from the product: renderer
settings components and tests, `MapSource*` shared modules/IPC/preload
methods, shared WMTS tile math/tests, settings gear entry, `he.settings`
strings, WMTS CSS, README WMTS docs, and the `/map-source.json`
`.gitignore` entry. `DECISIONS.md` history (D108–D114) is retained
append-only. `src/shared/domain/types.ts` needed no removal because M12
stored its config in `map-source.json`; baseline settings fields remain
frozen. Existing `map-source.json` files on disk are left untouched.
Status: accepted.

## D116 — M15 vector packs and user-picker import

Vector packs are imported only through an Electron file picker filtered
to `.pmtiles`; there is no in-app download or CDN fetch. Packs live in
`<dataDir>/packs/<packId>.pmtiles` where `<dataDir>` is the same directory
as `shelter-data.json` and `packId` is a generated UUID. Source files are
copied atomically (temp + rename) and never modified. `packs/index.json`
stores `{ schemaVersion: 1, packs: { "<uuid>": { fileName, importedAt,
sizeBytes, header } } }`; list falls back to `<uuid>.pmtiles` and re-reads
the header when an index entry is absent. `deletePack` removes file and
index entry; the IPC delete handler blocks while a persisted map node
references the pack. No `vector.fileName` was added to `types.ts`.
Status: accepted.

## D117 — MapNode additive optional fields and source rules

`MapNode.image` and `MapNode.calibration` are now optional and a new
optional `vector` field carries `{ packId, bounds: { north, south, east,
west } }`. Exactly one of (image + valid calibration) or (valid vector
with UUID packId and valid bounds) is required per node. `schemaVersion`
stays 1 and existing image nodes load unchanged. Import validation (M8)
is strict and rejects malformed/ambiguous nodes with Hebrew errors. Load
validation is tolerant: shape-invalid nodes are removed from the loaded
project and kept in a session-only quarantine list with red tree badges,
a delete action, and a one-time Hebrew notice dialog; they are not
persisted back on save. Missing packs are valid-but-unavailable nodes
(missing-pack placeholder + warning), not quarantine entries. Status:
accepted.

## D118 — Vector local meter frame

A vector node's local meter frame has origin at its bounds northwest
corner, x increasing east, y increasing south. Reference latitude is
`(north + south) / 2`; conversion uses `metersPerDegreeLat() = 111132`
and `metersPerDegreeLon(refLat) = 111320 * cos(refLat)` exclusively in
`src/shared/map/vector/geoFrame.ts`. Bounds require `north > south`,
`east > west`, finite coordinates, latitude `[-90, 90]`, longitude
`[-180, 180]`; antimeridian-crossing bounds are unsupported. All
entity/domain functions continue in local meters unchanged. Status:
accepted.

## D119 — Viewport source of truth is MapLibre

For vector nodes MapLibre's center/zoom is authoritative and the SVG
viewport `{ tx, ty, scale }` is derived from it on move/zoom/resize;
SVG layers follow. Conversions live only in
`src/shared/map/vector/viewportBridge.ts` using MapLibre's 512 CSS px
world-at-zoom-0 convention; see plan formulas and roundtrip tests.
Explicit initial mount, fit, cache restore and pane changes call
`jumpTo`; map-driven updates do not loop back. The local equirectangular
frame differs from Web Mercator by ~0.17% in axial scale for the approved
≤10 km area; accepted for M15 and documented in tests. SVG overlay stays
above the MapLibre canvas, transparent, with pointer-events routing so
MapLibre handles pan/zoom while entities and tools remain interactive.
Status: accepted.

## D120 — Protomaps style and M15 scope

M15 targets the Protomaps vector-tile schema with a bundled minimal
offline MapLibre style (`background`, `earth`, `landuse`, `water`,
`buildings`, `roads`): no glyphs, no sprites, no symbol layers, no
network requests. Labels are deferred to M16. MapLibre rotation/pitch
are disabled; double-click zoom is disabled for drawing parity; pan is
enabled only for the pan tool. Status: accepted.

## D121 — Four pack IPC channels and Node-side PMTiles reading

Exactly four new channels are added: `packs:list` → `{ packs }`,
`packs:pickAndImport` → `{ packId, copiedTo } | null`,
`packs:delete(packId)` → `{ deleted: true } | { error }`, and
`packs:getTile(packId, z, x, y)` → `{ data: Uint8Array }`. Main reads and
decompresses tiles using the `pmtiles` Node API from
`<dataDir>/packs/<uuid>.pmtiles` with packId UUID and integer tile
validation. The renderer registers the lazy MapLibre protocol
`mikumit-tiles://{packId}/{z}/{x}/{y}` that routes to `packs:getTile`;
the renderer never reads PMTiles files or headers itself. Header data
flows through `packs:list`. Status: accepted.

## D122 — Pack validation requires MVT

Pack headers are validated on import and listing. `tileType` must be MVT
(`1`); image/raster PMTiles packs are rejected at import with a Hebrew
error. Corrupt/invalid files are rejected without copying. Status:
accepted.

## D123 — Area picker warnings and child crop bounds

The vector root picker warns (yellow, never blocks) when bbox width or
height exceeds 10 km, and warns live when a manually entered bbox
partially extends outside the selected pack bounds
(`האזור הזה מחוץ למפה שבחרת — ייתכן שהמפה תיראה ריקה`); tree nodes show
a subtle warning icon for outside-pack bboxes. Preview center comes from
pack header bounds fit (fallback Tel Aviv 32.0853/34.7818 at zoom 9);
bbox drag plus editable 6-decimal lat/lng fields are both supported.
Child crop flow drags on the parent view, clamps to parent bounds,
converts via `geoFrame.metersToLonLat`, sets `anchorOnParent` to the NW
corner in parent meters, and inherits the same packId. Vector child
default names reuse depth prefixes with `nextFreeNumber` gap-fill; root
vector names use `מפה וקטורית ${n}`. Status: accepted.

## D124 — Bounds clipping, MapLibre lifecycle, and attribution

Vector tile rendering is visually dimmed outside the node bounds with
an SVG even-odd mask plus a non-scaling border outline; no `maxBounds`
restriction. MapLibre is destroyed/recreated with `map.remove()` when
leaving a vector node or changing pack/bounds, and the renderer dynamic-
imports MapLibre (JS + CSS) only when vector UI is active; main
dynamic-imports `pmtiles`. Attribution is the fixed English
`© OpenStreetMap contributors`, rendered as a plain non-interactive
overlay (`dir="ltr"`, bottom-left in RTL via logical inset) only when a
vector node is active (and in the preview dialog); MapLibre's built-in
attribution control is disabled and we never hide/move it. Status:
accepted.

## D125 — Vector children, meter-frame aggregation, and dependencies

Vector children exist for organization and focused sub-areas; sharpness
comes from the vector pack, not children. Children render in the parent
as rectangles derived through `geoFrame`, remain draggable via the
existing anchor mechanism, and `positionInFrame` /
`positionForAggregation` work across vector→vector, vector→image, and
image→vector chains (tests added). `isCalibratedMapNode` treats valid
vector nodes as metered; `canAddChild` allows vector parents subject to
depth limit. Added only `maplibre-gl@^6.23.1` and `pmtiles@^4.5.0`
(BSD-3-Clause, MIT-compatible), recorded in `THIRD_PARTY_NOTICES.md`.
`.gitignore` gains defensive `*.pmtiles`; no packs/ directory is
committed and mock packs live under `$TMPDIR`. Status: accepted.

## D126 — Electron main enables WebGL2 on Linux

`src/main/index.ts` appends `ignore-gpu-blocklist` and
`enable-unsafe-swiftshader` before `app.whenReady()`, scoped to Linux
(`process.platform === 'linux'`). Both are needed: the first skips
Chromium's preemptive GPU blocklist refusal (observed on Linux Mint), and
the second restores the software SwiftShader WebGL2 fallback removed in
Chromium >=137. The app only loads local content, so software rendering
is acceptable. Linux-only keeps Windows GPU behavior unchanged; the
platform check is trivial. Status: accepted.

## D127 — Vector map no-WebGL2 product state

`VectorMapLayer` probes `document.createElement('canvas').getContext('webgl2')`
via the pure `isWebgl2Available(probe?)` helper before importing or
constructing MapLibre. When WebGL2 is unavailable (or `new Map()` still
throws), it does not instantiate MapLibre and renders a Hebrew panel
inside the map pane: `מפה וקטורית דורשת תמיכת WebGL2. לא זוהה WebGL2
במחשב זה.` plus the hardware-acceleration/image-map hint. The panel is
pointer-events:none so the tree, layers, and entity tools continue to
work. No raster fallback is added. Status: accepted.

## D128 — MapLibre worker URL and map container sizing in Vite

With WebGL2 restored, two additional integration issues appeared in the
dev proof: MapLibre v6 derives its default module-worker URL from
`import.meta.url`, which resolves to the Vite prebundled deps directory
and causes `Worker failed to load`; `VectorMapLayer` now imports
`maplibre-gl/dist/maplibre-gl-worker.mjs?url` and calls
`setWorkerUrl(...)` before map construction. Also, MapLibre adds
`.maplibregl-map` to the same container div, whose stylesheet overrides
`position: absolute` with `position: relative`; the container selector
now explicitly matches both classes (`.vector-map-layer.maplibregl-map`)
with full width/height. Verified in dev: WebGL2 non-null, 510×504
MapLibre canvas, no worker errors, tiles render. Status: accepted.

## D129 — Default alert time editor visibility and nearest-ancestor inheritance

Vector map roots represent a country-level map, so the S0 default
`defaultAlertSeconds` editor (and the stored value created with new vector
roots) is hidden/omitted on vector roots; it is shown on vector depth 1+
nodes and remains shown on image roots and hidden on image depth 1+ nodes
(`shouldShowDefaultAlertEditor`). Shelter inheritance uses the new pure
`nearestAlertAncestor(nodeId, nodes)` helper (self-inclusive walk to the
first node with `defaultAlertSeconds`), falling back to
`settings.fallbackAlertSeconds`. `createShelterAt` and
`createCustomPolygonShelter` now take `mapNodes` and resolve the nearest
ancestor instead of root only; `ShelterFormDialog` uses the same helper for
its inherited-alert display/save value. Image maps keep identical behavior
because depth 1+ image defaults are never set. Status: accepted.

## D130 — Default alert cascade is subtree + nearest-ancestor scoped

`applyAlertCascade(project, nodeId, newAlertSeconds | undefined)` (in
`src/shared/map/alertCascade.ts`; `applyRootAlertCascade` remains an alias)
handles changes and clears on any map node. It updates only `mapDefault`
shelters in the changed node's subtree for which the changed node is the
nearest-with-default before or after the change; shelters under a closer
nested default are skipped, and manual/alertZone shelters are never touched.
When a node's default is cleared, affected shelters fall back to their next
nearest ancestor default or `settings.fallbackAlertSeconds`. Radius rules
follow D005/D056 (non-override recomputes; an override larger than the new
default is clamped with `radiusIsOverride = false`). Returns the same project
reference when nothing changes. Status: accepted.

## D131 — No S0 data migration

No schema or migration change is needed. Existing image maps and any pre-S0
vector-root `defaultAlertSeconds` values persist unchanged in data; their
editors are hidden for vector roots, while existing shelters still inherit
through nearest-ancestor. To change a vector area's alert time the user
creates an area (depth 1), sets its default, and moves/places shelters in
that area. New vector roots are created without `defaultAlertSeconds`. Status:
accepted.

## D132 — M16 labels: bundled Noto Sans glyph PBFs at build time

Noto Sans glyph PBFs are bundled offline under `resources/glyphs/` from
`protomaps/basemaps-assets` pinned at commit
`028c18f713baecad011301ff7a69acc39bcc2ae7`: two font stacks (`Noto Sans
Regular`, `Noto Sans Medium`) and nine ranges per stack, 1,668,048 bytes
(1.59 MiB) total. Glyphs are never fetched at runtime. `electron-builder.yml`
adds `extraResources: [{ from: resources/glyphs, to: glyphs }]` and excludes
`resources/glyphs/**` from `files` to avoid duplicating the bundle inside
`app.asar`. `OFL.txt` ships alongside the PBFs. Status: accepted.

## D133 — RTL via MapLibre built-in bidi (no text-direction property)

MapLibre GL JS 6.23.1 / style-spec 27.7.0 has no `text-direction` layout
property (style validation rejects it as unknown) and `setRTLTextPlugin` is
deprecated because MapLibre shapes and reorders RTL text itself with
`bidi-js`. M16 therefore uses one symbol layer per content type (no Hebrew/LTR
two-layer split and no plugin), with `text-field: ['coalesce', ['get',
'name:he'], ['get', 'name']]`. Dev proof verified "תל אביב–יפו" reads with ת
on the right and ב on the left (not mirrored). Status: accepted.

## D134 — Single-element font stacks; water italic deferred

`text-font` uses single-element arrays: `['Noto Sans Medium']` for places and
`['Noto Sans Regular']` for roads and water. MapLibre joins `text-font` with
`,` into one fontstack name when `glyphs` is set, so a stacked fallback would
request a nonexistent combined glyph directory; both bundled stacks include
Hebrew glyphs in `1280-1535`. Status: accepted.

## D135 — M16 symbol layers and verified pack schema filters

Four symbol layers were added after `roads`, in order: `water_labels`
(`water`, minzoom 4, point placement), `water_line_labels` (`water`, minzoom
10, `symbol-placement: line`, `kind=river`), `road_labels` (`roads`, minzoom
12, line placement, kinds `highway`/`major_road`/`medium_road`/`minor_road`),
and `place_labels` (`places`, minzoom 6, kinds `country`/`region`/`locality`/
`neighbourhood`/`macrohood`/`microhood`). Filters match the verified pack
schema: water labels select `kind` in `sea`/`ocean`/`lake` or
`kind='water'` with `kind_detail` in `lake`/`sea`/`ocean` (excluding generic
water such as marinas); places/roads/water use `coalesce(name:he, name)`.
Known pack limitation: the named Mediterranean feature (`Levantine Sea` /
`הים הלבנטיני`, `kind='sea'`) exists only in z7–z8 tiles as a point feature
at (34.05, 34.05); at z9+ the pack has only unnamed `kind='ocean'` polygons,
so the Mediterranean label is visible only when a view includes that point
at zoom ~7–8.9 (verified in a z7–z8 proof node) and is absent at whole-Israel
fit zoom (~6.5) or coast zoom (~9). Status: accepted.

## D136 — M16 glyph ranges

Ranges bundled per stack: `0-255`, `256-511`, `512-767`, `768-1023`,
`1024-1279`, `1280-1535`, `1536-1791`, `8192-8447`, `65024-65279`.
`1536-1791` covers Arabic fallback names, `8192-8447` covers General
Punctuation (en dash in "תל אביב–יפו", LRM), and `65024-65279` (Unicode
Arabic Presentation Forms-B) was added during dev proof after MapLibre's
Arabic shaping requested range 254 for Arabic-only place labels; bundling it
(Regular 68,701 B + Medium 69,691 B) eliminated 52 console warnings per load
and keeps total size at 1,668,048 bytes (< 2 MiB). Status: accepted.

## D137 — Water italic deferred

Noto Sans Italic is not bundled: its `1280-1535.pbf` has 48 glyphs and zero
Hebrew glyphs, so italic water labels would break "ימת הכנרת" / "הים
הלבנטיני". Water labels use `Noto Sans Regular` with blue `#3b7ea0` in M16.
Revisit only if a Hebrew-italic font becomes available. Status: accepted.

## D138 — Symbol sort-key direction

MapLibre `symbol-sort-key` sorts ascending, lower = higher priority.
Empirical pack values confirm direct expressions, no inversion:
places `['coalesce', ['get', 'sort_key'], ['get', 'min_zoom']]` (cities have
more negative `sort_key` than towns/neighbourhoods) and roads/water
`['coalesce', ['get', 'min_zoom'], 99]` (motorway 4, trunk 7, primary 8,
secondary/tertiary 10, minor roads 13–14). `sort_rank` is constant `400` on
every road kind and is unusable. Dev proof at dense central Tel Aviv (zoom
~14) showed major-road labels (Dizengoff, Ayalon, Ibn Gabirol, Arlozorov)
present and no missing labels. If the collision acceptance check fails in
future, revisit. Status: accepted.

## D139 — Glyph directory, IPC, and protocol

Glyphs resolve from `process.resourcesPath/glyphs` when `app.isPackaged` and
`app.getAppPath()/resources/glyphs` in dev/preview. `VectorMapLayer`'s lazy
protocol registration in `vectorProtocol.ts` registers `mikumit-glyphs://`
(alongside `mikumit-tiles://`), parsing `{fontstack}/{range}.pbf` (raw or
percent-encoded spaces) against the bundled allowlist. The renderer calls
the single new IPC channel `glyphs:getRange(fontstack, range) →
{ data: Uint8Array }`; main validates the exact fontstack allowlist and
range regex + bundled-range allowlist, reads
`<glyphsDir>/<fontstack>/<range>.pbf`, and caches bytes in memory. No new
dependency and no `types.ts` change. Status: accepted.

## D140 — M16 deferred items

POI labels, house numbers, building names, route numbers/highway shields,
user-customizable label styles, and a label language switcher are deferred to
M17+. Labels prefer `name:he` and fall back to `name` as-is. Codepoints
outside the bundled ranges fall back to MapLibre's local TinySDF rendering
with a one-time warning. Status: accepted.

## D141 — Water fill polygon filter and river/stream line layers

The bundled style's `water` fill had no filter and no minzoom, so MapLibre's
fill bucket triangulated `water` LineString features (rivers/streams at
z9+) as implicitly closed polygons, producing large blue shapes at low zoom.
The fill now filters to `['==', ['geometry-type'], 'Polygon']`. Added
`water_stream` (line, `kind=stream`, minzoom 14, width 0.5) and
`water_river` (line, `kind=river`, minzoom 9, width interpolated
exponential 1.6: z9=0, z9.5=1, z18=12), matching the upstream Protomaps
basemaps style and the verified pack schema (`kind` is river/stream/canal on
line features; `kind_detail` river/drain/lake is on water polygons). No new
dependency and no `types.ts` change. Status: accepted.

## D142 — About / Licences dialog

Added a read-only Hebrew About / Licences dialog (`AboutDialog`) with four
sections: MIT application code (LICENSE link, GitHub repo), OpenStreetMap /
ODbL 1.0 map attribution (ownership, unmodified redistribution, Protomaps,
Natural Earth, ODbL link), third-party libraries, and the local-only user
data statement. Entry points: `Info` button in the shared `ActionsSection`
row (visible in both edit and use modes) and an "אודות ורישיונות" button in
`MapEmptyState`; dialog state lives in `App.tsx`. All Hebrew strings are in
`i18n/he.ts` (`about`). Version comes from `package.json` via a Vite
`define` (`__APP_VERSION__`); no new IPC and no new dependency. Status:
accepted.

## D143 — Corner attribution is a link to OpenStreetMap copyright

`AttributionCorner` (`src/renderer/src/map/AttributionCorner.tsx`) renders the
exact English `© OpenStreetMap contributors` as an `<a target="_blank">` to
`https://www.openstreetmap.org/copyright`; the existing main-process
`setWindowOpenHandler` opens it in the system browser and denies a new
Electron window. Used in `MapPane` whenever a vector node is active (both
modes, independent of layer toggles) and in `CreateVectorMapDialog`'s
preview. CSS raises `.vector-attribution` to `z-index: 6` (above the vector
crop overlay) and makes it interactive with hover/focus styles and stronger
backing. Status: accepted.

## D144 — ODbL text and completed third-party notices

Added `LICENSES/ODbL-1.0.txt` with the verbatim ODbL 1.0 text from Open Data
Commons (`odbl-10.txt`) and `LICENSES/README.md` as a pointer. Completed
`THIRD_PARTY_NOTICES.md` with OpenStreetMap/Natural Earth attribution notes,
Protomaps basemaps (BSD-3 code, CC0 design, Tilezen/Mapzen MIT schema),
Heebo (OFL 1.1), and grouped MIT/ISC runtime libraries with canonical
copyright lines and correct SPDX IDs (d3-zoom, d3-selection, lucide-react are
ISC). `LICENSE` unchanged. Status: accepted.

## D145 — README licensing sections

README now has Hebrew primary sections "התחלה מהירה", "המפה", "הוספת מפות",
"רישיונות", plus English summary, "The map", and "Licensing", cross-linked.
"The map" states OSM ownership, ODbL 1.0, unmodified redistribution of
`israel.pmtiles`, Protomaps origin, Natural Earth, and the clickable
attribution; "Licensing" states that MIT does not extend to the map data.
Status: accepted.

## D146 — Version 1.1.0

Bumped `package.json` / `package-lock.json` to `1.1.0` (M15 vector map nodes
and M16 labels are unreleased feature additions since v1.0.1, plus licensing
clarity). Added `CHANGELOG.md`; synced `.github/workflows/release.yml`
release body. No tag, push, or release created in this session. Status:
accepted.

## D147 — Israel pack distributed as a release asset

`israel.pmtiles` (~186 MB) is distributed as a third GitHub release asset
alongside the exe and AppImage. It is not bundled inside the exe/AppImage
(no `extraResources` entry, no exe bloat) and not committed to git (over
GitHub's 100 MB git-file limit; `.gitignore` already ignores `*.pmtiles`).
The pack fits GitHub's 2 GiB per-file release-asset limit. The manual upload
step (`gh release upload v<version> israel.pmtiles`) is documented in a
comment in `.github/workflows/release.yml`; the release body lists the asset.
Status: accepted.

## D148 — Release page is the canonical source for the Israel pack

The About dialog and README state that `israel.pmtiles` is available on the
project release page; the dialog has a "הורדת מפת ישראל" button that opens
`https://github.com/OzSho/Mikumit/releases/latest` in the system browser.
The app never downloads the pack automatically; the user downloads it and
imports it through the existing M15 "ייבוא חבילת מפות" flow, which copies it
unmodified. Status: accepted.

## D149 — README Getting started flow

Getting started walks through: download app + download `israel.pmtiles` from
the same release page → import the pack → create a vector node → place
entities → assign → report. Protomaps daily builds and BBBike Israel extracts
are listed as alternatives for other regions or newer data, with the
`pmtiles extract` example and a third-party licence note. Status: accepted.

## D150 — Empty-state can create a vector map directly

`MapEmptyState` now renders a "צור מפה וקטורית" button (label reused from
`he.map.vectorMap.create`) alongside the existing "צור מפה ראשית" image
upload button, in a small centered `.map-empty-actions` row with the vector
button first and primary. Clicking it opens the existing
`CreateVectorMapDialog` unchanged; the dialog's own confirm handler creates
the root vector node, appends it to `mapNodes`, sets `activeMapNodeId` and
the active map node, and `App.tsx` switches from the empty state to
`MapWorkspace` automatically. No new props on `App.tsx`/`ActionsSection`,
no change to the image-upload flow, About dialog, dialog itself, or
`types.ts`, and no new dependency. Status: accepted.

## D151 — Version 1.1.1 and security audit fixes

Bumped `package.json` / `package-lock.json` to `1.1.1`. Contents since
v1.1.0 (unreleased): empty-state direct vector map creation (D150), plus
three same-class security hardening fixes — `isHeaderInfo` now validates
pack index bounds with `isValidBounds` (exported for tests), the
invalid-node remove button in `TreePanel` is edit-gated to
`appMode === 'edit'`, and `setWindowOpenHandler` only calls
`shell.openExternal` for `http(s)` URLs. `CHANGELOG.md` updated; the
release workflow body is version-agnostic (`github.ref_name`) so no workflow
change was needed. No `types.ts` change and no new dependency. Status:
accepted.

## D152 — RTL audit: logical CSS, portal direction, bidi isolation, LTR SVG math

The three RTL pieces already wired in M1 remain in place (`<html lang="he"
dir="rtl">`, `createTheme({ direction: 'rtl' })`, `CacheProvider` with
`rtlCache` using `stylis-plugin-rtl` + `prefixer`). In addition, every
Dialog, Menu, Popover, and Snackbar now receives `dir="rtl"` explicitly as
belt-and-braces alongside `document.dir` and the RTL emotion cache (the
i18n-rtl skill notes portals inherit `document.dir`; explicit `dir` keeps
portal content right-to-left even if the document attribute or cache ever
drifts). All renderer physical CSS longhands were checked: `.dev-corner`
`left` became `inset-inline-start`; no `marginLeft/Right`,
`paddingLeft/Right`, `borderLeft/Right`, corner radii, or physical
`textAlign` remain. Two physical `left:` values remain intentionally —
`CreateVectorMapDialog` and `MapPane` vector-crop drag-selection rectangles
use pointer `clientX/clientY` deltas relative to the preview box, which are
physical pixel coordinates by design (commented at each site). Directional
icons were classified: only `Glasses`, `Pencil`, `FileText`, `FolderDown`,
`FolderPlus`, `FolderUp`, `Info`, `Map`, `Plus`, `Save`, `Trash2` are used
and none are directional, so no icon mirroring is needed; the `TreePanel`
collapse glyph is now direction-aware (`▸` LTR / `◂` RTL, `▾` expanded).

Mixed-direction content is isolated with `<bdi>` via `src/renderer/src/ui/Bdi.tsx`
(`Bdi`, `BidiTemplate`) and Unicode isolates (U+2066…U+2069) via
`src/renderer/src/ui/bidi.ts` (`isolateBidiText`, `formatBidiTemplate`) for
attributes, SVG `<title>`/`<text>`, string-only props, and formatter helpers.
Numbers, coordinates, dates, times, percentages, counts, versions, paths,
and hex color codes inside Hebrew strings are wrapped; time-range strings in
`panels/format.ts` and SVG map tooltips/measure labels are isolated. Time
inputs and numeric coordinate inputs are `dir="ltr"`. The SVG map pane keeps
coordinate math LTR: `.map-svg` has `direction: ltr; unicode-bidi: isolate;`,
Hebrew SVG `<text>` elements (group labels, zone labels, child markers,
missing-image text) carry `dir="rtl"` individually, and the measure label is
`dir="ltr"`. `react-svg-dir.d.ts` augments React's `SVGAttributes` with the
standard `dir` attribute (React's SVG typings omit it). No entity, map,
domain, report, import, or export behavior changed; no dependency added;
`types.ts` untouched. Status: accepted.

## D153 — Design tokens: palette, CSS variables, spacing, radius, elevation, typography

`src/renderer/src/theme/tokens.ts` is the single source of palette tokens for
light and dark (`LIGHT_PALETTE`, `DARK_PALETTE`) with identical custom key
sets under `palette.custom` (border, focusRing, selection, surface, swatch,
overlay, map, report). `theme.ts` builds `lightTheme`/`darkTheme` through
`createTheme({ direction: 'rtl', palette, shape.borderRadius: 4,
spacing: 8, typography.fontFamily: Heebo })`; `theme` remains the light
export. `MUI` `Palette`/`PaletteOptions` are augmented in
`theme/muiPalette.d.ts`; `useAppPalette()` returns the active custom tokens
with a light-token fallback for isolated unit tests.

`theme/applyCssVars.ts` converts the active theme into `--mk-*` CSS custom
properties (every palette color, custom token flattening, spacing steps in
8px units, radii, typography scale, shadow aliases) and `main.tsx` applies
them synchronously before the first render (dark switching follows in S3).
`main.css` now contains no hex/rgb literals: every color, rgba, shadow,
radius, font size, gap/padding/margin references `--mk-*` variables. A
single radius family is used (`--mk-radius-sm` = `theme.shape.borderRadius`
= 4px for controls, `--mk-radius-md` = 8px for cards/dialogs/popovers,
`--mk-radius-pill`/`--mk-radius-circle` for pills/dots); existing 6px/10px
radii were consolidated to the 4px/8px family. Elevation uses
`theme.shadows` aliases (`--mk-shadow-1`, `--mk-shadow-2`,
`--mk-shadow-popover`, `--mk-shadow-dialog`). Typography is consolidated to
four CSS tokens (`--mk-font-xs/sm/md/lg`); the `:root { font-size: 150% }`
global text scale (D103) and Heebo theme font are unchanged. Spacing values
are expressed in `theme.spacing` steps via CSS variables that preserve the
current px equivalents (e.g. 6px = `--mk-space-0-75`) so layout does not
jump; `1px` hairline borders remain literal.

All component color literals under `src/renderer` were moved to
`theme.palette` custom/MUI tokens via `useAppPalette()` (map SVG layers,
markers, child markers, ghost, radius, zone, stacked badge, measure/
calibration tools, ShelterLayer full-badge uses `theme.palette.error`).
Deliberate non-themed exceptions (unchanged): `src/shared/reports/**`
(light-only report HTML/PDF document and CSS), `src/shared/map/coverageHeat.ts`
(map visualization palette like user colors), SPEC §12 seed colors in
`createEmptyProject`, and the default colour for a new shelter type
(`#1565C0` in `ShelterTypeDialog`) which is user data.

`theme/contrast.ts` is a pure WCAG 2.x helper (`parseColor`,
`compositeColor`, `relativeLuminance`, `contrastRatio`, `meetsAA`) with
reference-pair tests. `theme/contrast.test.ts` checks both themes:
text tokens ≥ 4.5:1; `*.main` vs `contrastText` ≥ 4.5:1; semantic surface
text pairs ≥ 4.5:1; selection/link/primary accents ≥ 4.5:1/3:1; control
border and focus ring ≥ 3:1; light/dark custom key parity; and map tokens
at documented thresholds — `map.entityHalo` (white in both themes) ≥ 3:1
against worst-case dark map backgrounds (`#000000`, `#121212`, `#1e1e1e`);
`map.groupLabel` vs `map.canvas` ≥ 4.5:1; `map.labelHalo` vs `map.groupLabel`
≥ 3:1 with `map.labelHalo` vs `map.canvas` recorded as a near-canvas knockout
(≥ 1:1 by design); `map.stackBadgeText` vs `map.stackBadgeBg` ≥ 4.5:1 in
both themes; `map.groupBadgeText` vs `map.groupMarker` ≥ 4.5:1;
`map.placeholderText` vs `map.placeholderFill` ≥ 4.5:1; fixed-white
attribution text vs background composited over black ≥ 4.5:1; report text
vs report paper ≥ 4.5:1. `warning.main` darkened to `#8a4b00` (6.80:1 on
white; MUI's default warning failed AA), `info.main` set to `#01579b`
(7.40:1 on white), `error.main`/`success.main` verified. No `types.ts`
change, no new dependency, no entity/map/report/import/export behavior
change. Status: accepted.

## D154 — Dark mode: mirrored themes, toggle, persistence, halo instead of recolor

Adds a dark palette (`DARK_PALETTE`) with the same keys/structure as light
(`LIGHT_PALETTE`), including every `palette.custom.*` token. `theme.ts`
exports `lightTheme` and `darkTheme`; `ThemeRoot` swaps them with
`palette.mode` light/dark, keeps `direction: 'rtl'` and the RTL emotion cache,
applies `--mk-*` CSS variables and `color-scheme` in a layout effect, and
listens to `prefers-color-scheme` while preference is `'system'`. Preference
is `'light' | 'dark' | 'system'`, persisted in `localStorage` under
`mikumit.theme`, default `'system'`, read/validated on boot (unknown values
fall back to `'system'`) and applied synchronously in `main.tsx` before the
first render (no inline script; CSP unchanged). The toggle lives in
`ActionsSection` (visible in both edit and view modes) and cycles
`light → dark → system` using Lucide `Sun`/`Moon`/`Monitor` icons (all
non-directional); tooltip and `aria-label` come from `he.theme`
(`מצב תצוגה`, `בהיר`, `כהה`, `לפי המערכת`). Choosing the 3-state cycle keeps
the default `'system'` reachable; a 2-state toggle would abandon it.

What is NOT themed: map content (uploaded images, PMTiles vector tiles,
MapLibre canvas), user-chosen shelter type colours, zone colours, and
coverage heat colours (all remain as chosen/rendered); report HTML/PDF
preview and PDF output stay light-paper (fixed `report.paper`/`report.text`
tokens); the vector-map attribution corner keeps its fixed white background
and dark text in both themes for ODbL legibility; the dev-only corner keeps
its own overlay tokens. SVG entity strokes keep user-chosen colours: a
width-extended `map.entityHalo` underlay outline (white in both themes;
invisible on light maps, visible on dark maps) is drawn behind shelter
footprints/polygons and zone polygons with `pointer-events="none"` so clicks
still hit the real shape; app-chosen SVG labels use theme tokens and dark
label halos. Contrast is verified for both themes in `contrast.test.ts`
(including map tokens) and the map halo check against worst-case dark map
backgrounds. No `types.ts` change; no new dependency; no entity/map/report
behavior change. Status: accepted.

## D156 — Theme preference is not ProjectData

Theme preference is a viewer/device preference stored in `localStorage`
(`mikumit.theme`), not in `ProjectData` (`shelter-data.json`) and not in the
project folder; it does not travel with an exported/imported project or USB
data folder. It is read and applied before first render to avoid a theme
flash, and survives app restarts. This differs deliberately from edit/view
mode, which remains session-only per D058. Status: accepted.

## D155 — Accessibility gates: jsx-a11y, vitest-axe, Electron axe E2E, focus/motion, manual checklist

WCAG 2.2 AA is the target. Three automated gates plus a manual checklist:
(1) `eslint-plugin-jsx-a11y@6.10.2` flat-config recommended rules plus
explicit error rules (`alt-text`, `aria-props`, `aria-proptypes`, `aria-role`,
`control-has-associated-label`, `label-has-associated-control`,
`no-noninteractive-element-interactions`, `click-events-have-key-events`,
`no-static-element-interactions`, `media-has-caption`, `anchor-is-valid`) and
`eslint --cache . --max-warnings=0`; the plugin has no `button-name`/`label`
rule names — the equivalents are `control-has-associated-label` and
`label-has-associated-control`, and `control-has-associated-label` ignores
native inputs whose external `<label htmlFor>` association is enforced by
`label-has-associated-control`. Findings fixed: `autoFocus` props replaced by
programmatic refs/effects (CustomPolygonShelterDialog, NameDialog,
CalibrationDialog, ImportImageDialog, MapPane crop modal); StackedMarker
popover `div onClick` moved to Popover `slotProps.paper` stopPropagation;
progressbar got `aria-labelledby`/`aria-valuenow`; clickable SVG entities
(GroupLayer, ShelterLayer rect/polygon, ZoneLayer, StackedMarker badge) got
`role="button"`, `tabIndex={0}`, Hebrew `aria-label`, and Enter/Space
activation (new `he.map.entities.stackBadgeLabel`; GroupLayer visual text is
DOM-ordered to match its aria-label so `label-content-name-mismatch` passes);
ReportPreviewDialog scrollable DialogContent got `tabIndex={0}`; 32
pre-existing Prettier warnings cleared in a separate mechanical `eslint . --fix`
formatting pass. (2) `vitest-axe@0.1.0` + `axe-core@4.14.1` + approved `jsdom`
devDependency: component a11y tests use per-file
`// @vitest-environment jsdom` (existing node-env tests unaffected) and run
16 component/interaction tests in both light and dark themes (Button,
IconButton, Dialog, TextField, Menu, Popover, Tooltip, Switch, Checkbox,
RadioGroup, Select, Alert, Snackbar, CircularProgress, AttributionCorner,
ShelterLayer halo+keyboard interaction proving the halo has
`pointer-events: none` and clicks/Enter still select the shelter). jsdom has
no layout/canvas, so `color-contrast` is disabled in jsdom and measured
contrast is covered by `theme/contrast.test.ts`; page-level best-practice
rules (`region`, `landmark-one-main`, `page-has-heading-one`) are excluded
for isolated component renders. (3) `@playwright/test@1.66.1` +
`@axe-core/playwright@4.14.1` (Electron E2E) scans the built app in real
Chromium with axe-core WCAG 2.2 AA tags in both themes (empty state, About
dialog, CreateVectorMapDialog, main map view + tree panel, Shelter form
dialog, Assignment dialog, Report preview dialog = 14 checks); Playwright's
Electron context does not support `browserContext.newPage` used internally by
`AxeBuilder`, so the fixture injects `axe-core/axe.min.js` into the Electron
page and runs `axe.run(document, ...)` with the same tags (no browser
download). Internal-only WMTS settings dialog is skipped per public scope;
native OS pickers and main-process dialogs are not covered. Focus management:
MUI Dialog defaults are untouched (focus trap/return); custom modal cards use
a new `useModalFocus` hook (Tab/Shift+Trap, initial focus, optional Escape,
restore focus) and `:focus-visible` ring uses `--mk-color-focus-ring`; no
custom `outline: none/0`. Reduced motion: global `prefers-reduced-motion`
CSS override plus MapLibre `reduceMotion` option; d3-zoom has no animated
transitions. `MANUAL-A11Y.md` documents the keyboard walk in LTR/RTL and both
themes, NVDA on the packaged Windows `.exe`, the non-themed exceptions, and
the fact that automated scans cover only part of accessibility. No
`types.ts` change and no entity/map/report/import/export behavior change; new
devDependencies are limited to the approved list (+ approved `jsdom`).
Status: accepted.

## D157 — App icon, favicon, and lockup assets

The app icon (`build/icon.png`, `icon-512.png`, `icon-256.png`, `icon.ico`,
`resources/icon.png` for the Linux `BrowserWindow` icon) comes from the
symbol-only source (`only icon without text.png`), not the wordmark lockup:
the lockup is horizontal (~3:1) and unreadable at 16–32 px. Source PNGs
already have transparency, so no white-keying was done; faint alpha halo
noise (alpha ≤ 15) is zeroed before trimming, then the trimmed symbol is
centred on a transparent square at ~80 % occupancy. `build/icon.ico` carries
6 sizes (256/128/64/48/32/16) built by Pillow (system python3, no new
project dependency). Favicons and lockups live in `src/renderer/public/`
(electron-vite renderer root is `src/renderer`, so Vite's default public dir
serves at `/` and is copied to `out/renderer`); in-app URLs use `./…`
because production loads `out/renderer/index.html` over `file://` with
`base: './'`, where root-absolute paths would break. About dialog shows
`./logo-light.png` / `./logo-dark.png` (512×512 square, opaque) chosen by
`useThemeStore` `resolved`; README header uses the trimmed transparent
`./logo-header.png` (800×263) as a single `<img>` because its blue/white
ink is readable on both GitHub themes. `build/icon.icns` stays on the macOS
template default (macOS is not a packaging target). Status: accepted.

## D158 — Version 1.2.0

Release v1.2.0 (2026-12-29) collects the logo/icon commit (D157) and the
UI-quality milestone (D152–D156: RTL audit, design tokens, dark mode,
accessibility gates, Electron axe E2E). `package.json` and
`package-lock.json` bumped to 1.2.0; `CHANGELOG.md` updated. Pushing tag
`v1.2.0` triggers the Release workflow (Linux AppImage + Windows portable);
`israel.pmtiles` is uploaded manually to the GitHub release after creation
per D147. Status: accepted.
