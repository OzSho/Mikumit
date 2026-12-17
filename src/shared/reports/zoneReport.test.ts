import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  Assignment,
  CoverageZone,
  Group,
  ProjectData,
  Shelter,
  ShelterType
} from '../domain/types'
import { zoneMetricsForNode } from '../map/zoneAnalysis'
import { reportStrings } from './reportStrings'
import { buildZoneReport, buildZoneReportHtml, buildZoneReportJson } from './zoneReport'

const now = '2026-01-01T00:00:00.000Z'

const type: ShelterType = {
  id: 'rehavam',
  name: 'מקלט רווח',
  builtIn: true,
  m2PerPerson: 0.25,
  defaultAreaM2: 20,
  footprint: { kind: 'rect', widthM: 4, heightM: 5 },
  color: '#2E7D32'
}

const zone: CoverageZone = {
  id: 'z1',
  mapNodeId: 'node-1',
  name: 'אזור צפוני',
  polygon: [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 }
  ]
}

function makeProject(): ProjectData {
  const project = createEmptyProject()
  project.meta = { name: 'פרויקט בדיקה', createdAt: now, updatedAt: now }
  project.shelterTypes = [type]

  const near: Shelter = {
    id: 'near',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 50,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: 200,
    radiusIsOverride: false,
    label: 'מקלט קרוב',
    createdAt: now,
    updatedAt: now
  }
  const far: Shelter = {
    id: 'far',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 1000, y: 1000 },
    capacitySource: 'people',
    capacityPeople: 50,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: 10,
    radiusIsOverride: false,
    label: 'מקלט רחוק',
    createdAt: now,
    updatedAt: now
  }

  const group = (id: string, label: string, headcount: number, x: number): Group => ({
    id,
    label,
    headcount,
    location: { mapNodeId: 'node-1', position: { x, y: x } },
    createdAt: now,
    updatedAt: now
  })

  const groups: Group[] = [
    group('gTemporal', 'א זמני', 10, 20),
    group('gBoth', 'ב שניהם', 10, 30),
    group('gSpatial', 'ג מרחבי', 10, 10),
    group('gSmall', 'ד קטן', 3, 40),
    group('gOutside', 'ה מחוץ', 50, 500)
  ]

  const assignment = (
    id: string,
    groupId: string,
    shelterId: string,
    count: number,
    timeWindows: Assignment['timeWindows']
  ): Assignment => ({
    id,
    groupId,
    shelterId,
    count,
    timeWindows,
    createdAt: now,
    updatedAt: now
  })

  const assignments: Assignment[] = [
    // spatial covered fully, temporally partial (gap 10 at night)
    assignment('aTemporal', 'gTemporal', 'near', 10, [
      { startMinute: 480, endMinute: 840, days: [0, 1, 2, 3, 4] }
    ]),
    // spatial uncovered 6, temporal gap 10 at night
    assignment('aBoth', 'gBoth', 'near', 4, [{ startMinute: 480, endMinute: 840 }]),
    // spatial uncovered 10, temporally covered all day (non-covering shelter)
    assignment('aSpatial', 'gSpatial', 'far', 10, [{ startMinute: 0, endMinute: 0 }]),
    // spatial uncovered 3, temporally covered all day (non-covering shelter)
    assignment('aSmall', 'gSmall', 'far', 3, [{ startMinute: 0, endMinute: 0 }])
  ]

  project.coverageZones = [zone]
  project.shelters = [near, far]
  project.groups = groups
  project.assignments = assignments
  return project
}

