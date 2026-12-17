import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { he } from '../i18n/he'
import { formatDecimal } from '../panels/format'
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
  const capacityNum = parseFiniteNumber(capacity)
  const valid =
    isPositiveInteger(capacityNum) &&
    capacityNum >= 1 &&
    capacityNum <= derivedCapacity
  const capacityError = valid
    ? undefined
    : he.map.customPolygon.invalidCapacity.replace('{max}', String(derivedCapacity))

  return (
    <Dialog open={open} onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>{he.map.customPolygon.title}</DialogTitle>
      <DialogContent>
        <p className="form-hint">
          {`${he.map.customPolygon.area}: ${formatDecimal(areaM2, 2)} ${he.units.squareMeters}`}
        </p>
        <p className="form-hint">
          {`${he.map.customPolygon.derivedCapacity}: ${derivedCapacity}`}
        </p>
        <TextField
          autoFocus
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
