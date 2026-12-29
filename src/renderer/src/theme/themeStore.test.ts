import { describe, expect, it } from 'vitest'
import { createThemeStore } from './themeStore'
import { THEME_STORAGE_KEY, type ThemeStorage } from './themeMode'

function memoryStorage(initial: Record<string, string> = {}): {
  storage: ThemeStorage
  data: Record<string, string>
} {
  const data = { ...initial }
  return {
    data,
    storage: {
      getItem: (key) => (key in data ? data[key] : null),
      setItem: (key, value) => {
        data[key] = value
      }
    }
  }
}

describe('theme store', () => {
  it('defaults to system and resolves from the OS preference', () => {
    const { storage } = memoryStorage()
    const store = createThemeStore({ storage, systemPrefersDark: true })
    expect(store.getState().mode).toBe('system')
    expect(store.getState().resolved).toBe('dark')
  })

  it('reads a persisted preference on boot', () => {
    const { storage } = memoryStorage({ [THEME_STORAGE_KEY]: 'dark' })
    const store = createThemeStore({ storage, systemPrefersDark: false })
    expect(store.getState().mode).toBe('dark')
    expect(store.getState().resolved).toBe('dark')
  })

  it('cycles light → dark → system and persists each preference', () => {
    const { storage, data } = memoryStorage({ [THEME_STORAGE_KEY]: 'light' })
    const store = createThemeStore({ storage, systemPrefersDark: false })

    store.getState().cycleMode()
    expect(store.getState().mode).toBe('dark')
    expect(store.getState().resolved).toBe('dark')
    expect(data[THEME_STORAGE_KEY]).toBe('dark')

    store.getState().cycleMode()
    expect(store.getState().mode).toBe('system')
    expect(store.getState().resolved).toBe('light')
    expect(data[THEME_STORAGE_KEY]).toBe('system')

    store.getState().cycleMode()
    expect(store.getState().mode).toBe('light')
    expect(data[THEME_STORAGE_KEY]).toBe('light')
  })

  it('re-resolves system mode when the OS preference changes, but not explicit modes', () => {
    const { storage } = memoryStorage()
    const store = createThemeStore({ storage, systemPrefersDark: false })
    expect(store.getState().resolved).toBe('light')

    store.getState().setSystemPrefersDark(true)
    expect(store.getState().resolved).toBe('dark')

    store.getState().setMode('light')
    store.getState().setSystemPrefersDark(false)
    expect(store.getState().resolved).toBe('light')
  })
})
