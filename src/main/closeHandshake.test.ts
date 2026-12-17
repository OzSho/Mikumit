import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerCloseFlush, type CloseEventLike, type CloseWindowLike } from './closeHandshake'

function makeWindow(): {
  win: CloseWindowLike
  isDestroyed: ReturnType<typeof vi.fn>
  destroy: ReturnType<typeof vi.fn>
  send: ReturnType<typeof vi.fn>
} {
  const isDestroyed = vi.fn(() => false)
  const destroy = vi.fn(() => undefined)
  const send = vi.fn((channel: string) => {
    void channel
  })
  const win: CloseWindowLike = {
    isDestroyed: () => isDestroyed() as boolean,
    destroy: () => {
      destroy()
    },
    webContents: {
      send: (channel: string) => {
        send(channel)
      }
    }
  }
  return { win, isDestroyed, destroy, send }
}

function makeEvent(): {
  event: CloseEventLike
  preventDefault: ReturnType<typeof vi.fn>
} {
  const preventDefault = vi.fn(() => undefined)
  return {
    event: {
      preventDefault: () => {
        preventDefault()
      }
    },
    preventDefault
  }
}

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve()
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('registerCloseFlush', () => {
  it('prevents close, notifies renderer, yields, flushes adapter, then destroys', async () => {
    const { win, destroy, send } = makeWindow()
    const flush = vi.fn(mockResolved)
    const handler = registerCloseFlush(win, { flush }, { rendererYieldMs: 50, timeoutMs: 3000 })
    const { event, preventDefault } = makeEvent()

    handler(event)

    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith('app:closing')
    expect(flush).not.toHaveBeenCalled()
    expect(destroy).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(50)
    await settle()

    expect(flush).toHaveBeenCalledTimes(1)
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('keeps preventing duplicate close events and does not flush twice', async () => {
    const { win, destroy, send } = makeWindow()
    const flush = vi.fn(mockResolved)
    const handler = registerCloseFlush(win, { flush }, { rendererYieldMs: 50, timeoutMs: 3000 })

    const first = makeEvent()
    const second = makeEvent()
    handler(first.event)
    handler(second.event)

    expect(first.preventDefault).toHaveBeenCalledTimes(1)
    expect(second.preventDefault).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(50)
    await settle()

    expect(flush).toHaveBeenCalledTimes(1)
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('destroys after the timeout when flush never settles', async () => {
    const { win, destroy } = makeWindow()
    const flush = vi.fn(() => new Promise<void>(() => {}))
    const logger = vi.fn()
    const handler = registerCloseFlush(
      win,
      { flush },
      { rendererYieldMs: 0, timeoutMs: 3000, logger }
    )

    handler(makeEvent().event)
    await settle()
    expect(flush).toHaveBeenCalledTimes(1)
    expect(destroy).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(3000)
    await settle()

    expect(logger).toHaveBeenCalledWith('[close] adapter flush timed out')
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('logs a flush rejection and still destroys', async () => {
    const { win, destroy } = makeWindow()
    const flush = vi.fn(mockRejected)
    const logger = vi.fn()
    const handler = registerCloseFlush(
      win,
      { flush },
      { rendererYieldMs: 0, timeoutMs: 3000, logger }
    )

    handler(makeEvent().event)
    await settle()

    expect(logger).toHaveBeenCalledWith('[close] adapter flush failed:', expect.any(Error))
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('does not destroy when the window is already destroyed', async () => {
    const { win, isDestroyed, destroy } = makeWindow()
    isDestroyed.mockReturnValue(true)
    const flush = vi.fn(mockResolved)
    const handler = registerCloseFlush(win, { flush }, { rendererYieldMs: 0, timeoutMs: 3000 })

    handler(makeEvent().event)
    await settle()

    expect(destroy).not.toHaveBeenCalled()
  })
})

function mockResolved(): Promise<void> {
  return Promise.resolve()
}

function mockRejected(): Promise<void> {
  return Promise.reject(new Error('disk failure'))
}
