import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { Agents } from '../src/main/composer/agents.ts'
import { defaults, preset, route, permission } from '../src/shared/agents.ts'
import { type Connection } from '../src/shared/providers.ts'
import { Conversations } from '../src/main/composer/chat.ts'
import { respond } from '../src/main/composer/coordinator.ts'
import { Connections } from '../src/main/composer/providers/connections.ts'
import type { Inference } from '../src/main/composer/providers/transport.ts'
import { limit } from '../src/main/composer/permissions.ts'
import { plan, taskFor } from '../src/main/composer/route.ts'
import { preferencesSchema } from '../src/shared/composer.ts'

const connection: Connection = {
  id: 'ollama',
  enabled: true,
  state: 'ready',
  detail: 'Test',
  models: ['main', 'review', 'alternative'].map((id) => ({
    id,
    efforts: id === 'main' ? [] : ['high', 'low'],
    vision: false,
    structured: true
  }))
}

test('agent registry validates permanent profiles, custom exclusions, priorities and stale writes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'agents-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const agents = new Agents(dir)
  const data = agents.snapshot()
  data.profiles[0].choice = { provider: 'ollama', model: 'main' }
  const interview = preset(crypto.randomUUID())
  interview.description = 'Mock interview'
  const other = {
    ...interview,
    id: crypto.randomUUID(),
    name: 'Other',
    priority: 99,
    exclusions: 'trees'
  }
  data.profiles.push(interview, other)
  const result = agents.change(data, [connection])
  assert.deepEqual(new Agents(dir).snapshot(), result)
  assert.equal(route(result, 'mock interview on graphs').id, other.id)
  assert.equal(route(result, 'mock interview on trees').id, interview.id)
  assert.equal(interview.actions.edit, 'never')
  assert.throws(() => agents.change(data, [connection]), /changed/)
  result.profiles[5].name = interview.name
  assert.throws(() => agents.change(result, [connection]), /unique/)
  result.profiles.splice(4)
  assert.equal(agents.change(result, [connection]).profiles.length, 4)
  assert.throws(() => agents.change({ ...result, profiles: result.profiles.slice(1) }, []))
})

test('intent distinguishes questions, exact operations, denial and dependent steps', () => {
  const settings = defaults()
  assert.equal(route(settings, 'explain how to add a node').id, 'coach')
  assert.equal(route(settings, 'add this linked-list problem').id, 'manager')
  assert.equal(taskFor('Show a fix'), 'preview')
  assert.equal(taskFor('apply it'), 'apply')
  assert.equal(taskFor('What if I move this to review?'), 'help')
  assert.equal(taskFor('"archive Two Sum"'), 'help')
  assert.equal(taskFor('do not delete this problem'), 'help')
  assert.equal(taskFor('submit'), 'unsupported')
  const list = plan(settings, 'apply that patch, move this to review, then quiz me')
  assert.deepEqual(
    list.map((s) => s.task),
    ['apply', 'stage', 'help']
  )
  assert.deepEqual(
    list.map((s) => s.agent.id),
    ['reviewer', 'manager', 'coach']
  )
  assert.ok(list[1].dependent && list[2].dependent)
  const never = ['never', 'never', 'never']
  const ask = ['never', 'ask', 'ask']
  const direct = ['never', 'ask', 'requested']
  const table = {
    'Read only': [never, never, never, never],
    'Ask first': [never, ask, ask, ask],
    Agents: [never, ask, direct, direct]
  }
  for (const chat of ['Read only', 'Ask first', 'Agents'] as const)
    for (const [row, global] of ([...permission.options, 'inherit'] as const).entries())
      assert.deepEqual(
        permission.options.map((agent) => limit(global, agent, chat)),
        table[chat][row],
        chat + ' · ' + global
      )
})

