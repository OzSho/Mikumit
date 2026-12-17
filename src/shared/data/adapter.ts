import type { ProjectData } from '../domain/types'

export interface DataLocation {
  /** Absolute path to the active data file. */
  path: string
  isFallback: boolean
  /** Technical diagnostic for fallback; no Hebrew UI text. */
  reason?: string
}

export interface LoadResult {
  data: ProjectData | null
  migrated: boolean
  location: DataLocation
}

export interface SaveResult {
  path: string
  bytesWritten: number
  backupPath?: string
  durationMs: number
}

export interface RepositoryAdapter {
  loadAll(): Promise<LoadResult>
  saveAll(data: ProjectData): Promise<SaveResult>
  getLocation(): Promise<DataLocation>
  flush(): Promise<void>
}

export class NullOnlineAdapter implements RepositoryAdapter {
  loadAll(): Promise<LoadResult> {
    return Promise.reject(new Error('remote adapter not implemented'))
  }

  saveAll(data: ProjectData): Promise<SaveResult> {
    void data
    return Promise.reject(new Error('remote adapter not implemented'))
  }

  getLocation(): Promise<DataLocation> {
    return Promise.reject(new Error('remote adapter not implemented'))
  }

  flush(): Promise<void> {
    return Promise.resolve()
  }
}
