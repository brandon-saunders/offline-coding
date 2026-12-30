import './profile'
import { app, shell, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { createHubWindow, installHubMenu } from './hubWindow'
import { loadAppearance } from './appearance'
import { attachSettings } from './settings'
import { attachComposer } from './composer'
import { registerCoding } from './coding'

const page =
  (is.dev && process.env.ELECTRON_RENDERER_URL) ||
  pathToFileURL(join(__dirname, '../renderer/index.html')).href

let mainWindow: BrowserWindow | undefined

function showWindow(): void {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
    return
  }
  const appearance = loadAppearance(app.getPath('userData'))
  const win = createHubWindow(appearance, process.platform === 'linux' ? { icon } : {})
  mainWindow = win
  win.on('closed', () => {
    mainWindow = undefined
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  const flushComposer = attachComposer(win, page)
  attachSettings(win, page, appearance, flushComposer)
  void win.loadURL(page)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.brandonsaunders.offlinecoding')
    app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))
    registerCoding(page)
    installHubMenu(() => mainWindow ?? null)
    showWindow()
    app.on('activate', showWindow)
    app.on('second-instance', showWindow)
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