test('actual requests use immutable per-chat overrides and specialist defaults, local-only before routing', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'routes-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const sent: Inference[] = []
  const connections = new Connections(
    dir,
    {
      ollama: {
        discover: async () => connection,
        stream: async (data, _signal, delta) => {
          sent.push(data)
          await wait(5)
          delta(data.choice.model === 'review' ? 'Look at line 2.' : 'Hello!')
        }
      }
    },
    () => {}
  )
  await connections.call({ type: 'enable', id: 'ollama' })
  const settings = defaults()
  settings.profiles[0].choice = { provider: 'ollama', model: 'main' }
  settings.profiles[2].choice = { provider: 'ollama', model: 'review', effort: 'high' }
  const history = new Conversations(
    dir,
    () => {},
    (ctx) => respond(ctx, { connections, agents: () => structuredClone(settings) })
  )
  const fresh = (): string => {
    const res = history.call({ type: 'new', session: true })
    assert.ok(res.ok && res.id)
    return res.id
  }
  const first = fresh(),
    second = fresh()
  const send = (id: string, text = 'Review this code'): void => {
    assert.ok(history.call({ type: 'send', id, text, page: { page: 'Tracker' } }).ok)
  }
  const finish = async (id: string): Promise<void> => {
    for (let i = 0; i < 100 && history.active.has(id); i++) {
      const review = history.chats.get(id)?.review
      if (review)
        assert.ok(history.call({ type: 'review', id, review: review.id, accept: true }).ok)
      await wait(5)
    }
    assert.equal(history.active.has(id), false)
  }
  const override = { provider: 'ollama', model: 'alternative', effort: 'low' }
  history.call({ type: 'preferences', id: first, value: preferencesSchema.parse({ override }) })
  settings.routing = 'confirm'
  send(first, 'Hello')
  for (let i = 0; i < 100 && !history.chats.get(first)?.review; i++) await wait(2)
  const approvedChoice = history.chats.get(first)?.review
  assert.match(approvedChoice!.detail, /alternative/)
  history.call({ type: 'preferences', id: first, value: preferencesSchema.parse({}) })
  assert.equal(history.chats.get(first)?.review?.id, approvedChoice!.id)
  await finish(first)
  send(second, 'Hey there')
  await finish(second)
  send(first)
  await finish(first)
  assert.deepEqual(
    sent.map((s) => s.choice),
    [override, settings.profiles[0].choice, settings.profiles[2].choice]
  )
  history.call({ type: 'preferences', id: first, value: { local: true } })
  settings.profiles[2].choice = { provider: 'chatgpt', model: 'other' }
  send(first)
  await finish(first)
  assert.equal(sent.length, 3)
  assert.match(history.chats.get(first)?.turns.at(-1)?.error ?? '', /Local only/)
})

test('confirmation is single-use and tied to a live chat, closing it never approves', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'confirm-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let writes = 0
  const history = new Conversations(
    dir,
    () => {},
    async (ctx) => {
      await ctx.review({ title: 'Move', detail: 'Only Two Sum', accept: 'Move' })
      ctx.signal.throwIfAborted()
      writes++
      ctx.turn.receipts.push('Moved')
      ctx.checkpoint()
    }
  )
  const result = history.call({ type: 'new', session: false })
  assert.ok(result.ok && result.id)
  const id = result.id
  const send = { type: 'send', id, text: 'Move this to review', page: { page: 'Problem' } }
  history.call(send)
  const action = { type: 'review', id, review: history.chats.get(id)?.review?.id, accept: true }
  assert.equal(history.call({ ...action, stage: 4 }).ok, false)
  assert.equal(history.call({ ...action, id: crypto.randomUUID() }).ok, false)
  assert.equal(history.call(action).ok, true)
  assert.equal(history.call(action).ok, false)
  await wait(1)
  assert.equal(writes, 1)
  history.call(send)
  history.call({ type: 'stop', id })
  await wait(1)
  assert.equal(writes, 1)
  history.call(send)
  history.close()
  await wait(1)
  assert.equal(writes, 1)
})

test('access modes distinguish requested edits, agent rules, and explicit bans', () => {
  for (const mode of ['Ask first', 'Auto-accept edits', 'Agents', 'Full access'] as const) {
    for (const op of ['edit', 'stage', 'archive', 'restore', 'run', 'lookup', 'install'] as const) {
      assert.equal(limit('never', 'requested', mode, op), 'never')
      assert.equal(limit('inherit', 'never', mode, op), 'never')
    }
  }
  assert.equal(limit('inherit', 'requested', 'Ask first', 'edit'), 'ask')
  assert.equal(limit('inherit', 'ask', 'Auto-accept edits', 'edit'), 'requested')
  assert.equal(limit('inherit', 'requested', 'Auto-accept edits', 'stage'), 'ask')
  assert.equal(limit('inherit', 'ask', 'Agents', 'edit'), 'ask')
  assert.equal(limit('inherit', 'requested', 'Agents', 'stage'), 'requested')
  assert.equal(limit('inherit', 'ask', 'Full access', 'stage'), 'requested')
})
