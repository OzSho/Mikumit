import { useEffect, useMemo, useRef, useState } from 'react'
import { metersToPx } from '../../../shared/domain/geometry'
import type {
  ID,
  MapNode,
  Point2D,
  Shelter,
  ShelterType,
  ZoneMetrics
} from '../../../shared/domain/types'
import { fitViewport, type PaneSize } from '../../../shared/map/fitViewport'
import { positionForAggregation } from '../../../shared/map/aggregation'
import {
  createCustomPolygonShelter,
  createGroupAt,
  createShelterAt,
  createZone,
  nextGroupNumber,
  nextShelterNumber,
  nextZoneNumber
} from '../../../shared/map/placement'
import {
  CUSTOM_POLYGON_TYPE_ID,
  buildCustomPolygonShelterType,
  ensureCustomPolygonType
} from '../../../shared/map/customPolygon'
import { capacityFromArea } from '../../../shared/domain/capacity'
import { polygonArea } from '../../../shared/map/footprint'
import { buildShelterUtilizations, filterShelters } from '../../../shared/map/shelterFilters'
import { groupStacks } from '../../../shared/map/stacking'
import { buildBreadcrumb, childrenOf, rootOf } from '../../../shared/map/treePaths'
import { visibleGroupsForNode, visibleZonesForNode } from '../../../shared/map/visibility'
import { zoneMetricsForNode } from '../../../shared/map/zoneAnalysis'
import { he } from '../i18n/he'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { CalibrationDialog } from './CalibrationDialog'
import { GroupLayer } from './GroupLayer'
import { MapCanvas } from './MapCanvas'
import { MapToolbar } from './MapToolbar'
import { RadiusLayer } from './RadiusLayer'
import { ShelterLayer } from './ShelterLayer'
import { StackedMarker } from './StackedMarker'
import { ZoneLayer } from './ZoneLayer'
import { CustomPolygonShelterDialog } from '../forms/CustomPolygonShelterDialog'
import type { PendingChildPlacement } from './mapNodeFactory'
import { useImageObjectUrl } from './useImageObjectUrl'

const MAP_PADDING_PX = 24

export interface MapPaneProps {
  pendingChild?: PendingChildPlacement | null
  onAnchorPendingChild?: (point: Point2D) => void
  onCancelPendingChild?: () => void
}

