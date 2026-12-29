import { useTheme } from '@mui/material/styles'
import { resolveShelterCapacity } from '../../../shared/domain/capacity'
import type { ID, MapNode, Point2D, Shelter, ShelterType } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import { positionForAggregation } from '../../../shared/map/aggregation'
import { effectiveFootprint, rotatePoint } from '../../../shared/map/footprint'
import { bboxOf } from '../../../shared/map/stacking'
import { he } from '../i18n/he'
import { useAppPalette } from '../theme/useAppPalette'
import { formatBidiTemplate } from '../ui/bidi'
import { MAP_FONT_PX } from './mapText'
import { useEntityDrag } from './useEntityDrag'

export interface ShelterLayerProps {
  shelters: readonly Shelter[]
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  typesById: Record<ID, ShelterType>
  viewport: Viewport
  highlightedShelterId: ID | null
  selectedShelterId: ID | null
  fullShelterIds: ReadonlySet<ID>
  dragEnabled: boolean
  onSelectShelter: (shelterId: ID) => void
  onMoveShelter: (shelterId: ID, position: Point2D) => void
  calibrated: boolean
}

function darkenHex(color: string, fallback: string): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color)
  if (match === null) return fallback
  const value = parseInt(match[1], 16)
  const factor = 0.65
  const r = Math.round(((value >> 16) & 0xff) * factor)
  const g = Math.round(((value >> 8) & 0xff) * factor)
  const b = Math.round((value & 0xff) * factor)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

function formatArea(areaM2: number): string {
  return Number.isInteger(areaM2) ? String(areaM2) : areaM2.toFixed(1)
}

function tooltipText(shelter: Shelter, type: ShelterType): string {
  const { areaM2, capacityPeople } = resolveShelterCapacity(shelter, type)
  return formatBidiTemplate(he.map.entities.shelterTooltip, {
    name: shelter.label ?? type.name,
    capacity: capacityPeople,
    area: formatArea(areaM2)
  })
}

