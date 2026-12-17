import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { he } from '../i18n/he'

export interface ImportErrorDialogProps {
  title: string
  errors: string[]
  onClose: () => void
}

export function ImportErrorDialog({
  title,
  errors,
  onClose
}: ImportErrorDialogProps): React.JSX.Element {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-label={title}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {errors.map((error, index) => (
          <Alert key={`${index}:${error}`} severity="error" sx={{ mb: 1 }}>
            {error}
          </Alert>
        ))}
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          {he.import.close}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
