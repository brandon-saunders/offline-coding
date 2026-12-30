import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { Conversations } from '../src/main/composer/chat.ts'
import type { ChatEvent } from '../src/shared/composer.ts'

test('a streamed conversation keeps drafts, survives restart, and clears private data', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'chat-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const events: ChatEvent[] = []
  const history = new Conversations(
    dir,
    (event) => events.push(structuredClone(event)),
    async ({ turn, signal, notify }) => {
      turn.answer = 'Partial'
      notify()
      await wait(10000, undefined, { signal })
    }
  )
  const first = history.call({ type: 'new', session: false })
  const privateChat = history.call({ type: 'new', session: true })
  assert.ok(first.ok && first.id && privateChat.ok && privateChat.id)
  const id = first.id
  const send = { type: 'send', id, text: 'Why?', page: { page: 'Tracker' } }
  assert.ok(history.call(send).ok)
  assert.equal(history.call(send).ok, false)
  history.call({ type: 'draft', id, text: 'Next question' })
  history.call({ type: 'draft', id: privateChat.id, text: 'Private draft' })
  await wait(80)
  assert.ok(events.some((e) => e.type === 'update' && e.chat.turns.at(-1)?.answer === 'Partial'))
  history.call({ type: 'stop', id })
  await wait(5)
  history.call({ type: 'rename', id, title: 'Learning' })
  history.call({ type: 'pin', id })
  history.close()
  const reopened = new Conversations(
    dir,
    () => {},
    async ({ turn }) => {
      turn.receipts.push('Done')
      throw Error('private payload')
    }
  )
  assert.equal(reopened.chats.size, 1)
  const saved = reopened.chats.get(id)!
  assert.equal(saved.title, 'Learning')
  assert.ok(saved.pinned)
  assert.equal(saved.turns[0].status, 'stopped')
  assert.equal(saved.draft, 'Next question')
  assert.equal(
    reopened.call({ ...send, retry: saved.turns[0].id, page: { page: 'Problem' } }).ok,
    false
  )
  assert.equal(
    reopened.call({ ...send, retry: saved.turns[0].id, files: [crypto.randomUUID()] }).ok,
    false
  )
  assert.ok(reopened.call({ ...send, retry: saved.turns[0].id }).ok)
  await wait(1)
  assert.doesNotMatch(saved.turns[1].error ?? '', /private payload/)
  assert.equal(reopened.call({ ...send, retry: saved.turns[1].id }).ok, false)
  assert.equal(reopened.call({ type: 'delete', id: '../../other' }).ok, false)
  assert.equal(reopened.call({ type: 'clear' }).ok, true)
  assert.deepEqual(readdirSync(join(dir, 'chats')), [])
})
