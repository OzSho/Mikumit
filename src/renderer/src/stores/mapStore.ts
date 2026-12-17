import { create, type StoreApi, type UseBoundStore } from 'zustand'
import type { AppMode, ID, Point2D } from '../../../shared/domain/types'
import type { PaneSize, Viewport } from '../../../shared/map/fitViewport'

export type Tool =
  | { kind: 'pan' }
  | { kind: 'measure' }
  | { kind: 'calibrate' }
  | { kind: 'place-shelter'; typeId: ID }
  | { kind: 'place-group' }
  | { kind: 'draw-zone' }
  | { kind: 'draw-shelter-polygon' }

export interface LayerVisibility {
  shelters: boolean
  groups: boolean
  radiusCircles: boolean
  coverageZones: boolean
  coverageHeat: boolean
}

export interface ShelterFilterState {
  full: boolean
  available: boolean
}

export interface StackPopoverState {
  centroid: Point2D
  shelterIds: ID[]
}

export type SelectedEntity =
  | { kind: 'shelter'; id: ID }
  | { kind: 'group'; id: ID }
  | { kind: 'zone'; id: ID }

export interface MapStoreState {
  activeNodeId: ID | null
  appMode: AppMode
  viewport: Viewport
  paneSize: PaneSize
  viewportCache: Record<ID, Viewport>
  collapsedNodeIds: Record<ID, true>
  tool: Tool
  measurePoints: Point2D[]
  calibratePoints: Point2D[]
  zonePoints: Point2D[]
  layerVisibility: LayerVisibility
  shelterFilters: ShelterFilterState
  searchQuery: string
  highlightedShelterId: ID | null
  activeStackPopover: StackPopoverState | null
  selectedEntity: SelectedEntity | null
  uncoveredZoneFilterId: ID | null
  uncoveredGroupsOpen: boolean
  setActiveNode(nodeId: ID | null): void
  setAppMode(mode: AppMode): void
  setViewport(viewport: Viewport): void
  setPaneSize(size: PaneSize): void
  cacheViewport(nodeId: ID, viewport: Viewport): void
  dropCachedViewports(nodeIds: ReadonlySet<ID>): void
  clearViewportCache(): void
  toggleNodeCollapsed(nodeId: ID): void
  setTool(tool: Tool): void
  resetTool(): void
  pushPoint(point: Point2D): void
  clearZonePoints(): void
  setLayerVisibility(layer: keyof LayerVisibility, visible: boolean): void
  setShelterFilter(filter: keyof ShelterFilterState, value: boolean): void
  setSearchQuery(query: string): void
  setHighlightedShelterId(id: ID | null): void
  setStackPopover(popover: StackPopoverState | null): void
  setSelectedEntity(entity: SelectedEntity | null): void
  setUncoveredZoneFilter(zoneId: ID | null): void
  setUncoveredGroupsOpen(open: boolean): void
  showUncoveredGroupsForZone(zoneId: ID): void
}

function defaultViewport(): Viewport {
  return { tx: 0, ty: 0, scale: 1 }
}

function defaultLayerVisibility(): LayerVisibility {
  return {
    shelters: true,
    groups: true,
    radiusCircles: true,
    coverageZones: true,
    coverageHeat: true
  }
}

function defaultShelterFilters(): ShelterFilterState {
  return {
    full: false,
    available: false
  }
}

function normalizeTool(tool: Tool): Tool {
  if (tool.kind === 'place-shelter') {
    return { kind: 'place-shelter', typeId: tool.typeId }
  }
  return { kind: tool.kind }
}

