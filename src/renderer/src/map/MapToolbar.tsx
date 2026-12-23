import type { MapNode } from '../../../shared/domain/types'
import { Glasses, Pencil } from 'lucide-react'
import { isCalibratedMapNode } from '../../../shared/map/aggregation'
import { he } from '../i18n/he'
import { useMapStore, type Tool } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

export interface MapToolbarProps {
  node: MapNode
  tool: Tool
  onSelectTool: (tool: Tool) => void
  onFit: () => void
  pendingChildHint?: string
  childDragHint?: string
}

export function MapToolbar({
  node,
  tool,
  onSelectTool,
  onFit,
  pendingChildHint,
  childDragHint
}: MapToolbarProps): React.JSX.Element {
  const calibrated = isCalibratedMapNode(node)
  const isVector = node.vector !== undefined
  const appMode = useMapStore((state) => state.appMode)
  const setAppMode = useMapStore((state) => state.setAppMode)
  const isEdit = appMode === 'edit'
  const canUndo = useProjectStore((state) => state.past.length > 0)
  const canRedo = useProjectStore((state) => state.future.length > 0)
  const undo = useProjectStore((state) => state.undo)
  const redo = useProjectStore((state) => state.redo)

  return (
    <div className="map-toolbar">
      <div className="map-toolbar-heading">
        <button
          type="button"
          className="map-mode-toggle"
          aria-label={isEdit ? he.modes.editMode : he.modes.viewMode}
          onClick={() => setAppMode(isEdit ? 'use' : 'edit')}
        >
          {isEdit ? (
            <Pencil size={16} aria-hidden="true" />
          ) : (
            <Glasses size={16} aria-hidden="true" />
          )}
          <span>{isEdit ? he.modes.editMode : he.modes.viewMode}</span>
        </button>
        <span className="map-toolbar-title">{node.name}</span>
        <span className="map-toolbar-kind">{he.map.kind[node.kind]}</span>
      </div>
      <button
        type="button"
        className={`map-button${tool.kind === 'pan' ? ' map-button-active' : ''}`}
        onClick={() => onSelectTool({ kind: 'pan' })}
      >
        {he.map.tools.pan}
      </button>
      <button
        type="button"
        className={`map-button${tool.kind === 'measure' ? ' map-button-active' : ''}`}
        onClick={() => onSelectTool({ kind: 'measure' })}
      >
        {he.map.tools.measure}
      </button>
      {isEdit ? (
        <>
          {!isVector ? (
            <button
              type="button"
              className={`map-button${tool.kind === 'calibrate' ? ' map-button-active' : ''}`}
              onClick={() => onSelectTool({ kind: 'calibrate' })}
            >
              {he.map.tools.calibrate}
            </button>
          ) : null}
          <button
            type="button"
            className={`map-button${tool.kind === 'draw-zone' ? ' map-button-active' : ''}`}
            disabled={!calibrated}
            title={!calibrated ? he.map.placement.calibrateFirst : undefined}
            onClick={() => onSelectTool({ kind: 'draw-zone' })}
          >
            {he.map.tools.drawZone}
          </button>
        </>
      ) : null}
      <button type="button" className="map-button" onClick={onFit}>
        {he.common.fit}
      </button>
      {isEdit ? (
        <>
          <button type="button" className="map-button" disabled={!canUndo} onClick={undo}>
            {he.common.undo}
          </button>
          <button type="button" className="map-button" disabled={!canRedo} onClick={redo}>
            {he.common.redo}
          </button>
        </>
      ) : null}
      <span className="map-toolbar-status">
        {calibrated ? he.map.calibrated : he.map.uncalibrated}
      </span>
      {isEdit && tool.kind === 'calibrate' ? (
        <span className="map-toolbar-hint">{he.map.calibration.hint}</span>
      ) : null}
      {tool.kind === 'measure' && !calibrated ? (
        <span className="map-toolbar-hint">{he.map.measure.calibrateFirst}</span>
      ) : null}
      {isEdit && tool.kind === 'place-shelter' ? (
        <span className="map-toolbar-hint">{he.map.placement.hint}</span>
      ) : null}
      {isEdit && tool.kind === 'draw-zone' ? (
        <span className="map-toolbar-hint">{he.map.placement.zoneHint}</span>
      ) : null}
      {isEdit && tool.kind === 'draw-shelter-polygon' ? (
        <span className="map-toolbar-hint">{he.map.customPolygon.hint}</span>
      ) : null}
      {pendingChildHint !== undefined ? (
        <span className="map-toolbar-hint">{pendingChildHint}</span>
      ) : null}
      {childDragHint !== undefined ? (
        <span className="map-toolbar-hint">{childDragHint}</span>
      ) : null}
    </div>
  )
}
