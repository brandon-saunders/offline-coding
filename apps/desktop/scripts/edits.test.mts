import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { makeEdit } from '../src/main/composer/edits.ts'
import { protectedDraft } from '../src/main/coding/provenance.ts'
import { defaults } from '../src/shared/agents.ts'
import { Connections } from '../src/main/composer/providers/connections.ts'
import { Conversations } from '../src/main/composer/chat.ts'
import { respond } from '../src/main/composer/coordinator.ts'
import type { View, Workspace } from '../src/shared/workspace.ts'

const proposal = {
  start: 2,
  end: 2,
  original: '    return 1',
  replacement: '    return 2',
  description: 'Keep neighboring lines.'
}
const code = 'def sample():\n    return 1\n# keep me\n'
test('draft edits use exact visible lines, preserve other code and reject extra fields', () => {
  const change = makeEdit(code, JSON.stringify(proposal))
  assert.equal(change.after, 'def sample():\n    return 2\n# keep me\n')
  assert.match(change.diff, /− 2/)
  assert.throws(() => makeEdit('changed', JSON.stringify(proposal)))
  assert.throws(() => makeEdit(code, JSON.stringify({ ...proposal, action: 'submit' })))
})

test('preview, apply, protected provenance, safe undo, stale changes and unavailable isolation', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'patch-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const agents = defaults()
  for (const profile of agents.profiles) profile.choice = { provider: 'ollama', model: 'local' }
  const connections = new Connections(
    dir,
    {
      ollama: {
        discover: async () => ({
          state: 'ready',
          detail: '',
          models: [{ id: 'local', efforts: [], structured: true, vision: false }]
        }),
        stream: async (req, _signal, delta) =>
          delta(
            JSON.stringify(
              req.instructions.startsWith('Identify a single') ? { target: null } : proposal
            )
          )
      }
    },
    () => {}
  )
  await connections.call({ type: 'enable', id: 'ollama' })
  const key = 'leetcode/0001-sample'
  const page = { page: 'Problem' as const, key, location: 'x' }
  const view: View = {
    page: 'Problem',
    busy: false,
    location: 'x',
    editor: { key, code, revision: crypto.randomUUID() }
  }
  let writes = 0
  let fail = false
  const workspace: Workspace = {
    load: async () => ({
      topics: [],
      progress: {},
      repoPath: '',
      problems: [
        {
          title: 'Sample',
          id: '1',
          key,
          num: 1,
          collection: 'leetcode',
          difficulty: 'Easy',
          topic: 'Test',
          topicSlug: 'test',
          folder: '',
          runCommand: '1'
        }
      ]
    }),
    statement: async () => null,
    send: async (cmd) => {
      if (cmd.type === 'replace') {
        if (fail) throw new Error('sensitive path')
        assert.ok(protectedDraft(dir, key))
        writes++
        view.editor = { key, code: cmd.after, revision: crypto.randomUUID() }
      }
      return structuredClone(view)
    }
  }
  const history = new Conversations(
    dir,
    () => {},
    (ctx) =>
      respond(ctx, {
        agents: () => agents,
        workspace,
        connections,
        protect: (key) => protectedDraft(dir, key, true)
      })
  )
  const res = history.call({ type: 'new', session: true })
  assert.ok(res.ok && res.id)
  const id = res.id
  const chat = history.chats.get(id)!
  const send = async (text: string, patch?: string): Promise<void> => {
    assert.ok(history.call({ type: 'send', text, id, page, patch }).ok)
    for (let i = 0; i < 100 && history.active.has(id) && !chat.review; i++) await wait(2)
  }
  await send('Show a fix')
  assert.equal(chat.patch?.status, 'preview')
  assert.equal(writes, 0)
  const expired = chat.patch!.id
  history.invalidate()
  await send('Apply it', expired)
  assert.equal(writes, 0)
  assert.match(chat.turns.at(-1)?.error ?? '', /no longer active/)
  await send('Show a fix')
  await send('Apply it', chat.patch?.id)
  assert.equal(writes, 1)
  assert.equal(chat.patch?.status, 'applied')
  history.call({ type: 'preferences', id, value: { style: 'Hints only', limits: 'Read only' } })
  await send('Undo', chat.patch?.id)
  assert.match(chat.turns.at(-1)?.error ?? '', /disabled/)
  assert.equal(writes, 1)
  history.call({ type: 'preferences', id, value: { style: 'Hints only' } })
  await send('Undo', chat.patch?.id)
  assert.equal(view.editor?.code, code)
  history.call({ type: 'preferences', id, value: { style: 'Auto' } })
  await send('Run examples')
  assert.match(chat.turns.at(-1)?.error ?? '', /unavailable/)
  await send('Show a fix')
  await send('Apply it')
  assert.ok(chat.review)
  view.editor!.revision = crypto.randomUUID()
  history.call({ type: 'review', id, review: chat.review.id, accept: true })
  await wait(4)
  assert.match(chat.turns.at(-1)?.error ?? '', /changed/)
  assert.equal(writes, 2)
  agents.profiles[2].actions.edit = 'requested'
  history.call({ type: 'preferences', id, value: { style: 'Direct edits' } })
  fail = true
  await send('Fix my draft')
  assert.equal(writes, 2)
  assert.doesNotMatch(chat.turns.at(-1)?.error ?? '', /sensitive/)
  fail = false
  await send('Fix my draft')
  assert.equal(writes, 3)
  view.editor!.code += 'changed'
  await send('Undo', chat.patch?.id)
  assert.equal(writes, 3)
  assert.equal(chat.turns.at(-1)?.status, 'failed')
})
