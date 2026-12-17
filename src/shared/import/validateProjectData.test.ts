import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { ProjectData } from '../domain/types'
import { validateImportShape } from './validateProjectData'

const NOW = '2026-01-01T00:00:00.000Z'
const VALID_SRC = 'maps/123e4567-e89b-12d3-a456-426614174000.png'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function minimalProject(): ProjectData {
  const project = createEmptyProject()
  project.shelterTypes = []
  return project
}

function fullProject(): ProjectData {
  const project = minimalProject()
  project.meta = { name: 'פרויקט מלא', createdAt: NOW, updatedAt: NOW }
  project.shelterTypes = [
    {
      id: 't1',
      name: 'סוג',
      builtIn: false,
      m2PerPerson: 0.25,
      defaultAreaM2: 20,
      footprint: { kind: 'rect', widthM: 4, heightM: 5 },
      color: '#2E7D32'
    }
  ]
  project.mapNodes = [
    {
      id: 'node-1',
      parentId: null,
      name: 'מפה ראשית',
      kind: 'place',
      depth: 0,
      image: { src: VALID_SRC, widthPx: 100, heightPx: 80 },
      calibration: { pixelsPerMeter: 10 },
      defaultAlertSeconds: 60
    }
  ]
  project.activeMapNodeId = 'node-1'
  project.shelters = [
    {
      id: 's1',
      typeId: 't1',
      mapNodeId: 'node-1',
      position: { x: 1, y: 2 },
      capacitySource: 'area',
      areaM2: 20,
      capacityPeople: 80,
      alertSeconds: 60,
      alertSource: 'mapDefault',
      radiusMeters: 62.4,
      radiusIsOverride: false,
      createdAt: NOW,
      updatedAt: NOW
    }
  ]
  project.groups = [
    {
      id: 'g1',
      label: 'קבוצה',
      headcount: 10,
      location: { mapNodeId: 'node-1', position: { x: 3, y: 4 } },
      createdAt: NOW,
      updatedAt: NOW
    }
  ]
  project.assignments = [
    {
      id: 'a1',
      groupId: 'g1',
      shelterId: 's1',
      count: 5,
      timeWindows: [{ startMinute: 0, endMinute: 1439 }],
      createdAt: NOW,
      updatedAt: NOW
    }
  ]
  project.coverageZones = [
    {
      id: 'z1',
      mapNodeId: 'node-1',
      name: 'אזור',
      polygon: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 10 }
      ]
    }
  ]
  project.alertZones = [
    {
      id: 'az1',
      name: 'אזור התראה',
      alertSeconds: 90,
      polygon: [
        { lat: 31.7, lng: 35.2 },
        { lat: 31.8, lng: 35.2 },
        { lat: 31.7, lng: 35.3 }
      ]
    }
  ]
  return project
}

