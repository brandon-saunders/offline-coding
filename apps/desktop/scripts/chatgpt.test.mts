import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chatgptProvider } from '../src/main/composer/providers/chatgpt.ts'
import {
  checkCallback,
  authorize,
  issuer,
  resource,
  planScope
} from '../src/main/composer/providers/signIn.ts'
import { ProviderFailure } from '../src/main/composer/providers/transport.ts'

test('a fresh loopback sign-in checks state and PKCE and can be canceled', async () => {
  const host = 'urn:uuid:' + crypto.randomUUID()
  const result = await authorize(
    { host },
    async (href) => {
      const url = new URL(href)
      assert.equal(url.origin, issuer)
      assert.equal(url.searchParams.get('client_id'), 'dynamic_agent_client')
      assert.equal(url.searchParams.get('ext_agent_host_id'), host)
      assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
      const callback = new URL(url.searchParams.get('redirect_uri')!)
      assert.equal(callback.hostname, '127.0.0.1')
      callback.searchParams.set('state', 'wrong')
      assert.equal((await fetch(callback)).status, 400)
      callback.searchParams.set('state', url.searchParams.get('state')!)
      callback.searchParams.set('code', 'test')
      callback.searchParams.set('client_id', 'oaiapp_fixture')
      await fetch(callback)
    },
    AbortSignal.timeout(3000)
  )
  assert.equal(result.client, 'oaiapp_fixture')
  const abort = new AbortController()
  await assert.rejects(
    authorize({ host }, async () => abort.abort(), abort.signal),
    /canceled/
  )
  for (const query of [
    'error=access_denied',
    'code=a',
    'code=a&client_id=dynamic_agent_client',
    'code=a&client_id=bad&state=ok'
  ]) {
    assert.throws(() => checkCallback(new URL('http://127.0.0.1/?state=ok&' + query), 'ok'))
  }
  assert.throws(() =>
    checkCallback(new URL('http://127.0.0.1/?state=ok&code=a&client_id=other'), 'ok', 'saved')
  )
})

test('identity-only consent, expired access, catalog, exact model, quota and disconnect', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'oauth-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const calls: string[] = []
  let plan = false
  let quota = false
  let credential = 'test-access'
  const temporary = [
    new TypeError('offline'),
    new ProviderFailure('unavailable', 'Temporary service error.')
  ]
  const gate = Promise.withResolvers<void>()
  let model = 'b'
  const client = (): ReturnType<typeof chatgptProvider> =>
    chatgptProvider(base, {
      protect: (s) => Buffer.from(s).toString('base64'),
      reveal: (s) => Buffer.from(s, 'base64').toString(),
      open: async () => {},
      login: async () => ({
        client: 'oaiapp_test',
        code: 'one',
        verifier: 'verifier',
        redirect: 'http://127.0.0.1:1/auth/callback',
        nonce: 'nonce'
      }),
      verify: async (_token, client, nonce) => {
        assert.equal(client, 'oaiapp_test')
        if (nonce) assert.equal(nonce, 'nonce')
        return { sub: 'test', label: 'Test account' }
      },
      request: async (url, init) => {
        calls.push(url)
        if (url.endsWith('token')) {
          assert.ok(init.body instanceof URLSearchParams)
          const refresh = init.body.get('grant_type') === 'refresh_token'
          if (refresh) {
            const failure = temporary.shift()
            if (failure) throw failure
            await gate.promise
            init.signal?.throwIfAborted()
          }
          return Response.json({
            token_type: 'Bearer',
            access_token: credential,
            id_token: 'test-id',
            refresh_token: refresh ? 'test-rotated' : 'test-refresh',
            expires_in: !plan || refresh ? 1000 : 1,
            scope: plan ? planScope : 'openid'
          })
        }
        if (url.endsWith('revoke')) return new Response(null, { status: 200 })
        if (url === resource + '/models')
          return Response.json({
            models: [
              { slug: 'a', visibility: 'hidden' },
              {
                slug: 'b',
                visibility: 'list',
                default_reasoning_level: 'medium',
                supported_reasoning_levels: [{ effort: 'medium' }],
                input_modalities: ['text', 'image']
              }
            ]
          })
        assert.equal(url, resource + '/responses')
        if (quota) throw new ProviderFailure('limited', 'Usage limit reached.')
        const body = JSON.parse(String(init.body))
        assert.equal(body.store, false)
        assert.deepEqual(body.input.slice(0, 2), [
          { role: 'user', content: 'Question' },
          { role: 'assistant', content: 'Reply' }
        ])
        assert.equal(body.input.at(-1).content[0].text, 'test')
        assert.equal(body.model, 'b')
        assert.equal(body.reasoning.effort, 'medium')
        return new Response(
          'data: {"type":"response.created","response":{"model":"' +
            model +
            '"}}\n\ndata: {"type":"response.output_text.delta","delta":"Success"}\n\ndata: {"type":"response.completed","response":{"status":"completed"}}\n'
        )
      }
    })
  const signal = AbortSignal.timeout(5000)
  const provider = client()
  assert.equal((await provider.discover(signal)).state, 'signed-out')
  await provider.connect!(signal)
  assert.equal((await provider.discover(signal)).state, 'identity')
  assert.equal(calls.length, 1)
  plan = true
  await provider.connect!(signal)
  const restart = client()
  for (let attempt = 0; attempt < 2; attempt++) {
    await assert.rejects(
      restart.discover(signal),
      (error) => error instanceof ProviderFailure && error.state === 'unavailable'
    )
  }
  const stop = new AbortController()
  const abandoning = restart.discover(stop.signal)
  const observing = restart.discover(signal)
  stop.abort()
  await assert.rejects(abandoning, /abort/i)
  gate.resolve()
  const ready = await observing
  assert.equal(calls.filter((c) => c.endsWith('/models')).length, 1)
  const saved = JSON.parse(readFileSync(join(base, 'chatgpt-profile.json'), 'utf8'))
  assert.equal(JSON.parse(Buffer.from(saved, 'base64').toString()).refresh, 'test-rotated')
  assert.equal(ready.models.length, 1)
  assert.ok(ready.models[0].vision)
  assert.equal(ready.models[0].defaultEffort, 'medium')
  assert.equal(calls.filter((c) => c.endsWith('token')).length, 5)
  assert.doesNotMatch(readFileSync(join(base, 'chatgpt-profile.json'), 'utf8'), /test-access/)
  const input = {
    choice: { provider: 'chatgpt' as const, model: 'b', effort: 'medium' },
    instructions: 'app',
    history: [
      { role: 'user' as const, content: 'Question' },
      { role: 'assistant' as const, content: 'Reply' }
    ],
    input: 'test'
  }
  let output = ''
  await restart.stream(input, signal, (s) => {
    output += s
  })
  assert.equal(output, 'Success')
  model = 'b-other-model'
  await assert.rejects(
    restart.stream(input, signal, () => {}),
    /different model/
  )
  model = 'b-2026-05-06'
  await restart.stream(input, signal, () => {})
  credential = 'sk-invalid-fixture'
  await assert.rejects(restart.connect!(signal), /renew access/)
  assert.equal((await restart.discover(signal)).state, 'ready')
  quota = true
  await assert.rejects(
    restart.stream(input, signal, () => {}),
    /limit/
  )
  await restart.disconnect!()
  assert.equal((await restart.discover(signal)).state, 'signed-out')
  assert.ok(calls.at(-1)?.endsWith('/revoke'))
})
