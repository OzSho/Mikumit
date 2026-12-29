import { describe, expect, it } from 'vitest'
import {
  THEME_MODE_ORDER,
  THEME_STORAGE_KEY,
  defaultThemeStorage,
  getSystemPrefersDark,
  nextThemeMode,
  normalizeThemeMode,
  readStoredThemeMode,
  resolveThemeMode,
  writeStoredThemeMode,
  type ThemeStorage
} from './themeMode'

function createMemoryStorage(initial: Record<string, string> = {}): {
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

describe('theme mode preference helpers', () => {
  it('validates stored values and falls back to system', () => {
    expect(normalizeThemeMode('light')).toBe('light')
    expect(normalizeThemeMode('dark')).toBe('dark')
    expect(normalizeThemeMode('system')).toBe('system')
    expect(normalizeThemeMode('blue')).toBe('system')
    expect(normalizeThemeMode(null)).toBe('system')
    expect(normalizeThemeMode(undefined)).toBe('system')
  })

  it('cycles light → dark → system → light', () => {
    expect(THEME_MODE_ORDER).toEqual(['light', 'dark', 'system'])
    expect(nextThemeMode('light')).toBe('dark')
    expect(nextThemeMode('dark')).toBe('system')
    expect(nextThemeMode('system')).toBe('light')
  })

  it('resolves system mode from the OS preference and keeps explicit modes', () => {
    expect(resolveThemeMode('light', true)).toBe('light')
    expect(resolveThemeMode('dark', false)).toBe('dark')
    expect(resolveThemeMode('system', true)).toBe('dark')
    expect(resolveThemeMode('system', false)).toBe('light')
  })

  it('reads the mikumit.theme key, rejects unknown values, and defaults to system', () => {
    expect(THEME_STORAGE_KEY).toBe('mikumit.theme')
    expect(readStoredThemeMode(createMemoryStorage().storage)).toBe('system')
    expect(readStoredThemeMode(createMemoryStorage({ [THEME_STORAGE_KEY]: 'dark' }).storage)).toBe(
      'dark'
    )
    expect(readStoredThemeMode(createMemoryStorage({ [THEME_STORAGE_KEY]: 'neon' }).storage)).toBe(
      'system'
    )
    expect(readStoredThemeMode(null)).toBe('system')
  })

  it('writes the preference to the storage key and tolerates storage failures', () => {
    const { storage, data } = createMemoryStorage()
    writeStoredThemeMode('dark', storage)
    expect(data[THEME_STORAGE_KEY]).toBe('dark')
    expect(readStoredThemeMode(storage)).toBe('dark')

    const throwing: ThemeStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      }
    }
    expect(readStoredThemeMode(throwing)).toBe('system')
    expect(() => writeStoredThemeMode('light', throwing)).not.toThrow()
    expect(() => writeStoredThemeMode('light', null)).not.toThrow()
  })

  it('handles missing browser APIs in the node test environment', () => {
    expect(getSystemPrefersDark()).toBe(false)
    expect(defaultThemeStorage()).toBeNull()
  })
})
