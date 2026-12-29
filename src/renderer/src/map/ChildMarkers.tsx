import { pxToMeters } from '../../../shared/domain/geometry'
import type { ID, Point2D, MapNode } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import {
  lonLatToMeters,
  isValidBounds,
  type VectorBounds
} from '../../../shared/map/vector/geoFrame'
import { isVectorMapNode } from '../../../shared/map/vector/vectorNodes'
import { he } from '../i18n/he'
import { useAppPalette } from '../theme/useAppPalette'
import { MAP_FONT_PX } from './mapText'
import { useEntityDrag } from './useEntityDrag'
import { useImageObjectUrl } from './useImageObjectUrl'

export interface ChildMarkersProps {
  childNodes: readonly MapNode[]
  viewport: Viewport
  parentVectorBounds?: VectorBounds | null
  dragEnabled?: boolean
  onMoveChildAnchor?: (childId: ID, anchor: Point2D) => void
}

function ChildMarker({
  child,
  viewport,
  parentVectorBounds,
  dragEnabled,
  onMoveChildAnchor
}: {
  child: MapNode
  viewport: Viewport
  parentVectorBounds?: VectorBounds | null
  dragEnabled: boolean
  onMoveChildAnchor?: (childId: ID, anchor: Point2D) => void
}): React.JSX.Element | null {
  const mapColors = useAppPalette().map
  const imageState = useImageObjectUrl(child.image?.src)
  const anchor = child.anchorOnParent
  const canDrag = dragEnabled && anchor !== undefined && onMoveChildAnchor !== undefined
  const drag = useEntityDrag({
    entityId: child.id,
    position: anchor ?? { x: 0, y: 0 },
    enabled: canDrag,
    scale: viewport.scale,
    onCommit: (position) => {
      if (onMoveChildAnchor !== undefined) onMoveChildAnchor(child.id, position)
    }
  })
  if (anchor === undefined) return null

  const displayAnchor = drag.dragPosition ?? anchor
  const interactionProps = canDrag
    ? {
        'data-entity-drag': 'true',
        onPointerDown: drag.handlePointerDown,
        onClick: (event: React.MouseEvent<SVGGElement>) => event.stopPropagation(),
        style: { cursor: 'move' }
      }
    : { pointerEvents: 'none' as const }

  if (
    isVectorMapNode(child) &&
    parentVectorBounds !== undefined &&
    parentVectorBounds !== null &&
    isValidBounds(parentVectorBounds)
  ) {
    const childBounds = child.vector.bounds
    const nw = lonLatToMeters(childBounds.west, childBounds.north, parentVectorBounds)
    const se = lonLatToMeters(childBounds.east, childBounds.south, parentVectorBounds)
    const width = Math.max(0, se.x - nw.x)
    const height = Math.max(0, se.y - nw.y)
    return (
      <g {...interactionProps}>
        <title>{child.name}</title>
        <rect
          x={displayAnchor.x}
          y={displayAnchor.y}
          width={width}
          height={height}
          fill={mapColors.childVectorFill}
          stroke={mapColors.childVectorStroke}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        <text
          x={displayAnchor.x + width / 2}
          y={displayAnchor.y + height / 2}
          dir="rtl"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={MAP_FONT_PX.childUncalibrated / viewport.scale}
          fill={mapColors.childVectorText}
          pointerEvents="none"
        >
          {child.name}
        </text>
      </g>
    )
  }

  const pixelsPerMeter = child.calibration?.pixelsPerMeter ?? 0
  const calibrated = Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0

  if (!calibrated) {
    const size = 44 / viewport.scale
    return (
      <g {...interactionProps}>
        <title>{child.name}</title>
        <rect
          x={displayAnchor.x}
          y={displayAnchor.y}
          width={size}
          height={size}
          fill={mapColors.childUncalibratedFill}
          stroke={mapColors.childUncalibratedStroke}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        <text
          x={displayAnchor.x + size / 2}
          y={displayAnchor.y + size / 2}
          dir="rtl"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={MAP_FONT_PX.childUncalibrated / viewport.scale}
          fill={mapColors.childUncalibratedText}
        >
          {he.map.childUncalibrated}
        </text>
      </g>
    )
  }

  const size =
    child.image !== undefined
      ? pxToMeters({ x: child.image.widthPx, y: child.image.heightPx }, pixelsPerMeter)
      : { x: 0, y: 0 }

  return (
    <g {...interactionProps}>
      <title>{child.name}</title>
      <rect
        x={displayAnchor.x}
        y={displayAnchor.y}
        width={size.x}
        height={size.y}
        fill={mapColors.childImageScrim}
      />
      {imageState.url !== null ? (
        <image
          href={imageState.url}
          x={displayAnchor.x}
          y={displayAnchor.y}
          width={size.x}
          height={size.y}
          preserveAspectRatio="none"
          opacity={0.9}
        />
      ) : null}
      <rect
        x={displayAnchor.x}
        y={displayAnchor.y}
        width={size.x}
        height={size.y}
        fill="none"
        stroke={mapColors.childVectorStroke}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  )
}

export function ChildMarkers({
  childNodes,
  viewport,
  parentVectorBounds = null,
  dragEnabled = false,
  onMoveChildAnchor
}: ChildMarkersProps): React.JSX.Element {
  return (
    <g>
      {childNodes.map((child) => (
        <ChildMarker
          key={child.id}
          child={child}
          viewport={viewport}
          parentVectorBounds={parentVectorBounds}
          dragEnabled={dragEnabled}
          onMoveChildAnchor={onMoveChildAnchor}
        />
      ))}
    </g>
  )
}
