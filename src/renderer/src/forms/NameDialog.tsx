import { useEffect, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'

export interface NameDialogProps {
  open: boolean
  title: string
  label: string
  initialValue: string
  requiredMessage: string
  saveLabel: string
  cancelLabel: string
  onSave: (value: string) => void
  onCancel: () => void
}

export function NameDialog({
  open,
  title,
  label,
  initialValue,
  requiredMessage,
  saveLabel,
  cancelLabel,
  onSave,
  onCancel
}: NameDialogProps): React.JSX.Element {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])
  const trimmed = value.trim()
  const valid = trimmed !== ''

  return (
    <Dialog open={open} onClose={onCancel} dir="rtl" fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <TextField
          inputRef={inputRef}
          label={label}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          error={!valid}
          helperText={!valid ? requiredMessage : undefined}
          size="small"
          fullWidth
          margin="dense"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button
          variant="contained"
          disabled={!valid}
          onClick={() => {
            if (valid) onSave(trimmed)
          }}
        >
          {saveLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
