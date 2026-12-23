import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DataLocation, LoadResult, SaveResult } from '../../../shared/data/adapter'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type {
  CoverageZone,
  Group,
  MapNode,
  ProjectData,
  Shelter
} from '../../../shared/domain/types'
import { deleteMapNodeSubtree } from '../../../shared/map/deleteMapNode'
import { createProjectStore, type ProjectStoreApi } from './projectStore'

const location: DataLocation = {
  path: '/data/shelter-data.json',
  isFallback: false
}

const saveResult: SaveResult = {
  path: location.path,
  bytesWritten: 24,
  durationMs: 1
}

function makeApi(data: ProjectData | null = null): ProjectStoreApi & {
  loadAll: ReturnType<typeof vi.fn>
  saveAll: ReturnType<typeof vi.fn>
  getLocation: ReturnType<typeof vi.fn>
} {
  const loadResult: LoadResult = { data, migrated: false, location }
  return {
    loadAll: vi.fn().mockResolvedValue(loadResult),
    saveAll: vi.fn().mockResolvedValue(saveResult),
    getLocation: vi.fn().mockResolvedValue(location)
  }
}

function projectNamed(name: string): ProjectData {
  const project = createEmptyProject()
  project.meta.name = name
  return project
}

async function settle(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('projectStore.load', () => {
  it('seeds an empty project in memory when loadAll returns data null', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api)

    await store.getState().load()

    const state = store.getState()
    expect(state.loadState).toBe('ready')
    expect(state.project?.mapNodes).toEqual([])
    expect(state.project?.schemaVersion).toBe(1)
    expect(state.location).toEqual(location)
    expect(state.dirty).toBe(false)
    expect(api.saveAll).not.toHaveBeenCalled()
  })

  it('uses the loaded project and deduplicates concurrent/ready load calls', async () => {
    let resolveLoad: (result: LoadResult) => void = () => {}
    const pending = new Promise<LoadResult>((resolve) => {
      resolveLoad = resolve
    })
    const loaded = projectNamed('loaded')
    const api = makeApi(null)
    api.loadAll.mockReturnValueOnce(pending)
    const store = createProjectStore(api)

    const first = store.getState().load()
    const second = store.getState().load()
    expect(api.loadAll).toHaveBeenCalledTimes(1)

    resolveLoad({ data: loaded, migrated: false, location })
    await Promise.all([first, second])

    expect(store.getState().loadState).toBe('ready')
    expect(store.getState().project?.meta.name).toBe('loaded')

    await store.getState().load()
    expect(api.loadAll).toHaveBeenCalledTimes(1)
  })

  it('exposes errors and allows a retry', async () => {
    const api = makeApi(null)
    api.loadAll.mockRejectedValueOnce(new Error('broken json'))
    const store = createProjectStore(api)

    await store.getState().load()
    expect(store.getState().loadState).toBe('error')
    expect(store.getState().error).toContain('broken json')

    api.loadAll.mockResolvedValueOnce({ data: null, migrated: false, location })
    await store.getState().load()
    expect(store.getState().loadState).toBe('ready')
    expect(store.getState().error).toBeUndefined()
  })
})

describe('projectStore.loadFrom', () => {
  it('sets the project exactly, clears history, marks dirty, and schedules a save', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    store.getState().replaceProject((project) => ({
      ...project,
      meta: { ...project.meta, name: 'old' }
    }))
    store.getState().undo()
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toHaveLength(1)

    const incoming = projectNamed('incoming')
    const originalUpdatedAt = incoming.meta.updatedAt
    store.getState().loadFrom(incoming)

    expect(store.getState().project).toBe(incoming)
    expect(store.getState().project?.meta.updatedAt).toBe(originalUpdatedAt)
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
    expect(store.getState().dirty).toBe(true)
    expect(store.getState().lastSaveError).toBeUndefined()

    await vi.advanceTimersByTimeAsync(499)
    expect(api.saveAll).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await settle()

    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(api.saveAll.mock.calls[0][0]).toBe(incoming)
    expect(store.getState().dirty).toBe(false)
  })

  it('does not allow undo to recover the previous project after loadFrom', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    store.getState().replaceProject((project) => ({
      ...project,
      meta: { ...project.meta, name: 'before-import' }
    }))
    expect(store.getState().past.length).toBeGreaterThan(0)

    const incoming = projectNamed('replaced')
    store.getState().loadFrom(incoming)

    store.getState().undo()
    expect(store.getState().project).toBe(incoming)
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
  })

  it('replaces a pending debounced mutation with the loaded project', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    store.getState().replaceProject((project) => ({
      ...project,
      meta: { ...project.meta, name: 'pending' }
    }))

    const incoming = projectNamed('final')
    store.getState().loadFrom(incoming)

    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(api.saveAll.mock.calls[0][0]).toBe(incoming)
  })
})

