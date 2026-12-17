import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isValidImageSrc, resolveImagePath } from '../../shared/data/imagePath'
import { createImageStore } from './imageStore'

const electronMock = vi.hoisted(() => ({
  showOpenDialog: vi.fn(),
  createFromPath: vi.fn()
}))

vi.mock('electron', () => ({
  dialog: {
    showOpenDialog: electronMock.showOpenDialog
  },
  nativeImage: {
    createFromPath: electronMock.createFromPath
  }
}))

const PNG_HEADER = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const JPEG_HEADER = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])

const tempRoots: string[] = []

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'shelter-s2-'))
  tempRoots.push(dir)
  return dir
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

beforeEach(() => {
  electronMock.showOpenDialog.mockReset()
  electronMock.createFromPath.mockReset()
})

afterEach(async () => {
  vi.restoreAllMocks()
  const roots = tempRoots.splice(0)
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
})

describe('pickImageFile', () => {
  it('returns null when the dialog is canceled', async () => {
    const dataDir = await makeTempDir()
    const store = createImageStore(async () => join(dataDir, 'shelter-data.json'))
    electronMock.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })

    await expect(store.pickImageFile()).resolves.toBeNull()
    expect(electronMock.showOpenDialog).toHaveBeenCalledTimes(1)
    expect(electronMock.createFromPath).not.toHaveBeenCalled()
  })

  it('returns tempPath and nativeImage dimensions with image filters', async () => {
    const dataDir = await makeTempDir()
    const store = createImageStore(async () => join(dataDir, 'shelter-data.json'))
    const tempPath = join(dataDir, 'photo.png')
    electronMock.showOpenDialog.mockResolvedValue({ canceled: false, filePaths: [tempPath] })
    electronMock.createFromPath.mockReturnValue({
      isEmpty: () => false,
      getSize: () => ({ width: 1920, height: 1080 }),
      resize: () => ({ toDataURL: () => 'data:image/png;base64,PREVIEW' })
    })

    await expect(store.pickImageFile()).resolves.toEqual({
      tempPath,
      widthPx: 1920,
      heightPx: 1080,
      previewDataUrl: 'data:image/png;base64,PREVIEW'
    })

    const passedOptions = electronMock.showOpenDialog.mock.calls[0][0]
    expect(passedOptions.properties).toEqual(['openFile'])
    expect(passedOptions.filters[0].extensions).toEqual(['png', 'jpg', 'jpeg', 'webp'])
  })

  it('rejects images that nativeImage cannot decode', async () => {
    const dataDir = await makeTempDir()
    const store = createImageStore(async () => join(dataDir, 'shelter-data.json'))
    electronMock.showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: [join(dataDir, 'broken.png')]
    })
    electronMock.createFromPath.mockReturnValue({
      isEmpty: () => true,
      getSize: () => ({ width: 0, height: 0 })
    })

    await expect(store.pickImageFile()).rejects.toThrow(/maps\.unsupportedImage/)
  })
})

describe('importImage', () => {
  it('copies the picked image into maps/<uuid>.png and returns the relative src', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const sourcePath = join(dataDir, 'picked.png')
    await writeFile(sourcePath, PNG_HEADER)
    const store = createImageStore(async () => dataFilePath)

    const result = await store.importImage(sourcePath)

    expect(isValidImageSrc(result.src)).toBe(true)
    expect(result.src).toMatch(/^maps\/[0-9a-f-]{36}\.png$/)
    const storedPath = resolveImagePath(dataFilePath, result.src)
    expect(storedPath).toBe(join(dataDir, 'maps', result.src.slice('maps/'.length)))
    expect(new Uint8Array(await readFile(storedPath))).toEqual(PNG_HEADER)
    expect(await fileExists(sourcePath)).toBe(true)
    expect(await readdir(join(dataDir, 'maps'))).toHaveLength(1)
  })

  it('derives the stored extension from JPEG bytes even when the temp path is .jpeg', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const sourcePath = join(dataDir, 'picked.jpeg')
    await writeFile(sourcePath, JPEG_HEADER)
    const store = createImageStore(async () => dataFilePath)

    const result = await store.importImage(sourcePath)

    expect(result.src).toMatch(/^maps\/[0-9a-f-]{36}\.jpg$/)
    expect(new Uint8Array(await readFile(resolveImagePath(dataFilePath, result.src)))).toEqual(
      JPEG_HEADER
    )
  })

  it('rejects relative paths, non-image extensions, missing files, and non-image bytes', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const store = createImageStore(async () => dataFilePath)

    await expect(store.importImage('relative.png')).rejects.toThrow(/maps\.invalidTempPath/)
    await expect(store.importImage(join(dataDir, 'photo.gif'))).rejects.toThrow(
      /maps\.invalidTempPath/
    )
    await expect(store.importImage(join(dataDir, 'missing.png'))).rejects.toThrow()

    const textFile = join(dataDir, 'fake.png')
    await writeFile(textFile, 'not an image', 'utf8')
    await expect(store.importImage(textFile)).rejects.toThrow(/maps\.unsupportedImage/)

    const directoryPath = join(dataDir, 'dir.png')
    await mkdir(directoryPath)
    await expect(store.importImage(directoryPath)).rejects.toThrow(/maps\.invalidTempPath/)

    expect(await fileExists(join(dataDir, 'maps'))).toBe(false)
  })
})

describe('readImageBytes', () => {
  it('returns a Uint8Array containing the stored image bytes', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const sourcePath = join(dataDir, 'picked.png')
    await writeFile(sourcePath, PNG_HEADER)
    const store = createImageStore(async () => dataFilePath)

    const { src } = await store.importImage(sourcePath)
    const bytes = await store.readImageBytes(src)

    expect(bytes).toBeInstanceOf(Uint8Array)
    expect(Array.from(bytes)).toEqual(Array.from(PNG_HEADER))
  })

  it('rejects invalid src and missing image files', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const store = createImageStore(async () => dataFilePath)

    await expect(store.readImageBytes('../escape.png')).rejects.toThrow(/maps\.invalidSrc/)
    await expect(
      store.readImageBytes('maps/00000000-0000-0000-0000-000000000000.png')
    ).rejects.toThrow()
  })
})

describe('deleteImage', () => {
  it('removes an existing stored image', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const sourcePath = join(dataDir, 'picked.png')
    await writeFile(sourcePath, PNG_HEADER)
    const store = createImageStore(async () => dataFilePath)

    const { src } = await store.importImage(sourcePath)
    await store.deleteImage(src)

    expect(await fileExists(resolveImagePath(dataFilePath, src))).toBe(false)
  })

  it('logs and resolves when the file is missing or src is invalid', async () => {
    const dataDir = await makeTempDir()
    const dataFilePath = join(dataDir, 'shelter-data.json')
    const store = createImageStore(async () => dataFilePath)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      store.deleteImage('maps/00000000-0000-0000-0000-000000000000.png')
    ).resolves.toBeUndefined()
    await expect(store.deleteImage('../escape.png')).resolves.toBeUndefined()
    expect(errorSpy).toHaveBeenCalledTimes(2)
  })
})
