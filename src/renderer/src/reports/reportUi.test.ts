import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { CoverageZone, Group, ProjectData, Shelter, ShelterType } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import {
  buildReport,
  formatErrorSnackbar,
  formatExportProjectFolderError,
  formatExportProjectFolderSnackbar,
  formatSavedSnackbar,
  suggestedExportName
} from './reportUi'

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
  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    label: 'מקלט בדיקה',
    createdAt: now,
    updatedAt: now
  }
  const group: Group = {
    id: 'g1',
    label: 'קבוצה בדיקה',
    headcount: 5,
    location: { mapNodeId: 'node-1', position: { x: 10, y: 10 } },
    createdAt: now,
    updatedAt: now
  }
  const zone: CoverageZone = {
    id: 'z1',
    mapNodeId: 'node-1',
    name: 'אזור בדיקה',
    polygon: [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
      { x: 0, y: 50 }
    ]
  }
  project.shelters = [shelter]
  project.groups = [group]
  project.coverageZones = [zone]
  return project
}

describe('buildReport', () => {
  const date = new Date(2026, 5, 16, 10, 0, 0)

  it('builds shelter/group/zone reports with PDF and JSON enabled', () => {
    const project = makeProject()

    const shelter = buildReport(project, { reportType: 'shelter', entityId: 's1' }, date)!
    expect(shelter.reportType).toBe('shelter')
    expect(shelter.canPdf).toBe(true)
    expect((shelter.json as { kind: string }).kind).toBe('shelter')
    expect(shelter.html).toContain('דוח מקלט')
    expect(shelter.filenameBase).toBe('shelter-מקלט-בדיקה-2026-06-16')

    const group = buildReport(project, { reportType: 'group', entityId: 'g1' }, date)!
    expect(group.canPdf).toBe(true)
    expect((group.json as { kind: string }).kind).toBe('group')
    expect(group.filenameBase).toBe('group-קבוצה-בדיקה-2026-06-16')

    const zone = buildReport(project, { reportType: 'zone', entityId: 'z1' }, date)!
    expect(zone.canPdf).toBe(true)
    expect((zone.json as { kind: string }).kind).toBe('zone')
    expect(zone.filenameBase).toBe('zone-אזור-בדיקה-2026-06-16')
  })

  it('builds a situation report for a map node with PDF and JSON enabled', () => {
    const project = makeProject()
    project.mapNodes = [
      {
        id: 'node-1',
        parentId: null,
        name: 'מפה בדיקה',
        kind: 'place',
        depth: 0,
        image: {
          src: 'maps/00000000-0000-0000-0000-000000000000.png',
          widthPx: 100,
          heightPx: 100
        },
        calibration: { pixelsPerMeter: 10 }
      }
    ]
    const situation = buildReport(project, { reportType: 'situation', entityId: 'node-1' }, date)!
    expect(situation.reportType).toBe('situation')
    expect(situation.canPdf).toBe(true)
    expect((situation.json as { kind: string }).kind).toBe('situation')
    expect(situation.html).toContain('דוח מצב')
    expect(situation.filenameBase).toBe('situation-מפה-בדיקה-2026-06-16')
    expect(buildReport(project, { reportType: 'situation' })).toBeNull()
    expect(
      buildReport(project, { reportType: 'situation', entityId: 'missing' })
    ).toBeNull()
  })

  it('builds project report with JSON-only and bare ProjectData json', () => {
    const project = makeProject()
    const built = buildReport(project, { reportType: 'project' }, date)!

    expect(built.reportType).toBe('project')
    expect(built.canPdf).toBe(false)
    expect(built.json).toBe(project)
    expect(built.html).toContain('סיכום פרויקט')
    expect(built.filenameBase).toBe('project-פרויקט-בדיקה-2026-06-16')
  })

  it('returns null for missing entity ids or missing entities', () => {
    const project = makeProject()
    expect(buildReport(project, { reportType: 'shelter' })).toBeNull()
    expect(buildReport(project, { reportType: 'shelter', entityId: 'missing' })).toBeNull()
    expect(buildReport(project, { reportType: 'group', entityId: 'missing' })).toBeNull()
    expect(buildReport(project, { reportType: 'zone', entityId: 'missing' })).toBeNull()
  })
})

describe('filenames and snackbar messages', () => {
  it('appends extensions', () => {
    expect(suggestedExportName('shelter-x-2026-06-16', 'pdf')).toBe(
      'shelter-x-2026-06-16.pdf'
    )
    expect(suggestedExportName('project-x-2026-06-16', 'json')).toBe(
      'project-x-2026-06-16.json'
    )
  })

  it('formats success with the saved filename and fallback without path', () => {
    expect(
      formatSavedSnackbar({ saved: true, path: '/tmp/out/shelter-x.pdf', bytesWritten: 10 })
    ).toBe(`${he.reports.savedSuccess}: shelter-x.pdf`)
    expect(
      formatSavedSnackbar({ saved: true, path: 'C:\\Users\\me\\group-g.json' })
    ).toBe(`${he.reports.savedSuccess}: group-g.json`)
    expect(formatSavedSnackbar({ saved: true })).toBe(he.reports.savedSimple)
  })

  it('formats the error snackbar with the message', () => {
    expect(formatErrorSnackbar('boom')).toBe(`${he.reports.saveError.replace('{message}', '')}boom`)
  })

  it('formats export-to-folder success, cancel, and error results', () => {
    expect(formatExportProjectFolderSnackbar({ saved: false })).toBeNull()
    expect(
      formatExportProjectFolderSnackbar({
        saved: true,
        folderPath: '/tmp/export',
        filesCopied: 2
      })
    ).toEqual({
      severity: 'success',
      message: he.reports.exportFolderSuccess.replace('{path}', '/tmp/export')
    })
    expect(
      formatExportProjectFolderSnackbar({ saved: false, error: 'disk full' })
    ).toEqual({
      severity: 'error',
      message: he.reports.exportFolderError.replace('{message}', 'disk full')
    })
    expect(formatExportProjectFolderError(new Error('boom'))).toEqual({
      severity: 'error',
      message: he.reports.exportFolderError.replace('{message}', 'boom')
    })
    expect(formatExportProjectFolderError('raw')).toEqual({
      severity: 'error',
      message: he.reports.exportFolderError.replace('{message}', 'raw')
    })
  })
})