describe('projectStore.replaceProject', () => {
  it('marks dirty, updates meta.updatedAt, and debounces the latest project', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))

    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'first' } }))
    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'second' } }))

    expect(store.getState().dirty).toBe(true)
    expect(store.getState().project?.meta.name).toBe('second')
    expect(store.getState().project?.meta.updatedAt).toBe('2026-12-16T12:00:00.000Z')

    await vi.advanceTimersByTimeAsync(499)
    expect(api.saveAll).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await settle()

    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(api.saveAll.mock.calls[0][0].meta.name).toBe('second')
    expect(store.getState().dirty).toBe(false)
  })

  it('is a no-op before the project is loaded', () => {
    const api = makeApi(null)
    const store = createProjectStore(api)

    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'x' } }))

    expect(store.getState().project).toBeNull()
    expect(store.getState().dirty).toBe(false)
    expect(api.saveAll).not.toHaveBeenCalled()
  })
})

describe('projectStore.saveNow', () => {
  it('flushes pending debounce immediately and clears the scheduled timer', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()

    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'flush' } }))
    const result = await store.getState().saveNow()

    expect(result).toEqual(saveResult)
    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(api.saveAll.mock.calls[0][0].meta.name).toBe('flush')
    expect(store.getState().dirty).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    expect(api.saveAll).toHaveBeenCalledTimes(1)
  })

  it('returns null when there is nothing dirty or no project', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api)

    expect(await store.getState().saveNow()).toBeNull()
    expect(api.saveAll).not.toHaveBeenCalled()

    await store.getState().load()
    expect(store.getState().dirty).toBe(false)
    expect(await store.getState().saveNow()).toBeNull()
    expect(api.saveAll).not.toHaveBeenCalled()
  })

  it('keeps dirty and records lastSaveError on failure, then succeeds on retry', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()

    api.saveAll.mockRejectedValueOnce(new Error('disk full'))
    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'fail' } }))

    await expect(store.getState().saveNow()).rejects.toThrow('disk full')
    expect(store.getState().dirty).toBe(true)
    expect(store.getState().lastSaveError).toContain('disk full')

    api.saveAll.mockResolvedValueOnce(saveResult)
    await expect(store.getState().saveNow()).resolves.toEqual(saveResult)
    expect(store.getState().dirty).toBe(false)
    expect(store.getState().lastSaveError).toBeUndefined()
  })

  it('keeps dirty if a newer mutation happens while a save is in flight', async () => {
    let resolveSave: (result: SaveResult) => void = () => {}
    const pendingSave = new Promise<SaveResult>((resolve) => {
      resolveSave = resolve
    })
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()

    api.saveAll.mockReturnValueOnce(pendingSave)
    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'first' } }))

    await vi.advanceTimersByTimeAsync(500)

    store.getState().replaceProject((p) => ({ ...p, meta: { ...p.meta, name: 'second' } }))
    resolveSave(saveResult)
    await settle()

    expect(store.getState().dirty).toBe(true)

    await vi.advanceTimersByTimeAsync(500)
    await settle()

    expect(api.saveAll).toHaveBeenCalledTimes(2)
    expect(api.saveAll.mock.calls[1][0].meta.name).toBe('second')
    expect(store.getState().dirty).toBe(false)
  })
})

