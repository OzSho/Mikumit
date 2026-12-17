export const reportStrings = {
  titles: {
    shelter: 'דוח מקלט',
    group: 'דוח קבוצה',
    zone: 'דוח אזור',
    project: 'סיכום פרויקט',
    situation: 'דוח מצב'
  },
  header: {
    projectName: 'פרויקט',
    exportedAt: 'תאריך הפקה'
  },
  footer: {
    schemaVersion: 'גרסת סכימה',
    producedBy: 'הופק על ידי Shelter Manager'
  },
  sections: {
    shelterDetails: 'פרטי מקלט',
    utilization: 'ניצול',
    assignments: 'שיוכים',
    groupDetails: 'פרטי קבוצה',
    allocationSummary: 'סיכום הקצאה',
    zoneDetails: 'פרטי אזור',
    metrics: 'מדדים',
    uncoveredGroups: 'קבוצות לא מכוסות',
    projectSummary: 'סיכום הפרויקט',
    mapDetails: 'פרטי מפה',
    summary: 'סיכום',
    shelters: 'מקלטים',
    groups: 'קבוצות',
    zones: 'אזורים',
    problems: 'בעיות',
    overcapacityShelters: 'מקלטים בחריגת קיבולת',
    outsideRadiusAssignments: 'שיוכים מחוץ לרדיוס'
  },
  fields: {
    label: 'תווית',
    type: 'סוג',
    area: 'שטח',
    capacity: 'קיבולת',
    capacitySource: 'מקור קיבולת',
    alertSeconds: 'זמן התראה',
    radius: 'רדיוס',
    constructionDate: 'תאריך בנייה',
    lastInspectionDate: 'תאריך בדיקה אחרונה',
    notes: 'הערות',
    headcount: 'מספר נפשות',
    address: 'כתובת',
    noAddress: 'ללא כתובת',
    peakAssigned: 'שיא משויכים בו-זמנית',
    remainder: 'לא משויכים בשיא',
    totalAllocation: 'סה״כ הקצאות',
    demand: 'ביקוש',
    covered: 'מכוסה',
    coveragePercent: 'אחוז כיסוי',
    zoneName: 'שם האזור',
    shelters: 'מקלטים',
    groups: 'קבוצות',
    zones: 'אזורי כיסוי',
    assignments: 'שיוכים',
    mapName: 'שם המפה',
    mapKind: 'סוג המפה',
    mapDepth: 'רמה',
    mapParent: 'מפת אב',
    mapRoot: 'מפת שורש',
    shelterCount: 'מספר מקלטים',
    groupCount: 'מספר קבוצות',
    zoneCount: 'מספר אזורים',
    totalCapacity: 'סה״כ קיבולת (נפשות)',
    totalHeadcount: 'סה״כ נפשות',
    utilization: 'ניצול',
    overBy: 'חריגה (נפשות)',
    uncovered: 'לא מכוסה'
  },
  tableHeads: {
    groupLabel: 'קבוצה',
    shelterLabel: 'מקלט',
    typeName: 'סוג',
    count: 'נפשות',
    peakAssigned: 'שיא משויכים בו-זמנית',
    remainder: 'לא משויכים בשיא',
    timeWindows: 'חלונות זמן',
    distance: 'מרחק (מ׳)',
    covered: 'בתוך רדיוס',
    headcount: 'נפשות',
    uncoveredSpatial: 'לא מכוסה (מרחב)',
    uncoveredTemporal: 'לא מכוסה (זמן)',
    area: 'שטח (מ״ר)',
    capacity: 'קיבולת (נפשות)',
    utilization: 'ניצול',
    overCapacity: 'חריגה מקיבולת',
    zoneName: 'אזור',
    demand: 'ביקוש',
    coveredPeople: 'מכוסה',
    coveragePercent: 'אחוז כיסוי',
    overBy: 'חריגה (נפשות)',
    radius: 'רדיוס (מ׳)'
  },
  empty: {
    shelterAssignments: 'אין שיוכים למקלט זה',
    groupAssignments: 'אין שיוכים לקבוצה זו',
    zoneUncovered: 'כל הקבוצות באזור זה מכוסות',
    situationShelters: 'אין מקלטים במפה זו',
    situationGroups: 'אין קבוצות במפה זו',
    situationZones: 'אין אזורים במפה זו',
    situationOvercapacity: 'אין מקלטים בחריגת קיבולת',
    situationUncovered: 'אין קבוצות לא מכוסות',
    situationOutsideRadius: 'אין שיוכים מחוץ לרדיוס'
  },
  sources: {
    area: 'לפי שטח',
    people: 'לפי נפשות'
  },
  units: {
    meters: 'מ׳',
    people: 'נפשות',
    squareMeters: 'מ״ר',
    seconds: 'שניות'
  },
  unknown: {
    type: 'סוג לא ידוע',
    group: 'קבוצה לא ידועה',
    shelter: 'מקלט לא ידוע',
    zone: 'אזור לא ידוע',
    notSet: 'לא הוגדר'
  },
  utilization: {
    peak: 'שיא',
    overCapacity: 'חריגה מקיבולת',
    fullAtAllTimes: 'מלא בכל שעות היממה',
    hasFreeCapacityAtAllTimes: 'זמין בכל שעות היממה'
  },
  time: {
    fullDay: 'כל היום',
    wrapSuffix: ' (חוצה חצות)',
    noWindows: 'ללא חלונות זמן',
    invalid: '—'
  },
  coveredIndicator: {
    yes: '✓',
    no: '✗'
  },
  booleans: {
    yes: 'כן',
    no: 'לא'
  },
  mapKinds: {
    place: 'מקום',
    area: 'אזור',
    building: 'בניין',
    custom: 'פירוט'
  },
  warnings: {
    uncalibratedMap: 'המפה הנוכחית אינה מכוילת — מיקומים בקובץ זה אינם במטרים'
  }
} as const
