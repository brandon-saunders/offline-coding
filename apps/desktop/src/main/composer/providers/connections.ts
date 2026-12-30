import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import {
  canRequest,
  modelInfo,
  providerCommand,
  providerId,
  providerNames,
  type Connection,
  type ProviderId
} from '../../../shared/providers.ts'
import type { Reply } from '../../../shared/composer.ts'
import { message, Notice, readValidated, writePrivate } from '../storage.ts'
import {
  checkModel,
  incomplete,
  ProviderFailure,
  type Inference,
  type Provider
} from './transport.ts'

const cached = z.array(z.strictObject({ id: providerId, models: z.array(modelInfo) }))
export class Connections {
  private readonly adapters: Partial<Record<ProviderId, Provider>>
  private readonly path: string
  private readonly notify: (connections: Connection[]) => void
  private readonly jobs = new Map<ProviderId, AbortController>()
  private readonly lifetimes = new Map<ProviderId, AbortController>()
  readonly list: Connection[]

  constructor(
    base: string,
    adapters: Partial<Record<ProviderId, Provider>>,
    notify: (connections: Connection[]) => void
  ) {
    this.path = join(base, 'providers.json')
    this.adapters = adapters
    this.notify = notify
    let saved: z.infer<typeof cached> = []
    try {
      if (existsSync(this.path)) saved = readValidated(this.path, cached)
    } catch {
      /* Invalid configuration grants no connections. */
    }
    this.list = providerId.options.map((id) => {
      const entry = saved.find((c) => c.id === id)
      this.lifetimes.set(id, new AbortController())
      return {
        id,
        enabled: !!entry,
        state: entry ? 'unchecked' : 'disabled',
        detail: entry ? 'Saved. Refresh to check availability.' : 'Off',
        models: entry?.models ?? []
      }
    })
  }
  private failed(entry: Connection): void {
    if (canRequest(entry.state)) {
      this.notify(this.list)
      return
    }
    entry.models = []
    if (entry.state === 'identity' || entry.state === 'signed-out') entry.plan = false
    if (entry.state === 'signed-out') entry.identity = undefined
    // Do not revive a revoked catalog from disk after the next restart.
    try {
      this.save()
    } catch {
      this.notify(this.list)
    }
  }
  private save(): void {
    writePrivate(
      this.path,
      this.list.filter((c) => c.enabled).map(({ id, models }) => ({ id, models }))
    )
    this.notify(this.list)
  }
  private entry(id: ProviderId): Connection {
    return this.list.find((c) => c.id === id)!
  }
  private provider(id: ProviderId): Provider {
    const adapter = this.adapters[id]
    if (!adapter) throw new Notice(providerNames[id] + ' is not available on this device.')
    return adapter
  }
  private stop(id: ProviderId): void {
    this.jobs.get(id)?.abort()
    this.lifetimes.get(id)?.abort()
    this.lifetimes.set(id, new AbortController())
  }
  close(): void {
    for (const c of this.list) this.stop(c.id)
  }

