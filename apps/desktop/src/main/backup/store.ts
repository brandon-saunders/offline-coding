import { randomUUID } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { scanRepo } from '../../../../../modules/leetcode/dashboard/server/repo.ts'
import { type BackupEntry, type BackupKind, type BackupPreview } from '../../shared/backup.ts'
import { Library, packageFiles } from '../coding/library.ts'
import { Notice } from '../composer/storage.ts'
import {
  decode,
  encode,
  readBounded,
  snapshot,
  summarize,
  type Snapshot,
  type Stored
} from './format.ts'

const pattern = /^(daily|manual|recovery)-(\d{13})-[a-f0-9-]{36}\.ocbackup$/
const managed = [
  'verified-library',
  '.tracker/events.jsonl',
  'protected-drafts.json',
  'archived-problems.json',
  'appearance.json',
  'composer/agents.json',
  'composer/chats'
]
function directory(path: string): string {
  mkdirSync(path, { recursive: true, mode: 0o700 })
  if (!lstatSync(path).isDirectory()) throw new Notice('Use a local folder for backup data.')
  return path
}
function write(path: string, text: string | Buffer, flush = false): void {
  directory(dirname(path))
  writeFileSync(path, text, { mode: 0o600, flag: 'wx', flush })
}
function atomic(path: string, bytes: Buffer): void {
  const temp = join(dirname(path), '.' + randomUUID() + '.tmp')
  try {
    write(temp, bytes, true)
    if (!readFileSync(temp).equals(bytes)) throw new Error('Write verification failed')
    renameSync(temp, path)
  } finally {
    rmSync(temp, { force: true })
  }
}

function stage(path: string, data: Snapshot, practice: string, external: boolean): void {
  const save = (file: string, value: unknown): void => {
    if (value !== null) write(join(path, file), JSON.stringify(value))
  }
  write(join(path, '.tracker/events.jsonl'), data.events)
  save('archived-problems.json', data.archive)
  save('appearance.json', data.appearance)
  save('composer/agents.json', data.agents)
  for (const chat of data.chats) save('composer/chats/' + chat.id + '.json', chat)
  const protectedKeys = new Set(data.protected)
  // A portable file can contain arbitrary Python, even for a bundled problem.
  if (external) {
    for (const name of Object.keys(data.storage))
      if (name.startsWith('coding.draft.')) protectedKeys.add(name.slice('coding.draft.'.length))
    for (const line of data.events.split('\n')) {
      if (!line.trim()) continue
      const event = JSON.parse(line)
      if (event.submission) protectedKeys.add(event.problem)
    }
  }
  for (const item of data.packages) {
    const folder = join('verified-library', item.name)
    save(join(folder, 'verified.json'), item.record)
    for (const file of packageFiles(item.record.folder))
      write(join(path, folder, file), item.contents[file])
    protectedKeys.add(item.record.key)
  }
  save('protected-drafts.json', [...protectedKeys])
  const checked = new Library(path, practice).scan(scanRepo(practice))
  if (checked.unavailable || checked.roots.size !== data.packages.length)
    throw new Notice('A problem is damaged or conflicts with the starter library.')
}

