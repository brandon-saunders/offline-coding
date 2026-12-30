import { randomUUID } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { z } from 'zod'
import { effortName, modelName, type Model } from '../../../shared/providers.ts'
import { Notice, readValidated, writePrivate } from '../storage.ts'
import { authorize, issuer, resource, planScope, verifyIdentity } from './signIn.ts'
import {
  checkedFetch,
  checkModel,
  ProviderFailure,
  readLines,
  parseJson,
  incomplete,
  type Provider,
  type Discovery
} from './transport.ts'

const registration = z.strictObject({
  host: z.string().regex(/^urn:uuid:[\da-f-]{36}$/),
  client: z.string().optional()
})
const accessToken = z
  .string()
  .min(1)
  .max(32000)
  .refine((value) => !/^sk-/i.test(value) && !/\s/.test(value))
const credentials = z.strictObject({
  client: z.string(),
  sub: z.string(),
  label: z.string(),
  idToken: z.string(),
  access: accessToken,
  refresh: z.string().optional(),
  expires: z.number(),
  scopes: z.array(z.string())
})
type Credentials = z.infer<typeof credentials>
const tokens = z.object({
  token_type: z.string().regex(/^Bearer$/i),
  access_token: accessToken,
  id_token: z.string().min(1).optional(),
  refresh_token: z.string().optional(),
  expires_in: z.number().positive(),
  scope: z.string().optional()
})
const effort = z.union([effortName, z.object({ effort: effortName }).transform((e) => e.effort)])
const catalog = z.object({
  models: z.array(
    z.object({
      visibility: z.string().optional(),
      slug: z.string(),
      default_reasoning_level: effort.nullish(),
      default_reasoning_effort: effort.nullish(),
      supported_reasoning_levels: z.array(effort).nullish(),
      supported_reasoning_efforts: z.array(effort).nullish(),
      input_modalities: z.array(z.string()).nullish(),
      context_window: z.number().positive().nullish(),
      supports_structured_outputs: z.boolean().optional()
    })
  )
})
const sse = z.object({
  type: z.string(),
  delta: z.string().optional(),
  response: z.object({ status: z.string().optional(), model: z.string().optional() }).optional()
})
interface Services {
  protect: (value: string) => string
  reveal: (ciphertext: string) => string
  open: (url: string) => Promise<void>
  verify?: typeof verifyIdentity
  login?: typeof authorize
  request?: typeof checkedFetch
}

