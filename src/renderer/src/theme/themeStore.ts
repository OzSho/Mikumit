import { create, type StoreApi, type UseBoundStore } from 'zustand'
import {
  defaultThemeStorage,
  getSystemPrefersDark,
  nextThemeMode,
  normalizeThemeMode,
  readStoredThemeMode,
  resolveThemeMode,
  writeStoredThemeMode,
  type ResolvedThemeMode,
  type ThemeModePreference,
  type ThemeStorage
} from './themeMode'

export interface ThemeState {
  mode: ThemeModePreference
  systemPrefersDark: boolean
  resolved: ResolvedThemeMode
  setMode: (mode: ThemeModePreference) => void
  cycleMode: () => void
  setSystemPrefersDark: (prefersDark: boolean) => void
}

export interface CreateThemeStoreOptions {
  initialMode?: ThemeModePreference
  systemPrefersDark?: boolean
  storage?: ThemeStorage | null
}

export function createThemeStore(
  options: CreateThemeStoreOptions = {}
): UseBoundStore<StoreApi<ThemeState>> {
  const storage = options.storage === undefined ? defaultThemeStorage() : options.storage
  const initialMode = normalizeThemeMode(options.initialMode ?? readStoredThemeMode(storage))
  const initialSystem = options.systemPrefersDark ?? getSystemPrefersDark()

  return create<ThemeState>((set, get) => ({
    mode: initialMode,
    systemPrefersDark: initialSystem,
    resolved: resolveThemeMode(initialMode, initialSystem),
    setMode: (mode) => {
      const normalized = normalizeThemeMode(mode)
      writeStoredThemeMode(normalized, storage)
      set({
        mode: normalized,
        resolved: resolveThemeMode(normalized, get().systemPrefersDark)
      })
    },
    cycleMode: () => {
      const next = nextThemeMode(get().mode)
      writeStoredThemeMode(next, storage)
      set({
        mode: next,
        resolved: resolveThemeMode(next, get().systemPrefersDark)
      })
    },
    setSystemPrefersDark: (prefersDark) => {
      set({
        systemPrefersDark: prefersDark,
        resolved: resolveThemeMode(get().mode, prefersDark)
      })
    }
  }))
}

export const useThemeStore = createThemeStore()
