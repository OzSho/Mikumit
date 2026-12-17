import type { ID, MapNode, Shelter } from '../../../shared/domain/types'
import { positionForAggregation } from '../../../shared/map/aggregation'

export interface RadiusLayerProps {
  shelters: readonly Shelter[]
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  calibrated: boolean
}

const RADIUS_STROKE = '#64748b'

export function RadiusLayer({
  shelters,
  nodes,
  activeNodeId,
  calibrated
}: RadiusLayerProps): React.JSX.Element | null {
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
            stroke={RADIUS_STROKE}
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
