import { describe, expect, it } from 'vitest'
import {
  detectImageExtensionFromBytes,
  imageExtensionFromPath,
  isImageExtension,
  isValidImageSrc,
  mapsDirForDataFile,
  mimeTypeForImageSrc,
  resolveImagePath
} from './imagePath'

const UUID = '123e4567-e89b-12d3-a456-426614174000'

describe('isValidImageSrc', () => {
  it('accepts strictly relative maps/<uuid>.<image ext> sources', () => {
    expect(isValidImageSrc(`maps/${UUID}.png`)).toBe(true)
    expect(isValidImageSrc(`maps/${UUID}.jpg`)).toBe(true)
    expect(isValidImageSrc(`maps/${UUID}.jpeg`)).toBe(true)
    expect(isValidImageSrc(`maps/${UUID}.webp`)).toBe(true)
  })

  it('rejects absolute paths, traversal, backslashes, and non-image extensions', () => {
    expect(isValidImageSrc(`/data/maps/${UUID}.png`)).toBe(false)
    expect(isValidImageSrc(`maps/../maps/${UUID}.png`)).toBe(false)
    expect(isValidImageSrc(`maps\\${UUID}.png`)).toBe(false)
    expect(isValidImageSrc(`maps/${UUID}.gif`)).toBe(false)
    expect(isValidImageSrc(`maps/${UUID}`)).toBe(false)
    expect(isValidImageSrc(`images/${UUID}.png`)).toBe(false)
    expect(isValidImageSrc('')).toBe(false)
  })
})

describe('imageExtensionFromPath / isImageExtension', () => {
  it('extracts supported image extensions case-insensitively', () => {
    expect(imageExtensionFromPath('/tmp/photo.PNG')).toBe('png')
    expect(imageExtensionFromPath('C:\\maps\\photo.jpeg')).toBe('jpeg')
    expect(imageExtensionFromPath('photo.webp')).toBe('webp')
  })

  it('returns null for missing or unsupported extensions', () => {
    expect(imageExtensionFromPath('/tmp/photo.gif')).toBeNull()
    expect(imageExtensionFromPath('/tmp/photo')).toBeNull()
    expect(imageExtensionFromPath('/tmp.png/photo')).toBeNull()
    expect(imageExtensionFromPath('.png')).toBeNull()
    expect(imageExtensionFromPath('')).toBeNull()
    expect(isImageExtension('/tmp/photo.jpg')).toBe(true)
    expect(isImageExtension('/tmp/photo.txt')).toBe(false)
  })
})

describe('mapsDirForDataFile / resolveImagePath', () => {
  it('resolves relative sources against the data file directory on POSIX paths', () => {
    expect(mapsDirForDataFile('/data/shelter-data.json')).toBe('/data/maps')
    expect(resolveImagePath('/data/shelter-data.json', `maps/${UUID}.png`)).toBe(
      `/data/maps/${UUID}.png`
    )
    expect(resolveImagePath('/shelter-data.json', `maps/${UUID}.png`)).toBe(`/maps/${UUID}.png`)
  })

  it('preserves Windows separators and drive roots', () => {
    expect(mapsDirForDataFile('C:\\data\\shelter-data.json')).toBe('C:\\data\\maps')
    expect(resolveImagePath('C:\\data\\shelter-data.json', `maps/${UUID}.jpg`)).toBe(
      `C:\\data\\maps\\${UUID}.jpg`
    )
    expect(mapsDirForDataFile('C:\\shelter-data.json')).toBe('C:\\maps')
  })

  it('rejects invalid src and data file paths', () => {
    expect(() => resolveImagePath('/data/shelter-data.json', '../escape.png')).toThrow(
      /maps\.invalidSrc/
    )
    expect(() => resolveImagePath('/data/shelter-data.json', `/abs/${UUID}.png`)).toThrow(
      /maps\.invalidSrc/
    )
    expect(() => mapsDirForDataFile('')).toThrow(/maps\.invalidDataFilePath/)
    expect(() => resolveImagePath('', `maps/${UUID}.png`)).toThrow(/maps\.invalidDataFilePath/)
  })
})

describe('mimeTypeForImageSrc', () => {
  it('maps image extensions to MIME types', () => {
    expect(mimeTypeForImageSrc(`maps/${UUID}.png`)).toBe('image/png')
    expect(mimeTypeForImageSrc(`maps/${UUID}.jpg`)).toBe('image/jpeg')
    expect(mimeTypeForImageSrc(`maps/${UUID}.jpeg`)).toBe('image/jpeg')
    expect(mimeTypeForImageSrc(`maps/${UUID}.webp`)).toBe('image/webp')
    expect(() => mimeTypeForImageSrc('not-a-src.png')).toThrow(/maps\.invalidSrc/)
  })
})

describe('detectImageExtensionFromBytes', () => {
  it('detects PNG, JPEG, and WebP magic bytes', () => {
    expect(
      detectImageExtensionFromBytes(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      )
    ).toBe('png')
    expect(detectImageExtensionFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg')
    expect(
      detectImageExtensionFromBytes(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
      )
    ).toBe('webp')
  })

  it('returns null for unknown or truncated bytes', () => {
    expect(detectImageExtensionFromBytes(new Uint8Array([]))).toBeNull()
    expect(detectImageExtensionFromBytes(new Uint8Array([0x47, 0x49, 0x46]))).toBeNull()
    expect(detectImageExtensionFromBytes(new Uint8Array([0xff, 0xd8]))).toBeNull()
  })
})
