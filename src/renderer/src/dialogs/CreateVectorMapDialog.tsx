import { useEffect, useMemo, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { PackListEntry } from '../../../shared/data/vectorPacksTypes'
import { isValidBounds, type VectorBounds } from '../../../shared/map/vector/geoFrame'
import { bboxSizeMeters } from '../../../shared/map/vector/geoFrame'
import {
  bboxExtendsOutsidePack,
  boundsFromDrag,
  formatCoordinate6,
  parseCoordinate6,
  roundedBounds,
  type LatLonPoint
} from '../../../shared/map/vector/bboxSelection'
import { buildProtomapsStyle } from '../../../shared/map/vector/protomapsStyle'
import { fitVectorPane, viewportToMapLibre } from '../../../shared/map/vector/viewportBridge'
import { he } from '../i18n/he'
import { BidiTemplate } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { AttributionCorner } from '../map/AttributionCorner'
import { createRootVectorMapNode, defaultVectorNodeName } from '../map/mapNodeFactory'
import { ensureVectorProtocol } from '../map/vectorProtocol'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

const PREVIEW_WIDTH = 400
const PREVIEW_HEIGHT = 300
const PREVIEW_PADDING = 16
const DEFAULT_BOUNDS: VectorBounds = {
  north: 32.09,
  south: 32.08,
  east: 34.79,
  west: 34.77
}
const DEFAULT_CENTER: [number, number] = [34.7818, 32.0853]
const DEFAULT_ZOOM = 9
const MAX_AREA_METERS = 10000

interface FieldValues {
  north: string
  south: string
  east: string
  west: string
}

interface DragRect {
  startX: number
  startY: number
  currentX: number
  currentY: number
}

function fieldsFromBounds(bounds: VectorBounds): FieldValues {
  return {
    north: formatCoordinate6(bounds.north),
    south: formatCoordinate6(bounds.south),
    east: formatCoordinate6(bounds.east),
    west: formatCoordinate6(bounds.west)
  }
}

function boundsForPack(pack: PackListEntry): VectorBounds {
  return pack.header.bounds ?? DEFAULT_BOUNDS
}

function parseFields(fields: FieldValues): {
  bounds: VectorBounds | null
  errors: Partial<Record<keyof FieldValues, 'invalid' | 'ordering'>>
  parsedOk: boolean
} {
  const errors: Partial<Record<keyof FieldValues, 'invalid' | 'ordering'>> = {}
  const values: Partial<Record<keyof FieldValues, number>> = {}
  for (const key of ['north', 'south', 'east', 'west'] as const) {
    const parsed = parseCoordinate6(fields[key])
    if (parsed === null) {
      errors[key] = 'invalid'
    } else {
      values[key] = parsed
    }
  }
  if (Object.keys(errors).length > 0) {
    return { bounds: null, errors, parsedOk: false }
  }
  const bounds: VectorBounds = {
    north: values.north as number,
    south: values.south as number,
    east: values.east as number,
    west: values.west as number
  }
  if (!isValidBounds(bounds)) {
    errors.north = 'ordering'
    errors.east = 'ordering'
    return { bounds: null, errors, parsedOk: false }
  }
  return { bounds, errors, parsedOk: true }
}

function describePackError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const strings = he.map.vectorMap
  if (message.includes('packs.unsupportedTileType')) return strings.invalidPackType
  if (message.includes('packs.invalidPack')) return strings.invalidPack
  if (message.includes('packs.invalidExtension')) return strings.invalidPack
  return formatBidiTemplate(strings.importError, { message })
}

export interface CreateVectorMapDialogProps {
  open: boolean
  onClose: () => void
}

