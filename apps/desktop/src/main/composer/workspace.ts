import { randomUUID } from 'node:crypto'
import type { BrowserWindow } from 'electron'
import { viewSchema, type View, type ViewCommand } from '../../shared/workspace.ts'
import { Notice } from './storage.ts'

export function attachWorkspace(
  hub: BrowserWindow['webContents'],
  trusted: (event: Electron.IpcMainInvokeEvent) => void
): (command: ViewCommand, signal?: AbortSignal) => Promise<View> {
  const calls = new Map<string, (value: unknown) => void>()
  const clear = (): void => {
    for (const reply of calls.values()) reply(null)
  }
  hub.on('did-navigate', clear)
  hub.once('destroyed', clear)
  hub.ipc.handle('composer:view', (event, id: unknown, value: unknown) => {
    trusted(event)
    if (typeof id === 'string') calls.get(id)?.(value)
  })
  return (command, signal) =>
    new Promise<View>((resolve, reject) => {
      signal?.throwIfAborted()
      const id = randomUUID()
      const cancel = (): void => complete(null)
      const timer = setTimeout(cancel, 10000)
      function complete(input: unknown): void {
        calls.delete(id)
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
        const view = viewSchema.safeParse(input)
        if (!view.success || hub.isDestroyed()) {
          reject(
            new Notice(
              'The visible workspace changed or could not save. Check the current page and try again.'
            )
          )
          return
        }
        const current = view.data
        // A sidebar list changes the navigation context, not the active problem.
        const route = new URL(hub.getURL()).hash
          .slice(1)
          .replace(/^([^?]+)\?list=[\w-]+$/, '$1')
          .replace(/^\/coding\/tracker\?archived$/, '/coding/tracker')
        const expected = '/coding/' + current.page.toLowerCase()
        if (
          current.page === 'Problem'
            ? !current.editor ||
              ![expected, expected + '/' + current.editor.key].includes(decodeURI(route))
            : current.editor || route !== expected
        ) {
          reject(new Notice('The visible page changed. Try again.'))
          return
        }
        resolve(current)
      }
      calls.set(id, complete)
      signal?.addEventListener('abort', cancel, { once: true })
      hub.send('composer:workspace', { id, command })
    })
}