export function ShelterLayer({
  shelters,
  nodes,
  activeNodeId,
  typesById,
  viewport,
  highlightedShelterId,
  selectedShelterId,
  fullShelterIds,
  dragEnabled,
  onSelectShelter,
  onMoveShelter,
  calibrated
}: ShelterLayerProps): React.JSX.Element | null {
  const theme = useTheme()
  const mapColors = useAppPalette().map
  const selectedShelter =
    selectedShelterId === null
      ? null
      : (shelters.find((shelter) => shelter.id === selectedShelterId) ?? null)
  const selectedOrigin =
    selectedShelter !== null && activeNodeId !== null
      ? positionForAggregation(
          selectedShelter.position,
          selectedShelter.mapNodeId,
          activeNodeId,
          nodes
        )
      : null
  const drag = useEntityDrag({
    entityId: selectedShelter?.id ?? '',
    position: selectedOrigin ?? { x: 0, y: 0 },
    enabled: calibrated && dragEnabled && selectedShelter !== null && selectedOrigin !== null,
    scale: viewport.scale,
    onCommit: (position) => {
      if (selectedShelter !== null) onMoveShelter(selectedShelter.id, position)
    }
  })

  if (!calibrated || activeNodeId === null) return null

  const scale = Number.isFinite(viewport.scale) && viewport.scale > 0 ? viewport.scale : 1
  const handleSelect = (event: React.SyntheticEvent<Element>, shelterId: ID): void => {
    event.stopPropagation()
    onSelectShelter(shelterId)
  }

  return (
    <g className="map-layer-shelters">
      {shelters.map((shelter) => {
        const type = typesById[shelter.typeId]
        if (type === undefined) return null
        const origin = positionForAggregation(
          shelter.position,
          shelter.mapNodeId,
          activeNodeId,
          nodes
        )
        if (origin === null) return null

        const isSelected = shelter.id === selectedShelterId
        const canDrag = isSelected && dragEnabled
        const displayPosition =
          isSelected && drag.dragPosition !== null ? drag.dragPosition : origin
        const highlighted = shelter.id === highlightedShelterId
        const stroke = isSelected
          ? mapColors.selection
          : highlighted
            ? mapColors.highlight
            : darkenHex(type.color, mapColors.shelterFallbackStroke)
        const strokeWidth = isSelected || highlighted ? 3.5 : 1.5
        const title = <title>{tooltipText(shelter, type)}</title>
        const full = fullShelterIds.has(shelter.id)
        const footprint = effectiveFootprint(shelter, type)
        const rotation = shelter.rotationDeg ?? 0
        const box = bboxOf(footprint, rotation)
        const badgeX = displayPosition.x + box.maxX
        const badgeY = displayPosition.y + box.minY
        const fullBadge = full ? (
          <g className="shelter-warning-badge" pointerEvents="none">
            <title>{he.map.entities.full}</title>
            <circle
              cx={badgeX}
              cy={badgeY}
              r={MAP_FONT_PX.shelterBadgeRadius / scale}
              fill={theme.palette.error.main}
              stroke={mapColors.entityHalo}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={badgeX}
              y={badgeY}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={MAP_FONT_PX.shelterBadge / scale}
              fontWeight={700}
              fill={theme.palette.error.contrastText}
            >
              !
            </text>
          </g>
        ) : null

        const dragProps = canDrag
          ? {
              'data-entity-drag': 'true',
              onPointerDown: drag.handlePointerDown,
              style: { cursor: 'move' }
            }
          : {}

        if (footprint.kind === 'rect') {
          const width = footprint.widthM
          const height = footprint.heightM
          const transform =
            rotation !== 0
              ? `rotate(${rotation} ${displayPosition.x} ${displayPosition.y})`
              : undefined
          return (
            <g key={shelter.id}>
              <rect
                className="shelter-halo"
                data-entity-halo="true"
                x={displayPosition.x - width / 2}
                y={displayPosition.y - height / 2}
                width={width}
                height={height}
                transform={transform}
                fill="none"
                stroke={mapColors.entityHalo}
                strokeWidth={strokeWidth + 3}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
              <rect
                role="button"
                tabIndex={0}
                aria-label={tooltipText(shelter, type)}
                x={displayPosition.x - width / 2}
                y={displayPosition.y - height / 2}
                width={width}
                height={height}
                transform={transform}
                fill={type.color}
                fillOpacity={0.85}
                stroke={stroke}
                strokeWidth={strokeWidth}
                vectorEffect="non-scaling-stroke"
                onClick={(event) => handleSelect(event, shelter.id)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  handleSelect(event, shelter.id)
                }}
                {...dragProps}
              >
                {title}
              </rect>
              {fullBadge}
            </g>
          )
        }

        if (footprint.points.length < 3) return null
        const points = footprint.points
          .map((point) => {
            const rotated = rotation === 0 ? point : rotatePoint(point, rotation)
            return `${displayPosition.x + rotated.x},${displayPosition.y + rotated.y}`
          })
          .join(' ')
        return (
          <g key={shelter.id}>
            <polygon
              className="shelter-halo"
              data-entity-halo="true"
              points={points}
              fill="none"
              stroke={mapColors.entityHalo}
              strokeWidth={strokeWidth + 3}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
            <polygon
              role="button"
              tabIndex={0}
              aria-label={tooltipText(shelter, type)}
              points={points}
              fill={type.color}
              fillOpacity={0.85}
              stroke={stroke}
              strokeWidth={strokeWidth}
              vectorEffect="non-scaling-stroke"
              onClick={(event) => handleSelect(event, shelter.id)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                handleSelect(event, shelter.id)
              }}
              {...dragProps}
            >
              {title}
            </polygon>
            {fullBadge}
          </g>
        )
      })}
    </g>
  )
}