describe('projectStore.setDirty', () => {
  it('sets the dirty flag directly', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api)

    store.getState().setDirty(true)
    expect(store.getState().dirty).toBe(true)
    store.getState().setDirty(false)
    expect(store.getState().dirty).toBe(false)
  })
})

describe('projectStore entity add helpers', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 1, y: 2 },
    capacitySource: 'area',
    areaM2: 20,
    capacityPeople: 80,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
  const group: Group = {
    id: 'g1',
    label: 'קבוצה 1',
    headcount: 1,
    location: { mapNodeId: 'node-1', position: { x: 3, y: 4 } },
    createdAt: now,
    updatedAt: now
  }
  const zone: CoverageZone = {
    id: 'z1',
    mapNodeId: 'node-1',
    name: 'אזור 1',
    polygon: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 0, y: 5 }
    ]
  }

  it('appends shelters, groups, and zones while marking dirty and debouncing save', async () => {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))

    store.getState().addShelter(shelter)
    store.getState().addGroup(group)
    store.getState().addZone(zone)

    const state = store.getState()
    expect(state.project?.shelters).toEqual([shelter])
    expect(state.project?.groups).toEqual([group])
    expect(state.project?.coverageZones).toEqual([zone])
    expect(state.dirty).toBe(true)
    expect(state.project?.meta.updatedAt).toBe('2026-12-16T12:00:00.000Z')

    await vi.advanceTimersByTimeAsync(499)
    expect(api.saveAll).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await settle()

    expect(api.saveAll).toHaveBeenCalledTimes(1)
    const saved = api.saveAll.mock.calls[0][0] as ProjectData
    expect(saved.shelters).toHaveLength(1)
    expect(saved.groups).toHaveLength(1)
    expect(saved.coverageZones).toHaveLength(1)
    expect(store.getState().dirty).toBe(false)
  })

  it('is a no-op before the project is loaded', () => {
    const api = makeApi(null)
    const store = createProjectStore(api)

    store.getState().addShelter(shelter)
    store.getState().addGroup(group)
    store.getState().addZone(zone)

    expect(store.getState().project).toBeNull()
    expect(store.getState().dirty).toBe(false)
    expect(api.saveAll).not.toHaveBeenCalled()
  })
})

