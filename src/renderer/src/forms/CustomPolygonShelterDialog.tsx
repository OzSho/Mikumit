import { useEffect, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { he } from '../i18n/he'
import { formatDecimal } from '../panels/format'
import { Bdi } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { isPositiveInteger, parseFiniteNumber } from './validation'

export interface CustomPolygonShelterDialogProps {
  open: boolean
  areaM2: number
  derivedCapacity: number
  onConfirm: (capacityPeople: number) => void
  onCancel: () => void
}

export function CustomPolygonShelterDialog({
  open,
  areaM2,
  derivedCapacity,
  onConfirm,
  onCancel
}: CustomPolygonShelterDialogProps): React.JSX.Element {
  const [capacity, setCapacity] = useState(() => String(derivedCapacity))
  const capacityInputRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    if (open) capacityInputRef.current?.focus()
  }, [open])
  const capacityNum = parseFiniteNumber(capacity)
  const valid = isPositiveInteger(capacityNum) && capacityNum >= 1 && capacityNum <= derivedCapacity
  const capacityError = valid
    ? undefined
    : formatBidiTemplate(he.map.customPolygon.invalidCapacity, { max: derivedCapacity })

  return (
    <Dialog open={open} onClose={onCancel} dir="rtl" fullWidth maxWidth="xs">
      <DialogTitle>{he.map.customPolygon.title}</DialogTitle>
      <DialogContent>
        <p className="form-hint">
          {`${he.map.customPolygon.area}: `}
          <Bdi>{formatDecimal(areaM2, 2)}</Bdi> {he.units.squareMeters}
        </p>
        <p className="form-hint">
          {`${he.map.customPolygon.derivedCapacity}: `}
          <Bdi>{derivedCapacity}</Bdi>
        </p>
        <TextField
          inputRef={capacityInputRef}
          type="number"
          label={he.map.customPolygon.capacity}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          error={capacityError !== undefined}
          size="small"
          fullWidth
          margin="dense"
        />
        {capacityError !== undefined ? (
          <Alert severity="error" className="form-alert">
            {capacityError}
          </Alert>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{he.forms.common.cancel}</Button>
        <Button
          variant="contained"
          disabled={!valid}
          onClick={() => {
            if (isPositiveInteger(capacityNum)) onConfirm(capacityNum)
          }}
        >
          {he.map.customPolygon.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
