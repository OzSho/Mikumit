import { describe, expect, it } from 'vitest'
import { createMapStore } from './mapStore'

describe('mapStore initial state', () => {
  it('starts with no active node, default viewport, pan tool, and empty points', () => {
    const store = createMapStore()
    const state = store.getState()

    expect(state.activeNodeId).toBeNull()
    expect(state.appMode).toBe('use')
    expect(state.viewport).toEqual({ tx: 0, ty: 0, scale: 1 })
    expect(state.paneSize).toEqual({ width: 0, height: 0 })
    expect(state.viewportCache).toEqual({})
    expect(state.collapsedNodeIds).toEqual({})
    expect(state.tool).toEqual({ kind: 'pan' })
    expect(state.measurePoints).toEqual([])
    expect(state.calibratePoints).toEqual([])
    expect(state.zonePoints).toEqual([])
    expect(state.layerVisibility).toEqual({
      shelters: true,
      groups: true,
      radiusCircles: true,
      coverageZones: true,
      coverageHeat: true
    })
    expect(state.shelterFilters).toEqual({ full: false, available: false })
    expect(state.searchQuery).toBe('')
    expect(state.highlightedShelterId).toBeNull()
    expect(state.activeStackPopover).toBeNull()
    expect(state.selectedEntity).toBeNull()
    expect(state.uncoveredZoneFilterId).toBeNull()
    expect(state.uncoveredGroupsOpen).toBe(false)
  })
})

describe('mapStore navigation + viewport cache', () => {
  it('caches the outgoing viewport and clears tool/points when switching nodes', () => {
    const store = createMapStore()
    store.getState().setActiveNode('a')
    store.getState().setViewport({ tx: 10, ty: 20, scale: 2 })
    store.getState().setTool({ kind: 'measure' })
    store.getState().pushPoint({ x: 1, y: 2 })

    store.getState().setActiveNode('b')

    const state = store.getState()
    expect(state.activeNodeId).toBe('b')
    expect(state.viewportCache).toEqual({ a: { tx: 10, ty: 20, scale: 2 } })
    expect(state.tool).toEqual({ kind: 'pan' })
    expect(state.measurePoints).toEqual([])
    expect(state.calibratePoints).toEqual([])
  })

  it('is a no-op when setting the same active node', () => {
    const store = createMapStore()
    store.getState().setActiveNode('a')
    store.getState().setTool({ kind: 'calibrate' })
    store.getState().pushPoint({ x: 3, y: 4 })

    store.getState().setActiveNode('a')

    expect(store.getState().tool).toEqual({ kind: 'calibrate' })
    expect(store.getState().calibratePoints).toEqual([{ x: 3, y: 4 }])
  })

  it('stores selection and clears it when the active node changes', () => {
    const store = createMapStore()
    store.getState().setSelectedEntity({ kind: 'shelter', id: 's1' })
    expect(store.getState().selectedEntity).toEqual({ kind: 'shelter', id: 's1' })

    store.getState().setActiveNode('a')
    expect(store.getState().selectedEntity).toBeNull()

    store.getState().setSelectedEntity({ kind: 'group', id: 'g1' })
    expect(store.getState().selectedEntity).toEqual({ kind: 'group', id: 'g1' })
    store.getState().setSelectedEntity(null)
    expect(store.getState().selectedEntity).toBeNull()
  })

  it('toggles full and available filters independently', () => {
    const store = createMapStore()
    store.getState().setShelterFilter('full', true)
    expect(store.getState().shelterFilters).toEqual({ full: true, available: false })
    store.getState().setShelterFilter('available', true)
    expect(store.getState().shelterFilters).toEqual({ full: true, available: true })
    store.getState().setShelterFilter('full', false)
    expect(store.getState().shelterFilters).toEqual({ full: false, available: true })
  })

  it('opens the uncovered groups panel with an optional zone filter', () => {
    const store = createMapStore()
    store.getState().showUncoveredGroupsForZone('z1')
    expect(store.getState().uncoveredGroupsOpen).toBe(true)
    expect(store.getState().uncoveredZoneFilterId).toBe('z1')
    store.getState().setUncoveredZoneFilter(null)
    expect(store.getState().uncoveredZoneFilterId).toBeNull()
    store.getState().setUncoveredGroupsOpen(false)
    expect(store.getState().uncoveredGroupsOpen).toBe(false)
  })

  it('switches edit/use mode session-only, resets tools, and preserves filters/search/selection', () => {
    const store = createMapStore()
    store.getState().setAppMode('edit')
    store.getState().setActiveNode('node-1')
    store.getState().setTool({ kind: 'draw-zone' })
    store.getState().pushPoint({ x: 1, y: 2 })
    store.getState().setLayerVisibility('coverageHeat', false)
    store.getState().setShelterFilter('full', true)
    store.getState().setSearchQuery('מקלט')
    store.getState().setSelectedEntity({ kind: 'shelter', id: 's1' })

    store.getState().setAppMode('use')
    expect(store.getState().appMode).toBe('use')
    expect(store.getState().tool).toEqual({ kind: 'pan' })
    expect(store.getState().zonePoints).toEqual([])
    expect(store.getState().layerVisibility.coverageHeat).toBe(false)
    expect(store.getState().shelterFilters.full).toBe(true)
    expect(store.getState().searchQuery).toBe('מקלט')
    expect(store.getState().selectedEntity).toEqual({ kind: 'shelter', id: 's1' })

    store.getState().setAppMode('edit')
    expect(store.getState().appMode).toBe('edit')
  })

  it('copies viewport objects on set/cache and drops/clears cache entries', () => {
    const store = createMapStore()
    const viewport = { tx: 1, ty: 2, scale: 3 }
    store.getState().setViewport(viewport)
    viewport.scale = 99
    expect(store.getState().viewport).toEqual({ tx: 1, ty: 2, scale: 3 })

    store.getState().cacheViewport('a', { tx: 1, ty: 1, scale: 1 })
    store.getState().cacheViewport('b', { tx: 2, ty: 2, scale: 2 })
    store.getState().cacheViewport('c', { tx: 3, ty: 3, scale: 3 })
    store.getState().dropCachedViewports(new Set(['a', 'missing']))

    expect(store.getState().viewportCache).toEqual({
      b: { tx: 2, ty: 2, scale: 2 },
      c: { tx: 3, ty: 3, scale: 3 }
    })

    store.getState().clearViewportCache()
    expect(store.getState().viewportCache).toEqual({})
  })

  it('does not create a cache entry when switching from null', () => {
    const store = createMapStore()
    store.getState().setActiveNode('root')
    expect(store.getState().viewportCache).toEqual({})
  })

  it('toggles session-only tree node collapse state', () => {
    const store = createMapStore()
    store.getState().toggleNodeCollapsed('root-a')
    expect(store.getState().collapsedNodeIds).toEqual({ 'root-a': true })
    store.getState().toggleNodeCollapsed('root-b')
    expect(store.getState().collapsedNodeIds).toEqual({ 'root-a': true, 'root-b': true })
    store.getState().toggleNodeCollapsed('root-a')
    expect(store.getState().collapsedNodeIds).toEqual({ 'root-b': true })
  })

  it('stores the latest map pane size and ignores unchanged values', () => {
    const store = createMapStore()
    store.getState().setPaneSize({ width: 800, height: 600 })
    expect(store.getState().paneSize).toEqual({ width: 800, height: 600 })
    const before = store.getState().paneSize
    store.getState().setPaneSize({ width: 800, height: 600 })
    expect(store.getState().paneSize).toBe(before)
  })
})

