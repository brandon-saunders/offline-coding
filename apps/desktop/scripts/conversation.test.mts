import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { fixture } from './composer-fixture.mts'
import { Connections } from '../src/main/composer/providers/connections.ts'
import type { Inference, Provider } from '../src/main/composer/providers/transport.ts'

async function connected(
  t: TestContext
): Promise<Awaited<ReturnType<typeof fixture>> & { requests: Inference[] }> {
  const f = await fixture(t)
  const sent: Inference[] = []
  const adapter: Provider = {
    discover: async () => ({
      state: 'ready',
      detail: '',
      models: [{ id: 'chat', efforts: ['high'], structured: true, vision: false }]
    }),
    stream: async (req, signal, delta) => {
      sent.push(req)
      signal.throwIfAborted()
      if (req.structured) return delta(JSON.stringify({ target: null }))
      delta('Yes, ')
      delta('I got your message.')
    }
  }
  const connections = new Connections(f.base, { chatgpt: adapter, claude: adapter }, () => {})
  t.after(() => connections.close())
  for (const id of ['chatgpt', 'claude'] as const) await connections.call({ type: 'enable', id })
  f.services.connections = connections
  f.settings.profiles[0].choice = { provider: 'chatgpt', model: 'chat', effort: 'high' }
  return { ...f, requests: sent }
}

test('normal chat streams a single answer without sharing, classifying or reading the editor', async (t) => {
  const f = await connected(t)
  await f.send('Open Two Sum')
  f.view.editor!.code = 'PRIVATE_DRAFT'
  const reads = f.sent.length
  const text = 'Hello there, are you receiving my message?'
  const reply = await f.send(text)
  assert.equal(reply.status, 'done')
  assert.equal(reply.answer, 'Yes, I got your message.')
  assert.deepEqual(reply.activity, [])
  assert.equal(f.requests.length, 1)
  assert.equal(f.requests[0].input, text)
  assert.equal(f.requests[0].choice.effort, 'high')
  assert.equal(f.sent.length, reads)
  for (const input of [
    'what?',
    'Why is the sky blue?',
    'Recommend a movie',
    'Rewrite this sentence in Spanish: good morning',
    'Change the topic',
    'Continue',
    'What did I say first?'
  ]) {
    assert.equal((await f.send(input)).status, 'done', input)
  }
  assert.equal(f.requests.length, 8)
  assert.deepEqual(f.requests.at(-1)?.history?.slice(0, 2), [
    { role: 'user', content: text },
    { role: 'assistant', content: reply.answer }
  ])
  assert.doesNotMatch(
    JSON.stringify(f.requests),
    /PRIVATE_DRAFT|Interpret the goal|outside|statement text/
  )
  assert.equal(f.sent.length, reads)
  await f.send('Skip history', { omit: ['conversation'] })
  assert.deepEqual(f.requests.at(-1)?.history, [])
})

test('direct history follows the tab across pages and stays within the provider and input budget', async (t) => {
  const f = await connected(t)
  await f.send('My favorite fruit is a pear')
  await f.send('Open Two Sum')
  await f.send('Which fruit?')
  assert.match(JSON.stringify(f.requests.at(-1)?.history), /pear/)
  f.chat.preferences.override = { provider: 'claude', model: 'chat' }
  await f.send('What are the seasons?')
  assert.equal(f.requests.at(-1)?.choice.provider, 'claude')
  assert.deepEqual(f.requests.at(-1)?.history, [])
  for (let i = 0; i < 4; i++) assert.equal((await f.send('x'.repeat(8500))).status, 'done')
  assert.ok(f.requests.at(-1)!.history!.length < 8)
  f.chat.preferences.local = true
  assert.match((await f.send('Hi')).error!, /Local only/)
  assert.equal(f.requests.length, 7)
})

test('explicit confirmation, cross-provider specialists and private drafts require approval', async (t) => {
  const f = await connected(t)
  f.settings.routing = 'confirm'
  await f.send('Hi')
  assert.equal(f.chat.review?.title, 'Share with ChatGPT?')
  await f.review(false)
  assert.equal(f.requests.length, 0)
  f.settings.routing = 'automatic'
  f.settings.profiles[2].choice = { provider: 'claude', model: 'chat' }
  await f.send('List the edge cases')
  assert.equal(f.chat.review?.title, 'Share with Claude Code?')
  assert.equal(f.requests.length, 0)
  await f.review(false)
  await f.send('Open Two Sum')
  f.view.editor!.code = 'PRIVATE_DRAFT'
  f.settings.profiles[2].choice = f.settings.profiles[0].choice
  await f.send('Review my code')
  assert.match(f.chat.review?.preview ?? '', /PRIVATE_DRAFT/)
  assert.ok(!JSON.stringify(f.requests).includes('PRIVATE_DRAFT'))
  await f.review(false)
  await f.send('Hello')
  assert.ok(!JSON.stringify(f.requests).includes('PRIVATE_DRAFT'))
})

test('same-provider teaching can follow chat without reviewing ordinary text', async (t) => {
  const f = await connected(t)
  f.settings.profiles[1].choice = f.settings.profiles[0].choice
  await f.send('Hi')
  for (const prompt of ['Explain recursion', 'Quiz me on recursion']) {
    const response = await f.send(prompt)
    assert.equal(response.status, 'done')
    assert.equal(f.chat.review, undefined)
  }
  assert.equal(f.requests.length, 3)
})
