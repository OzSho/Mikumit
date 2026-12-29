import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CacheProvider } from '@emotion/react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { expect } from 'vitest'
import * as axeMatchers from 'vitest-axe/matchers'
import type { AxeMatchers } from 'vitest-axe/matchers'
import { rtlCache } from '../rtlCache'
import { darkTheme, lightTheme } from '../theme'
import type { AppThemeMode } from '../theme/tokens'

expect.extend(axeMatchers)

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Assertion<R extends void | Promise<void> = void, T = unknown> extends AxeMatchers {}
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}

export function installDomStubs(): void {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  if (typeof globalThis.ResizeObserver === 'undefined') {
    class ResizeObserverStub {
      observe: () => void = () => undefined
      unobserve: () => void = () => undefined
      disconnect: () => void = () => undefined
    }
    globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    })) as unknown as typeof window.matchMedia
  }
}

if (typeof window !== 'undefined') {
  installDomStubs()
}

export interface RenderResult {
  container: HTMLElement
  unmount: () => void
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

export async function renderThemed(element: ReactNode, mode: AppThemeMode): Promise<RenderResult> {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(
      <CacheProvider value={rtlCache}>
        <ThemeProvider theme={mode === 'dark' ? darkTheme : lightTheme}>
          <CssBaseline />
          {element}
        </ThemeProvider>
      </CacheProvider>
    )
  })
  await settle()
  return {
    container,
    unmount: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    }
  }
}

export async function flush(): Promise<void> {
  await settle()
}
