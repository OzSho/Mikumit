import type { ID, MapNode, Shelter } from '../../../shared/domain/types'
import { positionForAggregation } from '../../../shared/map/aggregation'
import { useAppPalette } from '../theme/useAppPalette'

export interface RadiusLayerProps {
  shelters: readonly Shelter[]
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  calibrated: boolean
}

export function RadiusLayer({
  shelters,
  nodes,
  activeNodeId,
  calibrated
}: RadiusLayerProps): React.JSX.Element | null {
  const mapColors = useAppPalette().map
  if (!calibrated || activeNodeId === null) return null

  return (
    <g className="map-layer-radius">
      {shelters.map((shelter) => {
        const center = positionForAggregation(
          shelter.position,
          shelter.mapNodeId,
          activeNodeId,
          nodes
        )
        if (center === null) return null
        return (
          <circle
            key={shelter.id}
            cx={center.x}
            cy={center.y}
            r={shelter.radiusMeters}
            fill="none"
            stroke={mapColors.radiusStroke}
            strokeWidth={1}
            strokeDasharray="6 4"
            strokeOpacity={0.8}
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
    </g>
  )
}
