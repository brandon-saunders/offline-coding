import { Notice } from '../storage.ts'
import type { Choice, Model, Connection, Readiness } from '../../../shared/providers.ts'

export type Discovery = Pick<Connection, 'state' | 'detail' | 'models' | 'identity' | 'plan'>
export interface Message {
  role: 'user' | 'assistant'
  content: string
}
export interface Inference {
  history?: Message[]
  choice: Choice
  instructions: string
  input: string
  images?: { mime: string; data: string }[]
  structured?: boolean
}
export interface Provider {
  discover(signal: AbortSignal): Promise<Discovery>
  stream(request: Inference, signal: AbortSignal, delta: (text: string) => void): Promise<void>
  connect?(signal: AbortSignal): Promise<void>
  disconnect?(): Promise<void>
  usage?(): Promise<void>
}

export class ProviderFailure extends Notice {
  state: Readiness
  constructor(state: Readiness, detail: string) {
    super(detail)
    this.state = state
  }
}

export function inputLimit(model: Model): number {
  return Math.min(240000, (model.context ?? 32768) * 0.8)
}

export function checkModel(request: Inference, model: Model): void {
  if (request.choice.effort && !model.efforts.includes(request.choice.effort))
    throw new Notice('Select a supported effort or reset to the model default.')
  if (request.images?.length && !model.vision)
    throw new Notice('This model cannot view images. Remove them or choose a vision model.')
  if (request.structured && !model.structured)
    throw new Notice(
      'This model supports text coaching only. Choose a model with structured output.'
    )
  // Upper bound for text tokens. Reserve space for the response and image processing.
  const size =
    Buffer.byteLength(request.instructions) +
    Buffer.byteLength(request.input) +
    (request.history?.length ? Buffer.byteLength(JSON.stringify(request.history)) : 0) +
    (request.images?.length ?? 0) * 4096
  if (size > inputLimit(model))
    throw new Notice(
      'This request is too large for the selected model. Reduce the context or start a new chat.'
    )
}

export async function checkedFetch(url: string, options: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...options, redirect: 'error', credentials: 'omit' }).catch(
    () => {
      throw new ProviderFailure(
        'unavailable',
        'Connection interrupted. Check the network and retry.'
      )
    }
  )
  if (response.status === 401 || response.status === 403)
    throw new ProviderFailure(
      'signed-out',
      'Access expired or was revoked. Reconnect this provider.'
    )
  if (response.status === 429)
    throw new ProviderFailure(
      'limited',
      'Usage limit reached. Check your plan or wait before retrying.'
    )
  if (!response.ok && response.status === 400 && url.endsWith('/oauth/token'))
    throw new ProviderFailure('signed-out', 'ChatGPT access was declined. Reconnect this provider.')
  if (!response.ok)
    throw new ProviderFailure(
      'unavailable',
      'The provider declined this request. Check model access, input size and available resources.'
    )
  return response
}

export async function readLines(
  stream: AsyncIterable<Uint8Array>,
  each: (line: string) => void,
  limit = 4000000
): Promise<void> {
  const decoder = new TextDecoder()
  let buffer = ''
  for await (const bytes of stream) {
    limit -= bytes.byteLength
    if (limit < 0) throw new Notice('Provider response exceeded the safety limit.')
    buffer += decoder.decode(bytes, { stream: true })
    const parts = buffer.split(/\r?\n/)
    buffer = parts.pop() ?? ''
    for (const line of parts) if (line.trim()) each(line)
  }
  buffer += decoder.decode()
  if (buffer.trim()) each(buffer)
}
export function incomplete(): never {
  throw new Notice('The provider returned an incomplete response. No action was taken.')
}
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return incomplete()
  }
}
