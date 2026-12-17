# מיקומית (Mikumit)

[![Release workflow](https://github.com/OzSho/Mikumit/actions/workflows/release.yml/badge.svg)](https://github.com/OzSho/Mikumit/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/OzSho/Mikumit)](https://github.com/OzSho/Mikumit/releases/latest)

**English summary:** Mikumit is a portable desktop app (Windows 10+ / Linux)
for mapping bomb shelters, groups, and manual assignments on offline or online
maps, with straight-line coverage radii, time-aware capacity, and a Hebrew RTL
UI. It stores data in a single local JSON file plus a `maps/` folder next to
the executable. There is no auto-assignment and no telemetry. Released under
the MIT license; see [LICENSE](LICENSE).

---

## עברית

### מה זה

אפליקציית שולחן עבודה ניידת (Windows 10+ / Linux) למיפוי מקלטים, קבוצות
ושיוכים ידניים על גבי מפות (אופליין או מקוון), עם רדיוסי כיסוי במרחק אווירי,
קיבולת תלוית־זמן, דוחות JSON/PDF וממשק עברי RTL. האפליקציה נטענת מקבצים
מקומיים בלבד, אינה מתחברת לשירות חיצוני אלא אם תגדירו שרת WMTS משלכם, ואינה
אוספת טלמטריה.

### תכונות

- מיפוי מקלטים וקבוצות על תמונות מפה מקומיות עם כיול פיקסלים־למטר.
- עץ מפות היררכי: מקום → אזור → בניין → פירוט (עד 4 רמות).
- סוגי מקלט מובנים (מקלט רווח, מיגונית, ממ״ד, מקלט, ממ״ק) וסוגים מותאמים אישית.
- צורות פוליגון מותאמות אישית למקלטים.
- שיוך ידני בלבד עם פיצול קבוצה בין מספר מקלטים וחלונות זמן (כולל חציית חצות).
- חישוב שיא תפוסה, התראות עומס יתר (אזהרה בלבד, ללא חסימה), ורשימת קבוצות לא מכוסות.
- אזורי כיסוי ואזורי התראה עם אחוזי כיסוי ומפת חום.
- שתי מצבים: עריכה (`edit`) ושימוש/קיוסק (`use`).
- ייבוא וייצוא JSON (מיזוג או החלפה), ייצוא לתיקייה, ודוחות PDF.
- מפה מקוונת (WMTS) עם בדיקת חיבור, תצוגה מקדימה ושמירת הגדרות מקומית.
- היסטוריית ביטול/חזרה בסשן, שמירה ידנית ושמירה אוטומטית.
- ממשק עברי RTL מלא עם גופן Heebo (מובנה, ללא CDN).

### הורדה

הורידו את הגרסה האחרונה מדף [Releases](https://github.com/OzSho/Mikumit/releases/latest):

- **Windows:** `mikumit-<version>-portable.exe` — קובץ נייד, ללא התקנה.
- **Linux:** `mikumit-<version>.AppImage` — לאחר ההורדה: `chmod +x mikumit-<version>.AppImage && ./mikumit-<version>.AppImage`.

### דרישות מערכת

- Windows 10 ומעלה (x64) או Linux (x64).
- אין צורך בהתקנה; הקבצים ניידים וניתנים להרצה מכונן USB.
- הרצת ה־AppImage עשויה לדרוש FUSE; אם אינו מותקן ניתן להריץ עם `--appimage-extract-and-run`.

### איפה הנתונים וגיבוי

- הנתונים נשמרים ליד קובץ ה־exe הנייד (או ליד ה־AppImage) בקובץ `shelter-data.json`, והתמונות בתיקייה `maps/`.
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

### הגדרות מפה מקוונת (WMTS)

- בהגדרות (`גלגל השיניים` → `מפה מקוונת (WMTS)`) מזינים כתובת שרת (http/https), שם שכבה ואסימון (token).
- **אסימון אינו כלול בפרויקט ואינו מגיע עם האפליקציה** — כל משתמש מספק את השרת והאסימון שלו.
- `בדוק חיבור` טוען אריח בודד סביב נקודת המרכז שהוזנה ומאשר שהחיבור עובד (שלב A); התצוגה המקדימה מציגה את האריח.
- `שמור` כותב את ההגדרות לקובץ `map-source.json` בתיקיית הנתונים (הרשאות `600` במערכות POSIX). האסימון נשמר בקובץ מקומי ואינו מוצפן.
- כתובות המוצגות בממשק מוסתרות (`***`); האסימון אינו נרשם ביומנים או בהודעות שגיאה.

### מצבים

- **עריכה (edit):** כל הכלים — הוספה, עריכה ומחיקה של מקלטים, קבוצות, סוגים, שיוכים ואזורים, כיול, ייבוא/ייצוא ודוחות.
- **שימוש/קיוסק (use):** תצוגה מהירה ללא כלי עריכה; שכבות, חיפוש, מדידה, תצוגת פרטים וסטאקרים עדיין זמינים. המצב אינו נשמר בפרויקט, והאפליקציה עולה תמיד במצב עריכה.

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
- פירוט מלא של ההחלטות והמגבלות נמצא ב־[DECISIONS.md](DECISIONS.md) וב־[SPEC.md](SPEC.md).

### רישיון

הפרויקט מופץ תחת רישיון MIT. ראו [LICENSE](LICENSE).

### תרומה

Issues ו־Pull Requests מתקבלים בברכה. אין צורך ב־CLA. נא לשמור על `src/shared/domain/types.ts` ועל הנוסחאות בתחום ללא שינוי אלא אם יש הצדקה מפורשת, ולהריץ `npm test` לפני שליחה.

### תודות

- [Electron](https://www.electronjs.org/), [electron-vite](https://electron-vite.org/), [electron-builder](https://www.electron.build/)
- [React](https://react.dev/) ו־[MUI](https://mui.com/)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [d3-zoom](https://github.com/d3/d3-zoom) ו־[d3-selection](https://github.com/d3/d3-selection)
- [lucide-react](https://lucide.dev/)
- גופן [Heebo](https://fonts.google.com/specimen/Heebo) דרך `@fontsource/heebo`
- [Vitest](https://vitest.dev/)

---

## English

### Summary

Mikumit is a portable Electron desktop application for mapping bomb shelters
and groups, drawing straight-line coverage radii, calibrating local map
images, and manually assigning groups to shelters with time windows. It ships
a Hebrew RTL UI, stores everything in a local `shelter-data.json` plus a
`maps/` folder, and supports JSON/folder import and export, PDF reports, and
optional online WMTS basemap settings.

### Download

Get the latest release from [Releases](https://github.com/OzSho/Mikumit/releases/latest):

- **Windows:** `mikumit-<version>-portable.exe` (no installer)
- **Linux:** `mikumit-<version>.AppImage` (`chmod +x` and run)

### Known limitations

No auto-assignment; straight-line radius only; cross-map-node assignment is
blocked; no schema migrations; JSON-only import does not transfer images; no
code signing, auto-update, telemetry, or crash reporting. Full details are in
[SPEC.md](SPEC.md) and [DECISIONS.md](DECISIONS.md).

### License

MIT — see [LICENSE](LICENSE).
