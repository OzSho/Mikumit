export type ThemeModePreference = 'light' | 'dark' | 'system'
export type ResolvedThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'mikumit.theme'
export const THEME_MODE_ORDER: readonly ThemeModePreference[] = ['light', 'dark', 'system']

export interface ThemeStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function normalizeThemeMode(value: unknown): ThemeModePreference {
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

export function nextThemeMode(current: ThemeModePreference): ThemeModePreference {
  const index = THEME_MODE_ORDER.indexOf(current)
  return THEME_MODE_ORDER[(index + 1) % THEME_MODE_ORDER.length]
}

export function resolveThemeMode(
  mode: ThemeModePreference,
  prefersDark: boolean
): ResolvedThemeMode {
  if (mode === 'system') return prefersDark ? 'dark' : 'light'
  return mode
}

export function defaultThemeStorage(): ThemeStorage | null {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage
  } catch {
    return null
  }
}

export function readStoredThemeMode(
  storage: ThemeStorage | null = defaultThemeStorage()
): ThemeModePreference {
  try {
    return normalizeThemeMode(storage?.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'system'
  }
}

export function writeStoredThemeMode(
  mode: ThemeModePreference,
  storage: ThemeStorage | null = defaultThemeStorage()
): void {
  try {
    storage?.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Storage may be unavailable (private mode / test env); preference stays in memory.
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches === true
  } catch {
    return false
  }
}
