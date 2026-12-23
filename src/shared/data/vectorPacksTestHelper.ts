import { writeFile } from 'node:fs/promises'
import { zxyToTileId } from 'pmtiles'

export interface MockPmtilesOptions {
  z?: number
  x?: number
  y?: number
  tileBytes?: Uint8Array
  tileType?: number
  minZoom?: number
  maxZoom?: number
  bounds?: { north: number; south: number; east: number; west: number }
}

function writeUint64(view: DataView, offset: number, value: number): void {
  const big = BigInt(value)
  const low = Number(big & 0xffffffffn)
  const high = Number((big >> 32n) & 0xffffffffn)
  view.setUint32(offset, low, true)
  view.setUint32(offset + 4, high, true)
}

function writeVarint(value: number): number[] {
  let big = BigInt(value)
  const out: number[] = []
  while (big >= 0x80n) {
    out.push(Number((big & 0x7fn) | 0x80n))
    big >>= 7n
  }
  out.push(Number(big))
  return out
}

export function buildMockPmtiles(options: MockPmtilesOptions = {}): Uint8Array {
  const z = options.z ?? 17
  const x = options.x ?? 0
  const y = options.y ?? 0
  const tileBytes = options.tileBytes ?? new Uint8Array([1, 2, 3])
  const bounds = options.bounds ?? { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
  const tileId = zxyToTileId(z, x, y)
  const directory = Uint8Array.from([
    ...writeVarint(1),
    ...writeVarint(tileId),
    ...writeVarint(1),
    ...writeVarint(tileBytes.length),
    ...writeVarint(1)
  ])

  const header = new Uint8Array(127)
  const view = new DataView(header.buffer)
  const magic = 'PMTiles'
  for (let i = 0; i < magic.length; i += 1) header[i] = magic.charCodeAt(i)
  header[7] = 3

  const rootOffset = 127
  const rootLength = directory.length
  const tileDataOffset = rootOffset + rootLength
  const tileDataLength = tileBytes.length

  writeUint64(view, 8, rootOffset)
  writeUint64(view, 16, rootLength)
  writeUint64(view, 24, 0)
  writeUint64(view, 32, 0)
  writeUint64(view, 40, 0)
  writeUint64(view, 48, 0)
  writeUint64(view, 56, tileDataOffset)
  writeUint64(view, 64, tileDataLength)
  writeUint64(view, 72, 1)
  writeUint64(view, 80, 1)
  writeUint64(view, 88, 1)
  header[96] = 1
  header[97] = 1
  header[98] = 1
  header[99] = options.tileType ?? 1
  header[100] = options.minZoom ?? z
  header[101] = options.maxZoom ?? z
  view.setInt32(102, Math.round(bounds.west * 1e7), true)
  view.setInt32(106, Math.round(bounds.south * 1e7), true)
  view.setInt32(110, Math.round(bounds.east * 1e7), true)
  view.setInt32(114, Math.round(bounds.north * 1e7), true)
  header[118] = z
  view.setInt32(119, Math.round(((bounds.west + bounds.east) / 2) * 1e7), true)
  view.setInt32(123, Math.round(((bounds.north + bounds.south) / 2) * 1e7), true)

  const result = new Uint8Array(header.length + directory.length + tileBytes.length)
  result.set(header, 0)
  result.set(directory, header.length)
  result.set(tileBytes, header.length + directory.length)
  return result
}

export async function writeMockPmtiles(
  filePath: string,
  options: MockPmtilesOptions = {}
): Promise<Uint8Array> {
  const bytes = buildMockPmtiles(options)
  await writeFile(filePath, bytes)
  return bytes
}
