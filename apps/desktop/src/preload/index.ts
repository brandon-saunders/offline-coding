/**
 * Preload: exposes window.hub to the renderer (typed in src/renderer/src/types/hub-bridge.d.ts).
 * Runs with contextIsolation and sandbox on. Only Electron is loaded at runtime.
 */
import { contextBridge, ipcRenderer, webFrame, webUtils, type IpcRendererEvent } from 'electron'

import type { UpdateStatus } from '../shared/updates'
import { storageKey, type BackupCommand, type BackupResponse } from '../shared/backup'
import { fileLimits } from '../shared/files'
import type { ViewRequest } from '../shared/workspace'
import type { ComposerBridge, ChatEvent } from '../shared/composer'
import type { CodingBridge } from '../shared/coding'
import type { SettingsBridge } from '../shared/appearance'

// This one-way request is internal to the main/preload pair. The page
// receives only the prepared, metadata-free PNG in its attachment preview.
ipcRenderer.on('composer:decode-image', async ({ ports }, input: Uint8Array<ArrayBuffer>) => {
  const port = ports[0]
  if (!port) return
  try {
    const bitmap = await createImageBitmap(new Blob([input]))
    try {
      if (bitmap.width * bitmap.height > fileLimits.pixels) throw new Error()
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error()
      context.drawImage(bitmap, 0, 0)
      const png = await canvas.convertToBlob({ type: 'image/png' })
      port.postMessage(png.size > fileLimits.bytes ? 'oversize' : await png.arrayBuffer())
    } finally {
      bitmap.close()
    }
  } catch {
    port.postMessage(null)
  } finally {
    port.close()
  }
})

if (process.platform === 'darwin') {
  // Page zoom resizes the viewport for keyboard shortcuts and View menu actions alike.
  let lastZoom: number | undefined
  const syncZoom = (): void => {
    const zoom = webFrame.getZoomFactor()
    if (zoom === lastZoom) return
    lastZoom = zoom
    document.documentElement.style.setProperty('--hub-zoom', String(zoom))
    ipcRenderer.send('hub:zoom-changed')
  }
  window.addEventListener('DOMContentLoaded', syncZoom)
  window.addEventListener('resize', syncZoom)
}

const coding: CodingBridge = {
  load: () => ipcRenderer.invoke('coding:load'),
  archive: (key, archive, revision) => ipcRenderer.invoke('coding:archive', key, archive, revision),
  source: (key) => ipcRenderer.invoke('coding:source', key),
  change: (action) => ipcRenderer.invoke('coding:change', action),
  judge: (key, code, mode) => ipcRenderer.invoke('coding:judge', key, code, mode),
  stop: () => ipcRenderer.invoke('coding:stop'),
  documentation: (id) => ipcRenderer.invoke('coding:documentation', id),
  suggest: (code, line, character) => ipcRenderer.invoke('coding:suggest', code, line, character)
}

const composer: ComposerBridge = {
  attach: (id, files) =>
    ipcRenderer.invoke(
      'composer:attach',
      id,
      files?.map((file) => webUtils.getPathForFile(file))
    ),
  removeFile: (id, file) => ipcRenderer.invoke('composer:removeFile', id, file),
  onWorkspace(receive) {
    const handler = (_event: IpcRendererEvent, request: ViewRequest): void => receive(request)
    ipcRenderer.on('composer:workspace', handler)
    return () => ipcRenderer.removeListener('composer:workspace', handler)
  },
  rendered: (id, value) => ipcRenderer.invoke('composer:view', id, value),
  agents: () => ipcRenderer.invoke('composer:agents'),
  saveAgents: (settings) => ipcRenderer.invoke('composer:saveAgents', settings),
  connections: () => ipcRenderer.invoke('composer:connections'),
  provider: (cmd) => ipcRenderer.invoke('composer:provider', cmd),
  chats: () => ipcRenderer.invoke('composer:chats'),
  call: (command) => ipcRenderer.invoke('composer:call', command),
  onEvent(receive) {
    const handler = (_event: IpcRendererEvent, event: ChatEvent): void => receive(event)
    ipcRenderer.on('composer:event', handler)
    return () => ipcRenderer.removeListener('composer:event', handler)
  }
}

function savedData(): Record<string, string> {
  return Object.fromEntries(Object.entries(localStorage).filter(([key]) => storageKey.test(key)))
}

function replaceData(data: Record<string, string>): void {
  for (const k of Object.keys(savedData())) localStorage.removeItem(k)
  for (const [k, v] of Object.entries(data)) {
    if (!storageKey.test(k) || typeof v !== 'string') throw new Error('Invalid preference.')
    localStorage.setItem(k, v)
    if (localStorage.getItem(k) !== v) throw new Error('Could not restore preference.')
  }
}

async function backup(command: BackupCommand): Promise<BackupResponse> {
  let data: Record<string, string> | undefined
  if (['daily', 'manual', 'restore', 'export'].includes(command.type)) {
    try {
      if (!window.dispatchEvent(new Event('backup-flush', { cancelable: true }))) throw new Error()
      data = savedData()
    } catch {
      return { error: 'Could not read saved drafts. Check local storage and try again.' }
    }
  }
  return ipcRenderer.invoke('backup:command', command, data)
}

const settings: SettingsBridge = {
  backup,
  update: (command) => {
    if (
      command.type === 'install' &&
      !window.dispatchEvent(new Event('backup-flush', { cancelable: true }))
    )
      return Promise.reject(new Error('Draft was not saved.'))
    return ipcRenderer.invoke('updates:command', command)
  },
  onUpdate(listener) {
    const handler = (_event: IpcRendererEvent, status: UpdateStatus): void => listener(status)
    ipcRenderer.on('updates:changed', handler)
    return () => ipcRenderer.removeListener('updates:changed', handler)
  },
  async initialize() {
    const pending = await ipcRenderer.invoke('backup:begin')
    if (!pending) {
      void backup({ type: 'daily' }).catch(() => {})
      return
    }
    const prior = savedData()
    let success = false
    try {
      replaceData(pending.storage)
      success = !pending.reverted
    } catch (error) {
      // On a retry the journal may be the only complete copy of the prior preferences.
      if (pending.reverted) throw error
      replaceData(prior)
    }
    await ipcRenderer.invoke('backup:finish', success)
    if (success) location.hash = '#/coding/tracker'
  },
  appearance: (value) => ipcRenderer.invoke('settings:appearance', value),
  onScale(listener) {
    const handler = (_event: IpcRendererEvent, scale: number): void => listener(scale)
    ipcRenderer.on('settings:scale', handler)
    return () => ipcRenderer.removeListener('settings:scale', handler)
  },
  onRequest(listener) {
    const handler = (_event: IpcRendererEvent, open: boolean): void => listener(open)
    ipcRenderer.on('settings:request', handler)
    return () => ipcRenderer.removeListener('settings:request', handler)
  },
  visible: (open) => ipcRenderer.send('settings:visible', open)
}

contextBridge.exposeInMainWorld('hub', { settings, coding, composer, platform: process.platform })
