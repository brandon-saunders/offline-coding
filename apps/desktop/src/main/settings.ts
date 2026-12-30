import { app, nativeTheme, type BrowserWindow } from 'electron'
import { stepScale, type Appearance } from '../shared/appearance'
import { loadAppearance, saveAppearance } from './appearance'
import { createUpdates } from './updates'
import { attachBackups } from './backup/ipc'

let updates: ReturnType<typeof createUpdates> | undefined

export function attachSettings(
  win: BrowserWindow,
  page: string,
  initial: Appearance,
  flushComposer: () => void
): void {
  let open = false
  const hub = win.webContents
  const url = new URL(page).href.split('#')[0]
  const data = app.getPath('userData')
  let appearance = initial
  const trusted = (event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent): boolean =>
    event.sender === hub &&
    event.senderFrame === hub.mainFrame &&
    event.senderFrame.url.split('#')[0] === url

  // Navigation restores the BrowserWindow's startup factor, which may now be stale.
  function syncScale(): void {
    if (Math.abs(hub.zoomFactor - appearance.scale / 100) > 0.001)
      hub.zoomFactor = appearance.scale / 100
  }
  hub.on('did-finish-load', syncScale)
  updates ??= createUpdates()
  updates(win, trusted, flushComposer)
  attachBackups(win, trusted, flushComposer, () => {
    appearance = loadAppearance(data)
    nativeTheme.themeSource = appearance.theme
    syncScale()
  })

  function applyAppearance(value: unknown): void {
    const next = saveAppearance(data, value)
    nativeTheme.themeSource = next.theme
    appearance = next
    syncScale()
  }

  hub.ipc.handle('settings:appearance', (event, value: unknown) => {
    if (!trusted(event)) throw new Error('Untrusted Settings request.')
    if (value !== undefined) applyAppearance(value)
    return appearance
  })

  hub.on('did-navigate', () => {
    open = false
  })
  hub.ipc.on('settings:visible', (event, value: unknown) => {
    if (trusted(event) && typeof value === 'boolean') open = value
  })

  hub.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    const cmd = process.platform === 'darwin' ? input.meta : input.control
    if (open && cmd && input.key.toLowerCase() === 'w') {
      event.preventDefault()
      hub.send('settings:request', false)
      return
    }
    if (process.platform !== 'darwin' || !input.meta || input.control || input.alt) return
    const zoomOut = input.key === '-' || input.code === 'Minus' || input.code === 'NumpadSubtract'
    const zoomIn = input.key === '+' || input.key === '=' || input.code === 'NumpadAdd'
    if (!zoomOut && !zoomIn) return

    // Suppress Electron's separate View menu zoom step.
    event.preventDefault()
    const scale = stepScale(appearance.scale, zoomOut ? -1 : 1)
    if (scale === appearance.scale) return
    try {
      applyAppearance({ ...appearance, scale })
      hub.send('settings:scale', scale)
    } catch (error) {
      console.error('Could not save interface scale', error)
    }
  })
}
