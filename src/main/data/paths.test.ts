import { describe, expect, it } from 'vitest'
import { dirname } from 'node:path'
import { computeDataDirs } from './paths'

const userDataDir = '/home/user/.config/Mikumit'

describe('computeDataDirs', () => {
  it('prefers PORTABLE_EXECUTABLE_DIR over APPIMAGE and userDataDir', () => {
    const result = computeDataDirs(
      {
        PORTABLE_EXECUTABLE_DIR: '/media/usb/Mikumit',
        APPIMAGE: '/opt/apps/mikumit-1.0.0.AppImage'
      },
      userDataDir
    )

    expect(result).toEqual({
      primaryDir: '/media/usb/Mikumit',
      fallbackDir: userDataDir
    })
  })

  it('uses dirname(APPIMAGE) when only APPIMAGE is set', () => {
    const appImage = '/opt/apps/mikumit-1.0.0.AppImage'
    const result = computeDataDirs({ APPIMAGE: appImage }, userDataDir)

    expect(result).toEqual({
      primaryDir: dirname(appImage),
      fallbackDir: userDataDir
    })
    expect(result.primaryDir).toBe('/opt/apps')
  })

  it('uses PORTABLE_EXECUTABLE_DIR when only it is set', () => {
    const result = computeDataDirs({ PORTABLE_EXECUTABLE_DIR: '/media/usb' }, userDataDir)

    expect(result).toEqual({
      primaryDir: '/media/usb',
      fallbackDir: userDataDir
    })
  })

  it('falls back to userDataDir when neither env var is set', () => {
    const result = computeDataDirs({}, userDataDir)

    expect(result).toEqual({
      primaryDir: userDataDir,
      fallbackDir: userDataDir
    })
  })

  it('treats empty env vars as unset', () => {
    const result = computeDataDirs({ PORTABLE_EXECUTABLE_DIR: '', APPIMAGE: '' }, userDataDir)

    expect(result).toEqual({
      primaryDir: userDataDir,
      fallbackDir: userDataDir
    })
  })
})
