import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import type { AppState, ProblemMeta } from '../../shared/coding.ts'
import { Notice, readValidated, writePrivate } from '../composer/storage.ts'

const entry = z.strictObject({
  key: z.string(),
  id: z.string(),
  num: z.number(),
  title: z.string(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  collection: z.enum(['leetcode', 'oa', 'project']),
  topic: z.string(),
  topicSlug: z.string(),
  folder: z.string(),
  runCommand: z.string()
})
export const archiveRecord = z.strictObject({ revision: z.uuid(), entries: z.array(entry) })
const initial = 'initial'
type Catalog = Pick<AppState, 'problems' | 'topics'>
export interface ArchiveChange {
  keys: string[]
  archive: boolean
  revision: string
}

export class Archive {
  readonly file: string
  constructor(base: string) {
    this.file = join(base, 'archived-problems.json')
  }
  private read(): z.infer<typeof archiveRecord> {
    if (!existsSync(this.file)) return { revision: initial, entries: [] }
    try {
      return readValidated(this.file, archiveRecord)
    } catch {
      throw new Notice(
        'The archive index could not be read. Recover archived-problems.json and restart.'
      )
    }
  }
  active(catalog: Catalog): Pick<AppState, 'problems' | 'topics' | 'archived' | 'archiveRevision'> {
    const { entries, revision } = this.read()
    const known = new Map(catalog.problems.map((p) => [p.key, p]))
    const hidden = new Set(entries.map((p) => p.key))
    const problems = catalog.problems.filter((p) => !hidden.has(p.key))
    const topics = catalog.topics.filter((t) =>
      problems.some((p) => p.topicSlug === t.slug && p.collection === t.collection)
    )
    return {
      problems,
      topics,
      archiveRevision: revision,
      archived: entries.map((p) => known.get(p.key) ?? { ...p, missing: true })
    }
  }
  change(catalog: Catalog, change: ArchiveChange): void {
    const { keys, archive, revision } = z
      .strictObject({
        keys: z.array(z.string().min(1).max(320)).min(1).max(25),
        archive: z.boolean(),
        revision: z.string()
      })
      .parse(change)
    const before = this.read()
    if (before.revision !== revision)
      throw new Notice('The archive changed. Refresh and try again.')
    const next = new Map<string, ProblemMeta>(before.entries.map((p) => [p.key, p]))
    const unique = new Set(keys)
    for (const key of unique) {
      const p = catalog.problems.find((p) => p.key === key)
      if (!p) throw new Notice('Source missing. Restore the original problem folder and try again.')
      if (archive) next.set(key, p)
      else next.delete(key)
    }
    if (next.size === before.entries.length) return
    const update = archiveRecord.parse({ revision: randomUUID(), entries: [...next.values()] })
    writePrivate(this.file, update)
    const after = this.read()
    if (
      after.revision !== update.revision ||
      keys.some((key) => after.entries.some((p) => p.key === key) !== archive)
    )
      throw new Notice('Archive state could not be verified. Check Tracker before retrying.')
  }
}
