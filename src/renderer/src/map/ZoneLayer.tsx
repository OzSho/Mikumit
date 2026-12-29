import type { CoverageZone, ID, MapNode, Point2D, ZoneMetrics } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import { positionForAggregation } from '../../../shared/map/aggregation'
import { coverageHeatColor } from '../../../shared/map/coverageHeat'
import { MAP_FONT_PX } from './mapText'
import { useAppPalette } from '../theme/useAppPalette'
import { useEntityDrag } from './useEntityDrag'

export interface ZoneLayerProps {
  zones: readonly CoverageZone[]
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  viewport: Viewport
  selectedZoneId: ID | null
  onSelectZone: (zoneId: ID) => void
  heatEnabled: boolean
  metricsById: Readonly<Record<ID, ZoneMetrics>>
  calibrated: boolean
  dragEnabled?: boolean
  onMoveZone?: (zoneId: ID, position: Point2D) => void
}

const ZONE_LABEL_FONT_PX = MAP_FONT_PX.zoneLabel

function topLeftPoint(points: readonly Point2D[]): Point2D {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  for (const point of points) {
    if (point.x < minX) minX = point.x
    if (point.y < minY) minY = point.y
  }
  return { x: minX, y: minY }
}

function transformZonePolygon(
  zone: CoverageZone,
  activeNodeId: ID,
  nodes: readonly MapNode[]
): Point2D[] | null {
  if (zone.polygon.length < 3) return null
  const transformed: Point2D[] = []
  for (const point of zone.polygon) {
    const next = positionForAggregation(point, zone.mapNodeId, activeNodeId, nodes)
    if (next === null) return null
    transformed.push(next)
  }
  return transformed
}

export function ZoneLayer({
  zones,
  nodes,
  activeNodeId,
  viewport,
  selectedZoneId,
  onSelectZone,
  heatEnabled,
  metricsById,
  calibrated,
  dragEnabled = false,
  onMoveZone
}: ZoneLayerProps): React.JSX.Element | null {
  const mapColors = useAppPalette().map
  const selectedZone =
    selectedZoneId === null ? null : (zones.find((zone) => zone.id === selectedZoneId) ?? null)
  const selectedBasePolygon =
    selectedZone !== null && activeNodeId !== null
      ? transformZonePolygon(selectedZone, activeNodeId, nodes)
      : null
  const canDragSelected =
    calibrated &&
    dragEnabled &&
    selectedZone !== null &&
    selectedBasePolygon !== null &&
    onMoveZone !== undefined
  const drag = useEntityDrag({
    entityId: selectedZone?.id ?? '',
    position: selectedBasePolygon?.[0] ?? { x: 0, y: 0 },
    enabled: canDragSelected,
    scale: viewport.scale,
    onCommit: (position) => {
      if (selectedZone !== null) onMoveZone?.(selectedZone.id, position)
    }
  })

  if (!calibrated || activeNodeId === null) return null

  const scale = viewport.scale
  const fontSize = ZONE_LABEL_FONT_PX / scale
  const labelOffset = 4 / scale
  const selectedDragDelta =
    selectedBasePolygon !== null && drag.dragPosition !== null
      ? {
          x: drag.dragPosition.x - selectedBasePolygon[0].x,
          y: drag.dragPosition.y - selectedBasePolygon[0].y
        }
      : null

  return (
    <g className="map-layer-zones">
      {zones.map((zone) => {
        const basePolygon = transformZonePolygon(zone, activeNodeId, nodes)
        if (basePolygon === null) return null
        const transformedPolygon =
          zone.id === selectedZoneId && selectedDragDelta !== null
            ? basePolygon.map((point) => ({
                x: point.x + selectedDragDelta.x,
                y: point.y + selectedDragDelta.y
              }))
            : basePolygon
        const color = zone.color ?? mapColors.zoneDefault
        const selected = zone.id === selectedZoneId
        const canDrag = selected && canDragSelected
        const metric = metricsById[zone.id]
        const heatColor =
          heatEnabled && metric !== undefined ? coverageHeatColor(metric.coveragePercent) : null
        const fillColor = heatColor ?? color
        const strokeColor = selected ? mapColors.zoneSelected : (heatColor ?? color)
        const fillOpacity = heatColor !== null ? (selected ? 0.4 : 0.3) : selected ? 0.2 : 0.12
        const points = transformedPolygon.map((point) => `${point.x},${point.y}`).join(' ')
        const corner = topLeftPoint(transformedPolygon)
        return (
          <g
            key={zone.id}
            role="button"
            tabIndex={0}
            aria-label={zone.name}
            {...(canDrag ? { 'data-entity-drag': 'true' } : {})}
            style={{ cursor: canDrag ? 'move' : 'pointer' }}
            onPointerDown={canDrag ? drag.handlePointerDown : undefined}
            onClick={(event) => {
              event.stopPropagation()
              onSelectZone(zone.id)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              event.stopPropagation()
              onSelectZone(zone.id)
            }}
          >
            <polygon
              className="zone-halo"
              data-entity-halo="true"
              points={points}
              fill="none"
              stroke={mapColors.entityHalo}
              strokeWidth={selected ? 5 : 3.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
            <polygon
              points={points}
              fill={fillColor}
              fillOpacity={fillOpacity}
              stroke={strokeColor}
              strokeWidth={selected ? 3 : 1.5}
              strokeOpacity={0.9}
              vectorEffect="non-scaling-stroke"
            >
              <title>{zone.name}</title>
            </polygon>
            <text
              x={corner.x}
              y={corner.y - labelOffset}
              dir="rtl"
              textAnchor="start"
              fontSize={fontSize}
              fontWeight={600}
              fill={fillColor}
              stroke={mapColors.labelHalo}
              strokeWidth={3}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {zone.name}
            </text>
          </g>
        )
      })}
    </g>
  )
}
