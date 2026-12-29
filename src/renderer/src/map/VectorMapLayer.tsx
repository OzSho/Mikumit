import { useEffect, useRef, useState } from 'react'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { Point2D } from '../../../shared/domain/types'
import type { PackHeaderInfo } from '../../../shared/data/vectorPacksTypes'
import type { PaneSize, Viewport } from '../../../shared/map/fitViewport'
import { lonLatToMeters, type VectorBounds } from '../../../shared/map/vector/geoFrame'
import { buildProtomapsStyle } from '../../../shared/map/vector/protomapsStyle'
import { mapLibreToViewport, viewportToMapLibre } from '../../../shared/map/vector/viewportBridge'
import { he } from '../i18n/he'
import type { Tool } from '../stores/mapStore'
import { isWebgl2Available } from './webglSupport'
import { ensureVectorProtocol } from './vectorProtocol'

export interface VectorMapLayerProps {
  packId: string
  bounds: VectorBounds
  header: PackHeaderInfo
  viewport: Viewport
  paneSize: PaneSize
  toolKind: Tool['kind']
  onViewportChange: (viewport: Viewport) => void
  onLocalClick?: (point: Point2D) => void
  onLocalDoubleClick?: () => void
}

interface LatestProps {
  bounds: VectorBounds
  header: PackHeaderInfo
  viewport: Viewport
  paneSize: PaneSize
  toolKind: Tool['kind']
  onViewportChange: (viewport: Viewport) => void
  onLocalClick?: (point: Point2D) => void
  onLocalDoubleClick?: () => void
}

function updateInteractions(map: MapLibreMap, toolKind: Tool['kind']): void {
  if (toolKind === 'pan') {
    map.dragPan.enable()
  } else {
    map.dragPan.disable()
  }
  const canvas = map.getCanvas()
  if (canvas !== null) {
    canvas.style.cursor = toolKind === 'pan' ? 'grab' : 'crosshair'
  }
}

