import { useEffect, useRef, useState, type ReactNode } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from 'd3-zoom'
import { pxToMeters } from '../../../shared/domain/geometry'
import type { MapNode, Point2D, ShelterType } from '../../../shared/domain/types'
import {
  MAX_VIEWPORT_SCALE,
  MIN_VIEWPORT_SCALE,
  localToScreen,
  screenToLocal,
  type PaneSize,
  type Viewport
} from '../../../shared/map/fitViewport'
import { formatMeters, measureDistanceMeters } from '../../../shared/map/measure'
import { he } from '../i18n/he'
import type { Tool } from '../stores/mapStore'
import { ChildMarkers } from './ChildMarkers'
import { MAP_FONT_PX } from './mapText'
import { PlacementGhost } from './PlacementGhost'

export interface MapCanvasProps {
  node: MapNode
  imageUrl: string | null
  imageMissing?: boolean
  paneSize: PaneSize
  viewport: Viewport
  toolKind: Tool['kind']
  calibrationPoints?: Point2D[]
  measurePoints?: Point2D[]
  childNodes?: readonly MapNode[]
  childDragEnabled?: boolean
  onMoveChildAnchor?: (childId: string, anchor: Point2D) => void
  layers?: ReactNode
  ghostShelterType?: ShelterType | null
  zonePoints?: readonly Point2D[]
  onViewportChange: (viewport: Viewport) => void
  onLocalClick?: (point: Point2D) => void
  onLocalDoubleClick?: (point: Point2D) => void
  crosshair?: boolean
}

function isSpaceShortcutIgnoredTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  if (element === null) return false
  const tag = element.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    tag === 'A' ||
    element.isContentEditable === true
  )
}

