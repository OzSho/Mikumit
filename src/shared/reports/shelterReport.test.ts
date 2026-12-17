import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Assignment, Group, ProjectData, Shelter, ShelterType } from '../domain/types'
import { shelterUtilization } from '../domain/time'
import { reportStrings } from './reportStrings'
import {
  buildShelterReport,
  buildShelterReportHtml,
  buildShelterReportJson
} from './shelterReport'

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

function makeProject(overrides?: Partial<ProjectData>): ProjectData {
  const project = createEmptyProject()
  project.meta = { name: 'פרויקט בדיקה', createdAt: now, updatedAt: now }
  project.shelterTypes = [type]

  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: 93.6,
    radiusIsOverride: false,
    constructionDate: '2020-05-01',
    lastInspectionDate: '2025-12-01',
    label: 'מקלט צפוני',
    notes: 'הערה לבדיקה',
    createdAt: now,
    updatedAt: now
  }

  const groupA: Group = {
    id: 'ga',
    label: 'קבוצה א',
    headcount: 8,
    location: { mapNodeId: 'node-1', position: { x: 30, y: 40 } },
    createdAt: now,
    updatedAt: now
  }
  const groupB: Group = {
    id: 'gb',
    label: 'קבוצה ב',
    headcount: 6,
    location: { mapNodeId: 'node-1', position: { x: 200, y: 0 } },
    createdAt: now,
    updatedAt: now
  }

  const assignmentA: Assignment = {
    id: 'a1',
    groupId: 'gb',
    shelterId: 's1',
    count: 6,
    timeWindows: [{ startMinute: 480, endMinute: 840 }],
    createdAt: now,
    updatedAt: now
  }
  const assignmentB: Assignment = {
    id: 'a2',
    groupId: 'ga',
    shelterId: 's1',
    count: 8,
    timeWindows: [{ startMinute: 840, endMinute: 1020, days: [0, 1, 2, 3, 4] }],
    createdAt: now,
    updatedAt: now
  }

  project.shelters = [shelter]
  project.groups = [groupA, groupB]
  project.assignments = [assignmentA, assignmentB]
  return { ...project, ...overrides }
}

describe('buildShelterReportJson', () => {
  it('builds the locked report shape with M2 utilization', () => {
    const project = makeProject()
    const report = buildShelterReportJson(project, 's1', '2026-06-16T10:00:00.000Z')

    expect(report.kind).toBe('shelter')
    expect(report.exportedAt).toBe('2026-06-16T10:00:00.000Z')
    expect(report.schemaVersion).toBe(1)
    expect(report.shelter.typeName).toBe('מקלט רווח')
    expect(report.shelter.typeColor).toBe('#2E7D32')
    expect(report.type).toEqual(type)
    expect(report.utilization).toEqual(
      shelterUtilization(project.shelters[0], project.assignments, type)
    )
    expect(report.assignments.map((assignment) => assignment.groupLabel)).toEqual([
      'קבוצה א',
      'קבוצה ב'
    ])
  })

  it('computes distance and radius coverage using M2 helpers', () => {
    const report = buildShelterReportJson(makeProject(), 's1')
    const near = report.assignments.find((assignment) => assignment.groupId === 'ga')!
    const far = report.assignments.find((assignment) => assignment.groupId === 'gb')!

    expect(near.distanceToShelter).toBeCloseTo(50, 10)
    expect(near.coveredByRadius).toBe(true)
    expect(far.distanceToShelter).toBeCloseTo(200, 10)
    expect(far.coveredByRadius).toBe(false)
    expect(near.timeWindows[0]).toEqual({
      startMinute: 840,
      endMinute: 1020,
      days: [0, 1, 2, 3, 4]
    })
  })

  it('throws a domain error key for missing entities', () => {
    const project = makeProject()
    expect(() => buildShelterReportJson(project, 'missing')).toThrow(
      'reports.shelterNotFound'
    )
    project.shelterTypes = []
    expect(() => buildShelterReportJson(project, 's1')).toThrow(
      'reports.shelterTypeNotFound'
    )
  })
})

describe('buildShelterReportHtml', () => {
  it('renders Hebrew sections, utilization, and the sorted assignments table', () => {
    const project = makeProject()
    const json = buildShelterReportJson(project, 's1', '2026-06-16T10:00:00.000Z')
    const html = buildShelterReportHtml(project, json)

    expect(html).toContain('<html lang="he" dir="rtl">')
    expect(html).toContain(reportStrings.titles.shelter)
    expect(html).toContain(reportStrings.sections.shelterDetails)
    expect(html).toContain(reportStrings.sections.utilization)
    expect(html).toContain(reportStrings.sections.assignments)
    expect(html).toContain('מקלט צפוני')
    expect(html).toContain('08:00–14:00')
    expect(html).toContain('א-ה \u206614:00–17:00\u2069')
    expect(html).toContain('✓')
    expect(html).toContain('✗')
    expect(html.indexOf('קבוצה א')).toBeLessThan(html.indexOf('קבוצה ב'))
    expect(html).toContain('פרויקט בדיקה')
  })

  it('escapes malicious shelter label and notes everywhere', () => {
    const project = makeProject()
    project.shelters[0] = {
      ...project.shelters[0],
      label: '<script>alert(1)</script>',
      notes: 'a & b "quoted"'
    }
    const json = buildShelterReportJson(project, 's1')
    const html = buildShelterReportHtml(project, json)

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('a &amp; b &quot;quoted&quot;')
  })

  it('renders over-capacity warning and full/free notes', () => {
    const project = makeProject()
    const json = buildShelterReportJson(project, 's1')
    json.utilization.isOverCapacity = true
    json.utilization.fullAtAllTimes = true
    json.utilization.hasFreeCapacityAtAllTimes = true
    json.utilization.utilizationPercent = 140
    const html = buildShelterReportHtml(project, json)

    expect(html).toContain(reportStrings.utilization.overCapacity)
    expect(html).toContain(reportStrings.utilization.fullAtAllTimes)
    expect(html).toContain(reportStrings.utilization.hasFreeCapacityAtAllTimes)
    expect(html).toContain('140.0%')
    expect(html).toContain('style="width:100%"')
    expect(html).toContain('utilization-bar-fill-over')
  })

  it('renders the empty state when the shelter has no assignments', () => {
    const project = makeProject({ assignments: [] })
    const json = buildShelterReportJson(project, 's1')
    const html = buildShelterReportHtml(project, json)

    expect(html).toContain(reportStrings.empty.shelterAssignments)
    expect(html).not.toContain('<table class="report-table">')
  })
})

describe('buildShelterReport', () => {
  it('returns json, html, and a Hebrew filename base', () => {
    const bundle = buildShelterReport(makeProject(), 's1', new Date(2026, 5, 16, 10, 0, 0))

    expect(bundle.reportType).toBe('shelter')
    expect(bundle.json.kind).toBe('shelter')
    expect(bundle.html).toContain('דוח מקלט')
    expect(bundle.filenameBase).toBe('shelter-מקלט-צפוני-2026-06-16')
  })
})
