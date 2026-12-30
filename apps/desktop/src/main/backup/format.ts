import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { z } from 'zod'
import { settingsSchema } from '../../shared/agents.ts'
import { appearanceSchema } from '../../shared/appearance.ts'
import { storageKey, type BackupPreview } from '../../shared/backup.ts'
import { chatSchema } from '../../shared/composer.ts'
import { archiveRecord } from '../coding/archive.ts'
import { packageFiles, packageRecord } from '../coding/library.ts'
import { Notice } from '../composer/storage.ts'
import { readProgress } from '../../../../../modules/leetcode/dashboard/server/progress.ts'

const maxBytes = 128 * 1024 * 1024
const header = Buffer.from('OCBACKUP1\n')
const hash = (data: Buffer): Buffer => createHash('sha256').update(data).digest()
const key = z
  .string()
  .min(1)
  .max(320)
  .regex(/^(?:leetcode|project-based|oa-prep)\/[a-z0-9/-]+$/)
const submission = z.object({
  code: z.string(),
  protected: z.literal(true).optional(),
  result: z.object({
    status: z.string(),
    passed: z.int(),
    total: z.int(),
    ms: z.number(),
    cases: z.array(z.object({ input: z.string(), output: z.string(), expected: z.string() }))
  })
})
const event = z.object({
  id: z.string().min(1),
  ts: z.string().refine((v) => Number.isFinite(Date.parse(v))),
  problem: key
})
const trackerEvent = z.discriminatedUnion('type', [
  event.extend({ type: z.literal('attempt'), submission }),
  event.extend({ type: z.literal('complete'), submission: submission.optional() }),
  event.extend({ type: z.literal('remove'), target: z.string() }),
  event.extend({ type: z.literal('stage'), stage: z.int().min(0).max(4) })
])
const lists = z.object({
  lists: z.array(z.object({ id: z.uuid(), name: z.string(), keys: z.array(key) })),
  pins: z.array(z.string())
})
const schema = z.strictObject({
  format: z.literal(1),
  created: z.int().positive().max(8640000000000000),
  version: z.string().max(60),
  storage: z.record(z.string().regex(storageKey), z.string()),
  events: z.string(),
  protected: z.array(key),
  archive: archiveRecord.nullable(),
  appearance: appearanceSchema.nullable(),
  agents: settingsSchema.nullable(),
  chats: z.array(chatSchema.refine((c) => !c.session && !c.patch && !c.review)),
  packages: z.array(
    z.strictObject({
      name: z.string().regex(/^package-[a-f0-9]{64}$/),
      record: packageRecord,
      contents: z.record(z.string(), z.string())
    })
  )
})
export type Snapshot = z.infer<typeof schema>
export type Stored = Record<string, string>
export function validate(input: unknown): Snapshot {
  const data = schema.parse(input)
  for (const [name, value] of Object.entries(data.storage)) {
    if (name.startsWith('coding.draft.')) key.parse(name.slice('coding.draft.'.length))
    else if (name === 'coding.lists.v1') lists.parse(JSON.parse(value))
    else if (!['coding.last', 'coding.lastList'].includes(name)) {
      const parsed = JSON.parse(value)
      if (name === 'coding.composerTabs')
        z.object({ ids: z.array(z.string()), active: z.string() }).parse(parsed)
      else if (name === 'coding.favoriteModels') z.array(z.string()).parse(parsed)
      else if (['coding.width', 'coding.composerWidth', 'coding.problemWidth'].includes(name))
        z.number().parse(parsed)
      else z.boolean().parse(parsed)
    }
  }
  for (const line of data.events.split('\n')) if (line.trim()) trackerEvent.parse(JSON.parse(line))
  const ids = new Set<string>()
  for (const chat of data.chats) {
    if (ids.has(chat.id.toLowerCase())) throw new Error('Repeated chat')
    ids.add(chat.id.toLowerCase())
  }
  for (const item of data.packages) {
    const paths = packageFiles(item.record.folder)
    if (
      ids.has(item.name) ||
      Object.keys(item.contents).length !== paths.length ||
      Object.keys(item.record.hashes).length !== paths.length
    )
      throw new Error('Invalid package')
    ids.add(item.name)
    for (const file of paths) {
      const text = item.contents[file]
      if (
        typeof text !== 'string' ||
        Buffer.byteLength(text) > 2 * 1024 * 1024 ||
        hash(Buffer.from(text)).toString('hex') !== item.record.hashes[file]
      )
        throw new Error('Invalid package file')
    }
  }
  return data
}

