import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Connections } from '../src/main/composer/providers/connections.ts'
import {
  ProviderFailure,
  parseJson,
  readLines,
  type Inference,
  type Provider
} from '../src/main/composer/providers/transport.ts'

test('no startup calls, exact capabilities, signed-out service and no fallback', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'models-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const calls: string[] = []
  const fake: Provider = {
    async discover() {
      calls.push('discover')
      return {
        state: 'ready',
        detail: 'Ready',
        models: [{ id: 'local:1', efforts: ['low'], vision: false, structured: true }]
      }
    },
    async stream(request, signal, delta) {
      calls.push(request.choice.model)
      if (request.input === 'sign out') throw new ProviderFailure('signed-out', 'Sign in again.')
      delta('{"partial":')
      if (request.input === 'wait')
        await new Promise((_, reject) =>
          signal.addEventListener('abort', () => reject(signal.reason), { once: true })
        )
      delta('true}')
    }
  }
  const service = new Connections(dir, { ollama: fake }, () => {})
  const request: Inference = {
    choice: { provider: 'ollama', model: 'local:1', effort: 'low' },
    instructions: '',
    input: 'test'
  }
  await assert.rejects(
    service.stream(request, new AbortController().signal, () => {}),
    /off/
  )
  assert.deepEqual(calls, [])
  assert.ok((await service.call({ type: 'enable', id: 'ollama' })).ok)
  const restarted = new Connections(dir, { ollama: fake }, () => {})
  assert.equal(restarted.list[2].state, 'unchecked')
  assert.deepEqual(calls, ['discover'])
  const signal = new AbortController().signal
  await assert.rejects(
    service.stream(
      { ...request, images: [{ mime: 'image/jpeg', data: 'test' }] },
      signal,
      () => {}
    ),
    /images/
  )
  await assert.rejects(
    service.stream({ ...request, choice: { ...request.choice, effort: 'high' } }, signal, () => {}),
    /effort/
  )
  const chunks: string[] = []
  const reply = await service.stream(request, signal, (chunk) => chunks.push(chunk))
  assert.equal(chunks.length, 2)
  assert.deepEqual(parseJson(reply), { partial: true })
  assert.throws(() => parseJson(chunks[0]), /incomplete/)
  await assert.rejects(
    service.stream({ ...request, input: 'sign out' }, signal, () => {}),
    /Sign in/
  )
  assert.equal(service.list[2].state, 'signed-out')
  const pending = restarted.stream({ ...request, input: 'wait' }, signal, () => {})
  await restarted.call({ type: 'disable', id: 'ollama' })
  await assert.rejects(pending, /disabled/)
  assert.deepEqual(calls, ['discover', 'local:1', 'local:1', 'local:1'])
})

test('provider framing preserves split unicode and rejects excessive output', async () => {
  async function* stream(): AsyncGenerator<Uint8Array> {
    const bytes = Buffer.from('café\r\nnext')
    yield bytes.subarray(0, 4)
    yield bytes.subarray(4)
  }
  const lines: string[] = []
  await readLines(stream(), (line) => lines.push(line))
  assert.deepEqual(lines, ['café', 'next'])
  await assert.rejects(
    readLines(stream(), () => {}, 2),
    /limit/
  )
})

test('a failed enable stays off, transient errors retry only the same selected model on the next user request', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'model-retry-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  let online = false
  let calls = 0
  const service = new Connections(
    base,
    {
      ollama: {
        discover: async () => {
          if (!online) throw new ProviderFailure('missing', 'Start Ollama.')
          return {
            state: 'ready',
            detail: 'Ready',
            models: [{ id: 'only', efforts: [], vision: false, structured: true }]
          }
        },
        stream: async (req, _, write) => {
          assert.equal(req.choice.model, 'only')
          if (++calls === 1) throw new ProviderFailure('limited', 'Retry later.')
          write('Done')
        }
      }
    },
    () => {}
  )
  assert.equal((await service.call({ type: 'enable', id: 'ollama' })).ok, false)
  const connection = service.list.find((c) => c.id === 'ollama')!
  assert.equal(connection.enabled, false)
  online = true
  await service.call({ type: 'enable', id: 'ollama' })
  const run = (): Promise<string> =>
    service.stream(
      { choice: { provider: 'ollama', model: 'only' }, input: 'One hint', instructions: '' },
      new AbortController().signal,
      () => {}
    )
  await assert.rejects(run(), /Retry later/)
  assert.equal(calls, 1)
  assert.equal(connection.state, 'limited')
  assert.equal(await run(), 'Done')
  assert.equal(calls, 2)
  assert.equal(connection.state, 'ready')
})

test('loss of plan permission retires the live and cached catalog without changing the selected agent', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'revoked-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const adapter: Provider = {
    discover: async () => ({
      state: 'ready',
      detail: 'Plan granted',
      identity: 'Test',
      plan: true,
      models: [{ id: 'one', vision: true, efforts: [], structured: true }]
    }),
    stream: async () => {
      throw new ProviderFailure('identity', 'Plan permission is required.')
    }
  }
  const connections = (): Connections => new Connections(dir, { chatgpt: adapter }, () => {})
  const service = connections()
  await service.call({ type: 'enable', id: 'chatgpt' })
  const active = service.list.find((c) => c.id === 'chatgpt')!
  assert.equal(active.plan, true)
  await assert.rejects(
    service.stream(
      { choice: { provider: 'chatgpt', model: 'one' }, input: 'hint', instructions: '' },
      new AbortController().signal,
      () => {}
    ),
    /permission/
  )
  assert.equal(active.state, 'identity')
  assert.equal(active.identity, 'Test')
  assert.equal(active.plan, false)
  assert.deepEqual(active.models, [])
  assert.deepEqual(connections().list.find((c) => c.id === 'chatgpt')!.models, [])
})
