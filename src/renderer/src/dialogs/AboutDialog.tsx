import { REPO_URL, RELEASES_LATEST_URL, repoBlobUrl } from '../../../shared/repoLinks'
import { OSM_COPYRIGHT_URL } from '../../../shared/attribution'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { he } from '../i18n/he'
import { useThemeStore } from '../theme/themeStore'
import { BidiTemplate } from '../ui/Bdi'

export interface AboutDialogProps {
  open: boolean
  version: string
  onClose: () => void
}

const LICENSE_PATH = 'LICENSE'
const NOTICES_PATH = 'THIRD_PARTY_NOTICES.md'
const ODBL_PATH = 'LICENSES/ODbL-1.0.txt'

function ExternalButton({ href, label }: { href: string; label: string }): React.JSX.Element {
  return (
    <Button
      component="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      variant="outlined"
      size="small"
    >
      {label}
    </Button>
  )
}

export function AboutDialog({ open, version, onClose }: AboutDialogProps): React.JSX.Element {
  const resolvedTheme = useThemeStore((state) => state.resolved)
  const logoSrc = resolvedTheme === 'dark' ? './logo-dark.png' : './logo-light.png'

  return (
    <Dialog open={open} onClose={onClose} dir="rtl" fullWidth maxWidth="sm">
      <DialogTitle>{he.about.title}</DialogTitle>
      <DialogContent dividers>
        <img
          src={logoSrc}
          alt={he.about.logoAlt}
          style={{
            display: 'block',
            width: 280,
            maxWidth: '100%',
            height: 'auto',
            margin: '0 auto 16px'
          }}
        />
        <Typography variant="h6">{he.app.title}</Typography>
        <Typography variant="body2" gutterBottom>
          <BidiTemplate template={he.about.versionLine} values={{ version }} />
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.codeLicense}
        </Typography>
        <ExternalButton href={REPO_URL} label={he.about.repoLink} />
        <ExternalButton href={repoBlobUrl(LICENSE_PATH)} label={LICENSE_PATH} />

        <Typography variant="subtitle1" sx={{ mt: 2 }}>
          {he.about.mapSectionTitle}
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.mapOsm}
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.mapOwnership}
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.mapProtomaps}
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.mapNaturalEarth}
        </Typography>
        <Typography variant="body2" gutterBottom>
          {he.about.mapPackAvailable}
        </Typography>
        <ExternalButton href={OSM_COPYRIGHT_URL} label={he.about.mapLicenseLink} />
        <ExternalButton href={repoBlobUrl(ODBL_PATH)} label={ODBL_PATH} />
        <ExternalButton href={RELEASES_LATEST_URL} label={he.about.downloadIsraelMap} />

        <Typography variant="subtitle1" sx={{ mt: 2 }}>
          {he.about.librariesSectionTitle}
        </Typography>
        {he.about.libraries.map((line) => (
          <Typography key={line} variant="body2">
            {line}
          </Typography>
        ))}
        <Typography variant="body2" gutterBottom sx={{ mt: 1 }}>
          {he.about.librariesFull}
        </Typography>
        <ExternalButton href={repoBlobUrl(NOTICES_PATH)} label={NOTICES_PATH} />

        <Typography variant="subtitle1" sx={{ mt: 2 }}>
          {he.about.userDataSectionTitle}
        </Typography>
        <Typography variant="body2">{he.about.userData}</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{he.about.close}</Button>
      </DialogActions>
    </Dialog>
  )
}