describe('mapStore tool state machine', () => {
  it('setTool switches tools and clears points from the previous tool', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'measure' })
    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().pushPoint({ x: 2, y: 2 })

    store.getState().setTool({ kind: 'calibrate' })

    expect(store.getState().tool).toEqual({ kind: 'calibrate' })
    expect(store.getState().measurePoints).toEqual([])
    expect(store.getState().calibratePoints).toEqual([])
  })

  it('resetTool returns to pan and clears both point arrays', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'measure' })
    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().setTool({ kind: 'calibrate' })
    store.getState().pushPoint({ x: 2, y: 2 })
    store.getState().pushPoint({ x: 3, y: 3 })

    store.getState().resetTool()

    expect(store.getState().tool).toEqual({ kind: 'pan' })
    expect(store.getState().measurePoints).toEqual([])
    expect(store.getState().calibratePoints).toEqual([])
  })

  it('pan ignores clicks', () => {
    const store = createMapStore()
    store.getState().pushPoint({ x: 1, y: 2 })
    expect(store.getState().measurePoints).toEqual([])
    expect(store.getState().calibratePoints).toEqual([])
  })

  it('measure keeps at most two points and starts a new measurement on the third click', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'measure' })

    store.getState().pushPoint({ x: 1, y: 1 })
    expect(store.getState().measurePoints).toEqual([{ x: 1, y: 1 }])

    store.getState().pushPoint({ x: 2, y: 2 })
    expect(store.getState().measurePoints).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 }
    ])

    store.getState().pushPoint({ x: 3, y: 3 })
    expect(store.getState().measurePoints).toEqual([{ x: 3, y: 3 }])
  })

  it('calibrate keeps at most two points and ignores further clicks', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'calibrate' })

    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().pushPoint({ x: 2, y: 2 })
    store.getState().pushPoint({ x: 3, y: 3 })

    expect(store.getState().calibratePoints).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 }
    ])
    expect(store.getState().measurePoints).toEqual([])
  })

  it('ignores non-finite points', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'measure' })
    store.getState().pushPoint({ x: Number.NaN, y: 1 })
    store.getState().pushPoint({ x: 1, y: Number.POSITIVE_INFINITY })

    expect(store.getState().measurePoints).toEqual([])
  })
})