export function CreateVectorMapDialog({
  open,
  onClose
}: CreateVectorMapDialogProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const strings = he.map.vectorMap
  const [packs, setPacks] = useState<PackListEntry[] | null>(null)
  const [selectedPackId, setSelectedPackId] = useState('')
  const [fields, setFields] = useState<FieldValues>(() => fieldsFromBounds(DEFAULT_BOUNDS))
  const [name, setName] = useState(() =>
    project !== null ? defaultVectorNodeName(0, project.mapNodes) : ''
  )
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragRect, setDragRect] = useState<DragRect | null>(null)
  const previewContainerRef = useRef<HTMLDivElement | null>(null)
  const previewMapRef = useRef<MapLibreMap | null>(null)

  const selectedPack = useMemo(
    () => packs?.find((pack) => pack.packId === selectedPackId) ?? null,
    [packs, selectedPackId]
  )
  const parsedFields = useMemo(() => parseFields(fields), [fields])
  const bounds = parsedFields.bounds
  const sizeMeters = bounds !== null ? bboxSizeMeters(bounds) : null
  const tooLarge =
    sizeMeters !== null &&
    (sizeMeters.width > MAX_AREA_METERS || sizeMeters.height > MAX_AREA_METERS)
  const outsidePack =
    bounds !== null && selectedPack !== null
      ? bboxExtendsOutsidePack(bounds, selectedPack.header.bounds)
      : false

  const selectPack = (pack: PackListEntry): void => {
    setSelectedPackId(pack.packId)
    setFields(fieldsFromBounds(boundsForPack(pack)))
    setDragRect(null)
  }

  useEffect(() => {
    let active = true
    window.shelterApi
      .listPacks()
      .then((result) => {
        if (!active) return
        setPacks(result.packs)
        if (result.packs.length > 0) {
          const first = result.packs[0]
          setSelectedPackId(first.packId)
          setFields(fieldsFromBounds(boundsForPack(first)))
        }
      })
      .catch((reason: unknown) => {
        if (!active) return
        setPacks([])
        setError(describePackError(reason))
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const container = previewContainerRef.current
    if (container === null || selectedPack === null) return
    let cancelled = false
    let map: MapLibreMap | null = null
    const init = async (): Promise<void> => {
      await ensureVectorProtocol()
      await import('maplibre-gl/dist/maplibre-gl.css')
      const maplibre = await import('maplibre-gl')
      if (cancelled || previewContainerRef.current !== container) return
      const packBounds = selectedPack.header.bounds
      let center: [number, number] = DEFAULT_CENTER
      let zoom = DEFAULT_ZOOM
      if (packBounds !== null) {
        const fit = fitVectorPane(packBounds, PREVIEW_WIDTH, PREVIEW_HEIGHT, PREVIEW_PADDING)
        const view = viewportToMapLibre(
          fit.tx,
          fit.ty,
          fit.scale,
          packBounds,
          PREVIEW_WIDTH,
          PREVIEW_HEIGHT
        )
        center = view.center
        zoom = view.zoom
      }
      map = new maplibre.Map({
        container,
        style: buildProtomapsStyle({
          packId: selectedPack.packId,
          header: selectedPack.header,
          fallbackBounds: packBounds ?? DEFAULT_BOUNDS
        }),
        center,
        zoom,
        attributionControl: false,
        interactive: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        doubleClickZoom: false,
        maxPitch: 0,
        renderWorldCopies: false
      })
      previewMapRef.current = map
    }
    void init().catch((reason: unknown) => {
      if (!cancelled) setError(describePackError(reason))
    })
    return () => {
      cancelled = true
      if (map !== null) {
        map.remove()
        if (previewMapRef.current === map) previewMapRef.current = null
      }
    }
  }, [selectedPack])

  const handleImport = async (): Promise<void> => {
    if (importing) return
    setImporting(true)
    setError(null)
    try {
      const result = await window.shelterApi.pickAndImportPack()
      if (result === null) return
      const listed = await window.shelterApi.listPacks()
      setPacks(listed.packs)
      const imported = listed.packs.find((pack) => pack.packId === result.packId)
      if (imported !== undefined) {
        selectPack(imported)
      }
    } catch (reason) {
      setError(describePackError(reason))
    } finally {
      setImporting(false)
    }
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (selectedPack === null) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setDragRect({ startX: x, startY: y, currentX: x, currentY: y })
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (dragRect === null) return
    const rect = event.currentTarget.getBoundingClientRect()
    setDragRect({
      ...dragRect,
      currentX: event.clientX - rect.left,
      currentY: event.clientY - rect.top
    })
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    const endX = event.clientX - rect.left
    const endY = event.clientY - rect.top
    const startX = dragRect?.startX ?? endX
    const startY = dragRect?.startY ?? endY
    setDragRect(null)
    const map = previewMapRef.current
    if (map === null) return
    if (Math.abs(endX - startX) < 4 || Math.abs(endY - startY) < 4) return
    const start = map.unproject([startX, startY])
    const end = map.unproject([endX, endY])
    const startPoint: LatLonPoint = { lon: start.lng, lat: start.lat }
    const endPoint: LatLonPoint = { lon: end.lng, lat: end.lat }
    const next = boundsFromDrag(startPoint, endPoint)
    if (next !== null) {
      setFields(fieldsFromBounds(roundedBounds(next)))
    }
  }

  const handleFieldChange = (key: keyof FieldValues, value: string): void => {
    setFields((previous) => ({ ...previous, [key]: value }))
  }

  const handleConfirm = (): void => {
    if (project === null || selectedPack === null || bounds === null) return
    const trimmed = name.trim()
    if (trimmed === '') return
    const node = createRootVectorMapNode({
      name: trimmed,
      packId: selectedPack.packId,
      bounds: roundedBounds(bounds)
    })
    useProjectStore.getState().replaceProject((current) => ({
      ...current,
      mapNodes: [...current.mapNodes, node],
      activeMapNodeId: node.id
    }))
    useMapStore.getState().setActiveNode(node.id)
    onClose()
  }

  if (!open) return null

  const invalidFieldText = strings.invalidCoordinate
  const orderingError =
    parsedFields.errors.north === 'ordering' || parsedFields.errors.east === 'ordering'
  const canConfirm =
    selectedPack !== null && bounds !== null && name.trim() !== '' && !importing && !orderingError

  return (
    <Dialog open={open} onClose={onClose} dir="rtl" fullWidth maxWidth="md">
      <DialogTitle>{strings.title}</DialogTitle>
      <DialogContent dividers>
        {packs !== null && packs.length === 0 ? (
          <Alert severity="info" sx={{ mb: 1 }}>
            {strings.noPacks}
          </Alert>
        ) : null}
        <div className="vector-dialog-pack-row">
          <TextField
            select
            label={strings.packLabel}
            value={selectedPackId}
            onChange={(event) => {
              const next = packs?.find((pack) => pack.packId === event.target.value)
              if (next !== undefined) selectPack(next)
            }}
            size="small"
            fullWidth
            margin="dense"
            disabled={packs === null || packs.length === 0}
          >
            {(packs ?? []).map((pack) => (
              <MenuItem key={pack.packId} value={pack.packId}>
                {pack.fileName}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            size="small"
            disabled={importing}
            onClick={() => {
              void handleImport()
            }}
          >
            {strings.importPack}
          </Button>
        </div>
        {error !== null ? (
          <Alert severity="error" sx={{ mb: 1 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        ) : null}

        {selectedPack !== null ? (
          <>
            <p className="vector-dialog-hint">{strings.dragHint}</p>
            <div
              className="vector-dialog-preview"
              style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT }}
            >
              <div
                className="vector-preview-map"
                ref={previewContainerRef}
                aria-label={strings.previewAlt}
              />
              <div
                className="vector-preview-overlay"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
              >
                {dragRect !== null ? (
                  <div
                    className="vector-preview-selection"
                    style={{
                      // Physical pointer coordinates relative to the preview box.
                      left: Math.min(dragRect.startX, dragRect.currentX),
                      top: Math.min(dragRect.startY, dragRect.currentY),
                      width: Math.abs(dragRect.currentX - dragRect.startX),
                      height: Math.abs(dragRect.currentY - dragRect.startY)
                    }}
                  />
                ) : null}
              </div>
              <AttributionCorner />
            </div>

            <div className="vector-dialog-fields">
              {(['north', 'south', 'east', 'west'] as const).map((key) => (
                <TextField
                  key={key}
                  label={strings[key]}
                  value={fields[key]}
                  onChange={(event) => handleFieldChange(key, event.target.value)}
                  error={parsedFields.errors[key] !== undefined}
                  helperText={
                    parsedFields.errors[key] === 'invalid'
                      ? invalidFieldText
                      : parsedFields.errors[key] === 'ordering'
                        ? strings.invalidBounds
                        : undefined
                  }
                  size="small"
                  margin="dense"
                  slotProps={{ htmlInput: { dir: 'ltr' } }}
                />
              ))}
            </div>

            {sizeMeters !== null ? (
              <p className="vector-dialog-size">
                <BidiTemplate
                  template={strings.sizeLabel}
                  values={{
                    width: sizeMeters.width.toFixed(1),
                    height: sizeMeters.height.toFixed(1)
                  }}
                />
              </p>
            ) : null}
            {tooLarge ? <Alert severity="warning">{strings.sizeWarning}</Alert> : null}
            {outsidePack ? (
              <Alert severity="warning" sx={{ mt: 1 }}>
                {strings.outsidePackWarning}
              </Alert>
            ) : null}

            <TextField
              label={strings.nameLabel}
              value={name}
              onChange={(event) => setName(event.target.value)}
              size="small"
              fullWidth
              margin="dense"
            />
          </>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{strings.cancel}</Button>
        <Button variant="contained" disabled={!canConfirm} onClick={handleConfirm}>
          {strings.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
