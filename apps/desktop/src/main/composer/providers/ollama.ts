import { request, type IncomingMessage } from 'node:http'
import { z } from 'zod'
import { modelName, effortName, type Model } from '../../../shared/providers.ts'
import { Notice } from '../storage.ts'
import {
  checkModel,
  incomplete,
  parseJson,
  ProviderFailure,
  readLines,
  type Provider
} from './transport.ts'

const localInfo = z.object({
  remote_host: z.unknown().optional(),
  remote_model: z.unknown().optional(),
  remote: z.unknown().optional(),
  details: z.object({ format: z.string().optional(), family: z.string().optional() }).optional()
})
const tags = z.object({
  models: z.array(localInfo.extend({ name: z.string(), size: z.number().optional() }))
})
const show = localInfo.extend({
  capabilities: z.array(z.string()).default([]),
  model_info: z.record(z.string(), z.unknown()).default({}),
  thinking: z
    .object({
      default: z.union([z.boolean(), effortName]).nullish(),
      values: z.array(z.union([z.boolean(), effortName]))
    })
    .nullish()
})
const chunk = z.object({
  done: z.boolean().optional(),
  done_reason: z.string().optional(),
  error: z.string().optional(),
  message: z.object({ content: z.string(), tool_calls: z.array(z.unknown()).optional() }).optional()
})
function remote(data: z.infer<typeof localInfo>): boolean {
  return !!(
    data.remote_host ||
    data.remote_model ||
    data.remote ||
    data.details?.family === 'cloud'
  )
}

// The port is injectable only in main-process tests. This transport has no redirects,
// proxy, model pull, address selection, credentials or cloud endpoint.
export function ollamaProvider(port = 11434): Provider {
  async function local(
    path: 'tags' | 'show' | 'chat',
    signal: AbortSignal,
    data?: unknown
  ): Promise<IncomingMessage> {
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/' + path,
          method: data ? 'POST' : 'GET',
          agent: false,
          signal,
          headers: { 'Content-Type': 'application/json' }
        },
        resolve
      )
      req.on('error', () =>
        reject(
          new ProviderFailure(
            'missing',
            'Ollama is not running on this computer. Start it and refresh.'
          )
        )
      )
      req.end(data ? JSON.stringify(data) : undefined)
    })
    if (response.statusCode !== 200) {
      response.destroy()
      throw new ProviderFailure(
        'unavailable',
        response.statusCode === 404
          ? 'The model was removed. Refresh Ollama.'
          : 'Ollama could not load this model. Check memory and supported inputs.'
      )
    }
    return response
  }
  async function json(
    path: 'tags' | 'show',
    signal: AbortSignal,
    data?: unknown
  ): Promise<unknown> {
    let text = ''
    await readLines(
      await local(path, signal, data),
      (s) => {
        text += s
      },
      8000000
    )
    return parseJson(text)
  }
  async function inspect(id: string, signal: AbortSignal): Promise<Model | undefined> {
    if (!modelName.safeParse(id).success || /(?:^|[-.:/])cloud(?:$|[-.:/])/i.test(id)) return
    const details = show.parse(await json('show', signal, { model: id }))
    const caps = details.capabilities
    if (
      remote(details) ||
      !caps.includes('completion') ||
      !Object.keys(details.model_info).length ||
      !['gguf', 'safetensors', 'mlx'].includes(details.details?.format ?? '')
    )
      return
    const size = Object.entries(details.model_info).find(([key]) =>
      key.endsWith('.context_length')
    )?.[1]
    const values = details.thinking?.values ?? []
    return {
      id,
      vision: caps.includes('vision'),
      structured: caps.includes('tools') || caps.includes('structured_outputs'),
      context:
        typeof size === 'number' && Number.isSafeInteger(size) && size > 0
          ? Math.min(32768, size)
          : 8192,
      ...(details.thinking?.default != null && { defaultEffort: String(details.thinking.default) }),
      efforts: values.length === 1 && values[0] === false ? [] : values.map(String)
    }
  }
  async function listed(signal: AbortSignal): Promise<string[]> {
    return tags
      .parse(await json('tags', signal))
      .models.filter((m) => !remote(m) && m.size !== 0)
      .map((m) => m.name)
  }
  return {
    async discover(signal) {
      const names = await listed(signal)
      const models: Model[] = []
      for (const name of names) {
        try {
          const info = await inspect(name, signal)
          if (info) models.push(info)
        } catch {
          signal.throwIfAborted()
        }
      }
      const excluded = names.length - models.length
      return {
        state: models.length ? 'ready' : 'empty',
        models,
        detail: models.length
          ? 'Local · ' +
            models.length +
            ' available' +
            (excluded ? ' · ' + excluded + ' cloud or unsupported excluded' : '')
          : 'Ollama is running. No verified local chat models. Install one and refresh.'
      }
    },
    async stream(input, signal, delta) {
      const id = input.choice.model
      const info = (await listed(signal)).includes(id) && (await inspect(id, signal))
      if (!info)
        throw new ProviderFailure(
          'unavailable',
          'This model is missing or no longer verifiably local. Refresh Ollama.'
        )
      checkModel(input, info)
      const value = input.choice.effort
      const think = value === 'true' ? true : value === 'false' ? false : value
      const body = await local('chat', signal, {
        model: id,
        stream: true,
        think,
        format: input.structured ? 'json' : undefined,
        options: {
          num_ctx: Math.min(
            info.context ?? 8192,
            Math.max(
              4096,
              Buffer.byteLength(input.input + input.instructions) +
                (input.history?.length ? Buffer.byteLength(JSON.stringify(input.history)) : 0) +
                2048 +
                (input.images?.length ?? 0) * 4096
            )
          )
        },
        messages: [
          { role: 'system', content: input.instructions },
          ...(input.history ?? []),
          { role: 'user', content: input.input, images: input.images?.map((i) => i.data) }
        ]
      })
      let completed = false
      await readLines(body, (line) => {
        const item = chunk.parse(parseJson(line))
        if (item.error)
          throw new Notice('Ollama stopped. Check available memory and model support.')
        if (item.message?.tool_calls?.length)
          throw new Notice('Unexpected tool request. No action was taken.')
        if (item.message?.content) delta(item.message.content)
        if (item.done) completed = !item.done_reason || item.done_reason === 'stop'
      })
      if (!completed) incomplete()
    }
  }
}
