export const IMAGE_FILE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'] as const
export type ImageFileExtension = (typeof IMAGE_FILE_EXTENSIONS)[number]

const ERROR_INVALID_SRC = 'maps.invalidSrc'
const ERROR_INVALID_DATA_FILE_PATH = 'maps.invalidDataFilePath'

const IMAGE_SRC_PATTERN =
  /^maps\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp)$/i

export function isValidImageSrc(src: string): boolean {
  return typeof src === 'string' && IMAGE_SRC_PATTERN.test(src)
}

export function imageExtensionFromPath(filePath: string): ImageFileExtension | null {
  if (typeof filePath !== 'string' || filePath.length === 0) return null
  const lastSeparator = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'))
  const baseName = filePath.slice(lastSeparator + 1)
  const dot = baseName.lastIndexOf('.')
  if (dot <= 0) return null
  const ext = baseName.slice(dot + 1).toLowerCase()
  switch (ext) {
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'webp':
      return ext
    default:
      return null
  }
}

export function isImageExtension(filePath: string): boolean {
  return imageExtensionFromPath(filePath) !== null
}

export function mapsDirForDataFile(dataFilePath: string): string {
  if (
    typeof dataFilePath !== 'string' ||
    dataFilePath.length === 0 ||
    dataFilePath.includes('\0')
  ) {
    throw new RangeError(ERROR_INVALID_DATA_FILE_PATH)
  }
  return joinPath(dirnamePortable(dataFilePath), 'maps')
}

export function resolveImagePath(dataFilePath: string, src: string): string {
  if (!isValidImageSrc(src)) {
    throw new RangeError(ERROR_INVALID_SRC)
  }
  const mapsDir = mapsDirForDataFile(dataFilePath)
  return joinPath(mapsDir, src.slice('maps/'.length))
}

export function mimeTypeForImageSrc(src: string): string {
  if (!isValidImageSrc(src)) {
    throw new RangeError(ERROR_INVALID_SRC)
  }
  const ext = imageExtensionFromPath(src)
  switch (ext) {
    case 'png':
      return 'image/png'
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'webp':
      return 'image/webp'
    default:
      throw new RangeError(ERROR_INVALID_SRC)
  }
}

export function detectImageExtensionFromBytes(bytes: Uint8Array): ImageFileExtension | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png'
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg'
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp'
  }

  return null
}

function dirnamePortable(filePath: string): string {
  const trimmed = filePath.replace(/[\\/]+$/, '')
  const lastSeparator = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  if (lastSeparator < 0) return '.'
  if (lastSeparator === 0) return trimmed[0]
  if (lastSeparator === 2 && /^[A-Za-z]:[\\/]/.test(trimmed)) return trimmed.slice(0, 3)
  return trimmed.slice(0, lastSeparator)
}

function joinPath(dir: string, ...segments: string[]): string {
  const sep = dir.includes('\\') && !dir.includes('/') ? '\\' : '/'
  let result = dir
  for (const segment of segments) {
    if (!result.endsWith('/') && !result.endsWith('\\')) result += sep
    result += segment
  }
  return result
}
