import '@fontsource/heebo/400.css'
import '@fontsource/heebo/500.css'
import '@fontsource/heebo/700.css'
import './assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { darkTheme, lightTheme } from './theme'
import { applyThemeCssVars } from './theme/applyCssVars'
import { ThemeRoot } from './theme/ThemeRoot'
import { useThemeStore } from './theme/themeStore'

// Apply the persisted/resolved theme before the first render to avoid a flash.
const initialTheme = useThemeStore.getState()
applyThemeCssVars(initialTheme.resolved === 'dark' ? darkTheme : lightTheme)
if (typeof document !== 'undefined') {
  document.documentElement.style.colorScheme = initialTheme.resolved
  document.documentElement.dataset.theme = initialTheme.resolved
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeRoot>
      <App />
    </ThemeRoot>
  </StrictMode>
)
