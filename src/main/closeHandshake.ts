import type { RepositoryAdapter } from '../shared/data/adapter'

export const DEFAULT_CLOSE_TIMEOUT_MS = 3000
export const DEFAULT_RENDERER_YIELD_MS = 50

export interface CloseWindowLike {
  isDestroyed(): boolean
  destroy(): void
  webContents: {
    send(channel: string): void
  }
}

export interface CloseFlushOptions {
  timeoutMs?: number
  rendererYieldMs?: number
  logger?: (message: string, error?: unknown) => void
}

export interface CloseEventLike {
  preventDefault(): void
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

async function flushWithTimeout(
  adapter: Pick<RepositoryAdapter, 'flush'>,
  timeoutMs: number,
  log: (message: string, error?: unknown) => void
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const flushPromise = Promise.resolve()
      .then(() => adapter.flush())
      .then(
        () => 'flushed' as const,
        (error: unknown) => {
          log('[close] adapter flush failed:', error)
          return 'failed' as const
        }
      )
    const timeoutPromise = new Promise<'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), Math.max(0, timeoutMs))
    })
    const outcome = await Promise.race([flushPromise, timeoutPromise])
    if (outcome === 'timeout') {
      log('[close] adapter flush timed out')
    }
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}

export function registerCloseFlush(
  win: CloseWindowLike,
  adapter: Pick<RepositoryAdapter, 'flush'>,
  options: CloseFlushOptions = {}
): (event: CloseEventLike) => void {
  const timeoutMs = options.timeoutMs ?? DEFAULT_CLOSE_TIMEOUT_MS
  const rendererYieldMs = options.rendererYieldMs ?? DEFAULT_RENDERER_YIELD_MS
  const log =
    options.logger ?? ((message: string, error?: unknown) => console.error(message, error))
  let closing = false

  const finish = async (): Promise<void> => {
    try {
      if (rendererYieldMs > 0) {
        await delay(rendererYieldMs)
      }
      await flushWithTimeout(adapter, timeoutMs, log)
    } finally {
      if (!win.isDestroyed()) {
        win.destroy()
      }
    }
  }

  return (event) => {
    event.preventDefault()
    if (closing || win.isDestroyed()) return
    closing = true

    try {
      win.webContents.send('app:closing')
    } catch (error) {
      log('[close] failed to notify renderer:', error)
    }

    void finish()
  }
}
