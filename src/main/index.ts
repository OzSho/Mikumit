import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { computeDataDirs } from './data/paths'
import { registerDataIpc, registerMapIpc, registerVectorPacksIpc } from './data/ipc'
import { registerGlyphIpc } from './data/glyphs'
import { registerImportIpc, registerProjectFolderExportIpc } from './import/ipc'
import { registerReportIpc } from './reports/ipc'
import { registerCloseFlush } from './closeHandshake'
import { LocalJsonAdapter } from '../shared/data/localJsonAdapter'
import type { RepositoryAdapter } from '../shared/data/adapter'

function createWindow(adapter: RepositoryAdapter): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('close', registerCloseFlush(mainWindow, adapter))

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url && /^https?:\/\//i.test(details.url)) {
      shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// WebGL2 is blocked by Chromium's GPU blocklist on some Linux machines (seen
// on Linux Mint) and Chromium >=137 removed the automatic SwiftShader fallback.
// ignore-gpu-blocklist skips the preemptive blocklist refusal, and
// enable-unsafe-swiftshader restores the software WebGL2 fallback. The app only
// loads local content, so software rendering is an acceptable Linux fallback.
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('ignore-gpu-blocklist')
  app.commandLine.appendSwitch('enable-unsafe-swiftshader')
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.mikumit.app')

  let adapter: LocalJsonAdapter
  try {
    const dirs = computeDataDirs(
      {
        PORTABLE_EXECUTABLE_DIR: process.env.PORTABLE_EXECUTABLE_DIR,
        APPIMAGE: process.env.APPIMAGE
      },
      app.getPath('userData')
    )
    adapter = new LocalJsonAdapter(dirs)
    const location = await adapter.getLocation() // force early failure if both unwritable
    registerDataIpc(adapter)
    registerMapIpc(adapter)
    registerVectorPacksIpc(adapter)
    registerGlyphIpc(() =>
      app.isPackaged
        ? join(process.resourcesPath, 'glyphs')
        : join(app.getAppPath(), 'resources', 'glyphs')
    )
    registerReportIpc()
    registerImportIpc(adapter)
    registerProjectFolderExportIpc(adapter)
    console.log(`[data] location: ${JSON.stringify(location)}`)
  } catch (err) {
    dialog.showErrorBox(
      'Shelter Manager — אחסון לא זמין',
      `לא ניתן לקרוא או לכתוב לתיקיית הנייד או לתיקיית המשתמש.\n\n${String(err)}`
    )
    app.quit()
    return
  }

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow(adapter)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow(adapter)
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
