import type { ProjectData } from '../domain/types'
import type { SaveResult } from './adapter'

export interface DebouncedSave {
  schedule(data: ProjectData): void
  flush(): Promise<SaveResult | null>
  pending(): boolean
  dispose(): void
}

export function createDebouncedSave(
  saveAll: (data: ProjectData) => Promise<SaveResult>,
  delayMs: number
): DebouncedSave {
  let timer: ReturnType<typeof setTimeout> | null = null
  let latest: ProjectData | null = null
  let disposed = false

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function savePending(): Promise<SaveResult | null> {
    clearTimer()
    if (latest === null) return Promise.resolve(null)
    const data = latest
    latest = null
    return saveAll(data)
  }

  return {
    schedule(data: ProjectData): void {
      if (disposed) return
      latest = data
      clearTimer()
      timer = setTimeout(() => {
        timer = null
        void savePending().catch(() => {
          // Timer-triggered saves have no caller to observe the rejection.
        })
      }, delayMs)
    },

    flush(): Promise<SaveResult | null> {
      if (disposed) return Promise.resolve(null)
      return savePending()
    },

    pending(): boolean {
      return timer !== null || latest !== null
    },

    dispose(): void {
      disposed = true
      clearTimer()
      latest = null
    }
  }
}
