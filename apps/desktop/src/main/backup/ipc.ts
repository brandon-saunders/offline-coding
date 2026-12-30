import { app, dialog, shell, type BrowserWindow } from 'electron'
import { join } from 'node:path'
import { type BackupCommand, type BackupResponse } from '../../shared/backup'
import { practiceRoot, resetPractice } from '../coding'
import { message, Notice } from '../composer/storage'
import { Backups } from './store'
import type { Stored } from './format'

export function attachBackups(
  win: BrowserWindow,
  trusted: (event: Electron.IpcMainInvokeEvent) => boolean,
  flushComposer: () => void,
  refreshAppearance: () => void
): void {
  const hub = win.webContents
  const store = new Backups(app.getPath('userData'), practiceRoot, app.getVersion())
  const filters = [{ name: 'Offline Coding backup', extensions: ['ocbackup'] }]
  const custom = !!(process.env.TRACKER_DIR || process.env.OFFLINE_CODING_LEETCODE)
  let applying = false
  let dailyError: string | undefined
  let notice: string | undefined
  hub.ipc.handle('backup:begin', (event) => {
    if (!trusted(event) || applying) throw new Error('Unexpected profile initialization.')
    const pending = store.begin()
    applying = !!pending
    return pending
  })
  hub.ipc.handle('backup:finish', (event, success: boolean) => {
    if (!trusted(event) || !applying) throw new Error('Unexpected profile change.')
    hub.session.flushStorageData()
    store.finish(success === true)
    applying = false
    resetPractice()
    refreshAppearance()
    notice = success
      ? 'Backup restored. A recovery copy is available below.'
      : 'Restore failed. Your previous data was kept.'
    if (!success) dialog.showErrorBox('Restore failed', notice)
  })
  hub.ipc.handle(
    'backup:command',
    (event, command: BackupCommand, storage: Stored): BackupResponse => {
      if (!trusted(event) || applying) throw new Error('Unexpected backup request.')
      if (custom)
        return {
          error:
            'Backups require the built-in library and tracker. Close this custom workspace to use backups.'
        }
      const status = (): BackupResponse => ({
        entries: store.list(),
        automatic: store.automatic,
        error: dailyError
      })
      try {
        if (command.type !== 'status' && command.type !== 'cancel') notice = undefined
        switch (command.type) {
          case 'status': {
            return { ...status(), message: notice }
          }
          case 'automatic':
            if (typeof command.enabled !== 'boolean') throw new Error()
            store.automatic = command.enabled
            dailyError = undefined
            return status()
          case 'daily':
            if (store.due()) {
              flushComposer()
              store.create(storage, 'daily')
              dailyError = undefined
            }
            return {}
          case 'manual':
            flushComposer()
            store.create(storage, 'manual')
            return { ...status(), message: 'Backup saved on this device.' }
          case 'folder':
            void shell.openPath(store.folder)
            return {}
          case 'export': {
            const path = dialog.showSaveDialogSync(win, {
              title: 'Export backup',
              defaultPath: join(
                app.getPath('downloads'),
                'offline-coding-' + new Date().toISOString().slice(0, 10) + '.ocbackup'
              ),
              filters
            })
            if (!path) return {}
            flushComposer()
            store.exportTo(storage, path)
            return { message: 'Backup exported.' }
          }
          case 'import': {
            const files = dialog.showOpenDialogSync(win, {
              title: 'Import backup',
              properties: ['openFile'],
              filters
            })
            if (!files?.length) return {}
            return { preview: store.inspect(files[0]) }
          }
          case 'preview':
            return { preview: store.inspectLocal(command.id) }
          case 'cancel':
            store.cancel()
            return {}
          case 'restore': {
            const choice = dialog.showMessageBoxSync(win, {
              type: 'warning',
              message: 'Replace this profile’s data?',
              detail:
                'Offline Coding will save a recovery copy first, then reload. Session-only chats and unsaved changes will close. Provider connections will stay on this device.',
              buttons: ['Cancel', 'Replace and reload'],
              defaultId: 0,
              cancelId: 0
            })
            if (choice !== 1) return {}
            flushComposer()
            resetPractice()
            store.prepare(command.token, storage)
            // Use a full navigation so saved chats close before the file swap.
            setImmediate(() => {
              if (!hub.isDestroyed()) hub.reload()
            })
            return { message: 'Restoring…' }
          }
          default:
            throw new Notice('Unknown backup action.')
        }
      } catch (error) {
        const reason = message(error)
        if (command.type === 'daily') dailyError = 'Automatic backup failed. ' + reason
        return { error: reason }
      }
    }
  )
}
