import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import type { AppState } from '../../shared/coding.ts'
import { readValidated, writePrivate, Notice } from '../composer/storage.ts'

// Profiles can share a tracker. Persist protection before exposing a submission
// to the editor, so removing its event later cannot downgrade the restored draft.
export function rememberProtectedSubmissions(base: string, progress: AppState['progress']): void {
  const imported = Object.keys(progress).filter((key) =>
    progress[key].attempts.some((a) => a.submission.protected === true)
  )
  if (!imported.length) return
  const file = join(base, 'protected-drafts.json')
  try {
    const keys = existsSync(file) ? readValidated(file, z.array(z.string())) : []
    const missing = imported.filter((k) => !keys.includes(k))
    if (!missing.length) return
    writePrivate(file, [...keys, ...missing])
    const stored = readValidated(file, z.array(z.string()))
    if (missing.some((k) => !stored.includes(k))) throw new Error()
  } catch {
    throw new Notice(
      'Could not preserve protected submissions. Check the desktop profile and retry.'
    )
  }
}

// Mark the problem before writing the first assisted draft. Ordinary edits and
// restarts must never downgrade the protection on a generated draft.
export function protectedDraft(base: string, key: string, mark = false): boolean {
  const file = join(base, 'protected-drafts.json')
  const keys = existsSync(file) ? readValidated(file, z.array(z.string())) : []
  if (keys.includes(key)) return true
  if (!mark) return false
  writePrivate(file, [...keys, key])
  return readValidated(file, z.array(z.string())).includes(key)
}
