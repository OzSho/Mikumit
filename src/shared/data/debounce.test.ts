import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDebouncedSave } from './debounce'
import { createEmptyProject } from './createEmptyProject'
import type { SaveResult } from './adapter'
import type { ProjectData } from '../domain/types'

const saveResult: SaveResult = {
  path: '/tmp/shelter-data.json',
  bytesWritten: 42,
  durationMs: 1
}

function projectWithName(name: string): ProjectData {
  const project = createEmptyProject()
  project.meta.name = name
  return project
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('createDebouncedSave', () => {
  it('saves on the trailing edge only, after delayMs', async () => {
    const saveAll = vi
      .fn<(data: ProjectData) => Promise<SaveResult>>()
      .mockResolvedValue(saveResult)
    const debounced = createDebouncedSave(saveAll, 500)
    const data = projectWithName('a')

    debounced.schedule(data)
    expect(debounced.pending()).toBe(true)

    await vi.advanceTimersByTimeAsync(499)
    expect(saveAll).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(saveAll).toHaveBeenCalledTimes(1)
    expect(saveAll).toHaveBeenCalledWith(data)
    expect(debounced.pending()).toBe(false)
  })

  it('is last-write-wins and resets the timer on reschedule', async () => {
    const saveAll = vi
      .fn<(data: ProjectData) => Promise<SaveResult>>()
      .mockResolvedValue(saveResult)
    const debounced = createDebouncedSave(saveAll, 500)
    const first = projectWithName('first')
    const second = projectWithName('second')

    debounced.schedule(first)
    await vi.advanceTimersByTimeAsync(300)
    debounced.schedule(second)
    await vi.advanceTimersByTimeAsync(499)
    expect(saveAll).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(saveAll).toHaveBeenCalledTimes(1)
    expect(saveAll).toHaveBeenCalledWith(second)
  })

  it('flush saves pending data immediately and awaits it', async () => {
    const saveAll = vi
      .fn<(data: ProjectData) => Promise<SaveResult>>()
      .mockResolvedValue(saveResult)
    const debounced = createDebouncedSave(saveAll, 500)
    const data = projectWithName('flushed')

    debounced.schedule(data)
    const result = await debounced.flush()

    expect(saveAll).toHaveBeenCalledTimes(1)
    expect(saveAll).toHaveBeenCalledWith(data)
    expect(result).toEqual(saveResult)
    expect(debounced.pending()).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    expect(saveAll).toHaveBeenCalledTimes(1)
  })

  it('flush returns null when nothing is pending', async () => {
    const saveAll = vi
      .fn<(data: ProjectData) => Promise<SaveResult>>()
      .mockResolvedValue(saveResult)
    const debounced = createDebouncedSave(saveAll, 500)

    await expect(debounced.flush()).resolves.toBeNull()
    expect(saveAll).not.toHaveBeenCalled()
  })

  it('dispose cancels the timer and makes later schedule calls no-ops', async () => {
    const saveAll = vi
      .fn<(data: ProjectData) => Promise<SaveResult>>()
      .mockResolvedValue(saveResult)
    const debounced = createDebouncedSave(saveAll, 500)

    debounced.schedule(projectWithName('discarded'))
    debounced.dispose()
    expect(debounced.pending()).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    expect(saveAll).not.toHaveBeenCalled()

    debounced.schedule(projectWithName('ignored'))
    expect(debounced.pending()).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(saveAll).not.toHaveBeenCalled()
    await expect(debounced.flush()).resolves.toBeNull()
  })
})
