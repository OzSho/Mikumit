import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Assignment, Group, ProjectData, Shelter, ShelterType } from '../domain/types'
import { peakConcurrency } from '../domain/time'
import { reportStrings } from './reportStrings'
import { buildGroupReport, buildGroupReportHtml, buildGroupReportJson } from './groupReport'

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

function makeProject(): ProjectData {
  const project = createEmptyProject()
  project.meta = { name: 'פרויקט בדיקה', createdAt: now, updatedAt: now }
  project.shelterTypes = [type]

  const group: Group = {
    id: 'g1',
    label: 'קבוצה דרומית',
    headcount: 10,
    location: {
      mapNodeId: 'node-1',
      position: { x: 10, y: 10 },
      addressText: 'רחוב הרצל 1'
    },
    notes: 'הערות קבוצה',
    createdAt: now,
    updatedAt: now
  }
  const shelterA: Shelter = {
    id: 'sb',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: 50,
    radiusIsOverride: false,
    label: 'מקלט בט',
    createdAt: now,
    updatedAt: now
  }
  const shelterB: Shelter = {
    id: 'sa',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 100, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: 50,
    radiusIsOverride: false,
    label: 'מקלט את',
    createdAt: now,
    updatedAt: now
  }

  const assignments: Assignment[] = [
    {
      id: 'a1',
      groupId: 'g1',
      shelterId: 'sb',
      count: 4,
      timeWindows: [{ startMinute: 480, endMinute: 840 }],
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'a2',
      groupId: 'g1',
      shelterId: 'sa',
      count: 3,
      timeWindows: [{ startMinute: 840, endMinute: 1020, days: [0, 1, 2, 3, 4] }],
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'a3',
      groupId: 'g1',
      shelterId: 'sb',
      count: 2,
      timeWindows: [{ startMinute: 1020, endMinute: 1200 }],
      createdAt: now,
      updatedAt: now
    }
  ]

  project.groups = [group]
  project.shelters = [shelterA, shelterB]
  project.assignments = assignments
  return project
}

describe('buildGroupReportJson', () => {
  it('builds the locked shape with M2 peakConcurrency summary', () => {
    const project = makeProject()
    const report = buildGroupReportJson(project, 'g1', '2026-06-16T10:00:00.000Z')
    const groupAssignments = project.assignments.filter((a) => a.groupId === 'g1')
    const { peakPeople } = peakConcurrency(groupAssignments)

    expect(report.kind).toBe('group')
    expect(report.exportedAt).toBe('2026-06-16T10:00:00.000Z')
    expect(report.schemaVersion).toBe(1)
    expect(report.group).toEqual(project.groups[0])
    expect(report.summary.peakAssigned).toBe(peakPeople)
    expect(report.summary.remainder).toBe(Math.max(0, 10 - peakPeople))
    expect(report.summary.totalAllocation).toBe(9)
    expect(report.assignments.map((a) => a.shelterLabel)).toEqual([
      'מקלט את',
      'מקלט בט',
      'מקלט בט'
    ])
  })

  it('computes distance, coverage, and type name per assignment', () => {
    const report = buildGroupReportJson(makeProject(), 'g1')
    const near = report.assignments.find((a) => a.shelterId === 'sb')!
    const far = report.assignments.find((a) => a.shelterId === 'sa')!

    expect(near.typeName).toBe('מקלט רווח')
    expect(near.distanceToShelter).toBeCloseTo(Math.hypot(10, 10), 10)
    expect(near.coveredByRadius).toBe(true)
    expect(far.distanceToShelter).toBeCloseTo(Math.hypot(90, 10), 10)
    expect(far.coveredByRadius).toBe(false)
  })

  it('falls back to type name when a shelter has no label and throws for missing group', () => {
    const project = makeProject()
    project.shelters[0] = { ...project.shelters[0], label: undefined }
    const report = buildGroupReportJson(project, 'g1')
    const shelter = report.assignments.find((a) => a.shelterId === 'sb')!
    expect(shelter.shelterLabel).toBe('מקלט רווח')

    expect(() => buildGroupReportJson(project, 'missing')).toThrow('reports.groupNotFound')
  })

  it('uses the 0-headcount boundary for remainder and excludes zero-count totals', () => {
    const project = makeProject()
    project.groups[0] = { ...project.groups[0], headcount: 2 }
    project.assignments[2] = { ...project.assignments[2], count: -5 }
    const report = buildGroupReportJson(project, 'g1')

    expect(report.summary.remainder).toBe(0)
    expect(report.summary.totalAllocation).toBe(7)
  })
})

describe('buildGroupReportHtml', () => {
  it('renders details, summary, table, and escaping', () => {
    const project = makeProject()
    project.groups[0] = {
      ...project.groups[0],
      label: '<script>alert(1)</script>',
      notes: 'a & b',
      location: { ...project.groups[0].location, addressText: undefined }
    }
    const json = buildGroupReportJson(project, 'g1')
    const html = buildGroupReportHtml(project, json)

    expect(html).toContain('<html lang="he" dir="rtl">')
    expect(html).toContain(reportStrings.titles.group)
    expect(html).toContain(reportStrings.sections.groupDetails)
    expect(html).toContain(reportStrings.sections.allocationSummary)
    expect(html).toContain(reportStrings.sections.assignments)
    expect(html).toContain(reportStrings.fields.noAddress)
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('a &amp; b')
    expect(html).toContain('08:00–14:00')
    expect(html).toContain('א-ה \u206614:00–17:00\u2069')
    expect(html.indexOf('מקלט את')).toBeLessThan(html.indexOf('מקלט בט'))
    expect(html).toContain(
      `<p class="report-note">${reportStrings.fields.totalAllocation}: 9</p>`
    )
  })

  it('renders the empty state when the group has no assignments', () => {
    const project = makeProject()
    project.assignments = []
    const json = buildGroupReportJson(project, 'g1')
    const html = buildGroupReportHtml(project, json)

    expect(html).toContain(reportStrings.empty.groupAssignments)
    expect(html).not.toContain('<table class="report-table">')
  })
})

describe('buildGroupReport', () => {
  it('returns json, html, and a Hebrew filename base', () => {
    const bundle = buildGroupReport(makeProject(), 'g1', new Date(2026, 5, 16, 10, 0, 0))
    expect(bundle.reportType).toBe('group')
    expect(bundle.json.kind).toBe('group')
    expect(bundle.filenameBase).toBe('group-קבוצה-דרומית-2026-06-16')
  })
})
