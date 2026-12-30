import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Backups } from '../src/main/backup/store.ts'
import { decode, encode, snapshot } from '../src/main/backup/format.ts'
import { defaults } from '../src/shared/agents.ts'

const key = 'leetcode/0001-two-sum'
const draft = 'coding.draft.' + key
function fixture(t: TestContext): {
  home: string
  practice: string
  file: string
  events: string
  auth: string
  storage: Record<string, string>
  store: Backups
} {
  const dir = mkdtempSync(join(tmpdir(), 'offline-backup-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'profile')
  const practice = join(dir, 'practice')
  const file = join(dir, 'sample.ocbackup')
  const events = join(home, '.tracker/events.jsonl')
  const auth = join(home, 'composer/chatgpt-profile.json')
  const id = randomUUID()
  const list = JSON.stringify({ lists: [{ id, name: 'Review', keys: [key] }], pins: [id] })
  const storage = { [draft]: 'draft', 'coding.lists.v1': list, 'coding.width': '240' }
  mkdirSync(join(home, '.tracker'), { recursive: true })
  mkdirSync(join(home, 'composer/chats'), { recursive: true })
  writeFileSync(auth, 'private-session')
  writeFileSync(join(home, 'composer/providers.json'), 'private-connections')
  writeFileSync(join(home, 'composer/agents.json'), JSON.stringify(defaults()))
  writeFileSync(
    join(home, 'composer/chats', id + '.json'),
    JSON.stringify({
      id,
      title: 'Chat',
      updated: 1,
      session: false,
      pinned: false,
      draft: 'in progress',
      turns: []
    })
  )
  const event = {
    id: '1',
    type: 'complete',
    problem: key,
    ts: '2026-01-01T00:00:00Z',
    source: 'app',
    submission: {
      code: 'answer',
      result: { status: 'Accepted', total: 1, passed: 1, ms: 1, cases: [] }
    }
  }
  writeFileSync(events, JSON.stringify(event) + '\n')
  return {
    home,
    practice,
    file,
    events,
    auth,
    storage,
    store: new Backups(home, practice, '1.2.3')
  }
}
test('portable backups exclude connections and preview without writes, then support recovery', (t) => {
  const { home, file, events, auth, storage, store } = fixture(t)
  store.exportTo(storage, file)
  const bytes = readFileSync(file)
  const data = decode(bytes)
  assert.doesNotMatch(JSON.stringify(data), /private-session|private-connections/)
  assert.equal(data.chats[0].draft, 'in progress')
  writeFileSync(auth, 'destination')
  writeFileSync(events, '')
  const preview = store.inspect(file)
  assert.equal(preview.lists, 1)
  assert.equal(preview.chats, 1)
  assert.equal(preview.drafts, 1)
  assert.equal(preview.completions, 1)
  assert.equal(preview.submissions, 1)
  assert.equal(readFileSync(events, 'utf8'), '')
  store.cancel()
  assert.throws(() => store.prepare(preview.token, {}))
  assert.equal(store.list().length, 0)
  const confirm = store.inspect(file)
  writeFileSync(file, 'corrupt after preview')
  store.prepare(confirm.token, { [draft]: 'other' })
  assert.equal(store.list()[0].kind, 'recovery')
  assert.equal(readFileSync(events, 'utf8'), '')
  assert.deepEqual(store.begin(), { storage, reverted: false })
  store.finish(true)
  assert.equal(readFileSync(events, 'utf8'), data.events)
  assert.equal(readFileSync(auth, 'utf8'), 'destination')
  assert.ok(JSON.parse(readFileSync(join(home, 'protected-drafts.json'), 'utf8')).includes(key))
  const recovery = store.inspectLocal(store.list()[0].id)
  store.prepare(recovery.token, storage)
  assert.deepEqual(store.begin()?.storage, { [draft]: 'other' })
  store.finish(true)
  assert.equal(readFileSync(events, 'utf8'), '')
  assert.equal(readFileSync(auth, 'utf8'), 'destination')
})
test('interrupted and failed restores roll back files and preferences', (t) => {
  const { home, practice, file, events, storage, store } = fixture(t)
  store.exportTo(storage, file)
  writeFileSync(events, '')
  store.prepare(store.inspect(file).token, { [draft]: 'old' })
  store.begin()
  const again = new Backups(home, practice, '1')
  assert.deepEqual(again.begin(), { storage: { [draft]: 'old' }, reverted: true })
  again.finish(false)
  assert.equal(readFileSync(events, 'utf8'), '')
  assert.equal(again.begin(), null)
  assert.ok(!existsSync(join(home, 'protected-drafts.json')))
  store.prepare(store.inspect(file).token, {})
  store.begin()
  store.finish(false)
  assert.equal(readFileSync(events, 'utf8'), '')
})
test('restore does not start if a recovery copy cannot be saved', (t) => {
  const { store, storage, file, events } = fixture(t)
  store.exportTo(storage, file)
  const preview = store.inspect(file)
  writeFileSync(events, '')
  writeFileSync(store.folder, 'blocked')
  assert.throws(() => store.prepare(preview.token, storage), /recovery copy/)
  assert.equal(store.begin(), null)
  assert.equal(readFileSync(events, 'utf8'), '')
})

test('invalid, tampered and unsafe backup contents are rejected', (t) => {
  const { home, events, practice, file, storage, store } = fixture(t)
  const data = snapshot(home, storage, '1')
  const bytes = encode(data)
  bytes[bytes.length - 1] ^= 1
  assert.throws(() => decode(bytes))
  for (const bad of [
    { format: 2 },
    { events: '{}' },
    { storage: { auth: 'no' } },
    { chats: [{ ...data.chats[0], id: '../bad' }] },
    {
      packages: [
        {
          name: 'package-' + '1'.repeat(64),
          record: { version: 1, id: randomUUID(), key, folder: '../bad', count: 1, hashes: {} },
          contents: {}
        }
      ]
    }
  ]) {
    writeFileSync(file, encode({ ...data, ...bad } as typeof data))
    assert.throws(() => store.inspect(file))
  }
  assert.throws(() => store.inspectLocal('../../bad'))
  assert.throws(() => store.exportTo({}, join(home, 'secret.ocbackup')))
  assert.throws(() => decode(Buffer.from('abc')))
  assert.equal(readFileSync(events, 'utf8'), data.events)
  rmSync(events)
  symlinkSync(join(home, 'composer/chatgpt-profile.json'), events)
  assert.throws(() => snapshot(home, storage, '1'))
  assert.ok(!existsSync(practice))
})
test('daily backups rotate independently of manual and recovery copies', (t) => {
  const { store, storage } = fixture(t)
  store.create(storage, 'manual')
  for (let i = 1; i <= 9; i++)
    writeFileSync(
      join(store.folder, 'daily-' + (Date.now() - i * 86400000) + '-' + randomUUID() + '.ocbackup'),
      'old'
    )
  store.automatic = false
  store.create(storage, 'daily')
  assert.equal(store.list().length, 10)
  store.automatic = true
  store.create(storage, 'daily')
  store.create(storage, 'daily')
  assert.equal(store.list().filter((e) => e.kind === 'daily').length, 7)
  assert.equal(store.list().filter((e) => e.kind === 'manual').length, 1)
  assert.equal(store.due(), false)
  assert.equal(store.due(new Date(Date.now() + 86400000)), true)
})
