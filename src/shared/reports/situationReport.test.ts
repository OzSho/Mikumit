import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  Assignment,
  CoverageZone,
  Group,
  MapNode,
  ProjectData,
  Shelter
} from '../domain/types'
import { reportStrings } from './reportStrings'
import { buildSituationReport, buildSituationReportJson } from './situationReport'

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'
const NOW = '2026-01-01T00:00:00.000Z'

function makeNode(
  id: string,
  name: string,
  parentId: string | null,
  depth: number,
  options: { pixelsPerMeter?: number; anchorOnParent?: { x: number; y: number } } = {}
): MapNode {
  return {
    id,
    parentId,
    name,
    kind: depth === 0 ? 'place' : depth === 1 ? 'area' : 'building',
    depth,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: options.pixelsPerMeter ?? 10 },
    ...(options.anchorOnParent !== undefined
      ? { anchorOnParent: options.anchorOnParent }
      : {})
  }
}

function makeShelter(
  id: string,
  mapNodeId: string,
  label: string,
  position: { x: number; y: number },
  radiusMeters: number,
  capacityPeople = 10
): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position,
    capacitySource: 'people',
    capacityPeople,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters,
    radiusIsOverride: false,
    label,
    createdAt: NOW,
    updatedAt: NOW
  }
}

function makeGroup(
  id: string,
  mapNodeId: string,
  label: string,
  headcount: number,
  position: { x: number; y: number }
): Group {
  return {
    id,
    label,
    headcount,
    location: { mapNodeId, position },
    createdAt: NOW,
    updatedAt: NOW
  }
}

function makeZone(id: string, mapNodeId: string, name: string, size = 100): CoverageZone {
  return {
    id,
    mapNodeId,
    name,
    polygon: [
      { x: -size, y: -size },
      { x: size, y: -size },
      { x: size, y: size },
      { x: -size, y: size }
    ]
  }
}

function makeAssignment(id: string, groupId: string, shelterId: string, count: number): Assignment {
  return {
    id,
    groupId,
    shelterId,
    count,
    timeWindows: [{ startMinute: 0, endMinute: 0 }],
    createdAt: NOW,
    updatedAt: NOW
  }
}

function fixture(): ProjectData {
  const project = createEmptyProject()
  project.meta = { name: 'פרויקט <בדיקה>', createdAt: NOW, updatedAt: NOW }
  project.mapNodes = [
    makeNode('root', 'מפת שורש', null, 0),
    makeNode('child', 'אזור בן', 'root', 1, { anchorOnParent: { x: 10, y: 20 } }),
    makeNode('uncal', 'לא מכוילת', 'root', 1, {
      anchorOnParent: { x: 0, y: 0 },
      pixelsPerMeter: 0
    }),
    makeNode('empty', 'מפה ריקה', null, 0),
    makeNode('other', 'מפה אחרת', null, 0)
  ]
  project.shelters = [
    makeShelter('s-root', 'root', 'מקלט א', { x: 0, y: 0 }, 5),
    makeShelter('s-child', 'child', 'מקלט ב', { x: 5, y: 2 }, 2),
    makeShelter('s-uncal', 'uncal', 'מקלט לא מכוייל', { x: 0, y: 0 }, 5),
    makeShelter('s-other', 'other', 'מקלט אחר', { x: 0, y: 0 }, 5)
  ]
  project.groups = [
    makeGroup('g-root', 'root', 'קבוצה א', 20, { x: 0, y: 0 }),
    makeGroup('g-child', 'child', 'קבוצה ב', 10, { x: 1, y: 2 }),
    makeGroup('g-uncal', 'uncal', 'קבוצה לא מכוילת', 3, { x: 0, y: 0 }),
    makeGroup('g-other', 'other', 'קבוצה אחרת', 4, { x: 0, y: 0 })
  ]
  project.coverageZones = [
    makeZone('z-root', 'root', 'אזור א'),
    makeZone('z-child', 'child', 'אזור ב', 2),
    makeZone('z-uncal', 'uncal', 'אזור לא מכויל'),
    makeZone('z-other', 'other', 'אזור אחר')
  ]
  project.assignments = [
    makeAssignment('a-root', 'g-root', 's-root', 12),
    makeAssignment('a-child', 'g-child', 's-child', 5),
    makeAssignment('a-uncal', 'g-uncal', 's-uncal', 1),
    makeAssignment('a-other', 'g-other', 's-other', 1)
  ]
  return project
}

