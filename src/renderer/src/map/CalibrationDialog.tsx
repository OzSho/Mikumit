import { useEffect, useRef, useState } from 'react'
import { distance } from '../../../shared/domain/geometry'
import type { Point2D } from '../../../shared/domain/types'
import { buildCalibrationPreview, parseCalibrationMeters } from '../../../shared/map/calibration'
import { he } from '../i18n/he'
import { useModalFocus } from '../ui/useModalFocus'

export interface CalibrationDialogProps {
  pointA: Point2D
  pointB: Point2D
  onConfirm: (pixelsPerMeter: number) => void
  onCancel: () => void
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

export function CalibrationDialog({
  pointA,
  pointB,
  onConfirm,
  onCancel
}: CalibrationDialogProps): React.JSX.Element {
  const [rawMeters, setRawMeters] = useState('')
  const metersInputRef = useRef<HTMLInputElement | null>(null)
  const dialogRef = useModalFocus<HTMLDivElement>()

  useEffect(() => {
    metersInputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  const pixelDistance = distance(pointA, pointB)
  const meters = parseCalibrationMeters(rawMeters)
  const preview = meters !== null ? buildCalibrationPreview(pointA, pointB, meters) : null

  let validationError: string | null = null
  if (pixelDistance <= 0) {
    validationError = he.map.calibration.zeroPixelDistance
  } else if (rawMeters.trim() !== '' && preview === null) {
    validationError = he.map.calibration.invalidMeters
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (preview === null) return
    onConfirm(preview.pixelsPerMeter)
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="calibration-dialog-title"
        tabIndex={-1}
      >
        <h2 id="calibration-dialog-title">{he.map.calibration.title}</h2>
        <form onSubmit={handleSubmit}>
          <div className="modal-field">
            <label htmlFor="calibration-meters">{he.map.calibration.realMetersLabel}</label>
            <div className="calibration-input-row">
              <input
                id="calibration-meters"
                type="number"
                min={0.01}
                step="any"
                inputMode="decimal"
                value={rawMeters}
                onChange={(event) => setRawMeters(event.target.value)}
                ref={metersInputRef}
              />
              <span>{he.map.calibration.meterSuffix}</span>
            </div>
          </div>

          {validationError !== null ? <p className="modal-error">{validationError}</p> : null}

          <div className="calibration-preview">
            <span>{he.map.calibration.previewLabel}: </span>
            {preview !== null ? (
              <bdi dir="ltr">
                {`${formatNumber(preview.pixelDistance)} px = ${formatNumber(preview.meters)} m → ${formatNumber(preview.mmPerPixel)} mm/px`}
              </bdi>
            ) : (
              <span>—</span>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="map-button" onClick={onCancel}>
              {he.map.calibration.cancel}
            </button>
            <button
              type="submit"
              className="map-button map-button-primary"
              disabled={preview === null}
            >
              {he.map.calibration.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