describe('projectStore undo/redo history', () => {
  async function setup(): Promise<{
    api: ReturnType<typeof makeApi>
    store: ReturnType<typeof createProjectStore>
  }> {
    const api = makeApi(null)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    return { api, store }
  }

  const rename =
    (name: string) =>
    (project: ProjectData): ProjectData => ({
      ...project,
      meta: { ...project.meta, name }
    })

  it('pushes the previous project on replaceProject and restores it on undo, then redo', async () => {
    const { store } = await setup()
    const initial = store.getState().project

    store.getState().replaceProject(rename('first'))
    const first = store.getState().project

    expect(first).not.toBe(initial)
    expect(store.getState().past).toEqual([initial])
    expect(store.getState().future).toEqual([])
    expect(store.getState().dirty).toBe(true)

    store.getState().undo()
    expect(store.getState().project).toBe(initial)
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([first])

    store.getState().redo()
    expect(store.getState().project).toBe(first)
    expect(store.getState().past).toEqual([initial])
    expect(store.getState().future).toEqual([])
  })

  it('does not push history, dirty, or schedule a save when replaceProject returns the same reference', async () => {
    const { api, store } = await setup()
    const before = store.getState().project

    store.getState().replaceProject((project) => project)

    expect(store.getState().project).toBe(before)
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
    expect(store.getState().dirty).toBe(false)

    await vi.advanceTimersByTimeAsync(500)
    expect(api.saveAll).not.toHaveBeenCalled()
  })

  it('treats undo and redo on empty stacks as no-ops', async () => {
    const { api, store } = await setup()
    const initial = store.getState().project

    store.getState().undo()
    store.getState().redo()

    expect(store.getState().project).toBe(initial)
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
    expect(store.getState().dirty).toBe(false)

    await vi.advanceTimersByTimeAsync(500)
    expect(api.saveAll).not.toHaveBeenCalled()
  })

  it('clears future when a new mutation happens after undo', async () => {
    const { store } = await setup()
    const initial = store.getState().project

    store.getState().replaceProject(rename('first'))
    const first = store.getState().project
    store.getState().replaceProject(rename('second'))

    store.getState().undo()
    expect(store.getState().project).toBe(first)
    expect(store.getState().future).toHaveLength(1)

    store.getState().replaceProject(rename('third'))

    expect(store.getState().project?.meta.name).toBe('third')
    expect(store.getState().future).toEqual([])
    expect(store.getState().past).toEqual([initial, first])
  })

  it('caps history at 50 entries and drops the oldest', async () => {
    const { store } = await setup()

    for (let index = 1; index <= 51; index += 1) {
      store.getState().replaceProject(rename(`n${index}`))
    }

    const past = store.getState().past
    expect(past).toHaveLength(50)
    expect(past[0].meta.name).toBe('n1')
    expect(past[49].meta.name).toBe('n50')
    expect(store.getState().project?.meta.name).toBe('n51')
  })

  it('clears history when a project is loaded', async () => {
    const { store } = await setup()

    store.getState().replaceProject(rename('dirty'))
    store.getState().undo()
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toHaveLength(1)

    store.getState().replaceProject(rename('again'))
    expect(store.getState().past).toHaveLength(1)

    store.setState({ loadState: 'idle' })
    await store.getState().load()

    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
  })

  it('replaceProjectNoHistory updates and saves without touching past or future', async () => {
    const { api, store } = await setup()
    const initial = store.getState().project

    store.getState().replaceProject(rename('first'))
    const first = store.getState().project
    store.getState().undo()
    expect(store.getState().future).toEqual([first])

    store.getState().replaceProjectNoHistory(rename('navigated'))

    expect(store.getState().project?.meta.name).toBe('navigated')
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([first])
    expect(store.getState().dirty).toBe(true)

    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(api.saveAll.mock.calls[0][0].meta.name).toBe('navigated')
    expect(store.getState().project).not.toBe(initial)
  })

  it('marks dirty and schedules a save on undo and redo', async () => {
    const { api, store } = await setup()
    const initial = store.getState().project

    store.getState().replaceProject(rename('first'))
    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(1)
    expect(store.getState().dirty).toBe(false)

    store.getState().undo()
    expect(store.getState().dirty).toBe(true)
    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(2)
    expect(api.saveAll.mock.calls[1][0]).toBe(initial)
    expect(store.getState().dirty).toBe(false)

    store.getState().redo()
    expect(store.getState().dirty).toBe(true)
    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(3)
    expect(api.saveAll.mock.calls[2][0].meta.name).toBe('first')
  })

  it('exposes internal history helpers', async () => {
    const { store } = await setup()
    const initial = store.getState().project

    if (initial === null) throw new Error('expected loaded project')
    store.getState()._recordHistory(initial)
    expect(store.getState().past).toEqual([initial])
    store.getState()._clearHistory()
    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
  })
})

