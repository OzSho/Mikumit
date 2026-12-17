import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from './createEmptyProject'
import { DOMAIN_DEFAULTS, SCHEMA_VERSION } from '../domain/types'

afterEach(() => {
  vi.useRealTimers()
})

describe('createEmptyProject', () => {
  it('seeds schemaVersion, empty collections and activeMapNodeId', () => {
    const project = createEmptyProject()

    expect(project.schemaVersion).toBe(SCHEMA_VERSION)
    expect(project.activeMapNodeId).toBeNull()
    expect(project.shelters).toEqual([])
    expect(project.groups).toEqual([])
    expect(project.assignments).toEqual([])
    expect(project.coverageZones).toEqual([])
    expect(project.alertZones).toEqual([])
    expect(project.mapNodes).toEqual([])
  })

  it('uses the Hebrew default project name and ISO timestamps', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T10:00:00.000Z'))

    const project = createEmptyProject()

    expect(project.meta.name).toBe('פרויקט חדש')
    expect(project.meta.createdAt).toBe('2026-12-16T10:00:00.000Z')
    expect(project.meta.updatedAt).toBe('2026-12-16T10:00:00.000Z')
  })

  it('seeds the 5 built-in shelter types from SPEC section 12 plus hidden custom polygon type', () => {
    const project = createEmptyProject()

    expect(project.shelterTypes).toEqual([
      {
        id: 'rehavam',
        name: 'מקלט רווח',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 20,
        footprint: { kind: 'rect', widthM: 4, heightM: 5 },
        color: '#2E7D32'
      },
      {
        id: 'migunit',
        name: 'מיגונית',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 9,
        footprint: { kind: 'rect', widthM: 3, heightM: 3 },
        color: '#1565C0'
      },
      {
        id: 'mamad',
        name: 'ממ״ד',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 9,
        footprint: { kind: 'rect', widthM: 3, heightM: 3 },
        color: '#6A1B9A'
      },
      {
        id: 'miklat',
        name: 'מקלט',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 100,
        footprint: { kind: 'rect', widthM: 10, heightM: 10 },
        color: '#EF6C00'
      },
      {
        id: 'mamak',
        name: 'ממ״ק',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 50,
        footprint: { kind: 'rect', widthM: 5, heightM: 10 },
        color: '#00838F'
      },
      {
        id: 'customPolygon',
        name: 'פוליגון מותאם',
        builtIn: true,
        hidden: true,
        m2PerPerson: 0.25,
        footprint: { kind: 'polygon', points: [] },
        color: '#455A64'
      }
    ])
  })

  it('uses DOMAIN_DEFAULTS for settings and fixed toggle defaults', () => {
    const project = createEmptyProject()

    expect(project.settings).toEqual({
      walkSpeedMps: DOMAIN_DEFAULTS.walkSpeedMps,
      safetyFactor: DOMAIN_DEFAULTS.safetyFactor,
      defaultM2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
      fallbackAlertSeconds: DOMAIN_DEFAULTS.fallbackAlertSeconds,
      displayBucketMinutes: DOMAIN_DEFAULTS.displayBucketMinutes,
      radiusOverridePolicy: 'clamp-with-warning',
      defaultMode: 'edit',
      mapSource: 'offline',
      dataSource: 'localJson'
    })
  })

  it('merges settings overrides and leaves later defaults untouched', () => {
    const overridden = createEmptyProject({
      defaultMode: 'use',
      mapSource: 'online',
      fallbackAlertSeconds: 90
    })

    expect(overridden.settings.defaultMode).toBe('use')
    expect(overridden.settings.mapSource).toBe('online')
    expect(overridden.settings.fallbackAlertSeconds).toBe(90)
    expect(overridden.settings.walkSpeedMps).toBe(DOMAIN_DEFAULTS.walkSpeedMps)

    const fresh = createEmptyProject()
    expect(fresh.settings.defaultMode).toBe('edit')
    expect(fresh.settings.mapSource).toBe('offline')
  })
})