function localFile(base: string, name: string): string {
  const file = join(base, name)
  if (realpathSync(file) !== file || lstatSync(file).isSymbolicLink())
    throw new Error('Unexpected link')
  return file
}

export function readBounded(file: string): Buffer {
  const info = lstatSync(file)
  if (!info.isFile() || info.size > maxBytes) throw new Notice('Choose a backup file up to 128 MB.')
  return readFileSync(file)
}

export function snapshot(base: string, storage: Stored, version: string): Snapshot {
  base = realpathSync(base)
  let remaining = maxBytes
  function read(name: string): string {
    const bytes = readBounded(localFile(base, name))
    remaining -= bytes.length
    if (remaining < 0) throw new Notice('This profile exceeds the 128 MB backup limit.')
    return bytes.toString('utf8')
  }
  const json = (name: string): unknown =>
    existsSync(join(base, name)) ? JSON.parse(read(name)) : null
  const list = (dir: string): string[] =>
    existsSync(join(base, dir)) ? readdirSync(localFile(base, dir)) : []
  const chats = list('composer/chats')
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const chat = chatSchema.parse(json('composer/chats/' + f))
      if (chat.id + '.json' !== f) throw new Error('Invalid chat')
      return chat
    })
  const packages = list('verified-library')
    .filter((f) => f.startsWith('package-'))
    .map((name) => {
      const dir = 'verified-library/' + name + '/'
      const record = packageRecord.parse(json(dir + 'verified.json'))
      return {
        name,
        record,
        contents: Object.fromEntries(packageFiles(record.folder).map((f) => [f, read(dir + f)]))
      }
    })
  return validate({
    format: 1,
    created: Date.now(),
    version,
    storage,
    chats,
    packages,
    events: existsSync(join(base, '.tracker/events.jsonl')) ? read('.tracker/events.jsonl') : '',
    protected: json('protected-drafts.json') ?? [],
    archive: json('archived-problems.json'),
    agents: json('composer/agents.json'),
    appearance: json('appearance.json')
  })
}

export function encode(data: Snapshot): Buffer {
  const bytes = Buffer.from(JSON.stringify(data))
  if (bytes.length > maxBytes) throw new Notice('This profile exceeds the 128 MB backup limit.')
  const payload = gzipSync(bytes, { level: 1 })
  const file = Buffer.concat([header, hash(payload), payload])
  if (file.length > maxBytes) throw new Notice('This backup exceeds 128 MB.')
  return file
}

export function decode(bytes: Buffer): Snapshot {
  try {
    const payload = bytes.subarray(header.length + 32)
    if (
      bytes.length > maxBytes ||
      !bytes.subarray(0, header.length).equals(header) ||
      !hash(payload).equals(bytes.subarray(header.length, header.length + 32))
    )
      throw new Error()
    return validate(JSON.parse(gunzipSync(payload, { maxOutputLength: maxBytes }).toString('utf8')))
  } catch {
    throw new Notice('This backup is damaged or uses an unsupported format. Choose another file.')
  }
}

export function summarize(data: Snapshot, base: string, token: string): BackupPreview {
  const progress = Object.values(readProgress(join(base, '.tracker/events.jsonl')))
  return {
    token,
    created: data.created,
    version: data.version,
    problems: data.packages.length,
    drafts: Object.keys(data.storage).filter((k) => k.startsWith('coding.draft.')).length,
    lists: lists.parse(JSON.parse(data.storage['coding.lists.v1'] ?? '{"lists":[],"pins":[]}'))
      .lists.length,
    chats: data.chats.length,
    completions: progress.reduce((n, p) => n + p.completions.length, 0),
    submissions: progress.reduce((n, p) => n + p.attempts.length, 0)
  }
}
