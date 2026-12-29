import { useState } from 'react'
import type { Footprint, ShelterType } from '../../../shared/domain/types'
import { bboxOf } from '../../../shared/map/stacking'
import { isCalibratedMapNode } from '../../../shared/map/aggregation'
import { he } from '../i18n/he'
import { Bdi } from '../ui/Bdi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { TypeManagerPanel } from './TypeManagerPanel'

const THUMB_SIZE_PX = 20

function FootprintThumbnail({
  footprint,
  color
}: {
  footprint: Footprint
  color: string
}): React.JSX.Element {
  if (footprint.kind === 'rect') {
    const width = footprint.widthM
    const height = footprint.heightM
    return (
      <svg
        className="type-chip-thumb"
        width={THUMB_SIZE_PX}
        height={THUMB_SIZE_PX}
        viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          fill={color}
          opacity={0.9}
        />
      </svg>
    )
  }

  const box = bboxOf(footprint)
  const width = box.maxX - box.minX
  const height = box.maxY - box.minY
  const points = footprint.points.map((point) => `${point.x},${point.y}`).join(' ')
  return (
    <svg
      className="type-chip-thumb"
      width={THUMB_SIZE_PX}
      height={THUMB_SIZE_PX}
      viewBox={width > 0 && height > 0 ? `${box.minX} ${box.minY} ${width} ${height}` : '0 0 1 1'}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <polygon points={points} fill={color} opacity={0.9} />
    </svg>
  )
}

function footprintDims(footprint: Footprint): React.JSX.Element {
  if (footprint.kind === 'rect') {
    return (
      <Bdi>
        {he.palette.footprintRect
          .replace('{width}', String(footprint.widthM))
          .replace('{height}', String(footprint.heightM))}
      </Bdi>
    )
  }
  return <Bdi>{he.palette.footprintPolygon}</Bdi>
}

export function TypesPalette(): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const tool = useMapStore((state) => state.tool)
  const setTool = useMapStore((state) => state.setTool)
  const appMode = useMapStore((state) => state.appMode)
  const [managerOpen, setManagerOpen] = useState(false)

  if (project === null || appMode === 'use') return null

  const activeNode =
    activeNodeId !== null
      ? (project.mapNodes.find((node) => node.id === activeNodeId) ?? null)
      : null
  const calibrated = activeNode !== null && isCalibratedMapNode(activeNode)

  const orderedTypes: ShelterType[] = [
    ...project.shelterTypes.filter((type) => type.builtIn && !type.hidden),
    ...project.shelterTypes.filter((type) => !type.builtIn && !type.hidden)
  ]

  return (
    <section className="sidebar-section type-palette" aria-label={he.palette.title}>
      <div className="sidebar-title-row">
        <h2 className="sidebar-title">{he.palette.title}</h2>
        <button type="button" className="link-button" onClick={() => setManagerOpen(true)}>
          {he.palette.manage}
        </button>
      </div>
      {!calibrated ? <p className="sidebar-hint">{he.palette.calibrateFirst}</p> : null}
      <div className="type-chip-list">
        {orderedTypes.map((type) => {
          const active = tool.kind === 'place-shelter' && tool.typeId === type.id
          return (
            <button
              key={type.id}
              type="button"
              className={`type-chip${active ? ' type-chip-active' : ''}`}
              disabled={!calibrated}
              onClick={() => setTool({ kind: 'place-shelter', typeId: type.id })}
            >
              <span
                className="type-chip-swatch"
                style={{ backgroundColor: type.color }}
                aria-hidden="true"
              />
              <FootprintThumbnail footprint={type.footprint} color={type.color} />
              <span className="type-chip-text">
                <span className="type-chip-name">{type.name}</span>
                <span className="type-chip-dims">{footprintDims(type.footprint)}</span>
              </span>
            </button>
          )
        })}
      </div>
      {managerOpen ? (
        <TypeManagerPanel open={managerOpen} onClose={() => setManagerOpen(false)} />
      ) : null}
    </section>
  )
}