export function MapCanvas({
  node,
  imageUrl,
  imageMissing = false,
  paneSize,
  viewport,
  toolKind,
  calibrationPoints = [],
  measurePoints = [],
  childNodes = [],
  childDragEnabled = false,
  onMoveChildAnchor,
  layers,
  ghostShelterType = null,
  zonePoints = [],
  onViewportChange,
  onLocalClick,
  onLocalDoubleClick,
  crosshair = false
}: MapCanvasProps): React.JSX.Element {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const onViewportChangeRef = useRef(onViewportChange)
  const viewportRef = useRef(viewport)
  const toolKindRef = useRef(toolKind)
  const spaceRef = useRef(false)
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null)

  const [spacePressed, setSpacePressed] = useState(false)
  const [hoverLocal, setHoverLocal] = useState<Point2D | null>(null)

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange
    viewportRef.current = viewport
    toolKindRef.current = toolKind
    spaceRef.current = spacePressed
  }, [onViewportChange, viewport, toolKind, spacePressed])

  useEffect(() => {
    const svg = svgRef.current
    if (svg === null) return

    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([MIN_VIEWPORT_SCALE, MAX_VIEWPORT_SCALE])
      .filter((event: { type: string; target?: EventTarget | null }) => {
        if (event.type === 'wheel') return true
        if (event.type === 'mousedown' || event.type === 'touchstart') {
          const target = event.target
          if (
            typeof Element !== 'undefined' &&
            target instanceof Element &&
            target.closest('[data-entity-drag="true"]') !== null
          ) {
            return false
          }
          return toolKindRef.current === 'pan' || spaceRef.current
        }
        if (event.type === 'dblclick') return false
        return true
      })
      .on('zoom', (event) => {
        onViewportChangeRef.current({
          tx: event.transform.x,
          ty: event.transform.y,
          scale: event.transform.k
        })
      })

    const selection = select(svg)
    selection.call(behavior)
    zoomBehaviorRef.current = behavior

    const initial = viewportRef.current
    selection.call(
      behavior.transform,
      zoomIdentity.translate(initial.tx, initial.ty).scale(initial.scale)
    )

    return () => {
      selection.on('.zoom', null)
      zoomBehaviorRef.current = null
    }
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    const behavior = zoomBehaviorRef.current
    if (svg === null || behavior === null) return

    const current = zoomTransform(svg)
    if (current.x === viewport.tx && current.y === viewport.ty && current.k === viewport.scale) {
      return
    }

    select(svg).call(
      behavior.transform,
      zoomIdentity.translate(viewport.tx, viewport.ty).scale(viewport.scale)
    )
  }, [viewport.tx, viewport.ty, viewport.scale])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || isSpaceShortcutIgnoredTarget(event.target)) return
      event.preventDefault()
      setSpacePressed(true)
    }
    const handleKeyUp = (event: KeyboardEvent): void => {
      if (event.code !== 'Space') return
      setSpacePressed(false)
    }
    const handleBlur = (): void => {
      setSpacePressed(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  const pixelsPerMeter = node.calibration.pixelsPerMeter
  const ppxForDisplay = Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0 ? pixelsPerMeter : 1
  const imageSize = pxToMeters({ x: node.image.widthPx, y: node.image.heightPx }, ppxForDisplay)
  const placeholderScale =
    Number.isFinite(viewport.scale) && viewport.scale > 0 ? viewport.scale : 1
  const placeholderDesired = MAP_FONT_PX.placeholderLabel / placeholderScale
  const placeholderMax = Math.max(
    0.001,
    Math.min(Math.max(imageSize.x, 0), Math.max(imageSize.y, 0)) / 4
  )
  const placeholderFontSize = Math.min(placeholderDesired, placeholderMax)

  const measuredMeters =
    measurePoints.length === 2
      ? measureDistanceMeters(measurePoints[0], measurePoints[1], pixelsPerMeter)
      : null
  const measureLabel =
    measurePoints.length === 2
      ? measuredMeters !== null
        ? formatMeters(measuredMeters)
        : he.map.measure.calibrateFirst
      : null
  const measureLabelScreen =
    measurePoints.length === 2 && paneSize.width > 0 && paneSize.height > 0
      ? localToScreen(
          {
            x: (measurePoints[0].x + measurePoints[1].x) / 2,
            y: (measurePoints[0].y + measurePoints[1].y) / 2
          },
          viewport,
          paneSize
        )
      : null

  const cursor = spacePressed ? 'grab' : crosshair || toolKind !== 'pan' ? 'crosshair' : 'grab'

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (event.button !== 0) {
      pointerDownRef.current = null
      return
    }
    pointerDownRef.current = { x: event.clientX, y: event.clientY }
  }

  const handleClick = (event: React.MouseEvent<SVGSVGElement>): void => {
    const down = pointerDownRef.current
    pointerDownRef.current = null
    if (down !== null) {
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
      if (moved > 4) return
    }
    if (spacePressed || onLocalClick === undefined) return
    if (toolKind === 'pan' && !crosshair) return
    if (paneSize.width <= 0 || paneSize.height <= 0) return

    const rect = event.currentTarget.getBoundingClientRect()
    const screenPoint = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }
    onLocalClick(screenToLocal(screenPoint, viewport, paneSize))
  }

  const handleDoubleClick = (event: React.MouseEvent<SVGSVGElement>): void => {
    if (spacePressed || onLocalDoubleClick === undefined) return
    if (paneSize.width <= 0 || paneSize.height <= 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    const screenPoint = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }
    onLocalDoubleClick(screenToLocal(screenPoint, viewport, paneSize))
  }

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (
      toolKind !== 'place-shelter' &&
      toolKind !== 'draw-zone' &&
      toolKind !== 'draw-shelter-polygon'
    ) {
      if (hoverLocal !== null) setHoverLocal(null)
      return
    }
    if (spacePressed) {
      if (hoverLocal !== null) setHoverLocal(null)
      return
    }
    if (paneSize.width <= 0 || paneSize.height <= 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    const screenPoint = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }
    setHoverLocal(screenToLocal(screenPoint, viewport, paneSize))
  }

  const handlePointerLeave = (): void => {
    if (hoverLocal !== null) setHoverLocal(null)
  }

  return (
    <svg
      ref={svgRef}
      className="map-svg"
      style={{ cursor }}
      onPointerDownCapture={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <rect
        x={0}
        y={0}
        width={Math.max(0, paneSize.width)}
        height={Math.max(0, paneSize.height)}
        fill="#f8fafc"
      />
      <g transform={`translate(${viewport.tx} ${viewport.ty}) scale(${viewport.scale})`}>
        <rect
          x={0}
          y={0}
          width={imageSize.x}
          height={imageSize.y}
          fill="#ffffff"
          stroke="#cbd5e1"
          vectorEffect="non-scaling-stroke"
        />
        {imageMissing ? (
          <g className="map-missing-image-placeholder" pointerEvents="none">
            <rect
              x={0}
              y={0}
              width={imageSize.x}
              height={imageSize.y}
              fill="#e2e8f0"
              stroke="#94a3b8"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={imageSize.x / 2}
              y={imageSize.y / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#475569"
              fontSize={placeholderFontSize}
            >
              {he.map.missingImage.replace('{src}', node.image.src)}
            </text>
          </g>
        ) : imageUrl !== null ? (
          <image
            href={imageUrl}
            x={0}
            y={0}
            width={imageSize.x}
            height={imageSize.y}
            preserveAspectRatio="none"
          />
        ) : null}
        <ChildMarkers
          childNodes={childNodes}
          viewport={viewport}
          dragEnabled={childDragEnabled}
          onMoveChildAnchor={onMoveChildAnchor}
        />
        {layers}
        {calibrationPoints.length > 0 ? (
          <g>
            {calibrationPoints.length === 2 ? (
              <line
                x1={calibrationPoints[0].x}
                y1={calibrationPoints[0].y}
                x2={calibrationPoints[1].x}
                y2={calibrationPoints[1].y}
                stroke="#2563eb"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            {calibrationPoints.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={6 / viewport.scale}
                fill="#ffffff"
                stroke="#2563eb"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        ) : null}
        {measurePoints.length > 0 ? (
          <g>
            {measurePoints.length === 2 ? (
              <line
                x1={measurePoints[0].x}
                y1={measurePoints[0].y}
                x2={measurePoints[1].x}
                y2={measurePoints[1].y}
                stroke="#0f766e"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            {measurePoints.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={6 / viewport.scale}
                fill="#ffffff"
                stroke="#0f766e"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        ) : null}
        <PlacementGhost
          toolKind={toolKind}
          shelterType={ghostShelterType}
          zonePoints={zonePoints}
          hoverPoint={hoverLocal}
          viewport={viewport}
        />
      </g>
      {measureLabel !== null && measureLabelScreen !== null ? (
        <g pointerEvents="none">
          <text
            x={measureLabelScreen.x}
            y={measureLabelScreen.y - MAP_FONT_PX.measureLabel}
            textAnchor="middle"
            fontSize={MAP_FONT_PX.measureLabel}
            fontWeight={600}
            fill="none"
            stroke="#ffffff"
            strokeWidth={4}
            strokeLinejoin="round"
          >
            {measureLabel}
          </text>
          <text
            x={measureLabelScreen.x}
            y={measureLabelScreen.y - MAP_FONT_PX.measureLabel}
            textAnchor="middle"
            fontSize={MAP_FONT_PX.measureLabel}
            fontWeight={600}
            fill={measuredMeters !== null ? '#0f766e' : '#b45309'}
          >
            {measureLabel}
          </text>
        </g>
      ) : null}
    </svg>
  )
}
