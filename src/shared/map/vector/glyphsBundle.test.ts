import { describe, expect, it } from 'vitest'
import { readdir, readFile, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { GLYPH_FONT_STACKS, GLYPH_RANGES } from './glyphConfig'

const GLYPHS_DIR = resolve(process.cwd(), 'resources/glyphs')
const FONT_STACKS = [...GLYPH_FONT_STACKS].sort()
const RANGES = [...GLYPH_RANGES]

describe('bundled glyphs', () => {
  it('contains the exact two font stacks with all nine ranges', async () => {
    const entries = await readdir(GLYPHS_DIR, { withFileTypes: true })
    const dirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
    expect(dirs).toEqual(FONT_STACKS)
    for (const stack of FONT_STACKS) {
      const files = (await readdir(join(GLYPHS_DIR, stack))).sort()
      expect(files).toEqual(RANGES.map((range) => `${range}.pbf`).sort())
      for (const range of RANGES) {
        const info = await stat(join(GLYPHS_DIR, stack, `${range}.pbf`))
        expect(info.isFile()).toBe(true)
        expect(info.size).toBeGreaterThan(0)
      }
    }
  })

  it('stays within the 2 MB size budget', async () => {
    let total = 0
    for (const stack of FONT_STACKS) {
      for (const range of RANGES) {
        total += (await stat(join(GLYPHS_DIR, stack, `${range}.pbf`))).size
      }
    }
    expect(total).toBe(1668048)
    expect(total).toBeLessThan(2 * 1024 * 1024)
  })

  it('ships the OFL license text alongside the glyphs', async () => {
    const text = await readFile(join(GLYPHS_DIR, 'OFL.txt'), 'utf8')
    expect(text).toContain('Copyright 2022 The Noto Project Authors')
    expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })
})
