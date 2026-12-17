import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { he } from '../i18n/he'
import { WmtsSection } from './WmtsSection'

export interface SettingsDialogProps {
  open: boolean
  onClose: () => void
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{he.settings.title}</DialogTitle>
      <DialogContent dividers>{open ? <WmtsSection /> : null}</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{he.settings.wmts.close}</Button>
      </DialogActions>
    </Dialog>
  )
}
