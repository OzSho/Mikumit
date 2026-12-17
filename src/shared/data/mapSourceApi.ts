import type { MapSourceConfig } from './mapSourceSchema'

export type MapSourceWriteResult = { saved: true } | { saved: false; error: string }

export interface MapSourceApi {
  readMapSource(): Promise<{ config: MapSourceConfig | null }>
  writeMapSource(payload: { config: MapSourceConfig }): Promise<MapSourceWriteResult>
}
