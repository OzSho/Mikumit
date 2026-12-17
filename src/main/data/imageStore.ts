import { randomUUID } from 'node:crypto'
import { constants as fsConstants } from 'node:fs'
import { copyFile, mkdir, open, readFile, rm, stat, unlink } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import { dialog, nativeImage } from 'electron'
import type { BrowserWindow, NativeImage, OpenDialogOptions } from 'electron'
import {
  detectImageExtensionFromBytes,
  imageExtensionFromPath,
  isValidImageSrc,
  mapsDirForDataFile,
  resolveImagePath
} from '../../shared/data/imagePath'
import type { ImportImageResult, PickImageResult } from '../../shared/data/mapsApi'

export interface ImageStore {
  pickImageFile(owner?: BrowserWindow | null): Promise<PickImageResult | null>
  importImage(tempPath: string): Promise<ImportImageResult>
  readImageBytes(src: string): Promise<Uint8Array>
  deleteImage(src: string): Promise<void>
}

const ERROR_UNSUPPORTED_IMAGE = 'maps.unsupportedImage'
const ERROR_INVALID_SRC = 'maps.invalidSrc'
const ERROR_INVALID_TEMP_PATH = 'maps.invalidTempPath'

const OPEN_IMAGE_FILTERS: OpenDialogOptions['filters'] = [
  { name: 'תמונות', extensions: ['png', 'jpg', 'jpeg', 'webp'] }
]

export function createImageStore(getDataFilePath: () => Promise<string>): ImageStore {
  async function pickImageFile(owner?: BrowserWindow | null): Promise<PickImageResult | null> {
    const options: OpenDialogOptions = {
      title: 'בחירת תמונת מפה',
      properties: ['openFile'],
      filters: OPEN_IMAGE_FILTERS
    }
    const result =
      owner !== undefined && owner !== null
        ? await dialog.showOpenDialog(owner, options)
        : await dialog.showOpenDialog(options)

    if (result.canceled || result.filePaths.length === 0) return null

    const tempPath = result.filePaths[0]
    if (imageExtensionFromPath(tempPath) === null) {
      throw new Error(ERROR_UNSUPPORTED_IMAGE)
    }

    const image = nativeImage.createFromPath(tempPath)
    if (image.isEmpty()) {
      throw new Error(ERROR_UNSUPPORTED_IMAGE)
    }
    const size = image.getSize()
    if (
      !Number.isFinite(size.width) ||
      !Number.isFinite(size.height) ||
      size.width <= 0 ||
      size.height <= 0
    ) {
      throw new Error(ERROR_UNSUPPORTED_IMAGE)
    }

    return {
      tempPath,
      widthPx: size.width,
      heightPx: size.height,
      previewDataUrl: createPreviewDataUrl(image, size.width, size.height)
    }
  }

  async function importImage(tempPath: string): Promise<ImportImageResult> {
    const detectedExt = await validateImportSource(tempPath)
    const dataFilePath = await getDataFilePath()
    const mapsDir = mapsDirForDataFile(dataFilePath)
    await mkdir(mapsDir, { recursive: true })

    const fileName = `${randomUUID()}.${detectedExt}`
    const src = `maps/${fileName}`
    const destinationPath = resolveImagePath(dataFilePath, src)

    try {
      await copyFile(tempPath, destinationPath, fsConstants.COPYFILE_EXCL)
    } catch (error) {
      await rm(destinationPath, { force: true }).catch(() => {})
      throw error
    }

    return { src }
  }

  async function readImageBytes(src: string): Promise<Uint8Array> {
    if (!isValidImageSrc(src)) {
      throw new RangeError(ERROR_INVALID_SRC)
    }
    const dataFilePath = await getDataFilePath()
    const absPath = resolveImagePath(dataFilePath, src)
    const buffer = await readFile(absPath)
    return new Uint8Array(buffer)
  }

  async function deleteImage(src: string): Promise<void> {
    try {
      if (!isValidImageSrc(src)) {
        throw new RangeError(ERROR_INVALID_SRC)
      }
      const dataFilePath = await getDataFilePath()
      const absPath = resolveImagePath(dataFilePath, src)
      await unlink(absPath)
    } catch (error) {
      console.error('[maps] deleteImage failed:', error)
    }
  }

  return { pickImageFile, importImage, readImageBytes, deleteImage }
}

function createPreviewDataUrl(image: NativeImage, width: number, height: number): string {
  const maxSide = Math.max(width, height)
  const scale = maxSide > 320 ? 320 / maxSide : 1
  const targetWidth = Math.max(1, Math.round(width * scale))
  const targetHeight = Math.max(1, Math.round(height * scale))
  return image.resize({ width: targetWidth, height: targetHeight }).toDataURL()
}

async function validateImportSource(tempPath: string): Promise<'png' | 'jpg' | 'webp'> {
  if (
    typeof tempPath !== 'string' ||
    tempPath.length === 0 ||
    tempPath.includes('\0') ||
    !isAbsolute(tempPath) ||
    imageExtensionFromPath(tempPath) === null
  ) {
    throw new RangeError(ERROR_INVALID_TEMP_PATH)
  }

  const sourceStat = await stat(tempPath)
  if (!sourceStat.isFile()) {
    throw new RangeError(ERROR_INVALID_TEMP_PATH)
  }

  const header = new Uint8Array(12)
  const handle = await open(tempPath, 'r')
  try {
    const { bytesRead } = await handle.read(header, 0, header.length, 0)
    const detected = detectImageExtensionFromBytes(header.subarray(0, bytesRead))
    if (detected === null || detected === 'jpeg') {
      throw new RangeError(ERROR_UNSUPPORTED_IMAGE)
    }
    return detected
  } finally {
    await handle.close()
  }
}