describe('validateImportShape', () => {
  it('accepts a valid minimal project', () => {
    const result = validateImportShape(clone(minimalProject()))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.mapNodes).toEqual([])
      expect(result.data.schemaVersion).toBe(1)
    }
  })

  it('accepts a valid full project', () => {
    const project = clone(fullProject())
    const result = validateImportShape(project)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.meta.name).toBe('פרויקט מלא')
      expect(result.data.mapNodes).toHaveLength(1)
      expect(result.data.alertZones).toHaveLength(1)
    }
  })

  it('rejects non-object top-level values', () => {
    for (const value of [null, undefined, 42, 'text', [], true]) {
      const result = validateImportShape(value)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.length).toBeGreaterThan(0)
    }
  })

  it('rejects missing or invalid schemaVersion', () => {
    const project = minimalProject() as unknown as Record<string, unknown>
    delete project.schemaVersion
    const missing = validateImportShape(project)
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.errors.join(' ')).toContain('schemaVersion')

    const wrongType = validateImportShape({ ...minimalProject(), schemaVersion: '1' })
    expect(wrongType.ok).toBe(false)
  })

  it('rejects schemaVersion newer than supported with the newer-version message', () => {
    const result = validateImportShape({ ...clone(fullProject()), schemaVersion: 2 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('קובץ מגרסה חדשה יותר')
    }
  })

  it('rejects schemaVersion older than supported with the migration message', () => {
    const result = validateImportShape({ ...clone(fullProject()), schemaVersion: 0 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('אין מסלול המרה מגרסה קודמת')
    }
  })

  it('rejects missing or malformed meta fields', () => {
    const noMeta = { ...clone(fullProject()) } as unknown as Record<string, unknown>
    delete noMeta.meta
    const missing = validateImportShape(noMeta)
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.errors.join(' ')).toContain('meta')

    const malformed = clone(fullProject()) as unknown as {
      meta: Record<string, unknown>
    }
    malformed.meta.name = 7
    malformed.meta.createdAt = null
    const wrong = validateImportShape(malformed)
    expect(wrong.ok).toBe(false)
    if (!wrong.ok) {
      expect(wrong.errors.join(' ')).toContain('meta.name')
      expect(wrong.errors.join(' ')).toContain('meta.createdAt')
    }
  })

  it('rejects missing or non-object settings', () => {
    const noSettings = { ...clone(fullProject()) } as unknown as Record<string, unknown>
    delete noSettings.settings
    expect(validateImportShape(noSettings).ok).toBe(false)

    const arraySettings = { ...clone(fullProject()), settings: [] }
    expect(validateImportShape(arraySettings).ok).toBe(false)
  })

  it('rejects missing or non-array entity arrays', () => {
    const fields = [
      'shelterTypes',
      'shelters',
      'groups',
      'assignments',
      'coverageZones',
      'alertZones',
      'mapNodes'
    ] as const
    for (const field of fields) {
      const missing = clone(fullProject()) as unknown as Record<string, unknown>
      delete missing[field]
      const missingResult = validateImportShape(missing)
      expect(missingResult.ok).toBe(false)
      if (!missingResult.ok) expect(missingResult.errors.join(' ')).toContain(field)

      const wrongType = { ...clone(fullProject()), [field]: {} }
      expect(validateImportShape(wrongType).ok).toBe(false)
    }
  })

  it('rejects invalid activeMapNodeId values', () => {
    const project = { ...clone(fullProject()), activeMapNodeId: 12 }
    expect(validateImportShape(project).ok).toBe(false)

    const nullActive = { ...clone(fullProject()), activeMapNodeId: null }
    expect(validateImportShape(nullActive).ok).toBe(true)
  })

  it('rejects entity entries without a valid id and duplicate ids within an array', () => {
    const projects = clone(fullProject()) as unknown as Record<string, unknown>
    projects.shelters = [{ id: 5 }]
    const badId = validateImportShape(projects)
    expect(badId.ok).toBe(false)
    if (!badId.ok) expect(badId.errors.join(' ')).toContain('shelters[0]')

    const duplicate = clone(fullProject())
    duplicate.groups = [
      { ...duplicate.groups[0], id: 'dup' },
      { ...duplicate.groups[0], id: 'dup' }
    ]
    const dupResult = validateImportShape(duplicate)
    expect(dupResult.ok).toBe(false)
    if (!dupResult.ok) expect(dupResult.errors.join(' ')).toContain('מזהה כפול')

    const nonObject = clone(fullProject()) as unknown as Record<string, unknown>
    nonObject.coverageZones = ['bad']
    expect(validateImportShape(nonObject).ok).toBe(false)
  })

  it('allows the same id in different entity arrays', () => {
    const project = clone(fullProject())
    project.groups[0].id = project.shelters[0].id
    expect(validateImportShape(project).ok).toBe(true)
  })

  it('rejects invalid map image src values including traversal and absolute paths', () => {
    const badSources = [
      '../secret.png',
      '/etc/passwd',
      'maps/not-a-uuid.png',
      'maps/123e4567-e89b-12d3-a456-426614174000.gif',
      ''
    ]
    for (const src of badSources) {
      const project = clone(fullProject())
      project.mapNodes[0].image.src = src
      const result = validateImportShape(project)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.join(' ')).toContain('כתובת התמונה')
    }

    const missingImage = clone(fullProject()) as unknown as {
      mapNodes: Array<Record<string, unknown>>
    }
    delete missingImage.mapNodes[0].image
    expect(validateImportShape(missingImage).ok).toBe(false)
  })

  it('collects multiple structural errors in one result', () => {
    const result = validateImportShape({})
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThan(5)
      expect(result.errors.join(' ')).toContain('schemaVersion')
      expect(result.errors.join(' ')).toContain('meta')
      expect(result.errors.join(' ')).toContain('settings')
      expect(result.errors.join(' ')).toContain('shelters')
    }
  })
})