function usePaneSize(): [PaneSize, (element: HTMLDivElement | null) => void] {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<PaneSize>({ width: 0, height: 0 })

  useEffect(() => {
    if (element === null) return

    const update = (): void => {
      const rect = element.getBoundingClientRect()
      const width = Math.round(rect.width)
      const height = Math.round(rect.height)
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height }
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [size, setElement]
}

function toImagePixels(point: Point2D, pixelsPerMeter: number): Point2D {
  if (Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0) {
    return metersToPx(point, pixelsPerMeter)
  }
  return { x: point.x, y: point.y }
}

/**
 * Drag deltas are frame-invariant under pure translation (no rotation).
 * `activePosition` arrives in the active node's frame; add its delta to the
 * entity's stored position in its own node's frame.
 */
function moveEntityByActiveDelta(
  original: Point2D,
  entityNodeId: ID,
  activePosition: Point2D,
  activeNodeId: ID | null,
  nodes: readonly MapNode[]
): Point2D {
  if (activeNodeId === null) return original
  const originInActive = positionForAggregation(original, entityNodeId, activeNodeId, nodes)
  if (originInActive === null) return original
  return {
    x: original.x + (activePosition.x - originInActive.x),
    y: original.y + (activePosition.y - originInActive.y)
  }
}

export function MapPane({
  pendingChild = null,
  onAnchorPendingChild,
  onCancelPendingChild
}: MapPaneProps): React.JSX.Element {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const viewport = useMapStore((state) => state.viewport)
  const tool = useMapStore((state) => state.tool)
  const calibratePoints = useMapStore((state) => state.calibratePoints)
  const measurePoints = useMapStore((state) => state.measurePoints)
  const layerVisibility = useMapStore((state) => state.layerVisibility)
  const shelterFilters = useMapStore((state) => state.shelterFilters)
  const searchQuery = useMapStore((state) => state.searchQuery)
  const highlightedShelterId = useMapStore((state) => state.highlightedShelterId)
  const selectedEntity = useMapStore((state) => state.selectedEntity)
  const appMode = useMapStore((state) => state.appMode)
  const isEdit = appMode === 'edit'
  const zonePoints = useMapStore((state) => state.zonePoints)
  const setViewport = useMapStore((state) => state.setViewport)
  const setPaneSize = useMapStore((state) => state.setPaneSize)
  const setTool = useMapStore((state) => state.setTool)

  const [paneSize, setPaneElement] = usePaneSize()
  useEffect(() => {
    setPaneSize(paneSize)
  }, [paneSize, setPaneSize])
  const previousNodeIdRef = useRef<ID | null>(null)
  const lastFitKeyRef = useRef<string | null>(null)
  const lastZoneCloseRef = useRef(0)
  const [fitNonce, setFitNonce] = useState(0)
  const [pendingPolygon, setPendingPolygon] = useState<Point2D[] | null>(null)
  const [polygonError, setPolygonError] = useState<string | null>(null)

  const activeNode =
    project !== null && activeNodeId !== null
      ? (project.mapNodes.find((node) => node.id === activeNodeId) ?? null)
      : null

  const childNodes =
    project !== null && activeNode !== null ? childrenOf(project.mapNodes, activeNode.id) : []

  const imageState = useImageObjectUrl(activeNode?.image.src)

  const pixelsPerMeter = activeNode?.calibration.pixelsPerMeter ?? 0
  const calibrated = Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0
  const typesById: Record<ID, ShelterType> = {}
  for (const type of project?.shelterTypes ?? []) {
    typesById[type.id] = type
  }
  const visibilityCtx =
    activeNode !== null && project !== null
      ? {
          mapNodeId: activeNode.id,
          nodes: project.mapNodes,
          layerVisibility,
          searchQuery
        }
      : null
  const shelterUtilizations =
    project !== null
      ? buildShelterUtilizations(project.shelters, project.assignments, typesById)
      : {}
  const shelterFilterOptions = {
    searchQuery,
    full: shelterFilters.full,
    available: shelterFilters.available,
    activeNodeId: activeNode?.id ?? null,
    nodes: project?.mapNodes ?? [],
    typesById
  }
  const visibleShelters =
    project !== null && layerVisibility.shelters
      ? filterShelters(project.shelters, shelterUtilizations, shelterFilterOptions)
      : []
  const radiusShelters =
    project !== null && layerVisibility.radiusCircles
      ? filterShelters(project.shelters, shelterUtilizations, shelterFilterOptions).filter(
          (shelter) => typesById[shelter.typeId] !== undefined
        )
      : []
  const visibleGroups =
    project !== null && visibilityCtx !== null
      ? visibleGroupsForNode(project.groups, visibilityCtx)
      : []
  const visibleZones =
    project !== null && visibilityCtx !== null
      ? visibleZonesForNode(project.coverageZones, visibilityCtx)
      : []
  const sheltersById: Record<ID, Shelter> = {}
  for (const shelter of project?.shelters ?? []) {
    sheltersById[shelter.id] = shelter
  }
  const stackingShelters =
    project !== null && activeNode !== null && layerVisibility.shelters
      ? visibleShelters.flatMap((shelter) => {
          const position = positionForAggregation(
            shelter.position,
            shelter.mapNodeId,
            activeNode.id,
            project.mapNodes
          )
          return position === null ? [] : [{ ...shelter, position }]
        })
      : []
  const shelterStacks =
    layerVisibility.shelters && stackingShelters.length > 0
      ? groupStacks(stackingShelters, typesById).filter((cluster) => cluster.shelterIds.length >= 2)
      : []
  const selectedShelterId = selectedEntity?.kind === 'shelter' ? selectedEntity.id : null
  const selectedGroupId = selectedEntity?.kind === 'group' ? selectedEntity.id : null
  const selectedZoneId = selectedEntity?.kind === 'zone' ? selectedEntity.id : null
  const fullShelterIds = new Set<ID>()
  for (const utilization of Object.values(shelterUtilizations)) {
    if (utilization.isOverCapacity || utilization.fullAtAllTimes) {
      fullShelterIds.add(utilization.shelterId)
    }
  }
  const zoneMetricsById = useMemo(() => {
    const result: Record<ID, ZoneMetrics> = {}
    if (project === null) return result
    for (const zone of project.coverageZones) {
      result[zone.id] = zoneMetricsForNode(zone, project)
    }
    return result
  }, [project])

  useEffect(() => {
    if (project === null || project.mapNodes.length === 0) return

    const activeValid =
      activeNodeId !== null && project.mapNodes.some((node) => node.id === activeNodeId)
    if (activeValid) return

    const roots = childrenOf(project.mapNodes, null)
    const preferredId =
      project.activeMapNodeId !== null &&
      project.mapNodes.some((node) => node.id === project.activeMapNodeId)
        ? project.activeMapNodeId
        : (roots[0]?.id ?? null)

    if (preferredId !== activeNodeId) {
      useMapStore.getState().setActiveNode(preferredId)
    }
  }, [project, activeNodeId])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      const target = event.target as HTMLElement | null
      if (
        target !== null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }
      const state = useMapStore.getState()
      if (state.activeStackPopover !== null) {
        state.setStackPopover(null)
        return
      }
      if (
        state.tool.kind === 'place-shelter' ||
        state.tool.kind === 'place-group' ||
        state.tool.kind === 'draw-zone' ||
        state.tool.kind === 'draw-shelter-polygon'
      ) {
        state.resetTool()
        return
      }
      if (state.calibratePoints.length === 0 && state.measurePoints.length === 0) return
      state.setTool(state.tool)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (activeNode === null) {
      previousNodeIdRef.current = null
      lastFitKeyRef.current = null
      return
    }
    if (paneSize.width <= 0 || paneSize.height <= 0) return

    const key = [
      activeNode.id,
      activeNode.image.widthPx,
      activeNode.image.heightPx,
      activeNode.calibration.pixelsPerMeter,
      fitNonce
    ].join(':')
    if (lastFitKeyRef.current === key) return

    const nodes = useProjectStore.getState().project?.mapNodes ?? []
    const previousId = previousNodeIdRef.current
    const previousExists = previousId !== null && nodes.some((node) => node.id === previousId)
    const movingUp =
      previousId !== null &&
      previousId !== activeNode.id &&
      previousExists &&
      buildBreadcrumb(nodes, previousId).some((node) => node.id === activeNode.id)
    const cached = useMapStore.getState().viewportCache[activeNode.id]

    if (movingUp && cached !== undefined) {
      setViewport(cached)
    } else {
      const padding =
        paneSize.width > MAP_PADDING_PX * 2 && paneSize.height > MAP_PADDING_PX * 2
          ? MAP_PADDING_PX
          : 0
      const pixelsPerMeter = activeNode.calibration.pixelsPerMeter
      const ppxForDisplay =
        Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0 ? pixelsPerMeter : 1
      try {
        const next = fitViewport(
          activeNode.image.widthPx,
          activeNode.image.heightPx,
          ppxForDisplay,
          paneSize.width,
          paneSize.height,
          padding
        )
        setViewport(next)
      } catch (error) {
        console.error('[map] fitViewport failed:', error)
      }
    }

    previousNodeIdRef.current = activeNode.id
    lastFitKeyRef.current = key
  }, [activeNode, paneSize.width, paneSize.height, fitNonce, setViewport])

  if (activeNode === null || project === null) {
    return <div className="map-pane map-pane-empty">{he.map.noActiveNode}</div>
  }

  const calibrationPixelPoints =
    tool.kind === 'calibrate' && calibratePoints.length === 2
      ? calibratePoints.map((point) => toImagePixels(point, activeNode.calibration.pixelsPerMeter))
      : null

  const pendingChildActive = pendingChild !== null && pendingChild.parentId === activeNode.id

  const closeZone = (points: readonly Point2D[]): void => {
    const currentProject = useProjectStore.getState().project
    if (currentProject === null) return
    const prefix = he.map.defaults.zonePrefix
    const zone = createZone({
      name: `${prefix} ${nextZoneNumber(currentProject.coverageZones, prefix)}`,
      mapNodeId: activeNode.id,
      polygon: points.map((point) => ({ x: point.x, y: point.y }))
    })
    useProjectStore.getState().addZone(zone)
    useMapStore.getState().clearZonePoints()
    lastZoneCloseRef.current = Date.now()
  }

  const closeShelterPolygon = (points: readonly Point2D[]): void => {
    const currentProject = useProjectStore.getState().project
    if (currentProject === null) return
    const polygon = points.map((point) => ({ x: point.x, y: point.y }))
    const areaM2 = polygonArea(polygon)
    const type =
      currentProject.shelterTypes.find((item) => item.id === CUSTOM_POLYGON_TYPE_ID) ??
      buildCustomPolygonShelterType()
    const derivedCapacity = capacityFromArea(areaM2, type.m2PerPerson)
    useMapStore.getState().clearZonePoints()
    lastZoneCloseRef.current = Date.now()
    if (derivedCapacity < 1) {
      setPolygonError(he.map.customPolygon.tooSmall)
      useMapStore.getState().setTool({ kind: 'pan' })
      return
    }
    setPolygonError(null)
    setPendingPolygon(polygon)
    useMapStore.getState().setTool({ kind: 'pan' })
  }

  const handleConfirmCustomPolygon = (capacityPeople: number): void => {
    const points = pendingPolygon
    if (points === null) return
    setPendingPolygon(null)
    useProjectStore.getState().replaceProject((current) => {
      const shelterTypes = ensureCustomPolygonType(current.shelterTypes)
      const type =
        shelterTypes.find((item) => item.id === CUSTOM_POLYGON_TYPE_ID) ??
        buildCustomPolygonShelterType()
      const root = rootOf(current.mapNodes, activeNode.id)
      try {
        const shelter = createCustomPolygonShelter({
          type,
          points,
          mapNodeId: activeNode.id,
          capacityPeople,
          rootAlertSeconds: root.defaultAlertSeconds,
          settings: current.settings,
          label: `${type.name} ${nextShelterNumber(current.shelters, type.name)}`
        })
        return {
          ...current,
          shelterTypes,
          shelters: [...current.shelters, shelter]
        }
      } catch (error) {
        console.error('[map] custom polygon shelter creation failed:', error)
        return current
      }
    })
  }

  const handleCancelCustomPolygon = (): void => {
    setPendingPolygon(null)
  }

  const handleLocalClick = (point: Point2D): void => {
    if (pendingChildActive && onAnchorPendingChild !== undefined) {
      onAnchorPendingChild(point)
      return
    }

    const mapState = useMapStore.getState()
    const currentTool = mapState.tool

    if (currentTool.kind === 'place-shelter') {
      if (!calibrated) return
      const currentProject = useProjectStore.getState().project
      if (currentProject === null) return
      const type = currentProject.shelterTypes.find((item) => item.id === currentTool.typeId)
      if (type === undefined) return
      try {
        const root = rootOf(currentProject.mapNodes, activeNode.id)
        const shelter = createShelterAt({
          typeId: type.id,
          type,
          at: point,
          mapNodeId: activeNode.id,
          rootAlertSeconds: root.defaultAlertSeconds,
          label: `${type.name} ${nextShelterNumber(currentProject.shelters, type.name)}`,
          settings: currentProject.settings
        })
        useProjectStore.getState().addShelter(shelter)
      } catch (error) {
        console.error('[map] shelter placement failed:', error)
      }
      return
    }

    if (currentTool.kind === 'place-group') {
      if (!calibrated) return
      const currentProject = useProjectStore.getState().project
      if (currentProject === null) return
      const prefix = he.map.defaults.groupPrefix
      const group = createGroupAt({
        at: point,
        mapNodeId: activeNode.id,
        nextNumber: nextGroupNumber(currentProject.groups, prefix),
        labelPrefix: prefix
      })
      useProjectStore.getState().addGroup(group)
      return
    }

    if (currentTool.kind === 'draw-zone' || currentTool.kind === 'draw-shelter-polygon') {
      if (!calibrated) return
      if (Date.now() - lastZoneCloseRef.current < 250) return
      const points = mapState.zonePoints
      if (points.length > 0) {
        const threshold = 8 / mapState.viewport.scale
        const first = points[0]
        if (Math.hypot(point.x - first.x, point.y - first.y) <= threshold) {
          if (points.length >= 3) {
            if (currentTool.kind === 'draw-zone') closeZone(points)
            else closeShelterPolygon(points)
          }
          return
        }
      }
      mapState.pushPoint(point)
      return
    }

    mapState.pushPoint(point)
  }

  const handleLocalDoubleClick = (): void => {
    const mapState = useMapStore.getState()
    if (
      !calibrated ||
      (mapState.tool.kind !== 'draw-zone' && mapState.tool.kind !== 'draw-shelter-polygon')
    ) {
      return
    }
    const tolerance = 4 / mapState.viewport.scale
    const points: Point2D[] = []
    for (const point of mapState.zonePoints) {
      const last = points[points.length - 1]
      if (last === undefined || Math.hypot(point.x - last.x, point.y - last.y) > tolerance) {
        points.push({ x: point.x, y: point.y })
      }
    }
    if (points.length >= 3) {
      if (mapState.tool.kind === 'draw-zone') closeZone(points)
      else closeShelterPolygon(points)
      return
    }
    if (points.length !== mapState.zonePoints.length) {
      mapState.clearZonePoints()
      for (const point of points) mapState.pushPoint(point)
    }
  }

  const handleMoveChildAnchor = (childId: ID, anchor: Point2D): void => {
    if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) return
    useProjectStore.getState().replaceProject((current) => {
      const activeId = useMapStore.getState().activeNodeId
      const target = current.mapNodes.find((node) => node.id === childId)
      if (target === undefined || activeId === null || target.parentId !== activeId) {
        return current
      }
      if (
        target.anchorOnParent !== undefined &&
        target.anchorOnParent.x === anchor.x &&
        target.anchorOnParent.y === anchor.y
      ) {
        return current
      }
      return {
        ...current,
        mapNodes: current.mapNodes.map((node) =>
          node.id === childId ? { ...node, anchorOnParent: { x: anchor.x, y: anchor.y } } : node
        )
      }
    })
  }

  const handleCalibrationConfirm = (pixelsPerMeter: number): void => {
    const nodeId = activeNode.id
    useProjectStore.getState().replaceProject((current) => ({
      ...current,
      mapNodes: current.mapNodes.map((node) =>
        node.id === nodeId
          ? { ...node, calibration: { ...node.calibration, pixelsPerMeter } }
          : node
      )
    }))
    useMapStore.getState().setTool({ kind: 'calibrate' })
  }

  const handleCalibrationCancel = (): void => {
    useMapStore.getState().setTool({ kind: 'calibrate' })
  }

  const handleSelectShelter = (shelterId: ID): void => {
    useMapStore.getState().setSelectedEntity({ kind: 'shelter', id: shelterId })
  }

  const handleSelectGroup = (groupId: ID): void => {
    useMapStore.getState().setSelectedEntity({ kind: 'group', id: groupId })
  }

  const handleSelectZone = (zoneId: ID): void => {
    useMapStore.getState().setSelectedEntity({ kind: 'zone', id: zoneId })
  }

  const handleMoveGroup = (groupId: ID, position: Point2D): void => {
    useProjectStore.getState().replaceProject((current) => {
      const target = current.groups.find((group) => group.id === groupId)
      if (target === undefined) return current
      const nextPosition = moveEntityByActiveDelta(
        target.location.position,
        target.location.mapNodeId,
        position,
        useMapStore.getState().activeNodeId,
        current.mapNodes
      )
      if (
        target.location.position.x === nextPosition.x &&
        target.location.position.y === nextPosition.y
      ) {
        return current
      }
      return {
        ...current,
        groups: current.groups.map((group) =>
          group.id === groupId
            ? {
                ...group,
                location: {
                  ...group.location,
                  position: { x: nextPosition.x, y: nextPosition.y }
                },
                updatedAt: new Date().toISOString()
              }
            : group
        )
      }
    })
  }

  const handleMoveShelter = (shelterId: ID, position: Point2D): void => {
    useProjectStore.getState().replaceProject((current) => {
      const target = current.shelters.find((shelter) => shelter.id === shelterId)
      if (target === undefined) return current
      const nextPosition = moveEntityByActiveDelta(
        target.position,
        target.mapNodeId,
        position,
        useMapStore.getState().activeNodeId,
        current.mapNodes
      )
      if (target.position.x === nextPosition.x && target.position.y === nextPosition.y) {
        return current
      }
      return {
        ...current,
        shelters: current.shelters.map((shelter) =>
          shelter.id === shelterId
            ? {
                ...shelter,
                position: { x: nextPosition.x, y: nextPosition.y },
                updatedAt: new Date().toISOString()
              }
            : shelter
        )
      }
    })
  }

  const handleMoveZone = (zoneId: ID, position: Point2D): void => {
    useProjectStore.getState().replaceProject((current) => {
      const target = current.coverageZones.find((zone) => zone.id === zoneId)
      if (target === undefined || target.polygon.length === 0) return current
      const activeId = useMapStore.getState().activeNodeId
      if (activeId === null) return current
      const origin = positionForAggregation(
        target.polygon[0],
        target.mapNodeId,
        activeId,
        current.mapNodes
      )
      if (origin === null) return current
      const dx = position.x - origin.x
      const dy = position.y - origin.y
      if (dx === 0 && dy === 0) return current
      return {
        ...current,
        coverageZones: current.coverageZones.map((zone) =>
          zone.id === zoneId
            ? {
                ...zone,
                polygon: zone.polygon.map((point) => ({
                  x: point.x + dx,
                  y: point.y + dy
                }))
              }
            : zone
        )
      }
    })
  }

  return (
    <div className="map-pane">
      <MapToolbar
        node={activeNode}
        tool={tool}
        onSelectTool={setTool}
        onFit={() => setFitNonce((value) => value + 1)}
        pendingChildHint={pendingChildActive ? he.map.addChild.anchorHint : undefined}
        childDragHint={
          isEdit && !calibrated && childNodes.length > 0
            ? he.map.childDrag.calibrateFirst
            : undefined
        }
      />
      {pendingChildActive ? (
        <div className="map-pending-banner">
          <span>{he.map.addChild.anchorHint}</span>
          {onCancelPendingChild !== undefined ? (
            <button type="button" className="map-button" onClick={onCancelPendingChild}>
              {he.map.addChild.cancelAnchor}
            </button>
          ) : null}
        </div>
      ) : null}
      {polygonError !== null ? (
        <div className="map-pending-banner">
          <span>{polygonError}</span>
          <button type="button" className="map-button" onClick={() => setPolygonError(null)}>
            {he.map.customPolygon.cancel}
          </button>
        </div>
      ) : null}
      <div className="map-canvas-wrap" ref={setPaneElement}>
        <MapCanvas
          node={activeNode}
          imageUrl={imageState.url}
          imageMissing={imageState.error !== null}
          paneSize={paneSize}
          viewport={viewport}
          toolKind={tool.kind}
          calibrationPoints={calibratePoints}
          measurePoints={measurePoints}
          childNodes={childNodes}
          childDragEnabled={isEdit && calibrated}
          onMoveChildAnchor={handleMoveChildAnchor}
          crosshair={pendingChildActive}
          ghostShelterType={tool.kind === 'place-shelter' ? (typesById[tool.typeId] ?? null) : null}
          zonePoints={zonePoints}
          onViewportChange={setViewport}
          onLocalClick={handleLocalClick}
          onLocalDoubleClick={handleLocalDoubleClick}
          layers={
            <>
              <ZoneLayer
                zones={visibleZones}
                nodes={project.mapNodes}
                activeNodeId={activeNode.id}
                viewport={viewport}
                selectedZoneId={selectedZoneId}
                onSelectZone={handleSelectZone}
                heatEnabled={layerVisibility.coverageHeat}
                metricsById={zoneMetricsById}
                calibrated={calibrated}
                dragEnabled={isEdit && calibrated && tool.kind === 'pan'}
                onMoveZone={handleMoveZone}
              />
              <RadiusLayer
                shelters={radiusShelters}
                nodes={project.mapNodes}
                activeNodeId={activeNode.id}
                calibrated={calibrated}
              />
              <ShelterLayer
                shelters={visibleShelters}
                nodes={project.mapNodes}
                activeNodeId={activeNode.id}
                typesById={typesById}
                viewport={viewport}
                highlightedShelterId={highlightedShelterId}
                selectedShelterId={selectedShelterId}
                fullShelterIds={fullShelterIds}
                dragEnabled={isEdit && calibrated && tool.kind === 'pan'}
                onSelectShelter={handleSelectShelter}
                onMoveShelter={handleMoveShelter}
                calibrated={calibrated}
              />
              <GroupLayer
                groups={visibleGroups}
                nodes={project.mapNodes}
                activeNodeId={activeNode.id}
                viewport={viewport}
                selectedGroupId={selectedGroupId}
                dragEnabled={isEdit && calibrated && tool.kind === 'pan'}
                onSelectGroup={handleSelectGroup}
                onMoveGroup={handleMoveGroup}
                calibrated={calibrated}
              />
              {shelterStacks.map((cluster) => (
                <StackedMarker
                  key={cluster.shelterIds.join('|')}
                  cluster={cluster}
                  sheltersById={sheltersById}
                  typesById={typesById}
                  viewport={viewport}
                  calibrated={calibrated}
                />
              ))}
            </>
          }
        />
        {imageState.loading ? <div className="map-overlay">{he.map.loadingImage}</div> : null}
      </div>
      {calibrationPixelPoints !== null ? (
        <CalibrationDialog
          pointA={calibrationPixelPoints[0]}
          pointB={calibrationPixelPoints[1]}
          onConfirm={handleCalibrationConfirm}
          onCancel={handleCalibrationCancel}
        />
      ) : null}
      {pendingPolygon !== null ? (
        <CustomPolygonShelterDialog
          open
          areaM2={polygonArea(pendingPolygon)}
          derivedCapacity={capacityFromArea(
            polygonArea(pendingPolygon),
            project.shelterTypes.find((item) => item.id === CUSTOM_POLYGON_TYPE_ID)?.m2PerPerson ??
              buildCustomPolygonShelterType().m2PerPerson
          )}
          onConfirm={handleConfirmCustomPolygon}
          onCancel={handleCancelCustomPolygon}
        />
      ) : null}
    </div>
  )
}