export function chatgptProvider(base: string, services: Services): Provider {
  const {
    protect,
    reveal,
    open,
    verify = verifyIdentity,
    login = authorize,
    request = checkedFetch
  } = services
  const registrationFile = join(base, 'chatgpt-host.json')
  const profile = join(base, 'chatgpt-profile.json')
  let revision = 0
  let refreshing: Promise<Credentials> | undefined
  function read(): Credentials | undefined {
    if (!existsSync(profile)) return
    try {
      return credentials.parse(JSON.parse(reveal(readValidated(profile, z.string()))))
    } catch {
      throw new Notice('Unable to unlock the ChatGPT profile. Check system credential storage.')
    }
  }
  function save(data: Credentials, expected: number, signal: AbortSignal): Credentials {
    signal.throwIfAborted()
    if (expected !== revision) throw new Notice('The connection changed. Please retry.')
    writePrivate(profile, protect(JSON.stringify(data)))
    return data
  }
  async function exchange(
    values: Record<string, string>,
    signal: AbortSignal
  ): Promise<z.infer<typeof tokens>> {
    try {
      const res = await request(issuer + '/api/accounts/oauth/token', {
        method: 'POST',
        body: new URLSearchParams({ ...values, resource }),
        signal
      })
      return tokens.parse(await res.json())
    } catch (error) {
      if (error instanceof ProviderFailure) throw error
      if (signal.aborted || error instanceof TypeError)
        throw new ProviderFailure(
          'unavailable',
          'Could not reach ChatGPT. Check the network and retry.'
        )
      throw new ProviderFailure(
        'signed-out',
        'ChatGPT could not renew access. Reconnect and check plan permission.'
      )
    }
  }
  async function refresh(data: Credentials, signal: AbortSignal): Promise<Credentials> {
    const version = revision
    if (!data.refresh)
      throw new ProviderFailure('signed-out', 'This session expired. Reconnect ChatGPT.')
    const next = await exchange(
      { grant_type: 'refresh_token', client_id: data.client, refresh_token: data.refresh },
      signal
    )
    if (next.id_token && (await verify(next.id_token, data.client)).sub !== data.sub)
      throw new ProviderFailure('signed-out', 'The ChatGPT account changed. Reconnect.')
    return save(
      {
        ...data,
        idToken: next.id_token ?? data.idToken,
        access: next.access_token,
        refresh: next.refresh_token ?? data.refresh,
        scopes: next.scope?.split(' ') ?? data.scopes,
        expires: Date.now() + next.expires_in * 1000
      },
      version,
      signal
    )
  }
  async function current(signal: AbortSignal): Promise<Credentials | undefined> {
    signal.throwIfAborted()
    const data = read()
    if (!data || data.expires > Date.now() + 45000) return data
    // A renewal can rotate the only valid refresh token. Finish and store it
    // independently of the initiating turn. Disconnect still invalidates save.
    refreshing ??= refresh(data, AbortSignal.timeout(20000)).finally(() => {
      refreshing = undefined
    })
    const renewal = refreshing
    return new Promise<Credentials>((resolve, reject) => {
      const cancel = (): void => reject(signal.reason)
      signal.addEventListener('abort', cancel, { once: true })
      void renewal.then(resolve, reject).finally(() => signal.removeEventListener('abort', cancel))
    })
  }
  async function discover(signal: AbortSignal): Promise<Discovery> {
    const data = await current(signal)
    signal.throwIfAborted()
    if (!data)
      return {
        state: 'signed-out',
        detail: 'Continue with ChatGPT to authorize this app.',
        models: [],
        plan: false,
        identity: undefined
      }
    if (!data.scopes.includes(planScope))
      return {
        state: 'identity',
        detail: 'Plan access was declined or is unavailable. Reconnect to grant access.',
        identity: data.label,
        plan: false,
        models: []
      }
    const response = await request(resource + '/models', {
      headers: { Authorization: 'Bearer ' + data.access },
      signal
    })
    const { models } = catalog.parse(await response.json())
    const allowed: Model[] = models
      .filter((m) => m.visibility === 'list' && modelName.safeParse(m.slug).success)
      .map((m) => ({
        id: m.slug,
        defaultEffort: m.default_reasoning_level ?? m.default_reasoning_effort ?? undefined,
        efforts: m.supported_reasoning_levels ?? m.supported_reasoning_efforts ?? [],
        vision: m.input_modalities?.includes('image') ?? false,
        context: m.context_window ?? undefined,
        structured: m.supports_structured_outputs !== false
      }))
    return {
      state: allowed.length ? 'ready' : 'empty',
      detail: allowed.length ? 'Using ChatGPT plan' : 'No models available for this plan.',
      identity: data.label,
      plan: true,
      models: allowed
    }
  }
  return {
    discover,
    usage: () => open('https://chatgpt.com/settings/usage'),
    async connect(signal) {
      const version = ++revision
      const prior = read()
      const host: z.infer<typeof registration> = existsSync(registrationFile)
        ? readValidated(registrationFile, registration)
        : { host: 'urn:uuid:' + randomUUID() }
      if (!prior) protect('storage check')
      writePrivate(registrationFile, host)
      const callback = await login(host, open, signal)
      signal.throwIfAborted()
      if (version !== revision || (host.client && host.client !== callback.client))
        throw new Notice('The sign-in registration changed.')
      writePrivate(registrationFile, { ...host, client: callback.client })
      const token = await exchange(
        {
          grant_type: 'authorization_code',
          client_id: callback.client,
          code: callback.code,
          code_verifier: callback.verifier,
          redirect_uri: callback.redirect
        },
        signal
      )
      if (!token.id_token) throw new Notice('ChatGPT did not return a verifiable identity.')
      const identity = await verify(token.id_token, callback.client, callback.nonce)
      if (prior && (identity.sub !== prior.sub || prior.client !== callback.client))
        throw new Notice('This sign-in is for a different account. Disconnect before switching.')
      save(
        {
          client: callback.client,
          ...identity,
          idToken: token.id_token,
          access: token.access_token,
          refresh: token.refresh_token,
          scopes: token.scope?.split(' ') ?? [],
          expires: Date.now() + token.expires_in * 1000
        },
        version,
        signal
      )
    },
    async disconnect() {
      revision++
      let data: Credentials | undefined
      try {
        data = read()
      } catch {
        rmSync(profile, { force: true })
        throw new Notice(
          'Disconnected locally. The saved session could not be unlocked. Revoke access in ChatGPT Settings.'
        )
      }
      rmSync(profile, { force: true })
      if (!data?.refresh) return
      for (let i = 0; i < 2; i++) {
        try {
          const response = await request(issuer + '/api/accounts/oauth/revoke', {
            method: 'POST',
            signal: AbortSignal.timeout(6000),
            body: new URLSearchParams({
              client_id: data.client,
              token: data.refresh,
              token_type_hint: 'refresh_token'
            })
          })
          if (response.status === 200) return
        } catch {
          if (i === 0) await wait(400)
        }
      }
      throw new Notice(
        'Disconnected locally. Remote revocation could not be confirmed. Check ChatGPT Settings.'
      )
    },
    async stream(input, signal, delta) {
      const readiness = await discover(signal)
      if (readiness.state !== 'ready') throw new ProviderFailure(readiness.state, readiness.detail)
      const info = readiness.models.find((m) => m.id === input.choice.model)
      if (!info) throw new Notice('The selected model is no longer available on this plan.')
      checkModel(input, info)
      const data = read()
      if (!data?.scopes.includes(planScope))
        throw new ProviderFailure('signed-out', 'Reconnect ChatGPT and grant plan access.')
      const response = await request(resource + '/responses', {
        method: 'POST',
        signal,
        headers: {
          Authorization: 'Bearer ' + data.access,
          'Content-Type': 'application/json',
          Accept: 'text/event-stream'
        },
        body: JSON.stringify({
          store: false,
          stream: true,
          model: info.id,
          instructions: input.instructions,
          reasoning: input.choice.effort ? { effort: input.choice.effort } : undefined,
          input: [
            ...(input.history ?? []),
            {
              role: 'user',
              content: [
                { type: 'input_text', text: input.input },
                ...(input.images ?? []).map((i) => ({
                  type: 'input_image',
                  image_url: 'data:' + i.mime + ';base64,' + i.data
                }))
              ]
            }
          ]
        })
      })
      if (!response.body) incomplete()
      let complete = false
      await readLines(response.body, (line) => {
        if (!line.startsWith('data:') || line.slice(5).trim() === '[DONE]') return
        const part = sse.parse(parseJson(line.slice(5)))
        if (
          part.response?.model &&
          part.response.model !== info.id &&
          !(
            part.response.model.startsWith(info.id) &&
            /^-\d{4}-\d{2}-\d{2}$/.test(part.response.model.slice(info.id.length))
          )
        )
          throw new Notice('ChatGPT returned a different model.')
        if (part.type === 'response.output_text.delta' && part.delta) delta(part.delta)
        if (part.type === 'response.completed') complete = part.response?.status === 'completed'
        if (['response.failed', 'response.incomplete', 'error'].includes(part.type)) incomplete()
      })
      if (!complete) incomplete()
    }
  }
}