describe('projectStore compound map navigation history', () => {
  function mapNode(id: string, parentId: string | null, depth: number): MapNode {
    const kinds = ['place', 'area', 'building', 'custom'] as const
    return {
      id,
      parentId,
      name: id,
      kind: kinds[depth],
      depth,
      image: {
        src: 'maps/00000000-0000-0000-0000-000000000000.png',
        widthPx: 100,
        heightPx: 100
      },
      calibration: { pixelsPerMeter: 10 }
    }
  }

  async function loadedWithNodes(activeNodeId: string): Promise<{
    api: ReturnType<typeof makeApi>
    store: ReturnType<typeof createProjectStore>
  }> {
    const project = createEmptyProject()
    project.mapNodes = [mapNode('root', null, 0), mapNode('area', 'root', 1)]
    project.activeMapNodeId = activeNodeId
    const api = makeApi(project)
    const store = createProjectStore(api, { debounceMs: 500 })
    await store.getState().load()
    return { api, store }
  }

  it('undo of node-add restores the node list and activeMapNodeId', async () => {
    const { store } = await loadedWithNodes('root')
    const added = mapNode('new-area', 'root', 1)

    store.getState().replaceProject((project) => ({
      ...project,
      mapNodes: [...project.mapNodes, added],
      activeMapNodeId: added.id
    }))

    expect(store.getState().project?.mapNodes.map((node) => node.id)).toEqual([
      'root',
      'area',
      'new-area'
    ])
    expect(store.getState().project?.activeMapNodeId).toBe('new-area')

    store.getState().undo()

    expect(store.getState().project?.mapNodes.map((node) => node.id)).toEqual(['root', 'area'])
    expect(store.getState().project?.activeMapNodeId).toBe('root')
  })

  it('undo of node-delete restores the subtree and activeMapNodeId', async () => {
    const { store } = await loadedWithNodes('area')
    const current = store.getState().project
    if (current === null) throw new Error('expected loaded project')
    const result = deleteMapNodeSubtree(current, 'area')
    expect(result).not.toBeNull()

    store.getState().replaceProject(() => result!.project)

    expect(store.getState().project?.mapNodes.map((node) => node.id)).toEqual(['root'])
    expect(store.getState().project?.activeMapNodeId).toBe('root')

    store.getState().undo()

    expect(store.getState().project?.mapNodes.map((node) => node.id)).toEqual(['root', 'area'])
    expect(store.getState().project?.activeMapNodeId).toBe('area')
  })

  it('replaceProjectNoHistory persists activeMapNodeId across reload without history', async () => {
    const { api, store } = await loadedWithNodes('root')

    store.getState().replaceProjectNoHistory((project) => ({
      ...project,
      activeMapNodeId: 'area'
    }))

    expect(store.getState().past).toEqual([])
    expect(store.getState().future).toEqual([])
    expect(store.getState().project?.activeMapNodeId).toBe('area')

    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(api.saveAll).toHaveBeenCalledTimes(1)
    const saved = api.saveAll.mock.calls[0][0] as ProjectData
    expect(saved.activeMapNodeId).toBe('area')

    const reloadedStore = createProjectStore(makeApi(saved))
    await reloadedStore.getState().load()
    expect(reloadedStore.getState().project?.activeMapNodeId).toBe('area')
  })
})


describe('projectStore invalid map node quarantine', () => {
  it('filters invalid nodes on load, exposes them, and clears notice on dismiss', async () => {
    const project = projectNamed('quarantine')
    project.mapNodes = [
      {
        id: 'bad-node',
        parentId: null,
        name: 'Bad map',
        kind: 'place',
        depth: 0
      } as MapNode
    ]
    const api = makeApi(project)
    const store = createProjectStore(api)
    await store.getState().load()

    const state = store.getState()
    expect(state.project?.mapNodes).toEqual([])
    expect(state.invalidMapNodes).toHaveLength(1)
    expect(state.invalidMapNodes[0]).toMatchObject({ id: 'bad-node', name: 'Bad map' })
    expect(state.invalidNodesNoticePending).toBe(true)

    store.getState().dismissInvalidNodesNotice()
    expect(store.getState().invalidNodesNoticePending).toBe(false)

    const key = state.invalidMapNodes[0].key
    store.getState().removeInvalidMapNode(key)
    expect(store.getState().invalidMapNodes).toEqual([])
  })

  it('clears quarantine state on loadFrom', async () => {
    const project = projectNamed('quarantine')
    project.mapNodes = [{ id: 'bad', name: 'bad' } as MapNode]
    const store = createProjectStore(makeApi(project))
    await store.getState().load()
    store.getState().loadFrom(projectNamed('clean'))
    expect(store.getState().invalidMapNodes).toEqual([])
    expect(store.getState().invalidNodesNoticePending).toBe(false)
  })
})
