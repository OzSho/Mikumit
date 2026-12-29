import { createTheme, type Theme } from '@mui/material/styles'
import { DARK_PALETTE, LIGHT_PALETTE, type AppPaletteTokens } from './theme/tokens'

function buildTheme(tokens: AppPaletteTokens): Theme {
  const { mode, ...palette } = tokens
  return createTheme({
    direction: 'rtl',
    palette: { mode, ...palette },
    shape: { borderRadius: 4 },
    spacing: 8,
    typography: {
      fontFamily: "'Heebo', 'Arial', sans-serif"
    }
  })
}

export const lightTheme: Theme = buildTheme(LIGHT_PALETTE)
export const darkTheme: Theme = buildTheme(DARK_PALETTE)
/** Default app theme (light) kept as the named `theme` export. */
export const theme: Theme = lightTheme
