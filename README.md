# מיקומית (Mikumit)

<img src="src/renderer/public/logo-header.png" width="500" alt="מיקומית">

[![Release workflow](https://github.com/OzSho/Mikumit/actions/workflows/release.yml/badge.svg)](https://github.com/OzSho/Mikumit/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/OzSho/Mikumit)](https://github.com/OzSho/Mikumit/releases/latest)

**English summary:** Mikumit is a portable desktop app (Windows 10+ / Linux)
for mapping bomb shelters, groups, and manual assignments on offline maps
(local image maps and PMTiles vector maps), with straight-line coverage radii,
time-aware capacity, and a Hebrew RTL UI. It stores data in a single local
JSON file plus `maps/` and `packs/` folders next to the executable. There is
no auto-assignment and no telemetry. The application code is released under
the MIT license ([LICENSE](LICENSE)). Vector map data is © OpenStreetMap
contributors, licensed under ODbL 1.0 — see [The map](#the-map) and
[Licensing](#licensing). No map pack is bundled inside the app; the Israel
map pack (`israel.pmtiles`) is a separate release asset.

Language: [עברית](#עברית) · [English](#english)

---

## עברית

### מה זה

אפליקציית שולחן עבודה ניידת (Windows 10+ / Linux) למיפוי מקלטים, קבוצות
ושיוכים ידניים על גבי מפות (תמונות מקומיות ומפות וקטוריות PMTiles), עם
רדיוסי כיסוי במרחק אווירי, קיבולת תלוית־זמן, דוחות JSON/PDF וממשק עברי RTL.
האפליקציה נטענת מקבצים מקומיים בלבד ואינה מתחברת לשירות חיצוני, ואינה אוספת
טלמטריה. חבילת מפת ישראל (`israel.pmtiles`) מופצת כקובץ נפרד בדף השחרורים,
לא בתוך קובץ ההפעלה.

### תכונות

- מיפוי מקלטים וקבוצות על תמונות מפה מקומיות עם כיול פיקסלים־למטר.
- מפות וקטוריות (PMTiles) עם ייבוא חבילת מפות, תצוגה חדה בכל זום, בחירת אזור בגרירה או בקואורדינטות, ותתי-מפות וקטוריות.
- תוויות שמות על גבי המפה (שמות מקומות, כבישים ומים בגופן Noto Sans מובנה, ללא CDN).
- עץ מפות היררכי: מקום → אזור → בניין → פירוט (עד 4 רמות).
- סוגי מקלט מובנים (מקלט רווח, מיגונית, ממ״ד, מקלט, ממ״ק) וסוגים מותאמים אישית.
- צורות פוליגון מותאמות אישית למקלטים.
- שיוך ידני בלבד עם פיצול קבוצה בין מספר מקלטים וחלונות זמן (כולל חציית חצות).
- חישוב שיא תפוסה, התראות עומס יתר (אזהרה בלבד, ללא חסימה), ורשימת קבוצות לא מכוסות.
- אזורי כיסוי ואזורי התראה עם אחוזי כיסוי ומפת חום.
- שתי מצבים: עריכה (`edit`) ושימוש/קיוסק (`use`).
- ייבוא וייצוא JSON (מיזוג או החלפה), ייצוא לתיקייה, ודוחות PDF.
- היסטוריית ביטול/חזרה בסשן, שמירה ידנית ושמירה אוטומטית.
- ממשק עברי RTL מלא עם גופן Heebo (מובנה, ללא CDN).
- מסך "אודות ורישיונות" (נגיש מכפתור המידע בסרגל הפעולות גם במצב עריכה וגם במצב צפייה) עם ייחוס OpenStreetMap/ODbL ופרטי הרישיונות.

### הורדה

הורידו את הגרסה האחרונה מדף [Releases](https://github.com/OzSho/Mikumit/releases/latest):

- **Windows:** `mikumit-<version>-portable.exe` — קובץ נייד, ללא התקנה.
- **Linux:** `mikumit-<version>.AppImage` — לאחר ההורדה: `chmod +x mikumit-<version>.AppImage && ./mikumit-<version>.AppImage`.
- **מפת ישראל:** `israel.pmtiles` — נכס נפרד באותו דף שחרורים (כ־186 MB). האפליקציה אינה מורידה אותו אוטומטית; מורידים אותו ומייבאים אותו ידנית (ראו [התחלה מהירה](#התחלה-מהירה)).

### דרישות מערכת

- Windows 10 ומעלה (x64) או Linux (x64).
- אין צורך בהתקנה; הקבצים ניידים וניתנים להרצה מכונן USB.
- הרצת ה־AppImage עשויה לדרוש FUSE; אם אינו מותקן ניתן להריץ עם `--appimage-extract-and-run`.
- מפות וקטוריות דורשות תמיכה ב־WebGL2 (בדרך כלל מופעל באמצעות האצת חומרה).

### התחלה מהירה

1. הורידו את קובץ האפליקציה (`mikumit-<version>-portable.exe` או `mikumit-<version>.AppImage`) מדף [השחרורים](https://github.com/OzSho/Mikumit/releases/latest).
2. הורידו את `israel.pmtiles` מאותו דף שחרורים (הנכס השלישי, כ־186 MB).
3. הפעילו את האפליקציה, לחצו על כפתור המפה בסרגל הפעולות ("צור מפה וקטורית"), לחצו על "ייבוא חבילת מפות" ובחרו את `israel.pmtiles`.
4. צרו צומת מפה וקטורית מעל ישראל (גררו מלבן על התצוגה המקדימה או הזינו קואורדינטות).
5. הציבו מקלטים וקבוצות על המפה, שייכו קבוצות למקלטים (שיוך ידני עם חלונות זמן), והפיקו דוח.

בקצרה: פתיחת מפה → הצבת מקלט → הצבת קבוצה → שיוך → דוח.
אפשר גם ליצור מפת תמונה מקומית מכפתור "צור מפה ראשית" במסך הריק, בלי חבילת PMTiles.

### המפה

המפה המוצגת באפליקציה מבוססת על נתוני OpenStreetMap. כל נתוני המפה שייכים
ל-OpenStreetMap contributors ומופצים תחת רישיון Open Database License (ODbL)
1.0. אנחנו לא יצרנו את המפה, ולא אנחנו הבעלים שלה.

חבילת `israel.pmtiles` מופצת כמות שהיא (unmodified) מדף השחרורים של הפרויקט.
נתוני המפה: © OpenStreetMap contributors, ODbL 1.0. החבילה מקורה ב-Protomaps
(protomaps.com) וכוללת גם נתונים מ-Natural Earth (public domain).

ייחוס הנדרש לפי הרישיון: **© OpenStreetMap contributors** — מוצג תמיד בפינת
המפה הווקטורית (גם במצב עריכה וגם במצב צפייה, ללא תלות בשכבות) ובלחיצה עליו
נפתח <https://www.openstreetmap.org/copyright>. רישיון הנתונים: ODbL 1.0 —
הטקסט המלא נמצא גם ב-[`LICENSES/ODbL-1.0.txt`](LICENSES/ODbL-1.0.txt).

אם יש לכם שאלה על הנתונים — פנו ל-OpenStreetMap Foundation. אנחנו רק מפיצים
אותם יחד עם האפליקציה, ללא שינוי.

רישיון ה-MIT של קוד האפליקציה אינו חל על נתוני המפה. נתוני המפה הם תחת ODbL
1.0. ראו [רישיונות](#רישיונות).

### הוספת מפות

- **ייבוא חבילה:** בסרגל הפעולות לחצו על סמל המפה ("צור מפה וקטורית"), ואז על "ייבוא חבילת מפות" ובחרו קובץ `.pmtiles`. האפליקציה מעתיקה את הקובץ כמות שהוא לתיקיית `packs/` (ללא שינוי) ובודקת שהוא מכיל אריחים וקטוריים (MVT).
- **ייחוס:** כל חבילה שמייבאים חייבת להיות מבוססת על נתוני OpenStreetMap עם הייחוס המתאים, או לעמוד ברישיון שלה. אם משתמשים בחבילה של צד שלישי — יש לפעול לפי הרישיון של אותה חבילה.
- **מקורות נוספים:**
  - [Protomaps builds](https://protomaps.com/builds) — בניות יומיות של Protomaps Basemap.
  - [BBBike extracts](https://download.bbbike.org/osm/bbbike/Israel/) — חילוץ אזורי של ישראל (לחלופין, לאזורים אחרים או נתונים חדשים יותר אפשר להוריד חילוץ מותאם מ-[BBBike](https://extract.bbbike.org/)).
- **יצירת חבילה בעצמכם (אופציונלי):** הכלי `pmtiles extract` יכול לחלץ אזור מקובץ Protomaps:

  ```bash
  pmtiles extract https://build.protomaps.com/YYYYMMDD.pmtiles israel.pmtiles --bbox=34.2,29.4,35.9,33.4
  ```

  ראו את [התיעוד של Protomaps](https://docs.protomaps.com/pmtiles/cli) לפרטים.

### איפה הנתונים וגיבוי

- הנתונים נשמרים ליד קובץ ה־exe הנייד (או ליד ה־AppImage) בקובץ `shelter-data.json`, התמונות בתיקייה `maps/`, וחבילות המפות הווקטוריות בתיקייה `packs/`.
- אם התיקייה לקריאה בלבד, הנתונים נשמרים בתיקיית המשתמש (`%APPDATA%` ב־Windows, `~/.config` ב־Linux) ומוצגת הודעה.
- **גיבוי:** העתיקו את כל תיקיית הנתונים (`shelter-data.json` + `maps/`). קבצי `.bak` נוצרים אוטומטית בגלגול שמירות.
- אין מסד נתונים ואין ענן; הכל קבצים מקומיים.

### ייבוא וייצוא

- **ייצוא פרויקט JSON:** קובץ `ProjectData` גולמי (ללא תמונות).
- **ייצוא פרויקט לתיקייה:** כותב `shelter-data.json` + `maps/`; התיקייה כשירה גם כתיקיית נתונים (אפשר להעתיק אותה לכונן USB לצד ה־exe).
- **ייבוא מקובץ:** מטא־דאטה בלבד; תמונות חסרות מוצגות כאיור חסר ומופיעות כאזהרה.
- **ייבוא מתיקייה:** קורא `shelter-data.json` + `maps/`; תיקייה לא שלמה נדחית.
- **מיזוג:** פריטים חדשים מתווספים; פריט זהה אינו משתנה; פריט עם אותו מזהה ותוכן שונה נשמר מקומית ומופיע ברשימת התנגשויות. המיזוג הוא שלב ביטול אחד.
- **החלפה:** הפרויקט הנכנס מחליף את הקיים; ההיסטוריה נמחקת ולא ניתן לבטל.

### מצבים

- **עריכה (edit):** כל הכלים — הוספה, עריכה ומחיקה של מקלטים, קבוצות, סוגים, שיוכים ואזורים, כיול, ייבוא/ייצוא ודוחות.
- **שימוש/קיוסק (use):** תצוגה מהירה ללא כלי עריכה; שכבות, חיפוש, מדידה, תצוגת פרטים וסטאקרים עדיין זמינים. המצב אינו נשמר בפרויקט, והאפליקציה עולה תמיד במצב עריכה.

### רישיונות

| רכיב | רישיון |
|---|---|
| קוד האפליקציה (מקור) | MIT — ראו [`LICENSE`](LICENSE) |
| נתוני המפה | © OpenStreetMap contributors, ODbL 1.0 — [`LICENSES/ODbL-1.0.txt`](LICENSES/ODbL-1.0.txt), <https://www.openstreetmap.org/copyright> |
| ספריות צד שלישי | ראו [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |

**The MIT licence on the application code does not extend to the map data.
The map data is ODbL.** רישיון ה-MIT על קוד האפליקציה אינו חל על נתוני המפה;
נתוני המפה מופצים תחת ODbL 1.0.

### בנייה מהמקור

נדרש Node.js 22 ומערכת עם npm.

```bash
npm install
npm run dev          # הרצה בפיתוח
npm test             # בדיקות יחידה (Vitest)
npm run typecheck    # בדיקת טיפוסים
npm run build        # בנייה ל-out/
npm run build:linux  # בנייה ל-dist/ (AppImage)
npm run build:win    # בנייה ל-dist/ (Windows portable; דורש Windows או Wine)
```

לבנייה ישירה עם electron-builder:

```bash
npx electron-builder --linux AppImage
npx electron-builder --win portable
```

### מגבלות ידועות

- אין שיוך אוטומטי — שיוך ידני בלבד.
- הכיסוי הוא רדיוס במרחק אווירי בלבד; אין מסלולים, איזוכרונים או זמני הליכה.
- צורות פוליגון מותאמות אישית נתמכות, אך עריכת צורתן מוגבלת לשינוי גודל סביב המרכז.
- שיוך בין מפות שונות (צמתי מפה שונים) חסום.
- אין המרת סכמה מגרסאות קודמות (migrations) — קובץ עם `schemaVersion` גבוה מהנתמך נדחה.
- ייבוא JSON בלבד אינו מעביר תמונות.
- אין ייצוא ZIP; ייצוא לתיקייה הוא הצורה הניידת.
- אין חתימת קוד, עדכון אוטומטי, טלמטריה או דיווח קריסות.
- אדפטר נתונים מרוחק (`remote`) הוא שלד ולא ממומש בגרסה זו.
- קבצי תמונה יתומים אינם נמחקים אוטומטית בעת מחיקת צומת מפה.
- חבילת המפה (`israel.pmtiles`) אינה מובנית בתוך ה־exe או ה־AppImage; יש להוריד אותה מדף השחרורים ולייבא אותה ידנית. אין הורדה אוטומטית.
- מפות וקטוריות דורשות WebGL2; במחשב ללא WebGL2 מוצגת הודעה בעברית ואין נפילה למפת תמונה.
- פירוט מלא של ההחלטות והמגבלות נמצא ב־[DECISIONS.md](DECISIONS.md) וב־[SPEC.md](SPEC.md).

### תרומה

Issues ו־Pull Requests מתקבלים בברכה. אין צורך ב־CLA. נא לשמור על `src/shared/domain/types.ts` ועל הנוסחאות בתחום ללא שינוי אלא אם יש הצדקה מפורשת, ולהריץ `npm test` לפני שליחה.

### תודות

- [Electron](https://www.electronjs.org/), [electron-vite](https://electron-vite.org/), [electron-builder](https://www.electron.build/)
- [React](https://react.dev/) ו־[MUI](https://mui.com/)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [d3-zoom](https://github.com/d3/d3-zoom) ו־[d3-selection](https://github.com/d3/d3-selection)
- [lucide-react](https://lucide.dev/)
- גופן [Heebo](https://fonts.google.com/specimen/Heebo) דרך `@fontsource/heebo`
- [MapLibre GL JS](https://maplibre.org/), [PMTiles](https://github.com/protomaps/PMTiles), [Protomaps Basemaps](https://github.com/protomaps/basemaps) וגליפי [Noto Sans](https://github.com/protomaps/basemaps-assets) — ראו [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- נתוני מפה: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Natural Earth](https://www.naturalearthdata.com/)
- [Vitest](https://vitest.dev/)

---

## English

### Summary

Mikumit is a portable Electron desktop application for mapping bomb shelters
and groups, drawing straight-line coverage radii, calibrating local map
images, and manually assigning groups to shelters with time windows. It
supports local image maps and PMTiles vector maps, ships a Hebrew RTL UI,
stores everything in a local `shelter-data.json` plus `maps/` and `packs/`
folders, and supports JSON/folder import and export and PDF reports.

Language: [עברית](#עברית) · [English](#english)

### Download

Get the latest release from [Releases](https://github.com/OzSho/Mikumit/releases/latest):

- **Windows:** `mikumit-<version>-portable.exe` (no installer)
- **Linux:** `mikumit-<version>.AppImage` (`chmod +x` and run)
- **Israel map pack:** `israel.pmtiles` — a separate release asset on the same
  page (~186 MB). It is not bundled inside the executable or AppImage, and the
  app does not download it automatically.

### Getting started

1. Download the app (`mikumit-<version>-portable.exe` or
   `mikumit-<version>.AppImage`) from the release page.
2. Download `israel.pmtiles` from the same release page.
3. Run the app, open the map action ("צור מפה וקטורית"), click
   "ייבוא חבילת מפות", and select `israel.pmtiles`.
4. Create a vector node over Israel, place shelters and groups, assign groups
   to shelters, and export a report.

### The map

The map shown in the app is based on OpenStreetMap data. All map data belongs
to OpenStreetMap contributors and is licensed under the Open Database License
(ODbL) 1.0. We did not create the map and we do not own it.

`israel.pmtiles` is distributed unmodified from the project's release page.
Map data: © OpenStreetMap contributors, ODbL 1.0. The pack originates from
Protomaps (protomaps.com) and also includes data from Natural Earth (public
domain).

Attribution required by the licence: **© OpenStreetMap contributors** — shown
persistently in the corner of the vector map (edit and view modes, independent
of layer toggles) and clickable to
<https://www.openstreetmap.org/copyright>. Licence text:
[`LICENSES/ODbL-1.0.txt`](LICENSES/ODbL-1.0.txt).

Data questions belong to the OpenStreetMap Foundation. We only redistribute
the data with the application, unmodified.

### Licensing

| Component | Licence |
|---|---|
| Application code | MIT — see [`LICENSE`](LICENSE) |
| Map data | © OpenStreetMap contributors, ODbL 1.0 — [`LICENSES/ODbL-1.0.txt`](LICENSES/ODbL-1.0.txt), <https://www.openstreetmap.org/copyright> |
| Third-party libraries | See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |

**The MIT licence on the application code does not extend to the map data.
The map data is ODbL.** Additional alternatives for other regions or newer
data: [Protomaps builds](https://protomaps.com/builds) and
[BBBike extracts](https://download.bbbike.org/osm/bbbike/Israel/). Any
third-party pack you import must follow its own licence.

### Known limitations

No auto-assignment; straight-line radius only; cross-map-node assignment is
blocked; no schema migrations; JSON-only import does not transfer images; no
code signing, auto-update, telemetry, or crash reporting; the Israel map pack
is a separate release asset that must be downloaded and imported manually;
vector maps require WebGL2. Full details are in [SPEC.md](SPEC.md) and
[DECISIONS.md](DECISIONS.md).