export function createMapStore(): UseBoundStore<StoreApi<MapStoreState>> {
  return create<MapStoreState>((set, get) => ({
    activeNodeId: null,
    appMode: 'use',
    viewport: defaultViewport(),
    paneSize: { width: 0, height: 0 },
    viewportCache: {},
    collapsedNodeIds: {},
    tool: { kind: 'pan' },
    measurePoints: [],
    calibratePoints: [],
    zonePoints: [],
    layerVisibility: defaultLayerVisibility(),
    shelterFilters: defaultShelterFilters(),
    searchQuery: '',
    highlightedShelterId: null,
    activeStackPopover: null,
    selectedEntity: null,
    uncoveredZoneFilterId: null,
    uncoveredGroupsOpen: false,

    setActiveNode(nodeId) {
      const { activeNodeId, viewport, viewportCache } = get()
      if (nodeId === activeNodeId) return

      const nextCache =
        activeNodeId === null
          ? viewportCache
          : { ...viewportCache, [activeNodeId]: { ...viewport } }

      set({
        activeNodeId: nodeId,
        viewportCache: nextCache,
        tool: { kind: 'pan' },
        measurePoints: [],
        calibratePoints: [],
        zonePoints: [],
        highlightedShelterId: null,
        activeStackPopover: null,
        selectedEntity: null
      })
    },

    setAppMode(mode) {
      if (mode === get().appMode) return
      set({
        appMode: mode,
        tool: { kind: 'pan' },
        measurePoints: [],
        calibratePoints: [],
        zonePoints: [],
        activeStackPopover: null
      })
    },

    setViewport(viewport) {
      set({
        viewport: { tx: viewport.tx, ty: viewport.ty, scale: viewport.scale }
      })
    },

    setPaneSize(size) {
      const current = get().paneSize
      if (current.width === size.width && current.height === size.height) return
      set({ paneSize: { width: size.width, height: size.height } })
    },

    cacheViewport(nodeId, viewport) {
      set((state) => ({
        viewportCache: {
          ...state.viewportCache,
          [nodeId]: { tx: viewport.tx, ty: viewport.ty, scale: viewport.scale }
        }
      }))
    },

    dropCachedViewports(nodeIds) {
      const current = get().viewportCache
      let changed = false
      const next = { ...current }
      for (const nodeId of nodeIds) {
        if (Object.prototype.hasOwnProperty.call(next, nodeId)) {
          delete next[nodeId]
          changed = true
        }
      }
      if (changed) set({ viewportCache: next })
    },

    clearViewportCache() {
      set({ viewportCache: {} })
    },

    toggleNodeCollapsed(nodeId) {
      set((state) => {
        const next = { ...state.collapsedNodeIds }
        if (Object.prototype.hasOwnProperty.call(next, nodeId)) {
          delete next[nodeId]
        } else {
          next[nodeId] = true
        }
        return { collapsedNodeIds: next }
      })
    },

    setTool(tool) {
      set({
        tool: normalizeTool(tool),
        measurePoints: [],
        calibratePoints: [],
        zonePoints: [],
        activeStackPopover: null
      })
    },

    resetTool() {
      set({
        tool: { kind: 'pan' },
        measurePoints: [],
        calibratePoints: [],
        zonePoints: [],
        highlightedShelterId: null,
        activeStackPopover: null
      })
    },

    pushPoint(point) {
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return

      const { tool, measurePoints, calibratePoints, zonePoints } = get()
      const nextPoint = { x: point.x, y: point.y }

      switch (tool.kind) {
        case 'pan':
          return
        case 'place-shelter':
          return
        case 'place-group':
          return
        case 'draw-zone':
          set({ zonePoints: [...zonePoints, nextPoint] })
          return
        case 'draw-shelter-polygon':
          set({ zonePoints: [...zonePoints, nextPoint] })
          return
        case 'measure':
          set({
            measurePoints: measurePoints.length >= 2 ? [nextPoint] : [...measurePoints, nextPoint]
          })
          return
        case 'calibrate':
          if (calibratePoints.length >= 2) return
          set({ calibratePoints: [...calibratePoints, nextPoint] })
          return
      }
    },

    clearZonePoints() {
      set({ zonePoints: [] })
    },

    setLayerVisibility(layer, visible) {
      set((state) => ({
        layerVisibility: {
          ...state.layerVisibility,
          [layer]: visible
        }
      }))
    },

    setShelterFilter(filter, value) {
      set((state) => ({
        shelterFilters: {
          ...state.shelterFilters,
          [filter]: value
        }
      }))
    },

    setSearchQuery(query) {
      set({ searchQuery: query })
    },

    setHighlightedShelterId(id) {
      set({ highlightedShelterId: id })
    },

    setStackPopover(popover) {
      if (popover === null) {
        set({ activeStackPopover: null })
        return
      }
      set({
        activeStackPopover: {
          centroid: { x: popover.centroid.x, y: popover.centroid.y },
          shelterIds: [...popover.shelterIds]
        }
      })
    },

    setSelectedEntity(entity) {
      set({
        selectedEntity: entity === null ? null : { kind: entity.kind, id: entity.id }
      })
    },

    setUncoveredZoneFilter(zoneId) {
      set({ uncoveredZoneFilterId: zoneId })
    },

    setUncoveredGroupsOpen(open) {
      set({ uncoveredGroupsOpen: open })
    },

    showUncoveredGroupsForZone(zoneId) {
      set({ uncoveredZoneFilterId: zoneId, uncoveredGroupsOpen: true })
    }
  }))
}

export const useMapStore = createMapStore()
export type MapStore = ReturnType<typeof createMapStore>
