import type { ID, MapNode, Group, Point2D } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import { positionForAggregation } from '../../../shared/map/aggregation'
import { he } from '../i18n/he'
import { useAppPalette } from '../theme/useAppPalette'
import { formatBidiTemplate } from '../ui/bidi'
import { MAP_FONT_PX } from './mapText'
import { useEntityDrag } from './useEntityDrag'

export interface GroupLayerProps {
  groups: readonly Group[]
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  viewport: Viewport
  selectedGroupId: ID | null
  dragEnabled: boolean
  onSelectGroup: (groupId: ID) => void
  onMoveGroup: (groupId: ID, position: Point2D) => void
  calibrated: boolean
}

const GROUP_DOT_RADIUS_PX = MAP_FONT_PX.groupDotRadius
const GROUP_BADGE_RADIUS_PX = MAP_FONT_PX.groupBadgeRadius
const GROUP_BADGE_FONT_PX = MAP_FONT_PX.groupBadge
const GROUP_BADGE_OFFSET_PX = MAP_FONT_PX.groupBadgeOffset
const GROUP_LABEL_FONT_PX = MAP_FONT_PX.groupLabel
const GROUP_LABEL_OFFSET_PX = MAP_FONT_PX.groupLabelOffset

function tooltipText(group: Group): string {
  return formatBidiTemplate(he.map.entities.groupTooltip, {
    label: group.label,
    headcount: group.headcount
  })
}

function ariaLabel(group: Group): string {
  return he.map.entities.groupTooltip
    .replace('{label}', group.label)
    .replace('{headcount}', String(group.headcount))
}

export function GroupLayer({
  groups,
  nodes,
  activeNodeId,
  viewport,
  selectedGroupId,
  dragEnabled,
  onSelectGroup,
  onMoveGroup,
  calibrated
}: GroupLayerProps): React.JSX.Element | null {
  const mapColors = useAppPalette().map
  const selectedGroup =
    selectedGroupId === null ? null : (groups.find((group) => group.id === selectedGroupId) ?? null)
  const selectedOrigin =
    selectedGroup !== null && activeNodeId !== null
      ? positionForAggregation(
          selectedGroup.location.position,
          selectedGroup.location.mapNodeId,
          activeNodeId,
          nodes
        )
      : null
  const drag = useEntityDrag({
    entityId: selectedGroup?.id ?? '',
    position: selectedOrigin ?? { x: 0, y: 0 },
    enabled: calibrated && dragEnabled && selectedGroup !== null && selectedOrigin !== null,
    scale: viewport.scale,
    onCommit: (position) => {
      if (selectedGroup !== null) onMoveGroup(selectedGroup.id, position)
    }
  })

  if (!calibrated || activeNodeId === null) return null

  const scale = Number.isFinite(viewport.scale) && viewport.scale > 0 ? viewport.scale : 1
  const dotRadius = GROUP_DOT_RADIUS_PX / scale
  const badgeRadius = GROUP_BADGE_RADIUS_PX / scale
  const badgeFontSize = GROUP_BADGE_FONT_PX / scale
  const badgeOffset = GROUP_BADGE_OFFSET_PX / scale
  const labelFontSize = GROUP_LABEL_FONT_PX / scale
  const labelOffset = GROUP_LABEL_OFFSET_PX / scale

  return (
    <g className="map-layer-groups">
      {groups.map((group) => {
        const origin = positionForAggregation(
          group.location.position,
          group.location.mapNodeId,
          activeNodeId,
          nodes
        )
        if (origin === null) return null
        const isSelected = group.id === selectedGroupId
        const canDrag = isSelected && dragEnabled
        const displayPosition =
          isSelected && drag.dragPosition !== null ? drag.dragPosition : origin
        const dragProps = canDrag
          ? {
              'data-entity-drag': 'true',
              onPointerDown: drag.handlePointerDown,
              style: { cursor: 'move' }
            }
          : {}
        const badgeCenterY = displayPosition.y - badgeOffset
        const labelY = displayPosition.y + labelOffset
        return (
          <g
            key={group.id}
            role="button"
            tabIndex={0}
            aria-label={ariaLabel(group)}
            onClick={(event) => {
              event.stopPropagation()
              onSelectGroup(group.id)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              event.stopPropagation()
              onSelectGroup(group.id)
            }}
            {...dragProps}
          >
            <title>{tooltipText(group)}</title>
            <circle
              className="group-marker-dot"
              cx={displayPosition.x}
              cy={displayPosition.y}
              r={dotRadius}
              fill={mapColors.groupMarker}
              stroke={isSelected ? mapColors.groupSelected : mapColors.entityHalo}
              strokeWidth={isSelected ? 3 : 1.5}
              vectorEffect="non-scaling-stroke"
            />
            <text
              className="group-marker-label"
              dir="rtl"
              x={displayPosition.x}
              y={labelY}
              textAnchor="middle"
              fontSize={labelFontSize}
              fontWeight={600}
              fill={mapColors.groupLabel}
              stroke={mapColors.labelHalo}
              strokeWidth={3 / scale}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {group.label}
            </text>{' '}
            <g className="group-marker-badge" pointerEvents="none">
              <circle
                cx={displayPosition.x}
                cy={badgeCenterY}
                r={badgeRadius}
                fill={mapColors.groupMarker}
                stroke={mapColors.entityHalo}
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={displayPosition.x}
                y={badgeCenterY}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={badgeFontSize}
                fontWeight={700}
                fill={mapColors.groupBadgeText}
              >
                {group.headcount}
              </text>
            </g>
          </g>
        )
      })}
    </g>
  )
}
