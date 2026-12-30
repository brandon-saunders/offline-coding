import { app, type BrowserWindow } from 'electron'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { bundle, readRelease, type Release } from './manifest'
import { newer } from './version'
import type { UpdateCommand, UpdateStatus } from '../../shared/updates'

export function createUpdates(): (
  win: BrowserWindow,
  trusted: (event: Electron.IpcMainInvokeEvent) => boolean,
  flush: () => void
) => void {
  const profile = realpathSync(app.getPath('userData'))
  const folder = join(profile, 'updates')
  const disabled = join(folder, 'disabled')
  const current = realpathSync(resolve(dirname(process.execPath), '../..'))
  const version = app.getVersion()
  const key = join(__dirname, 'release.pub')
  const helper = join(process.resourcesPath, 'app.asar.unpacked/out/main/install-update')
  const local =
    app.isPackaged &&
    process.platform === 'darwin' &&
    existsSync(key) &&
    existsSync(helper) &&
    !current.startsWith(folder + sep)
  const channel = !app.isPackaged ? 'development' : local ? 'local' : 'manual'
  const publicKey = local ? readFileSync(key, 'utf8') : ''
  let status: UpdateStatus = { version, channel, automatic: false }
  let release: Release | undefined
  let installing = false
  let window: BrowserWindow | undefined

  function check(): UpdateStatus {
    if (!local) return status
    const next: UpdateStatus = {
      version,
      channel,
      automatic: !existsSync(disabled),
      checked: Date.now()
    }
    release = undefined
    try {
      if (existsSync(folder) && !lstatSync(folder).isDirectory()) throw new Error()
      const candidate = readRelease(folder, publicKey)
      if (candidate && newer(candidate.version, version)) {
        const path = bundle(folder, candidate.version)
        if (!lstatSync(path).isDirectory() || realpathSync(path) !== path) throw new Error()
        release = candidate
        next.available = candidate.version
        if (existsSync(join(dirname(path), 'failed')))
          next.error = 'Installation failed. Check the app permissions or prepare a fresh release.'
      }
    } catch {
      next.error = 'Could not verify the local release. Prepare a fresh release and try again.'
    }
    status = next
    return status
  }
  function notify(): void {
    if (!status.automatic) return
    const previous = status
    check()
    if (
      window &&
      !window.isDestroyed() &&
      (previous.available !== status.available ||
        previous.error !== status.error ||
        previous.automatic !== status.automatic)
    )
      window.webContents.send('updates:changed', status)
  }
  if (local) {
    if (!existsSync(disabled)) check()
    setInterval(notify, 15000).unref()
  }
  return (win, trusted, flush) => {
    window = win
    if (local) win.on('focus', notify)
    win.webContents.ipc.handle(
      'updates:command',
      async (event, command: UpdateCommand): Promise<UpdateStatus> => {
        if (!trusted(event)) throw new Error('Untrusted update request.')
        if (!local || command.type === 'status') return status
        if (command.type === 'automatic' && typeof command.enabled === 'boolean') {
          try {
            mkdirSync(folder, { recursive: true, mode: 0o700 })
            if (!lstatSync(folder).isDirectory()) throw new Error()
            if (command.enabled) rmSync(disabled, { force: true })
            else if (status.automatic) writeFileSync(disabled, '', { flag: 'wx', mode: 0o600 })
            if (command.enabled) return check()
            status = { ...status, automatic: false }
            return status
          } catch {
            return { ...status, error: 'Could not save your update preference.' }
          }
        }
        check()
        if (
          command.type === 'install' &&
          !installing &&
          release &&
          command.version === release.version
        ) {
          const target = release
          const path = bundle(folder, target.version)
          installing = true
          try {
            // Reject a damaged package before the user loses their running session.
            await promisify(execFile)(helper, ['verify', path, target.version, target.digest], {
              timeout: 30000
            })
          } catch {
            installing = false
            return {
              ...status,
              error: 'The app failed verification. Prepare a fresh local release.'
            }
          }
          try {
            if (win.isDestroyed()) throw new Error()
            flush()
            if (existsSync(join(profile, '.restore'))) throw new Error()
            rmSync(join(folder, target.version, 'failed'), { force: true })
            const child = spawn(
              helper,
              [String(process.pid), current, path, target.version, target.digest, profile, version],
              { detached: true, stdio: 'ignore', cwd: '/' }
            )
            await new Promise<void>((resolve, reject) => {
              child.once('error', reject)
              child.once('spawn', resolve)
            })
            child.unref()
            setImmediate(() => app.quit())
          } catch {
            installing = false
            return {
              ...status,
              error:
                'Could not install this release. Finish any active reply or restore and check the local build.'
            }
          }
        }
        return status
      }
    )
  }
}
