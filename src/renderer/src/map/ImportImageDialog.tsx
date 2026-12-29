import { useEffect, useRef, useState } from 'react'
import type { PickImageResult } from '../../../shared/data/mapsApi'
import { he } from '../i18n/he'
import { useModalFocus } from '../ui/useModalFocus'

export interface ImportImageDialogProps {
  pick: PickImageResult
  defaultName: string
  title: string
  onConfirm: (name: string) => void
  onCancel: () => void
  busy?: boolean
  error?: string | null
}

export function ImportImageDialog({
  pick,
  defaultName,
  title,
  onConfirm,
  onCancel,
  busy = false,
  error = null
}: ImportImageDialogProps): React.JSX.Element {
  const [name, setName] = useState(defaultName)
  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const dialogRef = useModalFocus<HTMLDivElement>()

  useEffect(() => {
    nameInputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || busy) return
      event.preventDefault()
      onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [busy, onCancel])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (busy) return
    const trimmed = name.trim()
    onConfirm(trimmed === '' ? defaultName : trimmed)
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-image-dialog-title"
        tabIndex={-1}
      >
        <h2 id="import-image-dialog-title">{title}</h2>
        <form onSubmit={handleSubmit}>
          <div className="import-preview-wrap">
            <img
              className="import-preview"
              src={pick.previewDataUrl}
              alt={he.map.importImage.previewAlt}
            />
          </div>
          <div className="import-dimensions">
            <span>{he.map.importImage.dimensionsLabel}: </span>
            <bdi dir="ltr">{`${pick.widthPx} × ${pick.heightPx} px`}</bdi>
          </div>
          <div className="modal-field">
            <label htmlFor="import-image-name">{he.map.importImage.nameLabel}</label>
            <input
              id="import-image-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
              ref={nameInputRef}
            />
          </div>
          {error !== null ? <p className="modal-error">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="map-button" onClick={onCancel} disabled={busy}>
              {he.map.importImage.cancel}
            </button>
            <button type="submit" className="map-button map-button-primary" disabled={busy}>
              {he.map.importImage.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
