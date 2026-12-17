import { useState } from 'react'
import Popover from '@mui/material/Popover'
import { resolveShelterCapacity } from '../../../shared/domain/capacity'
import type { ID, Shelter, ShelterType } from '../../../shared/domain/types'
import type { Viewport } from '../../../shared/map/fitViewport'
import type { StackCluster } from '../../../shared/map/stacking'
import { he } from '../i18n/he'
import { useMapStore } from '../stores/mapStore'
import { MAP_FONT_PX } from './mapText'

export interface StackedMarkerProps {
  cluster: StackCluster
  sheltersById: Record<ID, Shelter>
  typesById: Record<ID, ShelterType>
  viewport: Viewport
  calibrated: boolean
}

const BADGE_RADIUS_PX = MAP_FONT_PX.stackBadgeRadius
const BADGE_FONT_PX = MAP_FONT_PX.stackBadge

function formatArea(areaM2: number): string {
  return Number.isInteger(areaM2) ? String(areaM2) : areaM2.toFixed(1)
}

function sameIds(a: readonly ID[], b: readonly ID[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export function StackedMarker({
  cluster,
  sheltersById,
  typesById,
  viewport,
  calibrated
}: StackedMarkerProps): React.JSX.Element | null {
  const [badgeEl, setBadgeEl] = useState<SVGGElement | null>(null)
  const activeStackPopover = useMapStore((state) => state.activeStackPopover)
  const highlightedShelterId = useMapStore((state) => state.highlightedShelterId)
  const setStackPopover = useMapStore((state) => state.setStackPopover)
  const setHighlightedShelterId = useMapStore((state) => state.setHighlightedShelterId)

  if (!calibrated) return null

  const open =
    activeStackPopover !== null && sameIds(activeStackPopover.shelterIds, cluster.shelterIds)
  const scale = viewport.scale
  const radius = BADGE_RADIUS_PX / scale
  const fontSize = BADGE_FONT_PX / scale
  const count = cluster.shelterIds.length

  const entries = cluster.shelterIds
    .map((id) => sheltersById[id])
    .filter((shelter): shelter is Shelter => shelter !== undefined)

  return (
    <>
      <g
        ref={setBadgeEl}
        style={{ cursor: 'pointer' }}
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          setStackPopover({ centroid: cluster.centroid, shelterIds: cluster.shelterIds })
        }}
      >
        <circle
          cx={cluster.centroid.x}
          cy={cluster.centroid.y}
          r={radius}
          fill="#1e293b"
          stroke="#ffffff"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        <text
          x={cluster.centroid.x}
          y={cluster.centroid.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={700}
          fill="#ffffff"
          pointerEvents="none"
        >
          {count}
        </text>
      </g>
      <Popover
        open={open}
        anchorEl={badgeEl}
        onClose={() => setStackPopover(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <div className="stack-popover" onClick={(event) => event.stopPropagation()}>
          <div className="stack-popover-title">{he.map.entities.stackPopoverTitle}</div>
          {entries.map((shelter) => {
            const type = typesById[shelter.typeId]
            if (type === undefined) return null
            const { areaM2, capacityPeople } = resolveShelterCapacity(shelter, type)
            const name = shelter.label ?? type.name
            const text = he.map.entities.stackEntry
              .replace('{name}', name)
              .replace('{capacity}', String(capacityPeople))
              .replace('{area}', formatArea(areaM2))
            const active = shelter.id === highlightedShelterId
            return (
              <button
                key={shelter.id}
                type="button"
                className={`stack-popover-entry${active ? ' stack-popover-entry-active' : ''}`}
                onClick={(event) => {
                  event.stopPropagation()
                  setHighlightedShelterId(shelter.id)
                  setStackPopover(null)
                }}
              >
                {text}
              </button>
            )
          })}
        </div>
      </Popover>
    </>
  )
}
