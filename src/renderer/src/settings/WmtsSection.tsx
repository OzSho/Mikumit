import { useEffect, useMemo, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Snackbar from '@mui/material/Snackbar'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Minus,
  Plus
} from 'lucide-react'
import { validateMapSourceConfig, type MapSourceConfig } from '../../../shared/data/mapSourceSchema'
import {
  MAX_ZOOM,
  MIN_ZOOM,
  displayUrl,
  lonLatToTile,
  panCenter,
  tileUrl,
  type PanDirection
} from '../../../shared/map/wmts/tileMath'
import { he } from '../i18n/he'
import { WmtsPreview } from './WmtsPreview'

type TestStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; width: number; height: number }
  | { kind: 'error' }

type LoadedStatus =
  { key: string; kind: 'success'; width: number; height: number } | { key: string; kind: 'error' }

interface SnackbarState {
  severity: 'success' | 'error'
  message: string
}

const DEFAULT_LAT = '32.0853'
const DEFAULT_LNG = '34.7818'
const DEFAULT_ZOOM = '9'

function parseCoordinate(value: string, min: number, max: number): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null
  return parsed
}

function parseZoom(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  return parsed >= MIN_ZOOM && parsed <= MAX_ZOOM ? parsed : null
}

function formatCoordinate(value: number): string {
  return String(Number(value.toFixed(4)))
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function WmtsSection(): React.JSX.Element {
  const strings = he.settings.wmts
  const [serverUrl, setServerUrl] = useState('')
  const [layer, setLayer] = useState('')
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [latInput, setLatInput] = useState(DEFAULT_LAT)
  const [lngInput, setLngInput] = useState(DEFAULT_LNG)
  const [zoomInput, setZoomInput] = useState(DEFAULT_ZOOM)
  const [tested, setTested] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<LoadedStatus | null>(null)
  const [saving, setSaving] = useState(false)
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null)
  const [devError, setDevError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    window.shelterApi
      .readMapSource()
      .then((result) => {
        if (!active || result.config === null) return
        setServerUrl(result.config.serverUrl)
        setLayer(result.config.layer)
        setToken(result.config.token)
      })
      .catch((error: unknown) => {
        if (!active) return
        const message = describeError(error)
        console.error('[wmts] read failed:', message)
        setDevError(`${strings.readErrorDev}: ${message}`)
      })
    return () => {
      active = false
    }
  }, [strings.readErrorDev])

  const validation = useMemo(
    () => validateMapSourceConfig({ schemaVersion: 1, serverUrl, layer, token }),
    [serverUrl, layer, token]
  )
  const errors = validation.ok ? [] : validation.errors
  const config: MapSourceConfig | null = validation.ok ? validation.config : null

  const lat = parseCoordinate(latInput, -90, 90)
  const lng = parseCoordinate(lngInput, -180, 180)
  const zoom = parseZoom(zoomInput)
  const formValid = config !== null && lat !== null && lng !== null && zoom !== null

  const activeTile = useMemo(() => {
    if (!tested || config === null || lat === null || lng === null || zoom === null) return null
    const { x, y } = lonLatToTile(lat, lng, zoom)
    return {
      src: tileUrl(config, zoom, x, y),
      shown: displayUrl(config, zoom, x, y)
    }
  }, [tested, config, lat, lng, zoom])
  const previewSrc = activeTile?.src ?? null
  const tileKey = previewSrc === null ? null : `${attempt}:${previewSrc}`

  let status: TestStatus
  if (previewSrc === null || tileKey === null) {
    status = { kind: 'idle' }
  } else if (loaded !== null && loaded.key === tileKey) {
    status =
      loaded.kind === 'success'
        ? { kind: 'success', width: loaded.width, height: loaded.height }
        : { kind: 'error' }
  } else {
    status = { kind: 'loading' }
  }

  const invalidateTest = (): void => {
    setTested(false)
  }

  const handleTest = (): void => {
    if (!formValid) return
    setTested(true)
    setAttempt((value) => value + 1)
  }

  const handlePan = (direction: PanDirection): void => {
    if (lat === null || lng === null || zoom === null) return
    const next = panCenter(lat, lng, zoom, direction)
    setLatInput(formatCoordinate(next.lat))
    setLngInput(formatCoordinate(next.lon))
  }

  const stepZoom = (delta: number): void => {
    const base = zoom ?? Number(DEFAULT_ZOOM)
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, base + delta))
    setZoomInput(String(next))
  }

  const handleCopy = (): void => {
    if (previewSrc === null) return
    void navigator.clipboard.writeText(previewSrc).catch(() => undefined)
  }

  const handleSave = async (): Promise<void> => {
    if (config === null || saving) return
    setSaving(true)
    try {
      const result = await window.shelterApi.writeMapSource({ config })
      if (result.saved) {
        setSnackbar({ severity: 'success', message: strings.saved })
      } else {
        setSnackbar({
          severity: 'error',
          message:
            result.error === 'mapSource.invalidConfig' ? strings.invalidConfig : strings.saveError
        })
      }
    } catch {
      setSnackbar({ severity: 'error', message: strings.saveError })
    } finally {
      setSaving(false)
    }
  }

  let statusNode: React.JSX.Element
  if (status.kind === 'success') {
    statusNode = (
      <div className="wmts-status wmts-status-success">
        {strings.statusSuccess} · {status.width}×{status.height}
      </div>
    )
  } else if (status.kind === 'error') {
    statusNode = (
      <div className="wmts-status wmts-status-error">
        <div>{strings.statusError}</div>
        <div>{strings.statusErrorHint}</div>
      </div>
    )
  } else {
    statusNode = (
      <div className="wmts-status wmts-status-neutral">
        {status.kind === 'loading' ? strings.statusLoading : strings.statusIdle}
      </div>
    )
  }

  return (
    <section className="wmts-section" aria-label={strings.heading}>
      <Typography variant="h6" component="h2" className="wmts-heading">
        {strings.heading}
      </Typography>

      <TextField
        label={strings.serverUrl}
        value={serverUrl}
        onChange={(event) => {
          setServerUrl(event.target.value)
          invalidateTest()
        }}
        error={serverUrl.trim() !== '' && errors.includes('serverUrl.invalid')}
        helperText={
          serverUrl.trim() !== '' && errors.includes('serverUrl.invalid')
            ? strings.invalidServerUrl
            : undefined
        }
        size="small"
        fullWidth
        margin="dense"
        slotProps={{ htmlInput: { dir: 'ltr' } }}
      />
      <TextField
        label={strings.layer}
        value={layer}
        onChange={(event) => {
          setLayer(event.target.value)
          invalidateTest()
        }}
        error={layer.trim() !== '' && errors.includes('layer.empty')}
        helperText={
          layer.trim() !== '' && errors.includes('layer.empty') ? strings.invalidLayer : undefined
        }
        size="small"
        fullWidth
        margin="dense"
        slotProps={{ htmlInput: { dir: 'ltr' } }}
      />
      <div className="wmts-token-row">
        <TextField
          label={strings.token}
          type={showToken ? 'text' : 'password'}
          value={token}
          onChange={(event) => {
            setToken(event.target.value)
            invalidateTest()
          }}
          error={token !== '' && errors.includes('token.empty')}
          helperText={
            token !== '' && errors.includes('token.empty') ? strings.invalidToken : undefined
          }
          size="small"
          fullWidth
          margin="dense"
          slotProps={{ htmlInput: { dir: 'ltr' } }}
        />
        <IconButton
          size="small"
          aria-label={showToken ? strings.hideToken : strings.showToken}
          title={showToken ? strings.hideToken : strings.showToken}
          onClick={() => setShowToken((value) => !value)}
        >
          {showToken ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </IconButton>
      </div>
      <Typography variant="caption" component="p" className="wmts-token-warning">
        {strings.tokenWarning}
      </Typography>

      <div className="wmts-coordinates">
        <TextField
          label={strings.lat}
          value={latInput}
          onChange={(event) => setLatInput(event.target.value)}
          error={latInput.trim() !== '' && lat === null}
          helperText={latInput.trim() !== '' && lat === null ? strings.invalidLat : undefined}
          size="small"
          margin="dense"
          slotProps={{ htmlInput: { dir: 'ltr' } }}
        />
        <TextField
          label={strings.lng}
          value={lngInput}
          onChange={(event) => setLngInput(event.target.value)}
          error={lngInput.trim() !== '' && lng === null}
          helperText={lngInput.trim() !== '' && lng === null ? strings.invalidLng : undefined}
          size="small"
          margin="dense"
          slotProps={{ htmlInput: { dir: 'ltr' } }}
        />
        <TextField
          label={strings.zoom}
          value={zoomInput}
          onChange={(event) => setZoomInput(event.target.value)}
          error={zoomInput.trim() !== '' && zoom === null}
          helperText={zoomInput.trim() !== '' && zoom === null ? strings.invalidZoom : undefined}
          size="small"
          margin="dense"
          slotProps={{ htmlInput: { dir: 'ltr' } }}
        />
      </div>

      <div className="wmts-controls">
        <Button variant="contained" size="small" disabled={!formValid} onClick={handleTest}>
          {strings.test}
        </Button>
        <IconButton
          size="small"
          aria-label={strings.zoomOut}
          title={strings.zoomOut}
          disabled={zoom === null}
          onClick={() => stepZoom(-1)}
        >
          <Minus size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={strings.zoomIn}
          title={strings.zoomIn}
          disabled={zoom === null}
          onClick={() => stepZoom(1)}
        >
          <Plus size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={strings.panNorth}
          title={strings.panNorth}
          disabled={zoom === null || lat === null || lng === null}
          onClick={() => handlePan('n')}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={strings.panSouth}
          title={strings.panSouth}
          disabled={zoom === null || lat === null || lng === null}
          onClick={() => handlePan('s')}
        >
          <ArrowDown size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={strings.panEast}
          title={strings.panEast}
          disabled={zoom === null || lat === null || lng === null}
          onClick={() => handlePan('e')}
        >
          <ArrowRight size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={strings.panWest}
          title={strings.panWest}
          disabled={zoom === null || lat === null || lng === null}
          onClick={() => handlePan('w')}
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </IconButton>
      </div>

      <WmtsPreview
        src={previewSrc}
        attempt={attempt}
        alt={strings.previewAlt}
        placeholder={strings.previewEmpty}
        onLoad={(width, height) => {
          if (tileKey !== null) setLoaded({ key: tileKey, kind: 'success', width, height })
        }}
        onError={() => {
          if (tileKey !== null) setLoaded({ key: tileKey, kind: 'error' })
        }}
      />
      {statusNode}

      <div className="wmts-url-row">
        <TextField
          label={strings.urlLabel}
          value={activeTile?.shown ?? ''}
          size="small"
          fullWidth
          margin="dense"
          slotProps={{ htmlInput: { readOnly: true, dir: 'ltr' } }}
        />
        <Button
          variant="outlined"
          size="small"
          disabled={previewSrc === null}
          onClick={handleCopy}
          startIcon={<Copy size={16} aria-hidden="true" />}
        >
          {strings.copyUrl}
        </Button>
      </div>

      {import.meta.env.DEV && devError !== null ? (
        <div className="wmts-dev-error" dir="ltr">
          {devError}
        </div>
      ) : null}

      <div className="wmts-actions">
        <Button
          variant="contained"
          size="small"
          disabled={!formValid || saving}
          onClick={() => {
            void handleSave()
          }}
        >
          {strings.save}
        </Button>
      </div>

      {snackbar !== null ? (
        <Snackbar
          open
          autoHideDuration={6000}
          onClose={() => setSnackbar(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity={snackbar.severity} onClose={() => setSnackbar(null)}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      ) : null}
    </section>
  )
}
