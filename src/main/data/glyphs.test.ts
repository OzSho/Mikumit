import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readGlyphRange, registerGlyphIpc, validateGlyphRequest } from './glyphs'

type IpcHandler = (...args: unknown[]) => unknown

const electronMock = vi.hoisted(() => ({
  handlers: new Map<string, IpcHandler>()
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, listener: IpcHandler): void => {
      electronMock.handlers.set(channel, listener)
    }
  }
}))

beforeEach(() => {
  electronMock.handlers.clear()
})

describe('glyph request validation', () => {
  it('accepts allowlisted stacks and bundled ranges', () => {
    expect(validateGlyphRequest('Noto Sans Regular', '1280-1535')).toEqual({
      fontstack: 'Noto Sans Regular',
      range: '1280-1535'
    })
  })

  it('rejects unknown or malformed font stacks', () => {
    expect(() => validateGlyphRequest('Noto Sans Hebrew Regular', '1280-1535')).toThrow(
      /glyphs\.invalidFontstack/
    )
    expect(() => validateGlyphRequest('../Noto Sans Regular', '1280-1535')).toThrow(
      /glyphs\.invalidFontstack/
    )
    expect(() => validateGlyphRequest(42, '1280-1535')).toThrow(/glyphs\.invalidFontstack/)
  })

  it('rejects malformed or non-bundled ranges', () => {
    expect(() => validateGlyphRequest('Noto Sans Regular', '1280-1536')).toThrow(
      /glyphs\.invalidRange/
    )
    expect(() => validateGlyphRequest('Noto Sans Regular', '../secret')).toThrow(
      /glyphs\.invalidRange/
    )
    expect(() => validateGlyphRequest('Noto Sans Regular', '3072-3327')).toThrow(
      /glyphs\.invalidRange/
    )
    expect(() => validateGlyphRequest('Noto Sans Regular', 12)).toThrow(/glyphs\.invalidRange/)
  })
})

describe('readGlyphRange', () => {
  async function withGlyphFile(
    stack: string,
    range: string,
    bytes: Uint8Array,
    run: (dir: string) => Promise<void>
  ): Promise<void> {
    const dir = await mkdtemp(join(tmpdir(), 'shelter-glyphs-'))
    try {
      const stackDir = join(dir, stack)
      await mkdir(stackDir, { recursive: true })
      await writeFile(join(stackDir, `${range}.pbf`), bytes)
      await run(dir)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }

  it('reads glyph bytes from the glyph directory', async () => {
    const bytes = new Uint8Array([1, 2, 3, 4])
    await withGlyphFile('Noto Sans Regular', '0-255', bytes, async (dir) => {
      const data = await readGlyphRange(dir, 'Noto Sans Regular', '0-255')
      expect(data).toBeInstanceOf(Uint8Array)
      expect(Array.from(data)).toEqual([1, 2, 3, 4])
    })
  })

  it('caches glyph reads per glyph directory', async () => {
    await withGlyphFile('Noto Sans Medium', '1280-1535', new Uint8Array([5, 6]), async (dir) => {
      const first = await readGlyphRange(dir, 'Noto Sans Medium', '1280-1535')
      expect(Array.from(first)).toEqual([5, 6])
      await writeFile(join(dir, 'Noto Sans Medium', '1280-1535.pbf'), new Uint8Array([9, 9]))
      const second = await readGlyphRange(dir, 'Noto Sans Medium', '1280-1535')
      expect(second).toBe(first)
      expect(Array.from(second)).toEqual([5, 6])
    })
  })

  it('rejects missing glyph files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shelter-glyphs-missing-'))
    try {
      await expect(readGlyphRange(dir, 'Noto Sans Regular', '0-255')).rejects.toThrow(
        /glyphs\.notFound/
      )
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects invalid requests before touching the filesystem', async () => {
    await expect(readGlyphRange('/nonexistent', 'Bad Stack', '0-255')).rejects.toThrow(
      /glyphs\.invalidFontstack/
    )
    await expect(readGlyphRange('/nonexistent', 'Noto Sans Regular', 'bad')).rejects.toThrow(
      /glyphs\.invalidRange/
    )
  })
})

describe('registerGlyphIpc', () => {
  it('registers exactly the glyphs:getRange channel', () => {
    registerGlyphIpc(() => '/tmp/glyphs')
    expect([...electronMock.handlers.keys()]).toEqual(['glyphs:getRange'])
  })

  it('serves glyph bytes and validates arguments', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shelter-glyphs-ipc-'))
    try {
      const stackDir = join(dir, 'Noto Sans Regular')
      await mkdir(stackDir, { recursive: true })
      await writeFile(join(stackDir, '8192-8447.pbf'), new Uint8Array([7, 8, 9]))
      registerGlyphIpc(() => dir)
      const handler = electronMock.handlers.get('glyphs:getRange')

      const result = (await handler?.({}, 'Noto Sans Regular', '8192-8447')) as {
        data: Uint8Array
      }
      expect(Array.from(result.data)).toEqual([7, 8, 9])

      await expect(handler?.({}, 'Noto Sans Medium', '8192-8447')).rejects.toThrow(
        /glyphs\.notFound/
      )
      await expect(handler?.({}, 'Bad Stack', '8192-8447')).rejects.toThrow(
        /glyphs\.invalidFontstack/
      )
      await expect(handler?.({}, 'Noto Sans Regular', 'abc')).rejects.toThrow(
        /glyphs\.invalidRange/
      )
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
