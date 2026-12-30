import { z } from 'zod'

export const providerNames = { claude: 'Claude Code', chatgpt: 'ChatGPT', ollama: 'Ollama' }
export const providerId = z.enum(['claude', 'chatgpt', 'ollama'])
export type ProviderId = z.infer<typeof providerId>
export const modelName = z
  .string()
  .min(1)
  .max(160)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9.:_/-]*$/)
export const effortName = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z0-9_-]+$/i)
export const choiceSchema = z.strictObject({
  provider: providerId,
  model: modelName,
  effort: effortName.optional()
})
export type Choice = z.infer<typeof choiceSchema>
export const modelInfo = z.strictObject({
  id: modelName,
  efforts: z.array(effortName),
  defaultEffort: effortName.optional(),
  vision: z.boolean(),
  structured: z.boolean(),
  context: z.int().positive().optional()
})
export type Model = z.infer<typeof modelInfo>
export type Readiness =
  | 'disabled'
  | 'unchecked'
  | 'missing'
  | 'outdated'
  | 'signed-out'
  | 'billing'
  | 'identity'
  | 'empty'
  | 'ready'
  | 'unavailable'
  | 'limited'
  | 'checking'
export interface Connection {
  id: ProviderId
  enabled: boolean
  state: Readiness
  detail: string
  models: Model[]
  identity?: string
  plan?: boolean
}
export const providerCommand = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.enum(['enable', 'disable', 'refresh', 'connect', 'disconnect', 'cancel', 'usage']),
    id: providerId
  }),
  z.strictObject({ type: z.literal('test'), id: providerId, model: modelName })
])
export type ProviderCommand = z.infer<typeof providerCommand>
// A temporary inference failure can be retried with the same explicit selection.
// The adapter rechecks the model and credentials before each request.
export function canRequest(state: Readiness): boolean {
  return ['ready', 'unchecked', 'limited', 'unavailable'].includes(state)
}
export function selectedModel(connections: Connection[], choice?: Choice): Model | undefined {
  return connections
    .find((c) => c.enabled && c.id === choice?.provider)
    ?.models.find((m) => m.id === choice?.model)
}
export function describe(choice: Choice): string {
  return [providerNames[choice.provider], choice.model, choice.effort ?? 'Default effort'].join(
    ' · '
  )
}