export class Backups {
  readonly folder: string
  private readonly transaction: string
  private preview?: { token: string; data: Snapshot; external: boolean }
  private readonly base: string
  private readonly practice: string
  private readonly version: string
  constructor(base: string, practice: string, version: string) {
    this.base = base
    this.practice = practice
    this.version = version
    this.folder = join(base, 'backups')
    this.transaction = join(base, '.restore')
  }
  get automatic(): boolean {
    return !existsSync(join(this.folder, 'disabled'))
  }
  set automatic(enabled: boolean) {
    const file = join(directory(this.folder), 'disabled')
    if (enabled) rmSync(file, { force: true })
    else if (this.automatic) write(file, '')
  }
  list(): BackupEntry[] {
    if (!existsSync(this.folder)) return []
    return readdirSync(directory(this.folder))
      .flatMap((id) => {
        const match = id.match(pattern)
        if (!match) return []
        const stat = lstatSync(join(this.folder, id))
        return stat.isFile()
          ? [{ id, kind: match[1] as BackupKind, created: Number(match[2]), bytes: stat.size }]
          : []
      })
      .sort((a, b) => b.created - a.created)
  }
  due(now = new Date()): boolean {
    return (
      this.automatic &&
      !this.list().some(
        (e) => e.kind === 'daily' && new Date(e.created).toDateString() === now.toDateString()
      )
    )
  }
  private capture(storage: Stored): Snapshot {
    try {
      return snapshot(this.base, storage, this.version)
    } catch (error) {
      if (error instanceof Notice) throw error
      throw new Notice('A profile file could not be read or validated. No data was replaced.')
    }
  }
  private save(data: Snapshot, kind: BackupKind): string {
    const path = join(
      directory(this.folder),
      kind + '-' + data.created + '-' + randomUUID() + '.ocbackup'
    )
    atomic(path, encode(data))
    if (kind === 'daily') {
      for (const old of this.list()
        .filter((e) => e.kind === 'daily')
        .slice(7))
        rmSync(join(this.folder, old.id))
    }
    return path
  }
  create(storage: Stored, kind: 'daily' | 'manual'): void {
    if (kind === 'manual' || this.due()) this.save(this.capture(storage), kind)
  }
  exportTo(storage: Stored, target: string): void {
    const parent = realpathSync(dirname(target))
    const base = realpathSync(this.base)
    if (!target.endsWith('.ocbackup') || parent === base || parent.startsWith(base + sep))
      throw new Notice('Save an .ocbackup file outside the active profile.')
    atomic(target, encode(this.capture(storage)))
  }
  inspectLocal(id: string): BackupPreview {
    if (!this.list().some((e) => e.id === id))
      throw new Notice('That backup is no longer available.')
    return this.inspect(join(this.folder, id), false)
  }
  inspect(file: string, external = true): BackupPreview {
    this.cancel()
    const data = decode(readBounded(file))
    const temp = mkdtempSync(join(this.base, '.preview-'))
    try {
      stage(temp, data, this.practice, external)
      const token = randomUUID()
      const preview = summarize(data, temp, token)
      this.preview = { token, data, external }
      return preview
    } finally {
      rmSync(temp, { recursive: true, force: true })
    }
  }
  cancel(): void {
    this.preview = undefined
  }

  // Nothing in the active profile is replaced until the next page load.
  prepare(token: string, storage: Stored): void {
    const candidate = this.preview
    if (!candidate || candidate.token !== token) throw new Notice('Preview the backup again.')
    if (existsSync(this.transaction))
      throw new Notice('Reopen the app to finish the previous restore.')
    const old = this.capture(storage)
    const temp = mkdtempSync(join(this.base, '.prepare-'))
    try {
      stage(join(temp, 'next'), candidate.data, this.practice, candidate.external)
      write(
        join(temp, 'storage.json'),
        JSON.stringify({ before: old.storage, after: candidate.data.storage }),
        true
      )
      // Verify that the saved file can actually rebuild this profile before replacing it.
      try {
        const recovery = this.save(old, 'recovery')
        const check = join(temp, 'check')
        stage(check, decode(readBounded(recovery)), this.practice, false)
        rmSync(check, { recursive: true })
      } catch {
        throw new Notice('Could not save and verify a recovery copy. Your profile was left intact.')
      }
      renameSync(temp, this.transaction)
      this.cancel()
    } finally {
      rmSync(temp, { recursive: true, force: true })
    }
  }
  // Each previous item is either saved under old/ or marked as originally absent.
  // This also makes rollback idempotent if the process exits between renames.
  begin(): { storage: Stored; reverted: boolean } | null {
    const dir = this.transaction
    if (!existsSync(dir)) return null
    const { before, after } = JSON.parse(readFileSync(join(dir, 'storage.json'), 'utf8'))
    if (!existsSync(join(dir, 'started'))) {
      write(join(dir, 'started'), '', true)
      try {
        for (const name of managed) {
          const dest = join(this.base, name)
          const next = join(dir, 'next', name)
          const old = join(dir, 'old', name)
          directory(dirname(dest))
          directory(dirname(old))
          if (existsSync(dest)) renameSync(dest, old)
          else write(old + '.absent', '')
          if (existsSync(next)) renameSync(next, dest)
        }
        return { storage: after, reverted: false }
      } catch {
        /* Restore the prior data below. */
      }
    }
    this.rollback()
    return { storage: before, reverted: true }
  }
  private rollback(): void {
    for (const name of managed) {
      const old = join(this.transaction, 'old', name)
      const dest = join(this.base, name)
      if (existsSync(old) || existsSync(old + '.absent'))
        rmSync(dest, { recursive: true, force: true })
      if (existsSync(old)) renameSync(old, dest)
    }
  }
  finish(success: boolean): void {
    if (!success) this.rollback()
    const done = join(this.base, '.completed-' + randomUUID())
    renameSync(this.transaction, done)
    rmSync(done, { recursive: true, force: true })
  }
}
