import { create, type StoreApi, type UseBoundStore } from 'zustand'
import type { DataLocation, RepositoryAdapter, SaveResult } from '../../../shared/data/adapter'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import {
  partitionLoadedMapNodes,
  type InvalidMapNodeEntry
} from '../../../shared/map/vector/vectorNodes'
import { createDebouncedSave } from '../../../shared/data/debounce'
import type { CoverageZone, Group, ProjectData, Shelter } from '../../../shared/domain/types'

export type ProjectStoreApi = Omit<RepositoryAdapter, 'flush'>
export type ProjectLoadState = 'idle' | 'loading' | 'ready' | 'error'

export const PROJECT_HISTORY_LIMIT = 50

export interface ProjectStoreState {
  project: ProjectData | null
  loadState: ProjectLoadState
  error?: string
  dirty: boolean
  location: DataLocation | null
  lastSaveError?: string
  past: ProjectData[]
  future: ProjectData[]
  invalidMapNodes: InvalidMapNodeEntry[]
  invalidNodesNoticePending: boolean
  load(): Promise<void>
  loadFrom(data: ProjectData): void
  replaceProject(updater: (project: ProjectData) => ProjectData): void
  replaceProjectNoHistory(updater: (project: ProjectData) => ProjectData): void
  undo(): void
  redo(): void
  _recordHistory(prev: ProjectData): void
  _clearHistory(): void
  dismissInvalidNodesNotice(): void
  removeInvalidMapNode(key: string): void
  addShelter(shelter: Shelter): void
  addGroup(group: Group): void
  addZone(zone: CoverageZone): void
  saveNow(): Promise<SaveResult | null>
  setDirty(dirty: boolean): void
}

export interface CreateProjectStoreOptions {
  debounceMs?: number
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function createProjectStore(
  api: ProjectStoreApi,
  options: CreateProjectStoreOptions = {}
): UseBoundStore<StoreApi<ProjectStoreState>> {
  const debounceMs = options.debounceMs ?? 500

  return create<ProjectStoreState>((set, get) => {
    let revision = 0
    let loadPromise: Promise<void> | null = null

    const runSave = async (data: ProjectData): Promise<SaveResult> => {
      const saveRevision = revision
      try {
        const result = await api.saveAll(data)
        if (revision === saveRevision) {
          set({ dirty: false, lastSaveError: undefined })
        }
        return result
      } catch (error) {
        set({ lastSaveError: describeError(error) })
        throw error
      }
    }

    const debounced = createDebouncedSave(runSave, debounceMs)

    const withUpdatedMeta = (project: ProjectData): ProjectData => ({
      ...project,
      meta: { ...project.meta, updatedAt: new Date().toISOString() }
    })

    const scheduleMutation = (next: ProjectData): void => {
      revision += 1
      set({ project: next, dirty: true })
      debounced.schedule(next)
    }

    return {
      project: null,
      loadState: 'idle',
      error: undefined,
      dirty: false,
      location: null,
      lastSaveError: undefined,
      past: [],
      future: [],
      invalidMapNodes: [],
      invalidNodesNoticePending: false,

      async load() {
        if (loadPromise !== null) return loadPromise
        if (get().loadState === 'ready') return

        set({ loadState: 'loading', error: undefined })
        const promise = (async () => {
          try {
            const result = await api.loadAll()
            const raw = result.data
            let loadedProject = raw ?? createEmptyProject()
            let invalidMapNodes: InvalidMapNodeEntry[] = []
            if (raw !== null && Array.isArray(raw.mapNodes)) {
              const partitioned = partitionLoadedMapNodes(raw.mapNodes)
              if (partitioned.invalid.length > 0) {
                loadedProject = { ...raw, mapNodes: partitioned.nodes }
                invalidMapNodes = partitioned.invalid
              }
            }
            set({
              project: loadedProject,
              loadState: 'ready',
              location: result.location,
              dirty: false,
              error: undefined,
              lastSaveError: undefined,
              past: [],
              future: [],
              invalidMapNodes,
              invalidNodesNoticePending: invalidMapNodes.length > 0
            })
          } catch (error) {
            set({ loadState: 'error', error: describeError(error) })
          } finally {
            loadPromise = null
          }
        })()

        loadPromise = promise
        return promise
      },

      loadFrom(data) {
        revision += 1
        set({
          project: data,
          dirty: true,
          lastSaveError: undefined,
          past: [],
          future: [],
          invalidMapNodes: [],
          invalidNodesNoticePending: false
        })
        debounced.schedule(data)
      },

      replaceProject(updater) {
        const current = get().project
        if (current === null) return

        const updated = updater(current)
        if (updated === current) return

        const next = withUpdatedMeta(updated)
        revision += 1
        set((state) => ({
          project: next,
          dirty: true,
          past: [...state.past, current].slice(-PROJECT_HISTORY_LIMIT),
          future: []
        }))
        debounced.schedule(next)
      },

      replaceProjectNoHistory(updater) {
        const current = get().project
        if (current === null) return

        const updated = updater(current)
        if (updated === current) return

        scheduleMutation(withUpdatedMeta(updated))
      },

      undo() {
        const state = get()
        if (state.project === null || state.past.length === 0) return

        const previous = state.past[state.past.length - 1]
        const past = state.past.slice(0, -1)
        const future = [...state.future, state.project].slice(-PROJECT_HISTORY_LIMIT)
        revision += 1
        set({ project: previous, past, future, dirty: true })
        debounced.schedule(previous)
      },

      redo() {
        const state = get()
        if (state.project === null || state.future.length === 0) return

        const next = state.future[state.future.length - 1]
        const future = state.future.slice(0, -1)
        const past = [...state.past, state.project].slice(-PROJECT_HISTORY_LIMIT)
        revision += 1
        set({ project: next, past, future, dirty: true })
        debounced.schedule(next)
      },

      _recordHistory(prev) {
        set((state) => ({
          past: [...state.past, prev].slice(-PROJECT_HISTORY_LIMIT),
          future: []
        }))
      },

      _clearHistory() {
        set({ past: [], future: [] })
      },

      dismissInvalidNodesNotice() {
        set({ invalidNodesNoticePending: false })
      },

      removeInvalidMapNode(key) {
        set((state) => {
          const invalidMapNodes = state.invalidMapNodes.filter((entry) => entry.key !== key)
          return {
            invalidMapNodes,
            invalidNodesNoticePending:
              invalidMapNodes.length > 0 ? state.invalidNodesNoticePending : false
          }
        })
      },

      addShelter(shelter) {
        get().replaceProject((current) => ({
          ...current,
          shelters: [...current.shelters, shelter]
        }))
      },

      addGroup(group) {
        get().replaceProject((current) => ({
          ...current,
          groups: [...current.groups, group]
        }))
      },

      addZone(zone) {
        get().replaceProject((current) => ({
          ...current,
          coverageZones: [...current.coverageZones, zone]
        }))
      },

      async saveNow() {
        const state = get()
        if (state.project === null) return null
        if (debounced.pending()) {
          return debounced.flush()
        }
        if (!state.dirty) return null
        return runSave(state.project)
      },

      setDirty(dirty) {
        set({ dirty })
      }
    }
  })
}

const windowShelterApi: ProjectStoreApi = {
  loadAll: () => window.shelterApi.loadAll(),
  saveAll: (data) => window.shelterApi.saveAll(data),
  getLocation: () => window.shelterApi.getLocation()
}

export const useProjectStore = createProjectStore(windowShelterApi)
export type ProjectStore = ReturnType<typeof createProjectStore>
