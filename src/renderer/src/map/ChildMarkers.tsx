import { pxToMeters } from '../../../shared/domain/geometry'
import type { ID, Point2D, MapNode } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import { he } from '../i18n/he'
import { MAP_FONT_PX } from './mapText'
import { useEntityDrag } from './useEntityDrag'
import { useImageObjectUrl } from './useImageObjectUrl'

export interface ChildMarkersProps {
  childNodes: readonly MapNode[]
  viewport: Viewport
  dragEnabled?: boolean
  onMoveChildAnchor?: (childId: ID, anchor: Point2D) => void
}

function ChildMarker({
  child,
  viewport,
  dragEnabled,
  onMoveChildAnchor
}: {
  child: MapNode
  viewport: Viewport
  dragEnabled: boolean
  onMoveChildAnchor?: (childId: ID, anchor: Point2D) => void
}): React.JSX.Element | null {
  const imageState = useImageObjectUrl(child.image.src)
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

  const pixelsPerMeter = child.calibration.pixelsPerMeter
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
          fill="rgba(245, 158, 11, 0.15)"
          stroke="#d97706"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        <text
          x={displayAnchor.x + size / 2}
          y={displayAnchor.y + size / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={MAP_FONT_PX.childUncalibrated / viewport.scale}
          fill="#92400e"
        >
          {he.map.childUncalibrated}
        </text>
      </g>
    )
  }

  const size = pxToMeters({ x: child.image.widthPx, y: child.image.heightPx }, pixelsPerMeter)

  return (
    <g {...interactionProps}>
      <title>{child.name}</title>
      <rect
        x={displayAnchor.x}
        y={displayAnchor.y}
        width={size.x}
        height={size.y}
        fill="rgba(255, 255, 255, 0.65)"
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
        stroke="#2563eb"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  )
}

export function ChildMarkers({
  childNodes,
  viewport,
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
          dragEnabled={dragEnabled}
          onMoveChildAnchor={onMoveChildAnchor}
        />
      ))}
    </g>
  )
}
