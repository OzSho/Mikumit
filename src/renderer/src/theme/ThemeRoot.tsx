import { useEffect, useLayoutEffect, type ReactNode } from 'react'
import { CacheProvider } from '@emotion/react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { rtlCache } from '../rtlCache'
import { darkTheme, lightTheme } from '../theme'
import { applyThemeCssVars } from './applyCssVars'
import { useThemeStore } from './themeStore'

export function ThemeRoot({ children }: { children: ReactNode }): React.JSX.Element {
  const resolved = useThemeStore((state) => state.resolved)
  const setSystemPrefersDark = useThemeStore((state) => state.setSystemPrefersDark)
  const activeTheme = resolved === 'dark' ? darkTheme : lightTheme

  useLayoutEffect(() => {
    applyThemeCssVars(activeTheme)
    if (typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = resolved
      document.documentElement.dataset.theme = resolved
    }
  }, [activeTheme, resolved])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    setSystemPrefersDark(media.matches === true)
    const handleChange = (event: MediaQueryListEvent): void => {
      setSystemPrefersDark(event.matches)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [setSystemPrefersDark])

  return (
    <CacheProvider value={rtlCache}>
      <ThemeProvider theme={activeTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  )
}
