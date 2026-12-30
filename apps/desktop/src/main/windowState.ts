/**
 * Remembers the main window's size, position and maximized state between launches, in
 * <userData>/window-state.json. Without a saved state (first launch, or a corrupt file), or when the
 * saved bounds no longer fall on a connected display, the window fills the primary display's work
 * area and opens maximized.
 */
import { app, screen, type BrowserWindow, type Rectangle } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export interface WindowState {
  bounds: Rectangle
  maximized: boolean
}

const SAVE_DELAY_MS = 500
/** How much of the window, in pixels on each axis, must overlap a display to count as visible. */
const MIN_VISIBLE = 100

const statePath = (): string => join(app.getPath('userData'), 'window-state.json')

function isRectangle(x: unknown): x is Rectangle {
  if (typeof x !== 'object' || x === null) return false
  const r = x as Record<string, unknown>
  return ['x', 'y', 'width', 'height'].every(
    (k) => typeof r[k] === 'number' && Number.isFinite(r[k])
  )
}

function isOnScreen(b: Rectangle): boolean {
  return screen.getAllDisplays().some(({ workArea: d }) => {
    const w = Math.min(b.x + b.width, d.x + d.width) - Math.max(b.x, d.x)
    const h = Math.min(b.y + b.height, d.y + d.height) - Math.max(b.y, d.y)
    return w >= MIN_VISIBLE && h >= MIN_VISIBLE
  })
}

function readSaved(): WindowState | null {
  try {
    const saved: unknown = JSON.parse(readFileSync(statePath(), 'utf8'))
    if (typeof saved !== 'object' || saved === null) return null
    const { bounds, maximized } = saved as Record<string, unknown>
    if (!isRectangle(bounds) || typeof maximized !== 'boolean') return null
    return { bounds, maximized }
  } catch {
    return null
  }
}

/** Call after app 'ready': it reads the display layout. */
export function loadWindowState(): WindowState {
  const saved = readSaved()
  if (saved && isOnScreen(saved.bounds)) return saved
  return { bounds: screen.getPrimaryDisplay().workArea, maximized: true }
}

/** Saves the window's state as it changes and when it closes. */
export function trackWindowState(win: BrowserWindow): void {
  let timer: NodeJS.Timeout | undefined
  let lastSaved = ''

  const serialize = (): string | null => {
    // a minimized window reports neither its maximized state nor where it will come back; keep the last save
    if (win.isDestroyed() || win.isMinimized()) return null
    const state: WindowState = {
      // the size the window returns to when it is unmaximized or leaves full screen
      bounds: win.getNormalBounds(),
      maximized: win.isMaximized() || win.isFullScreen()
    }
    const json = JSON.stringify(state)
    if (json === lastSaved) return null
    lastSaved = json
    return json
  }

  const saveSync = (): void => {
    clearTimeout(timer)
    const json = serialize()
    if (!json) return
    try {
      writeFileSync(statePath(), json)
    } catch (err) {
      console.error('Could not save window state:', err)
    }
  }

  const saveAsync = (): void => {
    const json = serialize()
    if (!json) return
    writeFile(statePath(), json).catch((err) => {
      console.error('Could not save window state:', err)
    })
  }

  const saveSoon = (): void => {
    clearTimeout(timer)
    timer = setTimeout(saveAsync, SAVE_DELAY_MS)
  }

  win.on('resize', saveSoon)
  win.on('move', saveSoon)
  win.on('maximize', saveSoon)
  win.on('unmaximize', saveSoon)
  win.on('close', saveSync)
  win.on('closed', () => clearTimeout(timer))
}
