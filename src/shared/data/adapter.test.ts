import { describe, expect, it } from 'vitest'
import { NullOnlineAdapter } from './adapter'
import type { RepositoryAdapter } from './adapter'
import type { ProjectData } from '../domain/types'

const emptyProject = {
  schemaVersion: 1,
  meta: {
    name: 'test',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  settings: {
    walkSpeedMps: 1.3,
    safetyFactor: 0.8,
    defaultM2PerPerson: 0.25,
    fallbackAlertSeconds: 60,
    displayBucketMinutes: 15,
    radiusOverridePolicy: 'clamp-with-warning',
    defaultMode: 'edit',
    mapSource: 'offline',
    dataSource: 'localJson'
  },
  shelterTypes: [],
  shelters: [],
  groups: [],
  assignments: [],
  coverageZones: [],
  alertZones: [],
  mapNodes: [],
  activeMapNodeId: null
} satisfies ProjectData

describe('NullOnlineAdapter', () => {
  const adapter: RepositoryAdapter = new NullOnlineAdapter()

  it('implements the RepositoryAdapter shape', () => {
    expect(adapter).toBeInstanceOf(NullOnlineAdapter)
  })

  it('rejects loadAll with not implemented', async () => {
    await expect(adapter.loadAll()).rejects.toThrow('remote adapter not implemented')
  })

  it('rejects saveAll with not implemented', async () => {
    await expect(adapter.saveAll(emptyProject)).rejects.toThrow('remote adapter not implemented')
  })

  it('rejects getLocation with not implemented', async () => {
    await expect(adapter.getLocation()).rejects.toThrow('remote adapter not implemented')
  })

  it('resolves flush immediately', async () => {
    await expect(adapter.flush()).resolves.toBeUndefined()
  })
})