export function VectorMapLayer({
  packId,
  bounds,
  header,
  viewport,
  paneSize,
  toolKind,
  onViewportChange,
  onLocalClick,
  onLocalDoubleClick
}: VectorMapLayerProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [webglUnavailable, setWebglUnavailable] = useState(() => !isWebgl2Available())
  const lastMapViewportRef = useRef<Viewport | null>(null)
  const latestRef = useRef<LatestProps>({
    bounds,
    header,
    viewport,
    paneSize,
    toolKind,
    onViewportChange,
    onLocalClick,
    onLocalDoubleClick
  })
  useEffect(() => {
    latestRef.current = {
      bounds,
      header,
      viewport,
      paneSize,
      toolKind,
      onViewportChange,
      onLocalClick,
      onLocalDoubleClick
    }
  }, [
    bounds,
    header,
    viewport,
    paneSize,
    toolKind,
    onViewportChange,
    onLocalClick,
    onLocalDoubleClick
  ])

  const boundsNorth = bounds.north
  const boundsSouth = bounds.south
  const boundsEast = bounds.east
  const boundsWest = bounds.west

  useEffect(() => {
    if (webglUnavailable) return
    const container = containerRef.current
    if (container === null) return
    let cancelled = false
    let createdMap: MapLibreMap | null = null

    const syncViewport = (): void => {
      const map = mapRef.current
      if (map === null) return
      const latest = latestRef.current
      if (latest.paneSize.width <= 0 || latest.paneSize.height <= 0) return
      const center = map.getCenter()
      const next = mapLibreToViewport(
        [center.lng, center.lat],
        map.getZoom(),
        latest.bounds,
        latest.paneSize.width,
        latest.paneSize.height
      )
      lastMapViewportRef.current = next
      latest.onViewportChange(next)
    }

    const init = async (): Promise<void> => {
      await ensureVectorProtocol()
      await import('maplibre-gl/dist/maplibre-gl.css')
      const maplibre = await import('maplibre-gl')
      maplibre.setWorkerUrl(maplibreWorkerUrl)
      if (cancelled || containerRef.current !== container) return
      const latest = latestRef.current
      if (latest.paneSize.width <= 0 || latest.paneSize.height <= 0) return
      const initial = viewportToMapLibre(
        latest.viewport.tx,
        latest.viewport.ty,
        latest.viewport.scale,
        latest.bounds,
        latest.paneSize.width,
        latest.paneSize.height
      )
      const reduceMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let map: MapLibreMap
      try {
        map = new maplibre.Map({
          container,
          style: buildProtomapsStyle({
            packId,
            header: latest.header,
            fallbackBounds: latest.bounds
          }),
          center: initial.center,
          zoom: initial.zoom,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          doubleClickZoom: false,
          maxPitch: 0,
          renderWorldCopies: false,
          reduceMotion,
          hash: false
        })
      } catch (error) {
        console.error('[vector-map] initialization failed:', error)
        if (!cancelled) setWebglUnavailable(true)
        return
      }
      createdMap = map
      mapRef.current = map
      map.on('load', syncViewport)
      map.on('move', syncViewport)
      map.on('resize', syncViewport)
      map.on('click', (event) => {
        const latestNow = latestRef.current
        if (latestNow.toolKind === 'pan') return
        if (latestNow.onLocalClick === undefined) return
        latestNow.onLocalClick(lonLatToMeters(event.lngLat.lng, event.lngLat.lat, latestNow.bounds))
      })
      map.on('dblclick', () => {
        const latestNow = latestRef.current
        if (latestNow.toolKind === 'pan') return
        latestNow.onLocalDoubleClick?.()
      })
      updateInteractions(map, latestRef.current.toolKind)
    }

    void init().catch((error: unknown) => {
      console.error('[vector-map] initialization failed:', error)
      if (!cancelled) setWebglUnavailable(true)
    })

    return () => {
      cancelled = true
      if (createdMap !== null) {
        createdMap.remove()
        if (mapRef.current === createdMap) mapRef.current = null
      }
    }
  }, [packId, boundsNorth, boundsSouth, boundsEast, boundsWest, webglUnavailable])

  useEffect(() => {
    const map = mapRef.current
    if (map === null) return
    updateInteractions(map, toolKind)
  }, [toolKind])

  useEffect(() => {
    const map = mapRef.current
    if (map === null) return
    map.resize()
    const latest = latestRef.current
    if (latest.paneSize.width <= 0 || latest.paneSize.height <= 0) return
    const center = map.getCenter()
    latest.onViewportChange(
      mapLibreToViewport(
        [center.lng, center.lat],
        map.getZoom(),
        latest.bounds,
        latest.paneSize.width,
        latest.paneSize.height
      )
    )
  }, [paneSize.width, paneSize.height])

  useEffect(() => {
    const map = mapRef.current
    if (map === null) return
    const latest = latestRef.current
    if (latest.paneSize.width <= 0 || latest.paneSize.height <= 0) return
    const last = lastMapViewportRef.current
    if (
      last !== null &&
      Math.abs(last.tx - viewport.tx) < 1e-6 &&
      Math.abs(last.ty - viewport.ty) < 1e-6 &&
      Math.abs(last.scale - viewport.scale) < 1e-9
    ) {
      return
    }
    const next = viewportToMapLibre(
      viewport.tx,
      viewport.ty,
      viewport.scale,
      latest.bounds,
      latest.paneSize.width,
      latest.paneSize.height
    )
    map.jumpTo({ center: next.center, zoom: next.zoom })
  }, [viewport.tx, viewport.ty, viewport.scale, paneSize.width, paneSize.height])

  if (webglUnavailable) {
    return (
      <div className="vector-map-error-panel" role="alert">
        <div className="vector-map-error-card">
          <p>{he.map.vectorMap.webglUnavailableTitle}</p>
          <p>{he.map.vectorMap.webglUnavailableHint}</p>
        </div>
      </div>
    )
  }

  return <div ref={containerRef} className="vector-map-layer" aria-hidden="true" />
}
