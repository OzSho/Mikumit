import type { Point2D, ShelterType } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import type { Tool } from '../stores/mapStore'
import { useAppPalette } from '../theme/useAppPalette'

export interface PlacementGhostProps {
  toolKind: Tool['kind']
  shelterType: ShelterType | null
  zonePoints: readonly Point2D[]
  hoverPoint: Point2D | null
  viewport: Viewport
}

export function PlacementGhost({
  toolKind,
  shelterType,
  zonePoints,
  hoverPoint,
  viewport
}: PlacementGhostProps): React.JSX.Element | null {
  const mapColors = useAppPalette().map
  const scale = viewport.scale

  if (toolKind === 'place-shelter' && shelterType !== null && hoverPoint !== null) {
    const color = shelterType.color
    if (shelterType.footprint.kind === 'rect') {
      const width = shelterType.footprint.widthM
      const height = shelterType.footprint.heightM
      return (
        <g className="map-ghost" pointerEvents="none">
          <rect
            x={hoverPoint.x - width / 2}
            y={hoverPoint.y - height / 2}
            width={width}
            height={height}
            fill={color}
            fillOpacity={0.25}
            stroke={color}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )
    }

    if (shelterType.footprint.points.length < 3) return null
    const points = shelterType.footprint.points
      .map((point) => `${hoverPoint.x + point.x},${hoverPoint.y + point.y}`)
      .join(' ')
    return (
      <g className="map-ghost" pointerEvents="none">
        <polygon
          points={points}
          fill={color}
          fillOpacity={0.25}
          stroke={color}
          strokeWidth={1.5}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    )
  }

  if (toolKind === 'draw-zone' || toolKind === 'draw-shelter-polygon') {
    const linePoints = hoverPoint !== null ? [...zonePoints, hoverPoint] : [...zonePoints]
    if (zonePoints.length === 0) return null
    return (
      <g className="map-ghost" pointerEvents="none">
        {linePoints.length >= 2 ? (
          <polyline
            points={linePoints.map((point) => `${point.x},${point.y}`).join(' ')}
            fill="none"
            stroke={mapColors.selection}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {zonePoints.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={4 / scale}
            fill={mapColors.entityHalo}
            stroke={mapColors.selection}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    )
  }

  return null
}
