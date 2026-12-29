export const he = {
  app: {
    title: 'מיקומית',
    loading: 'טוען נתונים…',
    loadError: 'שגיאה בטעינת הנתונים',
    retry: 'ניסיון נוסף'
  },
  shell: {
    workspacePlaceholder: 'אזור העבודה ייבנה בשלבים הבאים'
  },
  common: {
    fit: 'התאם לתצוגה',
    save: 'שמור',
    undo: 'ביטול פעולה',
    redo: 'ביצוע מחדש',
    requiredName: 'יש להזין שם'
  },
  modes: {
    viewMode: 'מצב צפיה',
    editMode: 'מצב עריכה'
  },
  theme: {
    label: 'מצב תצוגה',
    light: 'בהיר',
    dark: 'כהה',
    system: 'לפי המערכת'
  },
  actions: {
    title: 'פעולות'
  },
  map: {
    loadingImage: 'טוען תמונה…',
    imageLoadFailed: 'לא ניתן להציג את התמונה',
    missingImage: 'תמונה חסרה: {src}',
    noActiveNode: 'לא נבחרה מפה',
    uncalibrated: 'המפה אינה מכוילת',
    calibrated: 'המפה מכוילת',
    childUncalibrated: 'לא מכוייל',
    kind: {
      place: 'מקום',
      area: 'אזור',
      building: 'בניין',
      custom: 'פירוט'
    },
    defaultNames: {
      root: 'מפה ראשית',
      vectorRoot: 'מפה וקטורית',
      area: 'אזור',
      building: 'בניין',
      detail: 'פירוט'
    },
    tools: {
      pan: 'גרירה',
      measure: 'מדידה',
      calibrate: 'כיול',
      placeGroup: 'הוספת קבוצה',
      drawZone: 'שרטוט אזור'
    },
    placement: {
      hint: 'לחצו על המפה להצבה; Escape לביטול',
      groupHint: 'לחצו על המפה להוספת קבוצה; Escape לביטול',
      zoneHint: 'לחצו להוספת נקודות; לחיצה כפולה או לחיצה על הנקודה הראשונה סוגרת; Escape לביטול',
      calibrateFirst: 'יש לכייל את המפה לפני הצבת ישויות'
    },
    defaults: {
      groupPrefix: 'קבוצה',
      zonePrefix: 'אזור'
    },
    customPolygon: {
      hint: 'לחצו להוספת נקודות; לחיצה כפולה או לחיצה על הנקודה הראשונה סוגרת; Escape לביטול',
      title: 'יצירת מקלט מפוליגון',
      area: 'שטח הפוליגון (מ״ר)',
      derivedCapacity: 'קיבולת נגזרת (נפשות)',
      capacity: 'קיבולת (נפשות)',
      tooSmall: 'השטח קטן מדי ליצירת מקלט',
      invalidCapacity: 'יש להזין קיבולת שלמה בין 1 ל-{max}',
      confirm: 'יצירה',
      cancel: 'ביטול'
    },
    calibration: {
      title: 'כיול מרחק',
      hint: 'לחצו על שתי נקודות במפה כדי לכייל את המרחק',
      realMetersLabel: 'מרחק אמיתי (מטר)',
      meterSuffix: 'מ׳',
      previewLabel: 'תצוגה מקדימה',
      invalidMeters: 'יש להזין מרחק חיובי של 0.01 מטר לפחות',
      zeroPixelDistance: 'לא ניתן לכייל בין שתי נקודות זהות',
      confirm: 'אישור',
      cancel: 'ביטול'
    },
    measure: {
      calibrateFirst: 'יש לכייל את המפה לפני מדידה'
    },
    breadcrumb: {
      label: 'נתיב המפה'
    },
    tree: {
      title: 'עץ המפות',
      addRoot: 'הוספת מפה ראשית',
      addChild: 'הוספת תת-מפה',
      expandNode: 'הצגת תתי-מפות',
      collapseNode: 'הסתרת תתי-מפות',
      rename: 'שינוי שם',
      renameTitle: 'שינוי שם מפה',
      renameLabel: 'שם המפה',
      deleteNode: 'מחיקת מפה',
      rootNotDeletable: 'לא ניתן למחוק מפת שורש',
      depthLimit: 'לא ניתן להוסיף תת-מפה: הגעת לרמה המקסימלית (ארבע רמות)',
      parentUncalibrated: 'יש לכייל את המפה לפני הוספת תת-מפה'
    },
    nodeToolbar: {
      label: 'פעולות מפה',
      addRoot: '+ מפה ראשית',
      addChild: '+ תת-מפה',
      rename: 'שנה שם',
      delete: 'מחק',
      situationReport: 'דוח מצב'
    },
    addChild: {
      anchorHint: 'לחץ על המיקום במפה שבו תרצה למקם את תת-המפה',
      cancelAnchor: 'ביטול'
    },
    childDrag: {
      calibrateFirst: 'יש לכייל את המפה לפני גרירת תת-מפות'
    },
    delete: {
      title: 'מחיקת מפה',
      body: 'המחיקה תסיר את המפה ואת כל תתי-המפות שלה.',
      warningTitle: 'שימו לב: הישויות והשיוכים התלויים במפות הנמחקות יימחקו גם הם',
      referenceCounts:
        'מפות: {nodes}, מקלטים: {shelters}, קבוצות: {groups}, אזורי כיסוי: {zones}, שיוכים: {assignments}',
      warningProceed: 'המחיקה תסיר את כל הישויות והשיוכים המפורטים לעיל.',
      confirm: 'מחיקה',
      cancel: 'ביטול'
    },
    importImage: {
      titleRoot: 'יצירת מפה ראשית',
      titleChild: 'הוספת תת-מפה',
      dimensionsLabel: 'ממדים',
      nameLabel: 'שם המפה',
      previewAlt: 'תצוגה מקדימה של התמונה',
      confirm: 'אישור',
      cancel: 'ביטול',
      pickFailed: 'בחירת התמונה נכשלה',
      importFailed: 'ייבוא התמונה נכשל'
    },
    empty: {
      message: 'אין עדיין מפה בפרויקט',
      createRoot: 'צור מפה ראשית'
    },
    rootAlert: {
      label: 'זמן התראה ברירת מחדל (שניות)',
      suffix: 'שניות',
      invalid: 'יש להזין מספר שניות חיובי'
    },
    vectorMap: {
      missingPack: 'חבילת מפות חסרה: {id}',
      create: 'צור מפה וקטורית',
      title: 'יצירת מפה וקטורית',
      packLabel: 'חבילת מפות',
      noPacks: 'אין חבילות מפות — יש לייבא חבילה תחילה',
      importPack: 'ייבוא חבילת מפות',
      importError: 'ייבוא חבילת המפות נכשל: {message}',
      invalidPackType: 'סוג האריחים בחבילה אינו נתמך (נדרשת מפת וקטור MVT)',
      invalidPack: 'קובץ החבילה אינו תקין',
      previewAlt: 'תצוגה מקדימה של חבילת המפות',
      dragHint: 'גררו מלבן על התצוגה המקדימה לבחירת האזור, או הזינו קואורדינטות',
      north: 'צפון (קו רוחב)',
      south: 'דרום (קו רוחב)',
      east: 'מזרח (קו אורך)',
      west: 'מערב (קו אורך)',
      sizeLabel: 'גודל האזור: {width} × {height} מ׳',
      sizeWarning: 'האזור גדול מ-10 ק״מ × 10 ק״מ — ייתכן שהתצוגה תהיה כבדה',
      outsidePackWarning: 'האזור הזה מחוץ למפה שבחרת — ייתכן שהמפה תיראה ריקה',
      nameLabel: 'שם המפה',
      confirm: 'יצירה',
      cancel: 'ביטול',
      invalidCoordinate: 'יש להזין מספר תקין',
      invalidBounds: 'הגבולות אינם תקינים (צריך צפון > דרום ומזרח > מערב)',
      missingPackWarning: 'חבילת מפות חסרה: {id}',
      cropTitle: 'יצירת תת-מפה וקטורית',
      cropHint: 'גררו מלבן על המפה לבחירת תת-המפה; Escape לביטול',
      webglUnavailableTitle: 'מפה וקטורית דורשת תמיכת WebGL2. לא זוהה WebGL2 במחשב זה.',
      webglUnavailableHint:
        'יש להפעיל האצת חומרה בהגדרות מערכת ההפעלה או הדפדפן, או להשתמש במפת תמונה.'
    },
    invalidNodes: {
      notice: '{count} מפות לא תקינות — ניתן למחוק אותן מעץ המפות',
      dismiss: 'הבנתי',
      badge: 'מפה לא תקינה',
      delete: 'מחיקה',
      unknownName: 'מפה ללא שם'
    },
    entities: {
      shelterTooltip: '{name} · {capacity} נפש · {area} מ״ר',
      full: 'מלא',
      groupTooltip: '{label} · {headcount} נפש',
      groupLabel: '{label} · {headcount}',
      stackPopoverTitle: 'מקלטים באותה נקודה',
      stackBadgeLabel: 'מקלטים באותה נקודה: {count}',
      stackEntry: '{name} · {capacity} נפש · {area} מ״ר'
    }
  },
  palette: {
    title: 'סוגי מקלטים',
    manage: 'ניהול סוגים',
    calibrateFirst: 'יש לכייל את המפה לפני הצבת ישויות',
    footprintRect: '{width}×{height} מ׳',
    footprintPolygon: 'צורה חופשית'
  },
  typeManager: {
    title: 'ניהול סוגי מקלטים',
    add: 'הוספת סוג',
    edit: 'עריכה',
    delete: 'מחיקה',
    close: 'סגירה',
    inUse: '{count} מקלטים משתמשים בסוג זה',
    deleteTitle: 'מחיקת סוג מקלט',
    deleteBody: 'המחיקה תסיר את סוג המקלט.',
    confirmDelete: 'מחיקה',
    cancel: 'ביטול',
    m2PerPerson: 'מ״ר לאדם',
    defaultArea: 'שטח ברירת מחדל',
    footprint: 'צורה',
    customPolygon: 'סמן מרחב מוגן על פי פוליגון'
  },
  layers: {
    title: 'שכבות',
    shelters: 'מקלטים',
    groups: 'קבוצות',
    radiusCircles: 'מעגלי רדיוס',
    coverageZones: 'אזורי כיסוי',
    coverageHeat: 'חום כיסוי'
  },
  filters: {
    title: 'סינון מקלטים',
    full: 'מקלטים מלאים',
    available: 'עדיין זמינים'
  },
  groupsPanel: {
    title: 'קבוצות',
    add: 'הוסף קבוצה',
    empty: 'אין קבוצות בפרויקט'
  },
  uncovered: {
    title: 'קבוצות לא מכוסות',
    filteredBy: 'מסונן לפי אזור: {name}',
    clearFilter: 'ניקוי סינון',
    empty: 'אין קבוצות לא מכוסות',
    headcount: 'נפשות',
    covered: 'מכוסות',
    uncovered: 'לא מכוסות',
    temporal: 'פער בשעות'
  },
  days: {
    short: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']
  },
  time: {
    fullDay: 'כל היום',
    allDays: 'כל הימים',
    noWindows: 'ללא חלונות זמן',
    wrapHint: 'החלון חוצה חצות'
  },
  units: {
    meters: 'מ׳',
    people: 'נפשות',
    squareMeters: 'מ״ר',
    seconds: 'שניות'
  },
  forms: {
    common: {
      save: 'שמור',
      cancel: 'ביטול'
    },
    shelter: {
      title: 'עריכת מקלט',
      label: 'תווית',
      type: 'סוג מקלט',
      capacitySource: 'מקור קיבולת',
      sourceArea: 'לפי שטח',
      sourcePeople: 'לפי נפשות',
      areaM2: 'שטח (מ״ר)',
      capacityPeople: 'קיבולת (נפשות)',
      derivedArea: 'שטח נגזר (מ״ר)',
      derivedCapacity: 'קיבולת נגזרת (נפשות)',
      alertSource: 'מקור התראה',
      alertMapDefault: 'ברירת מחדל של המפה',
      alertManual: 'הזנה ידנית',
      alertSeconds: 'זמן התראה (שניות)',
      alertInherited: 'זמן ההתראה נקבע לפי מפת השורש',
      radiusOverride: 'דריסת רדיוס ידנית',
      radiusOverrideMeters: 'רדיוס (מ׳)',
      radiusEffective: 'רדיוס בפועל: {radius} מ׳',
      radiusClamped: 'הרדיוס הוגבל לרדיוס ברירת המחדל',
      constructionDate: 'תאריך בנייה',
      lastInspectionDate: 'תאריך בדיקה אחרונה',
      positionX: 'X (מ׳)',
      positionY: 'Y (מ׳)',
      rotationDeg: 'סיבוב (מעלות)',
      widthM: 'רוחב (מ׳)',
      heightM: 'עומק (מ׳)',
      dimensions: 'מידות (מ׳)',
      notes: 'הערות',
      invalidType: 'יש לבחור סוג מקלט',
      invalidArea: 'יש להזין שטח חיובי',
      invalidCapacity: 'יש להזין קיבולת חיובית',
      invalidCustomCapacity: 'יש להזין קיבולת שלמה בין 1 ל-{max}',
      invalidWidth: 'יש להזין רוחב חיובי',
      invalidHeight: 'יש להזין עומק חיובי',
      invalidAlert: 'יש להזין זמן התראה חיובי',
      invalidRadius: 'יש להזין רדיוס חיובי',
      invalidDate: 'תאריך לא תקין (YYYY-MM-DD)',
      invalidPosition: 'יש להזין מיקום מספרי',
      invalidRotation: 'יש להזין סיבוב בין 0 ל-360 מעלות'
    },
    group: {
      title: 'עריכת קבוצה',
      titleAdd: 'הוספת קבוצה',
      label: 'תווית',
      headcount: 'מספר נפשות',
      positionX: 'X (מ׳)',
      positionY: 'Y (מ׳)',
      notes: 'הערות',
      invalidLabel: 'יש להזין תווית',
      invalidHeadcount: 'יש להזין מספר נפשות שלם וחיובי',
      invalidPosition: 'יש להזין מיקום מספרי'
    },
    type: {
      titleAdd: 'הוספת סוג מקלט',
      titleEdit: 'עריכת סוג מקלט',
      name: 'שם',
      m2PerPerson: 'מ״ר לאדם',
      defaultAreaM2: 'שטח ברירת מחדל (מ״ר)',
      widthM: 'רוחב (מ׳)',
      heightM: 'עומק (מ׳)',
      color: 'צבע',
      polygonReadonly: 'צורה חופשית — עריכת צורה אינה זמינה בגרסה זו',
      invalidName: 'יש להזין שם',
      invalidM2: 'יש להזין מ״ר לאדם חיובי',
      invalidDefaultArea: 'יש להזין שטח ברירת מחדל חיובי',
      invalidWidth: 'יש להזין רוחב חיובי',
      invalidHeight: 'יש להזין עומק חיובי',
      invalidColor: 'יש לבחור צבע תקין'
    }
  },
  assignment: {
    peakBlocked: 'השיא בו-זמנית הוא {peak} נפשות בשעה {minute}, מעל {headcount} נפשות בקבוצה',
    titleAdd: 'הוספת שיוך',
    titleEdit: 'עריכת שיוך',
    group: 'קבוצה',
    shelter: 'מקלט',
    selectGroup: 'בחירת קבוצה',
    selectShelter: 'בחירת מקלט',
    count: 'מספר נפשות',
    timeWindows: 'חלונות זמן',
    addWindow: 'הוספת חלון זמן',
    deleteWindow: 'מחיקת חלון',
    start: 'התחלה',
    end: 'סיום',
    days: 'ימים',
    fullDayWindow: 'כל היום',
    wrapHint: 'החלון חוצה חצות',
    invalidGroup: 'יש לבחור קבוצה',
    invalidShelter: 'יש לבחור מקלט',
    invalidCount: 'יש להזין מספר נפשות שלם וחיובי',
    countTooHigh: 'הכמות גדולה ממספר הנפשות בקבוצה',
    invalidWindows: 'יש להזין לפחות חלון זמן תקין אחד',
    invalidWindow: 'יש להזין שעות תקינות',
    invalidDays: 'יש לבחור לפחות יום אחד',
    duplicateDays: 'לא ניתן לבחור יום פעמיים',
    crossNode: 'לא ניתן לשייך קבוצה ומקלט ממפות שונות',
    distance: 'מרחק מהקבוצה למקלט: {distance} מ׳ / רדיוס המקלט: {radius} מ׳',
    outsideRadius: 'הקבוצה מחוץ לרדיוס המקלט',
    liveRemainder: 'יישארו לא משויכים בשיא: {count}',
    liveShelterFree: 'מקום פנוי במקלט: {count}',
    shelterWarning: 'השיוך יגרום לחריגה מקיבולת המקלט: {peak} מתוך {capacity}',
    add: 'הוספת שיוך',
    edit: 'עריכה',
    delete: 'מחיקה'
  },
  groupDetail: {
    peakLabel: 'שיא משויכים בו-זמנית',
    remainderLabel: 'לא משויכים בשיא',
    sumLabel: 'סה״כ הקצאות',
    assignmentsTitle: 'שיוכים',
    location: 'מיקום',
    mapNode: 'מפה',
    showShelter: 'הצג מקלט',
    deleteTitle: 'מחיקת קבוצה',
    deleteBody: 'המחיקה תסיר את הקבוצה ואת כל השיוכים שלה.',
    deleteCount: '{count} שיוכים יוסרו.'
  },
  zoneDetail: {
    rename: 'שינוי שם',
    renameTitle: 'שינוי שם אזור',
    nameLabel: 'שם האזור',
    metricsTitle: 'מדדי כיסוי',
    demand: 'ביקוש',
    covered: 'מכוסה',
    coveragePercent: 'אחוז כיסוי',
    uncoveredCount: 'לא מכוסה',
    showUncovered: 'הצג קבוצות לא מכוסות באזור',
    deleteTitle: 'מחיקת אזור',
    deleteBody: 'המחיקה תסיר את אזור הכיסוי.',
    confirmDelete: 'מחיקה',
    cancel: 'ביטול'
  },
  details: {
    title: 'פרטי ישות',
    shelterTitle: 'מקלט',
    groupTitle: 'קבוצה',
    zoneTitle: 'אזור',
    label: 'תווית',
    type: 'סוג',
    capacity: 'קיבולת',
    area: 'שטח',
    capacitySource: 'מקור קיבולת',
    alertSeconds: 'זמן התראה (שניות)',
    radius: 'רדיוס (מ׳)',
    constructionDate: 'תאריך בנייה',
    lastInspectionDate: 'תאריך בדיקה אחרונה',
    position: 'מיקום (X/Y מ׳)',
    notes: 'הערות',
    utilization: 'ניצול',
    peak: 'שיא',
    overCapacity: 'חריגה מקיבולת',
    incomingAssignments: 'שיוכים נכנסים',
    noAssignments: 'אין שיוכים',
    assignmentCount: '{count} נפשות',
    showGroup: 'הצג קבוצה',
    edit: 'עריכה',
    delete: 'מחיקה',
    deleteShelterTitle: 'מחיקת מקלט',
    deleteShelterBody: 'המחיקה תסיר את המקלט ואת כל השיוכים אליו.',
    deleteShelterCount: '{count} שיוכים יוסרו.',
    confirmDelete: 'מחיקה',
    cancel: 'ביטול',
    sourceArea: 'לפי שטח',
    sourcePeople: 'לפי נפשות',
    notSet: 'לא הוגדר',
    unknownType: 'סוג לא ידוע',
    unknownGroup: 'קבוצה לא ידועה',
    noteTitle: 'הערות'
  },
  search: {
    title: 'חיפוש',
    label: 'חיפוש',
    placeholder: 'חיפוש לפי שם',
    count: 'מקלטים: {shelters}, קבוצות: {groups}'
  },
  reports: {
    button: 'דוח',
    situationButton: 'דוח מצב',
    exportProject: 'ייצוא פרויקט',
    exportProjectJson: 'ייצוא פרויקט (JSON)',
    exportProjectFolder: 'ייצוא פרויקט לתיקייה',
    exportFolderSuccess: 'הפרויקט יוצא לתיקייה: {path}',
    exportFolderError: 'שגיאה בייצוא הפרויקט לתיקייה: {message}',
    exportPdf: 'ייצוא PDF',
    exportJson: 'ייצוא JSON',
    close: 'סגור',
    previewTitle: 'תצוגה מקדימה של הדוח',
    savedSuccess: 'הדוח נשמר בהצלחה',
    savedSimple: 'הדוח נשמר',
    saveError: 'שגיאה בשמירה: {message}'
  },
  import: {
    menuButton: 'ייבוא פרויקט',
    menuFile: 'ייבוא מקובץ',
    menuFolder: 'ייבוא מתיקייה',
    errorTitle: 'שגיאה בייבוא פרויקט',
    previewTitle: 'ייבוא פרויקט',
    parseError: 'שגיאה בקריאת JSON: {message}',
    fileReadError: 'קריאת קובץ הייבוא נכשלה: {message}',
    folderReadError: 'קריאת תיקיית הייבוא נכשלה: {message}',
    folderMissingData: 'התיקייה אינה מכילה את הקובץ {fileName}',
    folderIncomplete: 'תיקייה לא שלמה: חסרים {count} קבצי תמונה',
    sourceLabel: 'מקור',
    sourceFile: 'קובץ',
    sourceFolder: 'תיקייה',
    incomingProject: 'פרויקט נכנס',
    metaName: 'שם הפרויקט: {name}',
    schemaVersion: 'גרסת סכמה: {version}',
    mapsIncluded: 'תמונות במצורף: {count}',
    missingImagesBanner: '{count} תמונות חסרות — יוצגו כאיור חסר',
    missingImagesShort: '{count} תמונות חסרות',
    modeLabel: 'אופן הייבוא',
    modeMerge: 'מיזוג עם הפרויקט הקיים',
    modeReplace: 'החלפת הפרויקט הקיים',
    replaceWarning: "הפרויקט הנוכחי יימחק ולא ניתן יהיה לשחזר דרך 'בטל'",
    conflictsHeader: '{count} פריטים קיימים יישמרו בגרסה המקומית',
    conflictsNote: 'לא ניתן לבחור פריט-פריט; ערוך ידנית לאחר הייבוא אם יש צורך',
    conflictLocal: 'מקומי: {label}',
    conflictIncoming: 'נכנס: {label}',
    apply: 'ייבא',
    cancel: 'ביטול',
    close: 'סגור',
    loadingLocalMaps: 'טוען רשימת תמונות מקומית…',
    localMapsError: 'טעינת רשימת התמונות המקומית נכשלה: {message}',
    applyFailed: 'הייבוא נכשל: {message}',
    copyErrors: 'שגיאה בהעתקת תמונות: {message}',
    snackbarImported: 'יובאו: {items}',
    snackbarNoItems: 'יובאו: 0 פריטים',
    skippedConflicts: 'דולגו {count} פריטים קיימים',
    kinds: {
      shelters: 'מקלטים',
      groups: 'קבוצות',
      coverageZones: 'אזורי כיסוי',
      alertZones: 'אזורי התראה',
      assignments: 'שיוכים',
      shelterTypes: 'סוגי מקלטים',
      mapNodes: 'מפות'
    }
  },
  about: {
    open: 'אודות ורישיונות',
    title: 'אודות ורישיונות',
    logoAlt: 'לוגו מיקומית',
    close: 'סגירה',
    versionLine: 'גרסה {version}',
    appSectionTitle: 'האפליקציה',
    codeLicense: 'קוד האפליקציה: רישיון MIT — ראו את הקובץ LICENSE בריפו',
    repoLink: 'מאגר הקוד ב-GitHub',
    mapSectionTitle: 'מפת רקע (OpenStreetMap)',
    mapOsm:
      'המפה המוצגת באפליקציה מבוססת על נתוני OpenStreetMap, המופצים תחת רישיון Open Database License (ODbL) 1.0.',
    mapOwnership:
      '© OpenStreetMap contributors — כל התוכן שייך ל-OpenStreetMap contributors, ולא לנו. אנחנו מפיצים את נתוני המפה כפי שקיבלנו אותם, ללא שינוי.',
    mapLicenseLink: 'רישיון הנתונים: ODbL 1.0',
    mapProtomaps:
      'המפה עובדה לאריחים וקטוריים על ידי Protomaps (protomaps.com), והועברה אלינו כפי שהיא. אנחנו לא יצרנו את המפה — אנחנו מפיצים אותה כפי שקיבלנו אותה.',
    mapNaturalEarth: 'חבילות Protomaps כוללות גם נתונים מ-Natural Earth (נחלת הכלל).',
    mapPackAvailable:
      "חבילת המפה של ישראל זמינה להורדה בדף השחרורים של הפרויקט (github.com/OzSho/Mikumit/releases). הורידו את קובץ israel.pmtiles וייבאו אותו דרך 'ייבוא חבילת מפות'.",
    downloadIsraelMap: 'הורדת מפת ישראל',
    librariesSectionTitle: 'ספריות קוד פתוח',
    libraries: [
      'MapLibre GL — BSD-3',
      'PMTiles — BSD-3',
      'Protomaps basemaps — BSD-3',
      'MUI — MIT',
      'React — MIT',
      'Electron — MIT',
      'Noto Sans — OFL 1.1',
      'Heebo — OFL 1.1'
    ],
    librariesFull: 'רשימת הרישיונות המלאה: THIRD_PARTY_NOTICES.md',
    userDataSectionTitle: 'נתוני משתמש',
    userData:
      'הנתונים שאתם יוצרים (מקלטים, קבוצות, קווי מתאר וכו׳) נשמרים אך ורק במחשב שלכם. אינם נשלחים לשום מקום.'
  }
} as const
