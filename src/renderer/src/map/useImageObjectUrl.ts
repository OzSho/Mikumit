import { useEffect, useState } from 'react'
import { mimeTypeForImageSrc } from '../../../shared/data/imagePath'

interface ImageObjectUrlState {
  url: string | null
  loading: boolean
  error: string | null
}

interface HookResult extends ImageObjectUrlState {
  src: string | null
}

interface CacheEntry {
  refs: number
  url: string | null
  promise: Promise<string>
}

const cache = new Map<string, CacheEntry>()

function acquireImageUrl(src: string): Promise<string> {
  let entry = cache.get(src)
  if (entry === undefined) {
    const newEntry: CacheEntry = {
      refs: 0,
      url: null,
      promise: Promise.resolve('')
    }
    newEntry.promise = window.shelterApi
      .readImageBytes(src)
      .then((bytes) => {
        const buffer = new ArrayBuffer(bytes.byteLength)
        new Uint8Array(buffer).set(bytes)
        const url = URL.createObjectURL(new Blob([buffer], { type: mimeTypeForImageSrc(src) }))
        newEntry.url = url
        if (cache.get(src) !== newEntry) {
          URL.revokeObjectURL(url)
        }
        return url
      })
      .catch((error: unknown) => {
        if (cache.get(src) === newEntry && newEntry.refs <= 0) {
          cache.delete(src)
        }
        throw error
      })
    entry = newEntry
    cache.set(src, entry)
  }

  entry.refs += 1
  return entry.promise
}

function releaseImageUrl(src: string): void {
  const entry = cache.get(src)
  if (entry === undefined) return
  entry.refs -= 1
  if (entry.refs > 0) return
  cache.delete(src)
  if (entry.url !== null) {
    URL.revokeObjectURL(entry.url)
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function useImageObjectUrl(src: string | null | undefined): ImageObjectUrlState {
  const [result, setResult] = useState<HookResult>({
    src: null,
    url: null,
    loading: false,
    error: null
  })

  useEffect(() => {
    if (src === null || src === undefined || src === '') return

    let active = true
    acquireImageUrl(src)
      .then((url) => {
        if (!active) return
        setResult({ src, url, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        setResult({ src, url: null, loading: false, error: describeError(error) })
      })

    return () => {
      active = false
      releaseImageUrl(src)
    }
  }, [src])

  if (src === null || src === undefined || src === '') {
    return { url: null, loading: false, error: null }
  }
  if (result.src !== src) {
    return { url: null, loading: true, error: null }
  }
  return { url: result.url, loading: result.loading, error: result.error }
}
