import { intakeSchema, problemSpec, publicProblem, specAction } from './problemSpec.ts'
import type { FileSelection } from './files'
import { contexts } from './agents.ts'
import type { View, ViewRequest } from './workspace'
import type { AgentSettings } from './agents'
import { providerId, choiceSchema } from './providers.ts'
import type { Connection, ProviderCommand } from './providers'
import { z } from 'zod'

export const chatId = z.uuid()
export const promptText = z.string().max(48000)
export const pageSchema = z.strictObject({
  page: z.enum(['Tracker', 'Problem']),
  key: z.string().max(320).optional(),
  location: z.string().max(100).optional(),
  label: z.string().max(300).optional()
})
export type Page = z.infer<typeof pageSchema>

export const activitySchema = z.strictObject({
  name: z.string(),
  details: z.string(),
  status: z.enum(['waiting', 'working', 'done', 'blocked', 'stopped'])
})
export type Activity = z.infer<typeof activitySchema>

export const reviewSchema = z.strictObject({
  id: chatId,
  title: z.string(),
  detail: z.string(),
  accept: z.string(),
  expires: z.number(),
  preview: z.string().optional()
})
export type Review = z.infer<typeof reviewSchema>
export const turnSchema = z.strictObject({
  id: chatId,
  at: z.number(),
  // A saved conversation may have started on the former Stats page.
  page: pageSchema.extend({ page: z.enum(['Tracker', 'Problem', 'Stats']) }),
  prompt: promptText,
  explicit: z.string().nullable().optional(),
  // Only completed, single-provider replies are eligible for automatic replay.
  replyKind: z.enum(['direct', 'specialist']).optional(),
  privateContext: z.boolean().optional(),
  // Permissions required to reuse this answer, including any earlier turns it saw.
  contextKeys: z.array(contexts).max(contexts.options.length).optional(),
  omit: z.array(contexts).optional(),
  resend: z.enum(['files', 'patch', 'spec']).optional(),
  included: z.array(z.string()).default([]),
  answer: z.string(),
  activity: z.array(activitySchema),
  providers: z.array(providerId).default([]),
  receipts: z.array(z.string()),
  status: z.enum(['working', 'waiting', 'done', 'stopped', 'failed']),
  error: z.string().optional()
})
export type Turn = z.infer<typeof turnSchema>

export const preferencesSchema = z.strictObject({
  override: choiceSchema.optional(),
  local: z.boolean().default(false),
  style: z.enum(['Auto', 'Hints only', 'Review edits', 'Direct edits']).default('Auto'),
  limits: z
    .enum(['Agents', 'Ask first', 'Read only', 'Auto-accept edits', 'Full access'])
    .default('Agents')
})
export type Preferences = z.infer<typeof preferencesSchema>
// Model and effort choices are snapshotted for the whole turn. Only
// effective policy changes invalidate an outstanding approval.
export function samePolicy(a: Preferences, b: Preferences): boolean {
  return a.style === b.style && a.limits === b.limits && a.local === b.local
}
export const patchSchema = z.strictObject({
  id: chatId,
  key: z.string(),
  title: z.string(),
  location: z.string(),
  revision: chatId,
  agent: z.string(),
  settings: z.int(),
  preferences: preferencesSchema,
  at: z.number(),
  status: z.enum(['preview', 'applied']),
  start: z.int().positive(),
  before: z.string(),
  after: z.string(),
  diff: z.string()
})
export type Patch = z.infer<typeof patchSchema>
export const chatSchema = z.strictObject({
  id: chatId,
  title: z.string().max(100),
  updated: z.number(),
  session: z.boolean(),
  pinned: z.boolean(),
  preferences: preferencesSchema.prefault({}),
  review: reviewSchema.optional(),
  patch: patchSchema.optional(),
  intake: intakeSchema.optional(),
  clarification: z
    .strictObject({
      prompt: promptText,
      question: z.string(),
      phase: z.enum(['lookup', 'paste', 'model']).optional(),
      published: publicProblem.optional(),
      answers: z.array(z.strictObject({ question: z.string(), answer: promptText })).optional(),
      usedFiles: z.boolean().optional(),
      source: z.enum(['leetcode', 'oa', 'project'])
    })
    .optional(),
  draft: promptText,
  turns: z.array(turnSchema)
})
export type Chat = z.infer<typeof chatSchema>

export const commandSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('cancelSpec'), id: chatId, spec: chatId.optional() }),
  z.strictObject({
    type: z.literal('saveSpec'),
    id: chatId,
    spec: chatId,
    revision: z.int().positive(),
    value: problemSpec
  }),
  z.strictObject({ type: z.literal('discardPatch'), id: chatId, patch: chatId }),
  z.strictObject({ type: z.literal('review'), id: chatId, review: chatId, accept: z.boolean() }),
  z.strictObject({ type: z.literal('preferences'), id: chatId, value: preferencesSchema }),
  z.strictObject({ type: z.literal('new'), session: z.boolean() }),
  z.strictObject({
    type: z.literal('rename'),
    id: chatId,
    title: z.string().trim().min(1).max(100)
  }),
  z.strictObject({ type: z.literal('pin'), id: chatId }),
  z.strictObject({ type: z.literal('delete'), id: chatId }),
  z.strictObject({ type: z.literal('clear') }),
  z.strictObject({ type: z.literal('draft'), id: chatId, text: promptText }),
  z.strictObject({ type: z.literal('stop'), id: chatId }),
  z.strictObject({
    type: z.literal('send'),
    id: chatId,
    text: promptText.trim().min(1),
    page: pageSchema,
    files: z.array(chatId).max(5).default([]),
    omit: z.array(contexts).max(8).default([]),
    patch: chatId.optional(),
    spec: specAction.optional(),
    retry: chatId.optional()
  })
])
export type Command = z.infer<typeof commandSchema>
export type Send = Extract<Command, { type: 'send' }>
export type Reply = { ok: true; id?: string } | { ok: false; error: string }
export type ChatEvent =
  | { type: 'agents'; settings: AgentSettings }
  | { type: 'connections'; connections: Connection[] }
  | { type: 'update'; chat: Chat }
  | { type: 'files-cleared'; id: string }
  | { type: 'removed'; ids: string[] }
  | { type: 'error'; error: string }
export interface ComposerBridge {
  attach(id: string, files?: File[]): Promise<FileSelection>
  removeFile(id: string, file: string): Promise<void>
  onWorkspace(receive: (request: ViewRequest) => void): () => void
  rendered(id: string, value: View | null): Promise<void>
  agents(): Promise<AgentSettings>
  saveAgents(settings: AgentSettings): Promise<Reply>
  connections(): Promise<Connection[]>
  provider(command: ProviderCommand): Promise<Reply>
  chats(): Promise<Chat[]>
  call(command: Command): Promise<Reply>
  onEvent(receive: (event: ChatEvent) => void): () => void
}
