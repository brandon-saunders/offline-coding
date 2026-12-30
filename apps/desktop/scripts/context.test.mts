import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, rmSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { matches, type Entry } from '../src/main/composer/context.ts'
import { safeHint, preferHints } from '../src/main/composer/teaching.ts'
import { defaults } from '../src/shared/agents.ts'
import { Conversations } from '../src/main/composer/chat.ts'
import { Connections } from '../src/main/composer/providers/connections.ts'
import { respond } from '../src/main/composer/coordinator.ts'
import type { View, Workspace } from '../src/shared/workspace.ts'

const two: Entry = {
  id: '1',
  key: 'leetcode/0001-two-sum',
  title: 'Two Sum',
  collection: 'leetcode',
  topic: 'Arrays',
  topicSlug: 'arrays',
  difficulty: 'Easy',
  folder: 'leetcode/arrays/0001-two-sum',
  num: 1,
  runCommand: '1'
}
const binary = { ...two, id: '704', key: 'leetcode/0704-binary-search', title: 'Binary Search' }
test('whole-library references include aliases and preserve ambiguity', () => {
  const oa: Entry = {
    ...two,
    id: 'abc-1',
    key: 'oa-prep/company/01-sample',
    title: 'Revenue',
    runCommand: 'abc 1',
    collection: 'oa'
  }
  const all = [two, binary, oa]
  for (const text of [
    'Why does Two Sum…',
    '#1',
    'LC 1',
    'https://leetcode.com/problems/two-sum/',
    'two-sum'
  ])
    assert.deepEqual(matches(text, all), [two])
  assert.deepEqual(matches('Open abc 1', all), [oa])
  assert.deepEqual(matches('Compare Two Sum and Binary Search', all), [two, binary])
  assert.equal(matches('Two Sum', [two, { ...oa, title: 'Two Sum' }]).length, 2)
  assert.deepEqual(
    matches('Two Sum II', [two, { ...binary, title: 'Two Sum II' }]).map((p) => p.id),
    ['704']
  )
  assert.deepEqual(matches('How do I add a node?', all), [])
  for (const prompt of [
    'Please don’t give me the full solution.',
    "Don't give me the answer yet",
    'Can you explain this without giving away the answer?',
    'Walk me through this without spoilers',
    'Give me hints only',
    'No spoilers please',
    'No spoilers please. Explain "Two Sum".',
    'Explain Two Sum.\nHints only',
    'Please don’t show the answer.',
    "Help me with Two Sum but don't show me the solution",
    "Explain the invariant and don't give me the answer"
  ])
    assert.ok(preferHints(prompt), prompt)
  for (const prompt of [
    'I have no code yet, where do I start?',
    'What should I return if there is no solution?',
    'The note said "no spoilers"',
    'This works without code changes.',
    'How do I turn off hints only mode?',
    '```text\nNo code\n```'
  ])
    assert.equal(preferHints(prompt), false, prompt)
  for (const leak of [
    'def solution(): return answer',
    'Is the answer 42?',
    'Could the answer be [0, 1]?',
    'Use a map. What next?'
  ])
    assert.match(safeHint(leak, 'Two Sum'), /indices/)
})

test('visible context only, wait for exact source, stale runs and no spoilers', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'view-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const settings = defaults()
  for (const p of settings.profiles) p.choice = { provider: 'ollama', model: 'test' }
  const asked: string[] = []
  let view: View = {
    page: 'Tracker',
    location: 'start',
    busy: false,
    filters: { q: 'binary', topic: '', stage: null, diff: 'All', sort: 'id' }
  }
  const workspace: Workspace = {
    load: async () => ({ repoPath: '', topics: [], problems: [two, binary], progress: {} }),
    statement: async (key) => {
      assert.equal(key, two.key)
      return 'statement text'
    },
    send: async (command) => {
      if (command.type === 'open') {
        assert.equal(command.key, two.key)
        await wait(2)
        view = {
          page: 'Problem',
          location: 'problem',
          busy: false,
          editor: {
            key: two.key,
            revision: crypto.randomUUID(),
            code: 'seen[x] = i',
            result: { stale: true, trace: 'STALE_OUTPUT', passed: 0, total: 1, status: 'failed' }
          }
        }
      }
      return view
    }
  }
  const connections = new Connections(
    base,
    {
      ollama: {
        async discover() {
          return {
            state: 'ready',
            detail: '',
            models: [{ id: 'test', efforts: [], vision: false, structured: true }]
          }
        },
        async stream(request, _signal, delta) {
          asked.push(request.input)
          if (request.input.includes('Why does Two Sum')) assert.equal(view.editor?.key, two.key)
          delta(
            request.structured
              ? JSON.stringify({ target: null })
              : 'def solution(): return complete'
          )
        }
      }
    },
    () => {}
  )
  await connections.call({ type: 'enable', id: 'ollama' })
  const conversations = new Conversations(
    base,
    () => {},
    (ctx) => respond(ctx, { workspace, connections, agents: () => settings })
  )
  const result = conversations.call({ type: 'new', session: true })
  assert.ok(result.ok && result.id)
  const id = result.id
  const send = async (text: string, omit: string[] = []): Promise<void> => {
    assert.ok(
      conversations.call({
        type: 'send',
        id,
        text,
        page: { page: view.page, location: view.location, key: view.editor?.key },
        omit
      }).ok
    )
    for (let i = 0; i < 100 && conversations.active.has(id); i++) await wait(5)
  }
  await send('What should I practice?')
  assert.doesNotMatch(asked.join(' '), /Binary Search|seen\[x\]/)
  await send('Why does Two Sum return the same index twice?')
  assert.match(asked.at(-1)!, /seen\[x\]/)
  assert.doesNotMatch(asked.at(-1)!, /STALE_OUTPUT/)
  await send('No spoilers, give me one hint', ['draft', 'statement', 'conversation'])
  assert.doesNotMatch(asked.at(-1)!, /seen\[x\]|statement text/)
  const chat = conversations.chats.get(id)!
  assert.equal(chat.preferences.style, 'Hints only')
  assert.doesNotMatch(chat.turns.at(-1)!.answer, /complete/)
  assert.equal(chat.turns[1].page.key, two.key)
  assert.equal(chat.turns.length, 3)
})
