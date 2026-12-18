# Shelter Manager — SPEC

> **Note (post-M8):** This SPEC documents the v1 baseline (M1–M8).
> Milestones M9 onward, and every delta from this document, are
> recorded in `DECISIONS.md`. Where `SPEC.md` and `DECISIONS.md`
> conflict, **`DECISIONS.md` wins** — SPEC is the design intent, not
> the running truth.

## 0. Purpose
Portable desktop app (Windows 10+ / Linux) for mapping bomb shelters and the
people assigned to them, with straight-line coverage radii, time-aware
capacity, and a Hebrew RTL UI.

## 1. Non-negotiables
Any change requires an explicit entry in DECISIONS.md.

1. **No auto-assignment.** Assignment is manual only.
2. **Coverage radius is a straight-line circle.** No routing, no isochrones,
   no walking-time polygons.
3. **Radius override is clamped to the computed default.** Larger values are
   rejected with a warning. The user may only choose smaller.
4. **Persistence is a single ProjectData JSON file** (`shelter-data.json`)
   with atomic writes and one writer. Auxiliary config files
   (`source.json`, `map-source.json`, `ortho-map.json`, `layers/*.geojson`)
   live alongside it and are NOT part of ProjectData. No SQLite in v1.
5. **UI is Hebrew, RTL, Heebo.** Strings are externalized, but only Hebrew ships.
6. **Overcapacity is a warning, never a hard block.**
7. **`src/shared/domain/types.ts` is frozen** — changes require an explicit
   DECISIONS entry. **Additive optional fields are allowed** with a
   D-entry (existing projects load unchanged, schemaVersion stays). Removing
   or renaming fields breaks existing data and requires migration.

## 2. Glossary
- Shelter type: reusable template (rehavam, migunit, ...). Carries m²/person,
  default area, footprint shape, color.
- Shelter: an instance of a type placed on a map.
- Group: a labelled headcount with its own location.
- Assignment: `(group, shelter, count, timeWindows[])`. Splits allowed.
- Coverage zone: user-drawn polygon for analysis.
- Alert zone: polygon + alert seconds (online mode).
- Map node: one image in the place → area → building tree.
- Mode: `edit` or `use` (kiosk).

## 3. Capacity and area
Default ratio: **0.25 m²/person** (4 people per m²), per type override allowed.

- If source is `area`: `capacityPeople = floor(areaM2 / m2PerPerson)`.
- If source is `people`: `capacityPeople` is the input; `areaM2` is derived
  as `capacityPeople * m2PerPerson` for display only.
- Every shelter must have at least one of area or capacity. The other is derived.

## 4. Radius and alert time
Defaults: walking speed **1.3 m/s**, safety factor **0.8**.
defaultRadiusMeters = alertSeconds * 1.3 * 0.8

Examples: 90s → 93.6 m; 60s → 62.4 m.

- Offline: the **root map node** holds `defaultAlertSeconds`, editable by the
  user. Shelters inherit it unless manually overridden.
- Online: `AlertZone` polygons supply `alertSeconds`. If no zone matches,
  fall back to `settings.fallbackAlertSeconds` (default 60).
- Manual override is always allowed, but **clamped to `defaultRadiusMeters`**.
  If the user enters a larger value, clamp and show a warning.
- Same shelter type in two cities can have different radii because alert time
  differs by location.

## 5. Time windows
- `TimeWindow = { startMinute, endMinute, days? }` with minutes `0..1439`.
- `endMinute <= startMinute` means the window wraps past midnight; the engine
  splits it into `[start, 1440)` and `[0, end)`.
- Windows are **per assignment** (group A can be in shelter X 08:00–14:00 and
  in shelter Y 14:00–17:00).
- A group may have several windows.
- Peak concurrency is computed exactly with a **sweep-line over interval
  endpoints**; the 24h display bar uses 15/30/60-minute buckets
  (`settings.displayBucketMinutes`).
- Minute resolution is not a storage grid; it is the unit used for intervals.

## 6. Shelter utilization
For each shelter, over all assignments:
- `assignedPeakPeople = max over minutes of sum(count of active assignments)`.
- `utilizationPercent = assignedPeakPeople / capacityPeople * 100`.
- `isOverCapacity = assignedPeakPeople > capacityPeople` → warning icon.
- `fullAtAllTimes = assignedPeakPeople == capacityPeople` for every minute.
- `hasFreeCapacityAtAllTimes = assignedPeakPeople < capacityPeople` for every minute.
- `freeSlots` = complement intervals of active assignments, per day.
- `coveredAtAllTimes` means "there is at least one group assigned at every
  minute"; the UI may label it "מכוסה בכל שעות היממה".

## 7. Maps
- Offline map node = image + `pixelsPerMeter` calibration.
- Calibration UI: click 2 points on the image, enter the real distance in
  meters. No rotation.
