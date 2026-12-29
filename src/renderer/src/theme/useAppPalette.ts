import { useTheme } from '@mui/material/styles'
import { LIGHT_PALETTE, type AppPaletteCustom } from './tokens'

/**
 * Returns the active app custom palette tokens. Falls back to the light tokens
 * when rendered without the app ThemeProvider (e.g. isolated unit tests).
 */
export function useAppPalette(): AppPaletteCustom {
  const theme = useTheme()
  return (theme.palette as { custom?: AppPaletteCustom }).custom ?? LIGHT_PALETTE.custom
}
