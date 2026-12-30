import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { ollamaProvider } from '../src/main/composer/providers/ollama.ts'

test('loopback only, remote aliases excluded, discovered effort, streamed text and removal', async (t) => {
  let online = false
  let changed = false
  let disconnect = false
  let noLimit = false
  const calls: string[] = []
  const server = createServer(async (req, res) => {
    assert.equal(req.socket.localAddress, '127.0.0.1')
    calls.push(req.url!)
    let text = ''
    for await (const chunk of req) text += chunk
    const input = text ? JSON.parse(text) : undefined
    if (req.url === '/api/tags')
      res.end(
        JSON.stringify({
          models: online
            ? [{ name: 'test' }, { name: 'remote-alias' }, { name: 'm:cloud' }, { name: 'opaque' }]
            : []
        })
      )
    if (req.url === '/api/show')
      res.end(
        JSON.stringify({
          remote_host:
            changed || input.model === 'remote-alias' ? 'https://invalid.example' : undefined,
          details: { format: 'gguf' },
          model_info:
            input.model === 'opaque'
              ? {}
              : noLimit
                ? { 'test.embedding_length': 400 }
                : { 'test.context_length': 8192 },
          thinking: { values: ['medium', 'high'] },
          capabilities: ['completion', 'vision', 'tools']
        })
      )
    if (req.url === '/api/chat') {
      assert.equal(input.think, 'high')
      assert.equal(input.model, 'test')
      res.write('{"message":{"content":"hi","thinking":"hidden"}}\n')
      if (disconnect) {
        setImmediate(() => res.destroy())
        return
      }
      res.end('{"done":true,"message":{"content":"!"}}\n')
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const service = ollamaProvider(address.port)
  const signal = AbortSignal.timeout(3000)
  assert.equal((await service.discover(signal)).state, 'empty')
  online = true
  const result = await service.discover(signal)
  assert.deepEqual(result.models, [
    { id: 'test', vision: true, structured: true, context: 8192, efforts: ['medium', 'high'] }
  ])
  const data = {
    choice: { provider: 'ollama' as const, model: 'test', effort: 'high' },
    input: 'text',
    instructions: 'teach'
  }
  let received = ''
  await service.stream(data, signal, (chunk) => {
    received += chunk
  })
  assert.equal(received, 'hi!')
  noLimit = true
  await assert.rejects(
    service.stream({ ...data, input: 'x'.repeat(7000) }, signal, () => {}),
    /too large/
  )
  disconnect = true
  await assert.rejects(service.stream(data, signal, () => {}))
  changed = true
  await assert.rejects(
    service.stream(data, signal, () => {}),
    /no longer verifiably local/
  )
  online = false
  await assert.rejects(
    service.stream(data, signal, () => {}),
    /missing/
  )
  assert.equal(calls.filter((url) => url === '/api/chat').length, 2)
  await new Promise<void>((resolve) => server.close(() => resolve()))
  await assert.rejects(service.discover(signal), /not running/)
})
