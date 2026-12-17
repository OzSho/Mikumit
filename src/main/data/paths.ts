import { dirname } from 'node:path'

export interface DataDirEnv {
  PORTABLE_EXECUTABLE_DIR?: string
  APPIMAGE?: string
}

export interface DataDirs {
  primaryDir: string
  fallbackDir: string
}

function nonEmpty(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === '') return undefined
  return value
}

export function computeDataDirs(env: DataDirEnv, userDataDir: string): DataDirs {
  const portableDir = nonEmpty(env.PORTABLE_EXECUTABLE_DIR)
  const appImage = nonEmpty(env.APPIMAGE)

  let primaryDir = userDataDir
  if (portableDir !== undefined) {
    primaryDir = portableDir
  } else if (appImage !== undefined) {
    primaryDir = dirname(appImage)
  }

  return {
    primaryDir,
    fallbackDir: userDataDir
  }
}