- Local frame: origin = image top-left, x right, y down, units = meters.
- Tree: `place (0) → area (1) → building (2) → custom/detail (3)`. Max depth 3
  (4 levels). Breadth unlimited.
- Child node stores `anchorOnParent` in the parent's meter frame.
- Shelter and group positions are stored in their node's local meter frame.
- Online map: adapter supplies the same node interface, plus optional `geo`.
- **Two independent toggles:** map source (offline/online) × data source
  (local JSON/remote). All 4 combinations must be supported.

## 8. Coverage zones
- Assignment-based:
  - `demandPeople(zone)` = sum of `group.headcount` for groups whose location
    point is inside the zone polygon.
  - `coveredPeople(zone)` = sum of `assignment.count` where the group location
    is inside the zone AND the assigned shelter's radius covers that point.
  - `coveragePercent = coveredPeople / demandPeople * 100`.
- Zones are analysis-only; they do not constrain assignment.
- Also produce the **uncovered people list**: groups with headcount not fully
  assigned to any shelter whose radius covers them.

## 9. UX
- Hebrew only, RTL, Heebo.
- Two modes: **edit** and **use/kiosk**. Kiosk hides editing controls and is
  fast to open.
- Layers toggle: shelters, groups, radius circles, coverage zones, alert zones,
  coverage heat, full shelters, still-available shelters.
- Search/filter shelters and groups.
- Stacked markers for multiple shelters at the same coordinate; badge + expand list.
- Shelter is placed as a **shape**, not a pin: built-in type footprints are
  real-meter shapes that scale with the map; custom polygon drawing allowed.
- Manual assignment only. Split editor per group: rows of
  `{shelter, count, timeWindows[]}`, remainder shown.
- Undo/redo in v1.
- Manual Save button + debounced autosave.
- Import JSON: user chooses **merge** or **replace**.

## 10. Persistence
- Single JSON file, `schemaVersion`, migration stub.
- Atomic write: temp file → rename. Keep a `.bak` rotation. One writer only.
- Data lives next to the **original** portable exe. If that folder is
  read-only, fall back to `%APPDATA%` with a visible notice.
- Adapter interface: `LocalJsonAdapter` in v1; `RemoteAdapter` is a stub that
  throws "not implemented".

## 11. Reports
- JSON export per selection (shelter / group / zone) and full project.
- PDF via `webContents.printToPDF` (browser handles bidi + font embedding),
  one PDF per selection, with print preview.
- Shelter report fields: capacity, area, type, alert seconds, radius, assigned
  groups with counts, utilization %, construction/inspection dates.
- Group report: headcount, assignments with counts and windows, remainder.
- Zone report: demand, covered, coverage %, uncovered groups.

## 12. Built-in seed data (editable)
All `m2PerPerson = 0.25`.

| id | name | default area | footprint | color |
|---|---|---|---|---|
| rehavam | מקלט רווח | 20 m² | 4×5 m | #2E7D32 |
| migunit | מיגונית | 9 m² | 3×3 m | #1565C0 |
| mamad | ממ״ד | 9 m² | 3×3 m | #6A1B9A |
| miklat | מקלט | 100 m² | 10×10 m | #EF6C00 |
| mamak | ממ״ק | 50 m² | 5×10 m | #00838F |

The user can add, edit, and delete types. Seed values are not sacred.

## 13. Scope
**v1:** offline JSON + offline maps + manual assignment + coverage + zones +
reports (JSON/PDF) + two modes + time windows + search + stacked markers +
import merge/replace + shelter-type editor.

**v2:** online map adapter, online data adapter, optional `.deb`, per-person
records.

**Out of scope (do not build):** auto-assign, routing/isochrones, backup
shelters, multi-writer/concurrent editing, map rotation, English UI, offline
geocoding, real-time alerts, individual person records.

## 14. Build order
| Milestone | Deliverable | Proof |
|---|---|---|
| M1 | Scaffold + deps + RTL Hebrew shell + packaging config | `npm run dev`; AppImage runs |
| M2 | Domain core + Vitest | all formulas tested |
| M3 | LocalJsonAdapter | kill-mid-write leaves valid file; read-only fallback |
| M4 | Map pane + calibration + sub-map tree + measure tool | calibrate photo, place meter-true shape |
| M5 | Entities on map + stacked markers + toggles + filters | 3 rehavam on one building expand correctly |
| M6 | CRUD + split assignment + warnings + undo/redo + modes | group 100 split 60/40 with windows |
| M7 | Reports JSON + PDF + print preview | Hebrew PDF renders correctly |
| M8 | Import merge/replace + portable `.exe` + AppImage + USB smoke test | run from USB with data beside exe |