  async call(input: unknown): Promise<Reply> {
    const result = providerCommand.safeParse(input)
    if (!result.success) return { ok: false, error: 'Invalid provider request.' }
    const cmd = result.data
    const entry = this.entry(cmd.id)
    const { id } = entry
    const job = new AbortController()
    try {
      const adapter = this.provider(id)
      if (cmd.type === 'cancel') {
        this.jobs.get(id)?.abort()
        return { ok: true }
      }
      if (cmd.type === 'usage' && adapter.usage) {
        await adapter.usage()
        return { ok: true }
      }
      if (cmd.type === 'disable' || cmd.type === 'disconnect') {
        this.stop(id)
        this.jobs.delete(id)
        Object.assign(entry, {
          enabled: false,
          state: 'disabled',
          detail: 'Off',
          models: [],
          plan: undefined,
          identity: undefined
        })
        this.save()
        if (cmd.type === 'disconnect') await adapter.disconnect?.()
        return { ok: true }
      }
      if (this.jobs.has(id)) throw new Notice('A connection check is already running.')
      if (cmd.type === 'connect') this.stop(id)
      if (!entry.enabled && cmd.type !== 'enable' && cmd.type !== 'connect')
        throw new Notice('Enable this provider first.')
      this.jobs.set(id, job)
      entry.state = 'checking'
      entry.detail =
        cmd.type === 'test'
          ? 'Testing inference…'
          : cmd.type === 'connect'
            ? 'Waiting for sign-in…'
            : 'Checking availability…'
      this.notify(this.list)
      const signal = AbortSignal.any([
        job.signal,
        AbortSignal.timeout(cmd.type === 'connect' ? 180000 : cmd.type === 'test' ? 120000 : 20000)
      ])
      if (cmd.type === 'connect') {
        if (!adapter.connect) throw new Notice('Use the provider’s own sign-in.')
        await adapter.connect(signal)
      }
      if (cmd.type === 'test') {
        await this.stream(
          {
            choice: { provider: id, model: cmd.model },
            instructions: 'Reply with the single word Ready.',
            input: 'Test connection.'
          },
          signal,
          () => {}
        )
        signal.throwIfAborted()
        entry.state = 'ready'
        entry.detail = 'Inference succeeded with ' + cmd.model + '.'
      } else {
        const discovery = await adapter.discover(signal)
        signal.throwIfAborted()
        Object.assign(entry, discovery, { enabled: true })
      }
      this.save()
      return { ok: true }
    } catch (error) {
      if (this.jobs.get(id) === job) {
        entry.state = error instanceof ProviderFailure ? error.state : 'unavailable'
        entry.detail = job.signal.aborted
          ? 'Canceled. Refresh to check availability.'
          : error instanceof Notice
            ? error.message
            : 'Connection unavailable. Check setup and refresh.'
        this.failed(entry)
        return { ok: false, error: entry.detail }
      }
      return { ok: false, error: message(error) }
    } finally {
      if (this.jobs.get(id) === job) this.jobs.delete(id)
    }
  }

  async stream(
    request: Inference,
    stop: AbortSignal,
    delta: (text: string) => void
  ): Promise<string> {
    const { provider: id, model } = request.choice
    const entry = this.entry(id)
    if (!entry.enabled)
      throw new Notice(providerNames[id] + ' is off. Enable it or choose another model.')
    if (!canRequest(entry.state) && entry.state !== 'checking') throw new Notice(entry.detail)
    const info = entry.models.find((m) => m.id === model)
    if (!info)
      throw new Notice('The saved model is unavailable. Refresh Providers or select another model.')
    checkModel(request, info)
    const signal = AbortSignal.any([
      stop,
      this.lifetimes.get(id)!.signal,
      AbortSignal.timeout(150000)
    ])
    signal.throwIfAborted()
    let answer = ''
    try {
      await this.provider(id).stream(request, signal, (chunk) => {
        signal.throwIfAborted()
        if (answer.length + chunk.length > 128000)
          throw new Notice('The answer exceeded the output limit.')
        answer += chunk
        delta(chunk)
      })
      signal.throwIfAborted()
      if (!answer.trim()) incomplete()
      if (
        entry.state === 'limited' ||
        entry.state === 'unavailable' ||
        entry.state === 'unchecked'
      ) {
        entry.state = 'ready'
        entry.detail = 'Inference succeeded with ' + model + '.'
        this.notify(this.list)
      }
      return answer
    } catch (error) {
      if (signal.aborted) throw new Notice('The provider was disabled or the request timed out.')
      if (error instanceof ProviderFailure) {
        entry.state = error.state
        entry.detail = error.message
        this.failed(entry)
      }
      if (error instanceof Notice) throw error
      throw new Notice('Connection interrupted. Check the service and retry.')
    }
  }
}
