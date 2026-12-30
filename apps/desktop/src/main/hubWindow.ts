import {
  BrowserWindow,
  Menu,
  MenuItem,
  nativeTheme,
  type MenuItemConstructorOptions
} from 'electron'
import type { Appearance } from '../shared/appearance'
import { join } from 'node:path'
import { loadWindowState, trackWindowState } from './windowState'

const MIN_WIDTH = 960
const MIN_HEIGHT = 620

function windowButtonPosition(zoom: number): Electron.Point {
  // The 48px title bar scales with the page. The native buttons stay 14 points tall.
  return { x: 20, y: Math.max(0, Math.round(24 * zoom - 7)) }
}

function trackMacZoom(win: BrowserWindow): void {
  const contents = win.webContents
  contents.ipc.on('hub:zoom-changed', () => {
    win.setWindowButtonPosition(windowButtonPosition(contents.zoomFactor))
  })
}

function windowColors(): { color: string; symbolColor: string } {
  return nativeTheme.shouldUseDarkColors
    ? { color: '#010102', symbolColor: '#8a8f98' }
    : { color: '#f7f8fb', symbolColor: '#505764' }
}

export function createHubWindow(
  appearance: Appearance,
  extra: Electron.BrowserWindowConstructorOptions = {}
): BrowserWindow {
  const mac = process.platform === 'darwin'
  const state = loadWindowState()
  nativeTheme.themeSource = appearance.theme
  const zoomFactor = appearance.scale / 100
  const win = new BrowserWindow({
    ...state.bounds,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    title: 'Offline Coding',
    show: false,
    backgroundColor: windowColors().color,
    // The renderer draws the 48px title bar; the system keeps only its window buttons.
    titleBarStyle: mac ? 'hiddenInset' : 'hidden',
    ...(mac
      ? { trafficLightPosition: windowButtonPosition(zoomFactor) }
      : { titleBarOverlay: { ...windowColors(), height: 47 } }), // 47 + the bar's 1px hairline
    ...extra,
    webPreferences: {
      zoomFactor,
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  const updateColors = (): void => {
    win.setBackgroundColor(windowColors().color)
    if (!mac) win.setTitleBarOverlay(windowColors())
  }
  nativeTheme.on('updated', updateColors)
  win.once('closed', () => nativeTheme.off('updated', updateColors))
  if (mac) trackMacZoom(win)
  trackWindowState(win)
  win.once('ready-to-show', () => {
    // maximize() shows a hidden window, so call it here rather than before the first paint
    if (state.maximized) win.maximize()
    win.show()
  })
  return win
}

export function installHubMenu(target: () => BrowserWindow | null): void {
  const mac = process.platform === 'darwin'
  const template: MenuItemConstructorOptions[] = [
    mac ? { role: 'appMenu' } : { role: 'fileMenu' },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' }
  ]
  const menu = Menu.buildFromTemplate(template)
  menu.items[0].submenu?.insert(
    mac ? 2 : 0,
    new MenuItem({
      label: 'Settings…',
      accelerator: 'CmdOrCtrl+,',
      click: () => target()?.webContents.send('settings:request', true)
    })
  )
  Menu.setApplicationMenu(menu)
}