describe('buildZoneReportJson', () => {
  it('matches zoneMetricsForNode and the M6 uncovered union rows', () => {
    const project = makeProject()
    const report = buildZoneReportJson(project, 'z1', '2026-06-16T10:00:00.000Z')

    expect(report.kind).toBe('zone')
    expect(report.exportedAt).toBe('2026-06-16T10:00:00.000Z')
    expect(report.schemaVersion).toBe(1)
    expect(report.zone).toEqual(zone)
    expect(report.metrics).toEqual(zoneMetricsForNode(zone, project))
    expect(report.metrics.demandPeople).toBe(33)
    expect(report.metrics.coveredPeople).toBe(14)
    expect(report.uncoveredGroups).toHaveLength(4)
    expect(report.uncoveredGroups.map((row) => row.label)).toEqual([
      'א זמני',
      'ב שניהם',
      'ג מרחבי',
      'ד קטן'
    ])
  })

  it('fills spatial and temporal headcounts for each row shape', () => {
    const report = buildZoneReportJson(makeProject(), 'z1')
    const byId = new Map(report.uncoveredGroups.map((row) => [row.groupId, row]))

    expect(byId.get('gTemporal')).toEqual({
      groupId: 'gTemporal',
      label: 'א זמני',
      headcount: 10,
      uncoveredHeadcount: 0,
      temporalUncoveredHeadcount: 10
    })
    expect(byId.get('gBoth')).toEqual({
      groupId: 'gBoth',
      label: 'ב שניהם',
      headcount: 10,
      uncoveredHeadcount: 6,
      temporalUncoveredHeadcount: 10
    })
    expect(byId.get('gSpatial')).toEqual({
      groupId: 'gSpatial',
      label: 'ג מרחבי',
      headcount: 10,
      uncoveredHeadcount: 10,
      temporalUncoveredHeadcount: 0
    })
    expect(byId.get('gSmall')).toEqual({
      groupId: 'gSmall',
      label: 'ד קטן',
      headcount: 3,
      uncoveredHeadcount: 3,
      temporalUncoveredHeadcount: 0
    })
    expect(byId.has('gOutside')).toBe(false)
  })

  it('sorts by max(uncovered, temporal) desc then label asc', () => {
    const project = makeProject()
    // Make a spatial 10 row and a temporal 10 row tie with labels swapped.
    project.groups[0] = { ...project.groups[0], label: 'ת זמני' }
    project.groups[2] = { ...project.groups[2], label: 'א מרחבי' }
    const report = buildZoneReportJson(project, 'z1')
    expect(report.uncoveredGroups.map((row) => row.label)).toEqual([
      'א מרחבי',
      'ב שניהם',
      'ת זמני',
      'ד קטן'
    ])
  })

  it('throws a domain error key for a missing zone', () => {
    expect(() => buildZoneReportJson(makeProject(), 'missing')).toThrow(
      'reports.zoneNotFound'
    )
  })
})

describe('buildZoneReportHtml', () => {
  it('renders zone details, metrics, both uncovered columns, and escaping', () => {
    const project = makeProject()
    project.coverageZones[0] = { ...zone, name: '<script>alert(1)</script>' }
    project.groups[0] = { ...project.groups[0], label: 'a & b' }
    const json = buildZoneReportJson(project, 'z1')
    const html = buildZoneReportHtml(project, json)

    expect(html).toContain('<html lang="he" dir="rtl">')
    expect(html).toContain(reportStrings.titles.zone)
    expect(html).toContain(reportStrings.sections.zoneDetails)
    expect(html).toContain(reportStrings.sections.metrics)
    expect(html).toContain(reportStrings.sections.uncoveredGroups)
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('a &amp; b')
    expect(html).toContain('42.4%')
    expect(html).toContain(reportStrings.tableHeads.uncoveredSpatial)
    expect(html).toContain(reportStrings.tableHeads.uncoveredTemporal)
  })

  it('renders the empty state when every group is covered', () => {
    const project = makeProject()
    project.groups = []
    project.assignments = []
    const json = buildZoneReportJson(project, 'z1')
    const html = buildZoneReportHtml(project, json)

    expect(html).toContain(reportStrings.empty.zoneUncovered)
    expect(html).not.toContain('<table class="report-table">')
  })
})

describe('buildZoneReport', () => {
  it('returns json, html, and a Hebrew filename base', () => {
    const bundle = buildZoneReport(makeProject(), 'z1', new Date(2026, 5, 16, 10, 0, 0))
    expect(bundle.reportType).toBe('zone')
    expect(bundle.json.kind).toBe('zone')
    expect(bundle.filenameBase).toBe('zone-אזור-צפוני-2026-06-16')
  })
})