describe('buildSituationReportJson', () => {
  it('aggregates own + descendants into the current node frame with exact shape and sorting', () => {
    const project = fixture()
    const report = buildSituationReportJson(project, 'root', NOW)

    expect(report.kind).toBe('situation')
    expect(report.schemaVersion).toBe(1)
    expect(report.exportedAt).toBe(NOW)
    expect(report.nodeCalibrated).toBe(true)
    expect(report.node).toEqual({
      id: 'root',
      name: 'מפת שורש',
      kind: 'place',
      depth: 0,
      parentId: null,
      rootId: 'root'
    })
    expect(report.aggregation).toEqual({
      shelterCount: 2,
      groupCount: 2,
      zoneCount: 2,
      shelterCapacityTotal: 20,
      groupHeadcountTotal: 30
    })
    expect(report.shelters).toEqual([
      {
        id: 's-root',
        label: 'מקלט א',
        typeName: 'מקלט רווח',
        areaM2: 2.5,
        capacityPeople: 10,
        utilization: 120,
        isOverCapacity: true
      },
      {
        id: 's-child',
        label: 'מקלט ב',
        typeName: 'מקלט רווח',
        areaM2: 2.5,
        capacityPeople: 10,
        utilization: 50,
        isOverCapacity: false
      }
    ])
    expect(report.groups).toEqual([
      { id: 'g-root', label: 'קבוצה א', headcount: 20, peakAssigned: 12, remainder: 8 },
      { id: 'g-child', label: 'קבוצה ב', headcount: 10, peakAssigned: 5, remainder: 5 }
    ])
    expect(report.zones).toEqual([
      {
        id: 'z-root',
        name: 'אזור א',
        metrics: {
          zoneId: 'z-root',
          demandPeople: 30,
          coveredPeople: 12,
          coveragePercent: 40
        }
      },
      {
        id: 'z-child',
        name: 'אזור ב',
        metrics: {
          zoneId: 'z-child',
          demandPeople: 10,
          coveredPeople: 0,
          coveragePercent: 0
        }
      }
    ])
    expect(report.problems).toEqual({
      overcapacityShelters: [{ shelterId: 's-root', label: 'מקלט א', overBy: 2 }],
      uncoveredGroups: [
        {
          groupId: 'g-root',
          label: 'קבוצה א',
          uncoveredHeadcount: 8,
          temporalUncoveredHeadcount: 8
        },
        {
          groupId: 'g-child',
          label: 'קבוצה ב',
          uncoveredHeadcount: 10,
          temporalUncoveredHeadcount: 5
        }
      ],
      outsideRadiusAssignments: [
        {
          groupId: 'g-child',
          groupLabel: 'קבוצה ב',
          shelterId: 's-child',
          shelterLabel: 'מקלט ב',
          distanceM: 4,
          radiusM: 2
        }
      ]
    })
  })

  it('reports nodeCalibrated false and still includes current-node entities on an uncalibrated node', () => {
    const project = fixture()
    const report = buildSituationReportJson(project, 'uncal', NOW)

    expect(report.nodeCalibrated).toBe(false)
    expect(report.node.id).toBe('uncal')
    expect(report.node.rootId).toBe('root')
    expect(report.aggregation).toEqual({
      shelterCount: 1,
      groupCount: 1,
      zoneCount: 1,
      shelterCapacityTotal: 10,
      groupHeadcountTotal: 3
    })
    expect(report.shelters.map((shelter) => shelter.id)).toEqual(['s-uncal'])
    expect(report.groups.map((group) => group.id)).toEqual(['g-uncal'])
    expect(report.problems.overcapacityShelters).toEqual([])
    expect(report.problems.outsideRadiusAssignments).toEqual([])
  })

  it('throws reports.mapNodeNotFound for an unknown node', () => {
    expect(() => buildSituationReportJson(fixture(), 'missing', NOW)).toThrow(
      /reports\.mapNodeNotFound/
    )
  })
})

describe('buildSituationReportHtml / bundle', () => {
  it('renders all six Hebrew sections with escaped content and the same pipeline', () => {
    const project = fixture()
    const bundle = buildSituationReport(project, 'root', new Date(2026, 5, 16, 10, 0, 0))
    const html = bundle.html

    expect(bundle.reportType).toBe('situation')
    expect(bundle.filenameBase).toBe('situation-מפת-שורש-2026-06-16')
    expect(html).toContain(reportStrings.titles.situation)
    expect(html).toContain(reportStrings.sections.mapDetails)
    expect(html).toContain(reportStrings.sections.summary)
    expect(html).toContain(reportStrings.sections.shelters)
    expect(html).toContain(reportStrings.sections.groups)
    expect(html).toContain(reportStrings.sections.zones)
    expect(html).toContain(reportStrings.sections.problems)
    expect(html).toContain('&lt;בדיקה&gt;')
    expect(html).not.toContain('<בדיקה>')
    expect(html).not.toContain(reportStrings.warnings.uncalibratedMap)
    expect(html).toContain(reportStrings.tableHeads.radius)
  })

  it('shows the uncalibrated warning banner when nodeCalibrated is false', () => {
    const project = fixture()
    const bundle = buildSituationReport(project, 'uncal', new Date(2026, 5, 16, 10, 0, 0))
    expect(bundle.json.nodeCalibrated).toBe(false)
    expect(bundle.html).toContain(
      'המפה הנוכחית אינה מכוילת — מיקומים בקובץ זה אינם במטרים'
    )
  })

  it('renders empty states for an empty node', () => {
    const project = fixture()
    const bundle = buildSituationReport(project, 'empty', new Date(2026, 5, 16, 10, 0, 0))
    expect(bundle.html).toContain(reportStrings.empty.situationShelters)
    expect(bundle.html).toContain(reportStrings.empty.situationGroups)
    expect(bundle.html).toContain(reportStrings.empty.situationZones)
    expect(bundle.html).toContain(reportStrings.empty.situationOvercapacity)
    expect(bundle.html).toContain(reportStrings.empty.situationUncovered)
    expect(bundle.html).toContain(reportStrings.empty.situationOutsideRadius)
  })
})
