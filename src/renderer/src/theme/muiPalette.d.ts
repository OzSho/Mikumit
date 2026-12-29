import type { AppPaletteCustom } from './tokens'

declare module '@mui/material/styles' {
  interface Palette {
    custom: AppPaletteCustom
  }
  interface PaletteOptions {
    custom?: AppPaletteCustom
  }
}