describe('mapStore M5 tools and UI state', () => {
  it('preserves place-shelter typeId through setTool and clears transient state', () => {
    const store = createMapStore()
    store.getState().setActiveNode('node-a')
    store.getState().setTool({ kind: 'draw-zone' })
    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().setHighlightedShelterId('s1')
    store.getState().setStackPopover({ centroid: { x: 0, y: 0 }, shelterIds: ['s1'] })

    store.getState().setTool({ kind: 'place-shelter', typeId: 'rehavam' })

    const state = store.getState()
    expect(state.tool).toEqual({ kind: 'place-shelter', typeId: 'rehavam' })
    expect(state.zonePoints).toEqual([])
    expect(state.activeStackPopover).toBeNull()
    expect(state.highlightedShelterId).toBe('s1')
  })

  it('accumulates zone points for draw-shelter-polygon like draw-zone', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'draw-shelter-polygon' })
    store.getState().pushPoint({ x: 1, y: 2 })
    store.getState().pushPoint({ x: 3, y: 4 })
    expect(store.getState().zonePoints).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 }
    ])

    store.getState().resetTool()
    expect(store.getState().tool).toEqual({ kind: 'pan' })
    expect(store.getState().zonePoints).toEqual([])
  })

  it('accumulates zone points for draw-zone and ignores placement tool points', () => {
    const store = createMapStore()
    store.getState().setTool({ kind: 'draw-zone' })
    store.getState().pushPoint({ x: 1, y: 2 })
    store.getState().pushPoint({ x: 3, y: 4 })
    store.getState().pushPoint({ x: Number.NaN, y: 5 })
    expect(store.getState().zonePoints).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 }
    ])

    store.getState().clearZonePoints()
    expect(store.getState().zonePoints).toEqual([])

    store.getState().setTool({ kind: 'place-shelter', typeId: 'rehavam' })
    store.getState().pushPoint({ x: 9, y: 9 })
    store.getState().setTool({ kind: 'place-group' })
    store.getState().pushPoint({ x: 8, y: 8 })
    expect(store.getState().zonePoints).toEqual([])
    expect(store.getState().measurePoints).toEqual([])
    expect(store.getState().calibratePoints).toEqual([])
  })

  it('resetTool returns to pan and clears transient drawing, popover, and highlight', () => {
    const store = createMapStore()
    store.getState().setLayerVisibility('radiusCircles', false)
    store.getState().setSearchQuery('רווח')
    store.getState().setTool({ kind: 'draw-zone' })
    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().setHighlightedShelterId('s1')
    store.getState().setStackPopover({ centroid: { x: 0, y: 0 }, shelterIds: ['s1'] })

    store.getState().resetTool()

    const state = store.getState()
    expect(state.tool).toEqual({ kind: 'pan' })
    expect(state.zonePoints).toEqual([])
    expect(state.highlightedShelterId).toBeNull()
    expect(state.activeStackPopover).toBeNull()
    expect(state.searchQuery).toBe('רווח')
    expect(state.layerVisibility.radiusCircles).toBe(false)
  })

  it('node switch clears transient selection but preserves layer toggles and search', () => {
    const store = createMapStore()
    store.getState().setActiveNode('a')
    store.getState().setLayerVisibility('shelters', false)
    store.getState().setLayerVisibility('coverageZones', false)
    store.getState().setSearchQuery('מקלט')
    store.getState().setTool({ kind: 'draw-zone' })
    store.getState().pushPoint({ x: 1, y: 1 })
    store.getState().setHighlightedShelterId('s1')
    store.getState().setStackPopover({ centroid: { x: 0, y: 0 }, shelterIds: ['s1'] })

    store.getState().setActiveNode('b')

    const state = store.getState()
    expect(state.tool).toEqual({ kind: 'pan' })
    expect(state.zonePoints).toEqual([])
    expect(state.highlightedShelterId).toBeNull()
    expect(state.activeStackPopover).toBeNull()
    expect(state.searchQuery).toBe('מקלט')
    expect(state.layerVisibility).toEqual({
      shelters: false,
      groups: true,
      radiusCircles: true,
      coverageZones: false,
      coverageHeat: true
    })
  })

  it('updates layer toggles one at a time and copies stack popover input', () => {
    const store = createMapStore()
    store.getState().setLayerVisibility('groups', false)
    expect(store.getState().layerVisibility).toEqual({
      shelters: true,
      groups: false,
      radiusCircles: true,
      coverageZones: true,
      coverageHeat: true
    })

    const payload = { centroid: { x: 5, y: 6 }, shelterIds: ['s1', 's2'] }
    store.getState().setStackPopover(payload)
    payload.centroid.x = 99
    payload.shelterIds.push('s3')
    expect(store.getState().activeStackPopover).toEqual({
      centroid: { x: 5, y: 6 },
      shelterIds: ['s1', 's2']
    })

    store.getState().setStackPopover(null)
    expect(store.getState().activeStackPopover).toBeNull()
    store.getState().setHighlightedShelterId('s2')
    expect(store.getState().highlightedShelterId).toBe('s2')
    store.getState().setHighlightedShelterId(null)
    expect(store.getState().highlightedShelterId).toBeNull()
  })
})
